/**
 * The default charset as a host input (src/java/defaultCharset.ts): UTF-8 unless a host sets it; a FileReader decodes
 * in whatever it is; the SCO test's writer and readers (chario.ts), which know only UTF-8, refuse to open under any other
 * instead of reading or writing the wrong characters. What each charset decodes to is checked against Java 8 elsewhere
 * (jdk-oracle case fileReader, oracle/jdk-charsets.json, test/cp-adl-dom.test.ts).
 */
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { JavaFileReader, JavaFileWriter } from "../src/java/chario.ts";
import { defaultCharset, setDefaultCharset } from "../src/java/defaultCharset.ts";
import { JavaInputStreamReader } from "../src/java/InputStreamReader.ts";
import { JavaFile, JavaFileOutputStream, setHostFileSystem } from "../src/java/io.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const FILE = "C:\\m\\a.txt";
beforeEach(() => {
  setHostFileSystem(new MemoryFileSystem(["C:\\m"]));
  const w = JavaFileOutputStream.new$File(new JavaFile(FILE));
  w.write$BII(Uint8Array.of(0xc3, 0x96), 0, 2);
  w.close();
});
afterEach(() => {
  setDefaultCharset("UTF-8");
  setHostFileSystem(null);
});

function read(): number[] {
  const r = JavaInputStreamReader.newFileReader$File(new JavaFile(FILE));
  const c = new Uint16Array(8);
  const n = r.read$CII(c, 0, 8);
  r.close();
  return [...c.subarray(0, n)];
}

test("a FileReader decodes in the default charset: UTF-8, or the one a host sets", () => {
  assert.equal(defaultCharset(), "UTF-8");
  assert.deepEqual(read(), [0xd6]);
  setDefaultCharset("Cp1252");
  assert.equal(defaultCharset(), "Cp1252");
  assert.deepEqual(read(), [0xc3, 0x2013]);
});

test("the SCO test's writer and reader open under UTF-8 and refuse any other default", () => {
  JavaFileReader.new$File(new JavaFile(FILE)).close();
  setDefaultCharset("Cp1252");
  const refusal = /^Error: \S.* is not supported by the port with the default charset Cp1252$/;
  assert.throws(() => JavaFileReader.new$File(new JavaFile(FILE)), refusal);
  assert.throws(() => JavaFileWriter.new$File(new JavaFile(FILE)), refusal);
  // Refused before it opens the file, which opening for writing would have emptied.
  assert.deepEqual(read(), [0xc3, 0x2013]);
});
