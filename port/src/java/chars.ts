/**
 * Java's char and char[] as translated Xerces code uses them (translation-conventions.md section 4): a char
 * is a number, one UTF-16 code unit (0 to 65535), and a char[] a Uint16Array, zeroed and fixed in length as
 * Java's is. Xerces does arithmetic on chars (SymbolTable's hash, XMLChar's table index) and passes char[]
 * buffers between its scanners, so these are the forms its code reads most directly; ADL's few char
 * parameters stay one-character strings (SupportVerifier.parseToArray).
 *
 * Each function reproduces the Java 8 method it is named for, exceptions included. Evidence: jdk-oracle
 * case "chars" (oracle/jdk-cases.ts), which runs every one on Java 8 and here.
 */
import { throwJava } from "./runtime.ts";

/** new char[n]: NegativeArraySizeException for a negative length. */
export function newChars(n: number): Uint16Array {
  if (n < 0) throwJava("NegativeArraySizeException");
  return new Uint16Array(n);
}

/** a[i] on a char[], as runtime.ts at() reads an array: NullPointerException, ArrayIndexOutOfBoundsException with the index. */
export function readChar(a: Uint16Array | null, i: number): number {
  if (a === null) throwJava("NullPointerException");
  if (i < 0 || i >= a.length) throwJava("ArrayIndexOutOfBoundsException", String(i));
  return a[i];
}

/** a[i] = c on a char[], as runtime.ts aset() writes one; c is a code unit. */
export function writeChar(a: Uint16Array | null, i: number, c: number): void {
  if (a === null) throwJava("NullPointerException");
  if (i < 0 || i >= a.length) throwJava("ArrayIndexOutOfBoundsException", String(i));
  a[i] = c;
}

/** String.charAt(i) as its code unit: StringIndexOutOfBoundsException with the index. */
export function charCode(s: string, i: number): number {
  if (i < 0 || i >= s.length) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + i);
  return s.charCodeAt(i);
}

/** String.getChars(srcBegin, srcEnd, dst, dstBegin), as Java 8 checks it, then System.arraycopy. */
export function getChars(s: string, srcBegin: number, srcEnd: number, dst: Uint16Array | null, dstBegin: number): void {
  if (srcBegin < 0) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + srcBegin);
  if (srcEnd > s.length) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + srcEnd);
  if (srcBegin > srcEnd) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + (srcEnd - srcBegin));
  const n = srcEnd - srcBegin;
  if (dst === null) throwJava("NullPointerException");
  if (dstBegin < 0 || dstBegin + n > dst.length) throwJava("ArrayIndexOutOfBoundsException");
  for (let i = 0; i < n; i++) dst[dstBegin + i] = s.charCodeAt(srcBegin + i);
}

/**
 * System.arraycopy between char[]s: NullPointerException for a null array, ArrayIndexOutOfBoundsException
 * (Java 8 gives no message) for a range outside either array or a negative length, and a copy within one
 * array as if through a temporary array (TypedArray.set clones a source that shares the target's buffer).
 */
export function arraycopyChars(src: Uint16Array | null, srcPos: number, dst: Uint16Array | null, dstPos: number, length: number): void {
  if (src === null || dst === null) throwJava("NullPointerException");
  if (srcPos < 0 || dstPos < 0 || length < 0 || srcPos + length > src.length || dstPos + length > dst.length) {
    throwJava("ArrayIndexOutOfBoundsException");
  }
  dst.set(src.subarray(srcPos, srcPos + length), dstPos);
}

/** The text of a run of code units, in slices small enough for String.fromCharCode's argument list. */
function text(a: Uint16Array, from: number, to: number): string {
  let s = "";
  for (let i = from; i < to; i += 8192) s += String.fromCharCode(...a.subarray(i, Math.min(to, i + 8192)));
  return s;
}

/** new String(char[]): NullPointerException for null. */
export function stringOfChars(a: Uint16Array | null): string {
  if (a === null) throwJava("NullPointerException");
  return text(a, 0, a.length);
}

/** new String(char[], offset, count), with Java 8's checks in Java 8's order. */
export function stringFromChars(a: Uint16Array | null, offset: number, count: number): string {
  if (offset < 0) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + offset);
  if (count <= 0) {
    if (count < 0) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + count);
    if (a === null) throwJava("NullPointerException");
    if (offset <= a.length) return "";
  }
  if (a === null) throwJava("NullPointerException");
  if (offset > a.length - count) throwJava("StringIndexOutOfBoundsException", "String index out of range: " + ((offset + count) | 0));
  return text(a, offset, offset + count);
}
