/**
 * Call scenarios for java.net.URL(String) and openStream() on file: URLs (src/java/URL.ts), as
 * XMLEntityManager.startEntity opens an expanded system ID, and the BufferedInputStream Java gives back.
 *
 *   node --experimental-strip-types oracle/scenarios/jdk-url-stream.ts > oracle/scenarios/jdk-url-stream.json
 *   npm run -s oracle -- call oracle/scenarios/jdk-url-stream.json oracle/golden/jdk-url-stream.json
 *
 * An escape cut short by the end of the spec is left to the jdk-oracle case "parseDecode": the index its
 * StringIndexOutOfBoundsException names counts the folder's own path, which differs between the machines.
 *
 * Each scenario has a folder of its own ("files": true, "${FILES}" in a spec), seeded with the files it opens.
 * The stream's bytes are read three ways: read() one at a time; through Xerces's ASCIIReader, whose
 * read(char[], int, int) asks the stream for read(fBuffer, 0, n) and gives each byte as a char (a byte from
 * 0x80 up, read signed, as 0xFF80 up), so a count under 8192 goes through the stream's buffer and one of 8192 or
 * more past it; and read(byte[], int, int) called directly on the ASCIIReader's fBuffer, for the bounds.
 */
import type { Scenario, Step } from "./messages.ts";

const S = "Ljava/lang/String;";
const IN = "Ljava/io/InputStream;";
const MF = "Lorg/apache/xerces/util/MessageFormatter;";
const LOC = "Ljava/util/Locale;";

const url = (spec: string, as = "u"): Step => ({ new: "java.net.URL", desc: `(${S})V`, args: [spec], as });
const open = (u = "u", as = "s"): Step => ({ call: u, method: "openStream", desc: "()Ljava/io/InputStream;", args: [], as });
/** new URL(spec), then openStream(), as "s". */
const opened = (spec: string): Step[] => [url(spec), open()];
const read1 = (s = "s"): Step => ({ call: s, method: "read", desc: "()I", args: [] });
const avail = (s = "s"): Step => ({ call: s, method: "available", desc: "()I", args: [] });
const close = (s = "s"): Step => ({ call: s, method: "close", desc: "()V", args: [] });
const readBytes = (b: string | null, off: number, len: number, s = "s"): Step => ({ call: s, method: "read", desc: "([BII)I", args: [b === null ? null : { ref: b }, off, len] });

const formatter: Step[] = [
  { new: "org.apache.xerces.impl.msg.XMLMessageFormatter", desc: "()V", args: [], as: "f" },
  { new: "java.util.Locale", desc: `(${S}${S})V`, args: ["en", "US"], as: "l" },
];
/** An ASCIIReader of fBuffer size `size` over the stream "s", and a char[] of `chars` it reads into. */
const ascii = (size: number, chars: number): Step[] => [
  { new: "org.apache.xerces.impl.io.ASCIIReader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: "s" }, size, { ref: "f" }, { ref: "l" }], as: "r" },
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [chars], as: "b" },
  { get: "b", field: "ch", as: "c" },
  { get: "r", field: "fBuffer", as: "bb" },
];
/** The ASCIIReader reads up to len chars at 0; what it read is its return; the bytes are in its fBuffer. */
const readChars = (len: number): Step[] => [
  { call: "r", method: "read", desc: "([CII)I", args: [{ ref: "c" }, 0, len] },
  { get: "r", field: "fBuffer", canon: "bytes" },
];

const TEXT = "hello, world\r\nline 2";
const BIG = Array.from({ length: 20000 }, (_, i) => String.fromCharCode(0x21 + (i % 94))).join("");
const ALL = Array.from({ length: 256 }, (_, b) => b.toString(16).padStart(2, "0")).join("");
const seed = { "a.txt": TEXT, "big.txt": BIG, "bin.dat": { hex: ALL }, "sp ace/b.txt": "spaced", "empty.txt": "", "Mixed.TXT": "case" };

const scenarios: Scenario[] = [];

