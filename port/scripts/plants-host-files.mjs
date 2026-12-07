// Puts the plants for the host file system (src/java/io.ts: File's resolution, parents, invalid paths, exists,
// isDirectory, mkdir, mkdirs, list, listFiles, FileInputStream, FileOutputStream's offset and empty write; and
// test/lib/memory-fs.ts, the host double the fsOps case holds to NTFS) into oracle/plants/jdk-shim.json (run
// against test/jdk-shim.test.ts), replacing any plant of the same name. The two FileOutputStream "Stream
// Closed" plants from PR #29 get anchors that tell the write's check from FileInputStream's read.
// Run from port/:
//   node scripts/plants-host-files.mjs
//
// Not planted: resolve's `if (pn === 0) return child;`. Only listFiles of the empty path reaches it, and that
// lists the oracle's own working folder, which is not a reproducible record; no ADL path lists the empty path.
import { readFileSync, writeFileSync } from "node:fs";
const io = (name, from, to) => ({ name, file: "src/java/io.ts", from, to });
const mem = (name, from, to) => ({ name, file: "test/lib/memory-fs.ts", from, to });
const R = String.raw;
const plants = [
  io("shim FileOutputStream: write after close message", R`the handle.
    if (this.closed) throwJava("IOException", "Stream Closed");`, R`the handle.
    if (this.closed) throwJava("IOException", "Stream closed");`),
  io("shim FileOutputStream: write after close allowed", R`the handle.
    if (this.closed) throwJava("IOException", "Stream Closed");`, R`the handle.
    if (false) throwJava("IOException", "Stream Closed");`),
  io("shim FileOutputStream: a 0-byte write after close throws", R`    if (len === 0) return;
`, ""),
  io("shim FileOutputStream: the offset ignored", R`this.fs.write(this.handle, b.slice(off, off + len));`, R`this.fs.write(this.handle, b.slice(0, len));`),
  io("shim File(File, String): an empty parent is not the root", R`JavaFile.resolve(parent.path === "" ? "\\" : parent.path, c)`, R`JavaFile.resolve(parent.path, c)`),
  io("shim File(File, String): a null parent resolved against the root", R`const path = parent === null ? c :`, R`const path = parent === null ? "\\" + c :`),
  io("shim File(File, String): a null child allowed", R`    if (child === null) throwJava("NullPointerException");
`, ""),
  io("shim File.resolve: a child's double slash loses one", R`childStart = child[1] === "\\" ? 2 : 1;`, R`childStart = 1;`),
  io("shim File.resolve: a slashes-only child keeps the parent's trailing slash", R`if (cn === childStart) return parent[pn - 1] === "\\" ? parent.substring(0, pn - 1) : parent;`, R`if (cn === childStart) return parent;`),
  io("shim File.resolve: a parent's trailing slash doubled", R`    if (parent[pn - 1] === "\\") parentEnd--;
`, ""),
  io("shim File.resolve: a trailing slash trimmed (a later JDK)", R`    return parent.substring(0, parentEnd) + sep + child.substring(childStart);`, R`    const j = parent.substring(0, parentEnd) + sep + child.substring(childStart);
    return j.length > 1 && j.endsWith("\\") && j[j.length - 2] !== ":" ? j.slice(0, -1) : j;`),
  io("shim File.resolve: a drive alone kept relative (a later JDK)", R`const sep = child[childStart] === "\\" ? "" : "\\";`, R`const sep = child[childStart] === "\\" || (pn === 2 && parent[1] === ":") ? "" : "\\";`),
  io("shim File.resolve: an empty child adds a slash", R`if (cn === 0) return parent;`, R`if (cn === 0) return parent + "\\";`),
  io("shim File.isInvalid: a NUL is valid", R`return this.path.indexOf("\u0000") >= 0;`, R`return false;`),
  io("shim File.isInvalid: the path parser's checks (enableADS false)", R`return this.path.indexOf("\u0000") >= 0;`, R`return this.path.indexOf("\u0000") >= 0 || /[?*<>|"]/.test(this.path);`),
  io("shim File.exists: an invalid path asked of the host", R`    if (this.isInvalid()) return false;
    return fileSystem("File.exists")`, R`    return fileSystem("File.exists")`),
  io("shim File.exists: a folder only", R`attributes(this.path) !== null;`, R`attributes(this.path) === "directory";`),
  io("shim File.isDirectory: an invalid path asked of the host", R`    if (this.isInvalid()) return false;
    return fileSystem("File.isDirectory")`, R`    return fileSystem("File.isDirectory")`),
  io("shim File.isDirectory: any entry", R`return fileSystem("File.isDirectory").attributes(this.path) === "directory";`, R`return fileSystem("File.isDirectory").attributes(this.path) !== null;`),
  io("shim File.mkdir: an invalid path asked of the host", R`    if (this.isInvalid()) return false;
    return fileSystem("File.mkdir")`, R`    return fileSystem("File.mkdir")`),
  io("shim File.mkdirs: an existing path is true", R`    if (this.exists()) return false;
    if (this.mkdir()) return true;`, R`    if (this.exists()) return true;
    if (this.mkdir()) return true;`),
  io("shim File.mkdirs: an IOException gives true", R`      caught($e, "IOException");
      return false;`, R`      caught($e, "IOException");
      return true;`),
  io("shim File.mkdirs: the parent not made first", R`(parent.mkdirs() || parent.exists())`, R`parent.exists()`),
  io("shim File.mkdirs: the folder itself not made", R`(parent.mkdirs() || parent.exists()) && canonFile.mkdir();`, R`(parent.mkdirs() || parent.exists());`),
  io("shim File.mkdirs: no mkdir before the canonical path", R`    if (this.mkdir()) return true;
    let canonFile: JavaFile;`, R`    let canonFile: JavaFile;`),
  io("shim File.mkdirs: this file's parent, not the canonical file's", R`    const parent = canonFile.getParentFile();`, R`    const parent = this.getParentFile();`),
  io("shim File.getCanonicalFile: prefix length 0", R`    return JavaFile.ofNormalized(canonPath, JavaFile.prefixLengthOf(canonPath));`, R`    return JavaFile.ofNormalized(canonPath, 0);`),
  io("shim File.getParentFile: the parent's own prefix length", R`    return JavaFile.ofNormalized(p, this.prefixLength);`, R`    return new JavaFile(p);`),
  io("shim File.getCanonicalPath: an invalid path asked of the host",R`    if (this.isInvalid()) throwJava("IOException", "Invalid file path");
`, ""),
  io("shim File.getParent: the prefix never a parent", R`      if (this.prefixLength > 0 && this.path.length > this.prefixLength) return this.path.substring(0, this.prefixLength);
`, ""),
  io("shim File.getParent: the slash kept", R`    return this.path.substring(0, index);
  }`, R`    return this.path.substring(0, index + 1);
  }`),
  io("shim File.list: an invalid path asked of the host", R`    if (this.isInvalid()) return null;
    return fileSystem("File.list")`, R`    return fileSystem("File.list")`),
  io("shim File.listFiles: bare names", R`return ss.map((name) => JavaFile.ofNormalized(JavaFile.resolve(this.path, name), this.prefixLength));`, R`return ss.map((name) => new JavaFile(name));`),
  io("shim FileInputStream: opened for writing", R`(host, path) => host.openForRead(path)`, R`(host, path) => host.openForWrite(path)`),
  io("shim FileInputStream: an empty array read after close throws", R`    if (b.length === 0) return 0;
`, ""),
  io("shim FileInputStream: a read after close allowed", R`    if (b.length === 0) return 0;
    if (this.closed) throwJava("IOException", "Stream Closed");`, R`    if (b.length === 0) return 0;`),
  io("shim FileInputStream: closed message", R`    if (b.length === 0) return 0;
    if (this.closed) throwJava("IOException", "Stream Closed");`, R`    if (b.length === 0) return 0;
    if (this.closed) throwJava("IOException", "Stream closed");`),
  io("shim FileInputStream: the end is 0", R`if (got.length === 0) return -1;`, R`if (got.length === 0) return 0;`),
  io("shim FileInputStream: bytes placed at the end", R`    b.set(got, 0);`, R`    b.set(got, b.length - got.length);`),
  mem("memory fs: listing in code-unit order, not NTFS's", R`      return ux < uy ? -1 : ux > uy ? 1 : 0;`, R`      return x < y ? -1 : x > y ? 1 : 0;`),
  mem("memory fs: names matched with case", R`    return upcase(MemoryFileSystem.text(a));`, R`    return MemoryFileSystem.text(a);`),
  mem("memory fs: \"..\" kept as a name", R`      if (n === "..") names.pop();`, R`      if (n === "..") names.push(n);`),
  mem("memory fs: the empty path refused", R`    if (path === "") return null;
`, ""),
  mem("memory fs: a missing file read as a missing folder", R`    if (e === undefined) return { reason: "The system cannot find the file specified" };`, R`    if (e === undefined) return { reason: "The system cannot find the path specified" };`),
  mem("memory fs: existing names spelled as given", R`      out += "\\" + (e === undefined ? a.names[i] : e.name);`, R`      out += "\\" + a.names[i];`),
  mem("memory fs: a rewritten file takes the new spelling", R`name: e?.name ?? a.names[a.names.length - 1], abs: a, kind: "file"`, R`name: a.names[a.names.length - 1], abs: a, kind: "file"`),
  mem("memory fs: an existing file kept on opening for write",R`kind: "file", bytes: new Uint8Array(0) });`, R`kind: "file", bytes: e?.kind === "file" ? e.bytes : new Uint8Array(0) });`),
];
// Planted, run and missed, then found to change nothing a caller can see.
const EQUIV = {
  "shim File(File, String): a null child allowed": "Without the check, normalize(null) reads null.length, a JavaScript TypeError that runtime.asJava turns into java.lang.NullPointerException with no message, before anything else happens: the same exception the check throws. (Java's own fs.normalize(null) would also throw it.) Planted and run (jdk-oracle case fileChild, the 8 null children): missed.",
  "shim File.mkdirs: no mkdir before the canonical path": "When mkdir() would make the folder, its parent exists, and the canonical path names the same folder (the host resolves \".\", \"..\" and case for both), so the canonical route finds the parent (mkdirs false, exists true) and canonFile.mkdir() makes it: true either way, the same folder made. The two differ only on a host whose canonical path names another folder than the path itself (a stale entry in Java 8's canonicalization cache, a junction), which no record shows and test/lib/memory-fs.ts does not model. Planted and run (jdk-oracle case fsOps, 9 mkdirs): missed.",
  "shim File.getCanonicalFile: prefix length 0": "The prefix length reaches only getParentFile in mkdirs. Under a placeholder root (every canonical path the memory file system gives) it is 0 either way. Under a drive it changes the parent of a top-level folder from \"C:\\\" to \"C:\"; Java 8 says both exist (oracle/probes/drive-root-probe.js on jre1.8.0_491, 2026-12-07: File(\"C:\").exists() and isDirectory() true), so mkdirs goes on to the same canonFile.mkdir(). Planted and run (jdk-oracle case fsOps): missed.",
  "shim File.getParentFile: the parent's own prefix length": "A parent's path is its child's path cut at the last separator, never before the prefix, or the prefix itself, so it begins with the child's whole prefix and prefixLength gives the same value for both: Java passes the child's only to save the work. Planted and run (jdk-oracle cases fileParent, which reads each parent's parent, and fsOps): missed.",
};
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(plants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...plants.filter((x) => !(x.name in EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...plants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", plants.length - Object.keys(EQUIV).length, "equivalent", Object.keys(EQUIV).length);
