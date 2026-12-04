/**
 * Decoding for the carried jar resources. Each resource lives in its own generated module,
 * src/resources/<path in the jar>.ts (scripts/carry-resources.ts), holding the jar entry's bytes as
 * base64 and the SHA-256 the ledger recorded; test/resources.test.ts re-hashes every one.
 */
export interface CarriedResource {
  readonly path: string;
  readonly sha256: string;
  readonly base64: string;
}

/** The resource's bytes, exactly as they were in the jar. */
export function carriedBytes(r: CarriedResource): Uint8Array {
  const bin = atob(r.base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** The resource read as ISO-8859-1, one byte per char: what Properties.load(InputStream) sees. */
export function carriedLatin1(r: CarriedResource): string {
  const b = carriedBytes(r);
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return s;
}