scenarios.push({
  name: "openStream: the forms of a file: URL, a missing file or folder, and an escape that does not decode",
  files: true,
  seed,
  steps: [
    // The forms Xerces's expandSystemId gives, and others Java opens the same file from.
    ...opened("file:///${FILES}/a.txt"),
    read1(),
    ...opened("file:/${FILES}/a.txt"),
    read1(),
    ...opened("file:${FILES}\\a.txt"),
    read1(),
    ...opened("file://localhost/${FILES}/a.txt"),
    read1(),
    ...opened("file://LocalHost/${FILES}/a.txt"),
    read1(),
    ...opened("file://~/${FILES}/a.txt"),
    read1(),
    ...opened("  url:FILE:///${FILES}/a.txt#ref"),
    read1(),
    ...opened("file:///${FILES}/mixed.txt"),
    read1(),
    ...opened("file:///${FILES}/sp%20ace/b.txt"),
    read1(),
    ...opened("file:///${FILES}/sp ace/b.txt"),
    read1(),
    ...opened("file:///${FILES}/a%2Etxt"),
    read1(),
    ...opened("file:///${FILES}/sp%20ace/../a.txt"),
    read1(),
    ...opened("file:///${FILES}/./a.txt"),
    read1(),
    // What fails: a missing file, a missing folder on the way, a query taken as part of the name, and escapes.
    ...opened("file:///${FILES}/missing.txt"),
    ...opened("file:///${FILES}/no/where.txt"),
    ...opened("file:///${FILES}/a.txt?q=1"),
    ...opened("file:///${FILES}/a%zz.txt"),
    ...opened("file:///${FILES}/%C3.txt"),
    ...opened("file:///${FILES}/%3F.txt"),
  ],
});

scenarios.push({
  name: "the stream: read() to the end, available(), close, and reads after it",
  files: true,
  seed,
  steps: [
    ...opened("file:///${FILES}/a.txt"),
    avail(),
    ...Array.from({ length: 3 }, () => read1()),
    avail(),
    ...Array.from({ length: 18 }, () => read1()),
    avail(),
    read1(),
    close(),
    read1(),
    avail(),
    close(),
    // Every byte value, as read() gives it.
    ...opened("file:///${FILES}/bin.dat"),
    ...Array.from({ length: 257 }, () => read1()),
    // The empty file.
    ...opened("file:///${FILES}/empty.txt"),
    avail(),
    read1(),
    avail(),
    // Closed with bytes still in the buffer.
    ...opened("file:///${FILES}/a.txt"),
    read1(),
    close(),
    read1(),
    close(),
  ],
});

scenarios.push({
  name: "the stream: bulk reads through the buffer and past it, and their bounds",
  files: true,
  seed,
  steps: [
    ...formatter,
    // Through the buffer: 4 bytes at a time, after a read() that filled it.
    ...opened("file:///${FILES}/a.txt"),
    read1(),
    ...ascii(4, 16),
    ...readChars(16),
    ...readChars(16),
    avail(),
    ...readChars(16),
    ...readChars(16),
    ...readChars(16),
    ...readChars(16),
    // More asked than the file holds: what is there, then -1.
    ...opened("file:///${FILES}/a.txt"),
    ...ascii(100, 100),
    ...readChars(100),
    ...readChars(100),
    // Past the buffer: 8192 and 10000 at a time from a file of 20000, then the rest, then the end.
    ...opened("file:///${FILES}/big.txt"),
    ...ascii(10000, 10000),
    ...readChars(10000),
    avail(),
    ...readChars(8192),
    avail(),
    ...readChars(10000),
    ...readChars(10000),
    // A read() first, so a request of 8192 takes the buffer's rest, then reads on past it.
    ...opened("file:///${FILES}/big.txt"),
    read1(),
    ...ascii(8192, 8192),
    ...readChars(8192),
    avail(),
    ...readChars(8192),
    ...readChars(8192),
    ...readChars(8192),
    // A read() first, then 16384 at once: the buffer's 8191, then 8193 read past it into the array's middle.
    ...opened("file:///${FILES}/big.txt"),
    read1(),
    ...ascii(16384, 16384),
    ...readChars(16384),
    avail(),
    ...readChars(16384),
    // Every byte value through the buffer, read signed into fBuffer.
    ...opened("file:///${FILES}/bin.dat"),
    ...ascii(256, 256),
    ...readChars(256),
    // read(byte[], int, int) on fBuffer itself: the bounds, a count of 0, a null array, and after close.
    ...opened("file:///${FILES}/a.txt"),
    readBytes("bb", 0, 0),
    readBytes("bb", -1, 1),
    readBytes("bb", 0, -1),
    readBytes("bb", 250, 7),
    readBytes("bb", 256, 0),
    readBytes(null, 0, 1),
    readBytes("bb", 250, 6),
    { get: "r", field: "fBuffer", canon: "bytes" },
    // The rest, then a count of 0 at the end (0, not -1), then -1.
    readBytes("bb", 0, 256),
    readBytes("bb", 0, 0),
    readBytes("bb", 0, 1),
    avail(),
    close(),
    readBytes("bb", 0, 1),
    readBytes(null, 0, 1),
  ],
});

console.log(JSON.stringify(scenarios, null, 1));
