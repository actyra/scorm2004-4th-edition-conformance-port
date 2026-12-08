// Puts the plants for the JDK shims SCORTEDriver's file I/O needs into oracle/plants/jdk-shim.json (run against
// test/jdk-shim.test.ts), replacing any plant of the same name: FileWriter, BufferedWriter, FileReader and the
// UTF-8 decoder (src/java/chario.ts; jdk-oracle cases "charIo" and "utf8Decode"), BufferedReader's ready, close
// and null reader (src/java/process.ts), File.toString (src/java/io.ts) and Vector(int) (src/java/runtime.ts;
// jdk-oracle case "vector", op newCap).
//   node scripts/plants-scorte-driver-shims.mjs
//   npm run -s plant -- test/jdk-shim.test.ts oracle/plants/jdk-shim.json
//
// Not planted, because no test can tell them apart from the port (each is equivalent, not untested):
// - FileWriter.close's "if (!this.isOpen) return;" removed: a second close puts nothing and closes the
//   FileOutputStream again, which does nothing.
// - FileReader.close or BufferedReader.close not closing the stream under it: no ADL code, and no case,
//   does anything with a file after closing its reader (Java's open file is only observable to a delete).
// - BufferedWriter reading line.separator at newLine instead of construction: nothing changes the property
//   between the two.
// - "if (this.chars.length >= CHAR_BUFFER)" made ">": the copy loop never fills past the buffer, so the
//   loop would never pass it on and never end (a hang, not a difference). So would flushBuffer keeping the
//   chars it passed on: the buffer stays full and the copy loop adds nothing.
// - The decoder's "uc < 0x10000" test: F0 with a second byte under 0x90 is refused before it, and F1 to F3
//   always give a supplementary code point; Java keeps the test too (isSupplementaryCodePoint).
// - The 2-byte "sp = n" at the end of input made "sp += 1": one byte is left, so both end the loop.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const cio = (name, from, to) => ({ name, file: "src/java/chario.ts", from, to });
const prc = (name, from, to) => ({ name, file: "src/java/process.ts", from, to });
const io = (name, from, to) => ({ name, file: "src/java/io.ts", from, to });
const rt = (name, from, to) => ({ name, file: "src/java/runtime.ts", from, to });

const equivalent = [
  {
    name: "shim BufferedReader: a null reader accepted",
    reason: "Removing the explicit check leaves the constructor reading reader.text from the null at once, a TypeError the port takes as NullPointerException (asJava, src/java/runtime.ts), with no message, as the check throws; nothing happens between the two. Planted and seen to pass (2026-12-07).",
  },
];

