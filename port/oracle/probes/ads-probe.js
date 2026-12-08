// Java 8 on Windows (NTFS): a ":" in the last name of a path opens an alternate data stream, not a bad name.
// Writing "<tmp>\w:x.txt" makes a file "w" with a stream "x.txt", and reading the path back gives the stream.
// test/lib/memory-fs.ts refuses such an open rather than model streams (no ADL path opens one), and #33's first
// version of it, which answered every ":" past the drive with Windows' syntax error, was wrong for this shape.
// Writes only in a fresh temporary folder, deleted after. On jre1.8.0_491 (2026-12-07) it printed
//   write w:x.txt: written
//   read w:x.txt: x
//   folder lists: [w]
//   w is a file of 0 bytes
//
//   jjs oracle/probes/ads-probe.js
var F = Java.type("java.io.File");
var FOS = Java.type("java.io.FileOutputStream")["(java.io.File)"];
var FIS = Java.type("java.io.FileInputStream")["(java.io.File)"];
var Files = Java.type("java.nio.file.Files");
var tmp = String(Files.createTempDirectory("port-ads").toFile().getCanonicalPath());
var w = new FOS(new F(tmp + "\\w:x.txt"));
w.write(120);
w.close();
print("write w:x.txt: written");
var r = new FIS(new F(tmp + "\\w:x.txt"));
var text = "";
var b;
while ((b = r.read()) >= 0) text += String.fromCharCode(b);
r.close();
print("read w:x.txt: " + text);
print("folder lists: " + java.util.Arrays.toString(new F(tmp).list()));
var base = new F(tmp + "\\w");
print("w is a " + (base.isFile() ? "file" : base.isDirectory() ? "folder" : "missing name") + " of " + base.length() + " bytes");
Files.walk(java.nio.file.Paths.get(tmp)).sorted(java.util.Comparator.reverseOrder()).forEach(function (q) { Files.delete(q); });
