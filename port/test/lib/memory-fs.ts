/**
 * An in-memory host file system (src/java/io.ts HostFileSystem) for the replays and test/jdk-shim.test.ts.
 *
 * It answers as Windows did for the path shapes the oracle recorded (jdk-oracle case "fosOpen", and the
 * call scenarios' files under ${FILES}), and refuses any other shape rather than guess:
 * - a name holding < > " | ? * (or a ":" past the drive): "The filename, directory name, or volume label
 *   syntax is incorrect";
 * - a UNC path whose server it does not know: "The network path was not found";
 * - an existing directory: "Access is denied";
 * - a file whose folder does not exist: "The system cannot find the path specified".
 * Paths arrive as File normalized them. A relative path's folder is the working folder, which exists.
 * Files hold bytes; each open handle writes from where it last wrote, as a Windows handle does.
 */
import type { HostFileSystem } from "../../src/java/io.ts";

const BAD_CHARS = /[<>"|?*]/;

export class MemoryFileSystem implements HostFileSystem {
  private readonly dirs = new Set<string>();
  readonly files = new Map<string, Uint8Array>();
  private readonly handles = new Map<number, { path: string; pos: number }>();
  private nextHandle = 1;

  /** dirs: the folders that exist, as normalized paths ("." and ".." always do). */
  constructor(dirs: string[] = []) {
    for (const d of [".", "..", ...dirs]) this.dirs.add(d);
  }

  openForWrite(path: string): { handle: number } | { reason: string } {
    const drive = /^[A-Za-z]:/.test(path) ? 2 : 0;
    if (BAD_CHARS.test(path) || path.indexOf(":", drive) >= 0) return { reason: "The filename, directory name, or volume label syntax is incorrect" };
    if (path.startsWith("\\\\")) {
      const server = path.slice(2).split("\\")[0];
      if (![...this.dirs].some((d) => d.startsWith("\\\\" + server + "\\"))) return { reason: "The network path was not found" };
    }
    if (this.dirs.has(path)) return { reason: "Access is denied" };
    const cut = path.lastIndexOf("\\");
    const parent = cut < 0 ? "" : path.substring(0, cut);
    if (parent !== "" && !this.dirs.has(parent) && !/^[A-Za-z]:$/.test(parent)) return { reason: "The system cannot find the path specified" };
    if (parent === "" && cut === 0) throw new Error(`MemoryFileSystem: a path at the drive's root is not a recorded shape: ${path}`);
    this.files.set(path, new Uint8Array(0));
    const handle = this.nextHandle++;
    this.handles.set(handle, { path, pos: 0 });
    return { handle };
  }

  write(handle: number, bytes: Uint8Array): void {
    const h = this.handles.get(handle);
    if (h === undefined) throw new Error(`MemoryFileSystem: write on a closed handle ${handle}`);
    const old = this.files.get(h.path) ?? new Uint8Array(0);
    const size = Math.max(old.length, h.pos + bytes.length);
    const next = new Uint8Array(size);
    next.set(old, 0);
    next.set(bytes, h.pos);
    this.files.set(h.path, next);
    h.pos += bytes.length;
  }

  close(handle: number): void {
    if (!this.handles.delete(handle)) throw new Error(`MemoryFileSystem: close of an unknown handle ${handle}`);
  }
}