const plants = [
  // FileWriter: the byte buffer.
  cio("shim FileWriter: the byte buffer one byte short", R`const BYTE_BUFFER = 8192;`, R`const BYTE_BUFFER = 8191;`),
  cio("shim FileWriter: the buffer written when exactly full", R`if (this.bytes.length + group.length > BYTE_BUFFER) this.writeBytes();`, R`if (this.bytes.length + group.length >= BYTE_BUFFER) this.writeBytes();`),
  cio("shim FileWriter: a character split across chunks", R`if (this.bytes.length + group.length > BYTE_BUFFER) this.writeBytes();`, R`if (this.bytes.length >= BYTE_BUFFER) this.writeBytes();`),
  cio("shim FileWriter: bytes reach the file at once", R`    for (const b of group) this.bytes.push(b);`, R`    for (const b of group) this.bytes.push(b);
    this.writeBytes();`),
  // FileWriter: surrogates.
  cio("shim FileWriter: a high surrogate ending a write not held", R`        if (i + 1 === text.length) {
          this.held = c;`, R`        if (i + 1 === text.length) {
          this.put([REPLACEMENT_BYTE]);`),
  cio("shim FileWriter: the held surrogate dropped", R`      text = String.fromCharCode(this.held) + text;`, R`      text = text + "";`),
  cio("shim FileWriter: a pair's code point off by 0x10000", R`0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00)`, R`((c - 0xd800) << 10) + (d - 0xdc00)`),
  cio("shim FileWriter: a high surrogate before a non-low takes it too", R`        this.put([REPLACEMENT_BYTE]);
        i += 1;
        continue;`, R`        this.put([REPLACEMENT_BYTE]);
        i += 2;
        continue;`),
  cio("shim FileWriter: a lone low surrogate encoded", R`this.put(isLow(c) ? [REPLACEMENT_BYTE] : utf8(c));`, R`this.put(utf8(c));`),
  cio("shim FileWriter: close drops a held surrogate", R`      this.held = null;
      this.put([REPLACEMENT_BYTE]);`, R`      this.held = null;`),
  cio("shim FileWriter: close does not write the buffer", R`    this.writeBytes();
    this.out.close();`, R`    this.out.close();`),
  cio("shim FileWriter: writes after close allowed", R`    if (!this.isOpen) throwJava("IOException", "Stream closed");`, ""),
  cio("shim utf8: three bytes from U+1000", R`  if (cp < 0x10000) return [0xe0`, R`  if (cp < 0x1000) return [0xe0`),
  cio("shim utf8: U+0800 in two bytes", R`  if (cp < 0x800) return`, R`  if (cp <= 0x800) return`),
  // BufferedWriter.
  cio("shim BufferedWriter: the char buffer one char short", R`const CHAR_BUFFER = 8192;`, R`const CHAR_BUFFER = 8191;`),
  cio("shim BufferedWriter: a null writer accepted", R`    if (out === null) throwJava("NullPointerException");
    return new JavaBufferedWriter(out);`, R`    return new JavaBufferedWriter(out as JavaFileWriter);`),
  cio("shim BufferedWriter: the open check before the null check", R`    const len = deref(s).length;
    this.ensureOpen();`, R`    this.ensureOpen();
    const len = deref(s).length;`),
  cio("shim BufferedWriter: writes after close allowed", R`    if (this.out === null) throwJava("IOException", "Stream closed");
    return this.out;`, R`    return this.out!;`),
  cio("shim BufferedWriter: newLine writes \\n", R`    this.write$S(this.lineSeparator);`, R`    this.write$S("\n");`),
  cio("shim BufferedWriter: the chars dropped when passing them on fails", R`    out.writeChars(this.chars);
    this.chars = "";`, R`    const pending = this.chars;
    this.chars = "";
    out.writeChars(pending);`),
  cio("shim BufferedWriter: close does not pass the buffer on", R`    try {
      this.flushBuffer();
    } finally {`, R`    try {
      // nothing
    } finally {`),
  cio("shim BufferedWriter: close leaves the FileWriter open", R`      this.chars = "";
      w.close();`, R`      this.chars = "";`),
  cio("shim BufferedWriter: close leaves it open", R`    } finally {
      this.out = null;`, R`    } finally {`),
  // FileReader and the decoder.
  cio("shim FileReader: the WHATWG decoder", R`return new JavaFileReader(input, javaUtf8Decode(bytes));`, R`return new JavaFileReader(input, new TextDecoder().decode(Uint8Array.from(bytes)));`),
  cio("shim utf8 decode: 0x80 read as a character", R`    if (b1 < 0x80) {`, R`    if (b1 <= 0x80) {`),
  cio("shim utf8 decode: C0 and C1 read as 2-byte leads", R`b1 >= 0xc2 && b1 <= 0xdf`, R`b1 >= 0xc0 && b1 <= 0xdf`),
  cio("shim utf8 decode: a 2-byte lead takes a non-continuation", R`      } else if (!cont(at(sp + 1))) {
        out += REPLACEMENT_CHAR;
        sp += 1;`, R`      } else if (!cont(at(sp + 1))) {
        out += REPLACEMENT_CHAR;
        sp += 2;`),
  cio("shim utf8 decode: E0 overlongs accepted", R`(b1 === 0xe0 && (b2 & 0xe0) === 0x80) || !cont(b2)`, R`!cont(b2)`),
  cio("shim utf8 decode: a truncated 3-byte sequence with a bad second byte taken whole", R`        if (left > 1 && bad2(at(sp + 1))) {`, R`        if (false) {`),
  cio("shim utf8 decode: a 3-byte bad third byte taken with the sequence", R`        sp += bad2(b2) ? 1 : 2;`, R`        sp += bad2(b2) ? 1 : 3;`),
  cio("shim utf8 decode: encoded surrogates accepted", R`out += c >= 0xd800 && c <= 0xdfff ? REPLACEMENT_CHAR : String.fromCharCode(c);`, R`out += String.fromCharCode(c);`),
  cio("shim utf8 decode: F0 second byte range from 0x80", R`(b1 === 0xf0 && (b2 < 0x90 || b2 > 0xbf))`, R`(b1 === 0xf0 && (b2 < 0x80 || b2 > 0xbf))`),
  cio("shim utf8 decode: F4 past U+10FFFF not refused at the second byte", R` || (b1 === 0xf4 && (b2 & 0xf0) !== 0x80)`, ""),
  cio("shim utf8 decode: a truncated F5 lead not refused alone", R`        if (b1 > 0xf4 || (left > 1 && bad2(at(sp + 1)))) {`, R`        if (left > 1 && bad2(at(sp + 1))) {`),
  cio("shim utf8 decode: a truncated 4-byte bad third byte not seen", R`        } else if (left > 2 && !cont(at(sp + 2))) {`, R`        } else if (false) {`),
  cio("shim utf8 decode: a 4-byte bad third byte taken with the fourth", R`!cont(b3) ? 2 : 3;`, R`!cont(b3) ? 3 : 3;`),
  cio("shim utf8 decode: a bad lead takes the next byte", R`      out += REPLACEMENT_CHAR;
      sp += 1;
    }
  }
  return out;`, R`      out += REPLACEMENT_CHAR;
      sp += 2;
    }
  }
  return out;`),
  // BufferedReader.
  prc("shim BufferedReader: ready after close", R`  ready(): boolean {
    this.ensureOpen();`, R`  ready(): boolean {`),
  prc("shim BufferedReader: ready at the end", R`    return this.pos < this.text.length;`, R`    return this.pos <= this.text.length;`),
  prc("shim BufferedReader: readLine after close", R`    this.ensureOpen();
    if (this.pos >= this.text.length) return null;`, R`    if (this.pos >= this.text.length) return null;`),
  prc("shim BufferedReader: close leaves it open", R`    this.reader = null;
    r.close?.();`, R`    r.close?.();`),
  // File.toString and Vector(int).
  io("shim File.toString: the name, not the path", R`  toString(): string {
    return this.getPath();`, R`  toString(): string {
    return this.getName();`),
  rt("shim Vector(int): -1 accepted", R`    if (initialCapacity < 0) throwJava(`, R`    if (initialCapacity < -1) throwJava(`),
  rt("shim Vector(int): the message's case", R`"Illegal Capacity: " + initialCapacity`, R`"Illegal capacity: " + initialCapacity`),
];

function put(f, list, eq) {
  const j = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : { plants: [] };
  const mine = new Set(list.map((x) => x.name));
  j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...list];
  const eqNames = new Set(eq.map((x) => x.name));
  j.plants = j.plants.filter((x) => !eqNames.has(x.name));
  j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name) && !eqNames.has(x.name)), ...eq];
  writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
  console.log(f, "plants", j.plants.length, "of which this script's", list.length);
}
put("oracle/plants/jdk-shim.json", plants, equivalent);
