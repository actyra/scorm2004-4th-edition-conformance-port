/**
 * Synchronous .zip/.jar reader for the build tools (Node only, no dependencies).
 *
 * Entries come from the central directory (local headers may carry zero sizes when bit 3 is set).
 * Stored and deflate only; ZIP64 and encrypted entries are refused. Directory entries are skipped.
 * Entry order is the central-directory order, so callers that need a stable order must sort.
 */
import { inflateRawSync } from "node:zlib";

export interface ZipEntry {
  name: string;
  data: Uint8Array;
}

/** Every file entry of a zip, inflated; with `want`, only the entries whose name it accepts. */
export function readZipSync(buf: Uint8Array, want?: (name: string) => boolean): ZipEntry[] {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("not a zip file (no end-of-central-directory record)");
  const count = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  if (count === 0xffff || p === 0xffffffff) throw new Error("ZIP64 is not supported");

  const out: ZipEntry[] = [];
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) throw new Error(`bad central directory entry #${n}`);
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const csize = view.getUint32(p + 20, true);
    const usize = view.getUint32(p + 24, true);
    const nlen = view.getUint16(p + 28, true);
    const xlen = view.getUint16(p + 30, true);
    const clen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = new TextDecoder((flags & 0x800) !== 0 ? "utf-8" : "latin1").decode(buf.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/")) continue;
    if (want !== undefined && !want(name.replace(/\\/g, "/"))) continue;
    if (flags & 0x1) throw new Error(`encrypted entry: ${name}`);
    if (view.getUint32(local, true) !== 0x04034b50) throw new Error(`bad local header: ${name}`);
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const raw = buf.subarray(start, start + csize);
    let data: Uint8Array;
    if (method === 0) data = raw.slice();
    else if (method === 8) data = new Uint8Array(inflateRawSync(raw));
    else throw new Error(`unsupported compression method ${method}: ${name}`);
    if (data.length !== usize) throw new Error(`size mismatch after inflate: ${name}`);
    out.push({ name: name.replace(/\\/g, "/"), data });
  }
  return out;
}
