// Records what java.io.InputStreamReader(InputStream, String) does, on this Java 8 runtime, with each Java
// charset name Xerces's EncodingMap gives (XMLEntityManager.createReader passes no other: nothing in ADL's
// classes or the parser configurations sets allow-java-encodings). The port carries the result
// (src/java/Charsets.ts, generated from this record by scripts/gen-charsets.ts).
//
//   node --experimental-strip-types oracle/run-oracle.ts charsets - oracle/jdk-charsets.json
//
// The names are read from xercesImpl.jar's own EncodingMap.fIANA2JavaMap, sorted. For each name:
//  - the reader is made over the 256 byte values 0x00 to 0xFF and read to the end. A name the constructor
//    refuses is recorded with its exception;
//  - its Charset: the canonical name, the decoder's class, and its average and maximum chars per byte;
//  - "single": the name decodes byte by byte with no state, checked four ways: the 256 bytes give 256
//    chars; each byte alone gives one char, the same; the 256 bytes in reverse order give the same chars in
//    reverse order; and every byte followed by every byte (the 65,536 pairs in one stream) gives the two
//    chars of the table for each pair, which a decoder that reads a character from more than one byte
//    fails. The 256 chars are the table, four hex digits each. A name that fails a check is "other";
//  - "utf16": the decoder is Java 8's UnicodeDecoder (UTF_16's or UTF_16LE_BOM's), recorded with the byte
//    order it takes when the stream has no byte order mark (UTF-16 over FE FF and over FF FE decides it);
//  - any other decoder is recorded as "other", with its class, and not decoded here.
load(__DIR__ + "jjs/harness.js");
var args = arguments;
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JString = Java.type("java.lang.String");
var Charset = Java.type("java.nio.charset.Charset");
var ByteArrayInputStream = Java.type("java.io.ByteArrayInputStream");
var InputStreamReader = Java.type("java.io.InputStreamReader");
var ByteArray = Java.type("byte[]");
var CharArray = Java.type("char[]");
H.setLib(args[0]);
H.freshLoader();

var EncodingMap = H.cls("org.apache.xerces.util.EncodingMap");
var f = EncodingMap.getDeclaredField("fIANA2JavaMap");
f.setAccessible(true);
var seen = {};
var names = [];
for (var e = f.get(null).elements(); e.hasMoreElements();) {
  var n = String(e.nextElement());
  if (!seen[n]) {
    seen[n] = true;
    names.push(n);
  }
}
names.sort();

function bytesOf(list) {
  var b = new ByteArray(list.length);
  for (var i = 0; i < list.length; i++) b[i] = list[i] > 127 ? list[i] - 256 : list[i];
  return b;
}

/** Every char the reader gives for these bytes, as hex. */
function decode(name, list) {
  var r = new InputStreamReader(new ByteArrayInputStream(bytesOf(list)), name);
  var buf = new CharArray(1024);
  var out = [];
  for (;;) {
    var k = r.read(buf, 0, buf.length);
    if (k < 0) break;
    // Nashorn gives a char[] element as a number or as a one-char string, by how it was reached.
    for (var i = 0; i < k; i++) {
      var c = buf[i];
      out.push(("000" + (typeof c === "number" ? c : String(c).charCodeAt(0)).toString(16)).slice(-4));
    }
  }
  r.close();
  return out;
}

var ALL = [];
for (var i = 0; i < 256; i++) ALL.push(i);
var out = [];
names.forEach(function (name) {
  var rec = { name: name };
  try {
    new InputStreamReader(new ByteArrayInputStream(new ByteArray(0)), name);
  } catch (ex) {
    rec.thr = String(ex.getClass().getName()) + ": " + String(ex.getMessage());
    out.push(rec);
    return;
  }
  var cs = Charset.forName(name);
  var dec = cs.newDecoder();
  rec.canonical = String(cs.name());
  rec.decoder = String(dec.getClass().getName());
  rec.avgChars = dec.averageCharsPerByte();
  rec.maxChars = dec.maxCharsPerByte();
  if (rec.decoder === "sun.nio.cs.UTF_16$Decoder" || rec.decoder === "sun.nio.cs.UTF_16LE_BOM$Decoder") {
    var be = decode(name, [0x00, 0x41]).join(" ");
    if (be === "0041") rec.utf16 = "big";
    else if (be === "4100") rec.utf16 = "little";
    else throw new Error(name + ": no byte order mark gives " + be);
    out.push(rec);
    return;
  }
  var table = decode(name, ALL);
  if (table.length === 256) {
    var single = true;
    for (var b = 0; b < 256 && single; b++) {
      var one = decode(name, [b]);
      if (one.length !== 1 || one[0] !== table[b]) single = false;
    }
    var rev = decode(name, ALL.slice().reverse());
    if (rev.join("") !== table.slice().reverse().join("")) single = false;
    if (single) {
      var pairs = [], want = [];
      for (var p = 0; p < 256; p++) for (var q = 0; q < 256; q++) {
        pairs.push(p, q);
        want.push(table[p], table[q]);
      }
      if (decode(name, pairs).join("") !== want.join("")) single = false;
    }
    if (single) {
      rec.single = table.join("");
      out.push(rec);
      return;
    }
  }
  rec.other = true;
  out.push(rec);
});
Files.write(Paths.get(args[2]), new JString(JSON.stringify({ jvm: String(Java.type("java.lang.System").getProperty("java.version")), charsets: out }) + "\n").getBytes("UTF-8"));
print("jdk-charsets: " + out.length + " names");
