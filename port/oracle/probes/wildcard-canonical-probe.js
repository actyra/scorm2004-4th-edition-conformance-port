// Java 8 on Windows: getCanonicalPath of a path holding "?" or "*" throws IOException, and its message is not
// repeatable: in the jdk case fsOps, canonical of "${T}\d*e\f" recorded "The filename, directory name, or volume
// label syntax is incorrect" in one run and "Invalid argument" in the next (2026-12-07), so oracle/jdk-cases.ts
// has no canonical op for those two characters. This probe asked whether the operation before it decides the
// message (the thread's last Windows error, left over): it asks canonical of "<tmp>\a?b" after four different
// operations. On jre1.8.0_491 (2026-12-07), two runs, it printed the same five lines each time:
//   after a write that succeeded: java.io.IOException: Invalid argument
//   after opening a missing file: java.io.IOException: Invalid argument
//   after opening a file in a missing folder: java.io.IOException: Invalid argument
//   after mkdir of a colon in a middle name: java.io.IOException: Invalid argument
//   asked again at once: java.io.IOException: Invalid argument
// So the operation before does not decide it, and what does is not known. Only the class is relied on:
// test/lib/memory-fs.ts throws IOException "Invalid argument" for such a path, and File.mkdirs, the one ADL
// route there, discards the exception. Writes only in a fresh temporary folder, deleted after.
//
//   jjs oracle/probes/wildcard-canonical-probe.js
var F = Java.type("java.io.File");
var FOS = Java.type("java.io.FileOutputStream")["(java.io.File)"];
var FIS = Java.type("java.io.FileInputStream")["(java.io.File)"];
var Files = Java.type("java.nio.file.Files");
var tmp = String(Files.createTempDirectory("port-wild").toFile().getCanonicalPath());
function canon(label) {
  try {
    print(label + ": returned " + new F(tmp + "\\a?b").getCanonicalPath());
  } catch (e) {
    print(label + ": " + e);
  }
}
function quietly(f) {
  try { f(); } catch (e) { /* the failure is the point: it sets the thread's last error */ }
}
quietly(function () { new FOS(new F(tmp + "\\ok.txt")).close(); });
canon("after a write that succeeded");
quietly(function () { new FIS(new F(tmp + "\\missing.txt")); });
canon("after opening a missing file");
quietly(function () { new FIS(new F(tmp + "\\nodir\\x.txt")); });
canon("after opening a file in a missing folder");
quietly(function () { new F(tmp + "\\d:e\\f").mkdir(); });
canon("after mkdir of a colon in a middle name");
canon("asked again at once");
Files.walk(java.nio.file.Paths.get(tmp)).sorted(java.util.Comparator.reverseOrder()).forEach(function (q) { Files.delete(q); });
