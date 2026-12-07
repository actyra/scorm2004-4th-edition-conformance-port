// Java 8: the canonical path of a top-level folder has parent "C:\" when its prefix length is kept, "C:" when it
// is not (scripts/plants-host-files.mjs, the equivalent "getCanonicalFile: prefix length 0"). Do both exist? Reads
// only. On jre1.8.0_491 (2026-12-07) it printed
//   C: exists true isDirectory true
//   C:\ exists true
//   canonical C:\Windows parent C:\
//
//   jjs oracle/probes/drive-root-probe.js
var F = Java.type("java.io.File");
print("C: exists " + new F("C:").exists() + " isDirectory " + new F("C:").isDirectory());
print("C:\\ exists " + new F("C:\\").exists());
var c = new F("C:\\Windows").getCanonicalFile();
print("canonical " + c.getPath() + " parent " + c.getParent());
