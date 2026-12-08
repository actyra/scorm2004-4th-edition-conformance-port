/**
 * D8 (docs/design/page-host.md): the page host's disk kept between windows. The JVM's disk writes each change
 * through to a store and restores the store's records into a new JVM (web/host/jvm.ts HostDisk); the store here
 * is a stand-in that records what it is given, so the rules are checked without IndexedDB. The IndexedDB store
 * itself, and the worker reading it, are checked in a browser (web/verify/disk-store-e2e.ts).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { reinitializeClasses } from "../src/java/classes.ts";
import { fileSystem } from "../src/java/io.ts";
import { DISK_DB, DISK_DB_VERSION, DISK_STORE, diskKey, recordOf, type DiskChange, type DiskRecord, type DiskStore } from "../web/host/disk-store.ts";
import { createJvm } from "../web/host/jvm.ts";

const bytes = (s: string): Uint8Array => new TextEncoder().encode(s);
const text = (b: Uint8Array | null): string | null => (b === null ? null : new TextDecoder().decode(b));

/** A store that records the changes it is given and loads what it is told to, when it is told to. */
function fakeStore(records: DiskRecord[] = []): DiskStore & { changes: DiskChange[]; release(): void; fail(e: Error): void } {
  const changes: DiskChange[] = [];
  let release!: () => void;
  let fail!: (e: Error) => void;
  const loaded = new Promise<DiskRecord[]>((resolve, reject) => {
    release = () => resolve(records);
    fail = reject;
  });
  return {
    changes,
    release,
    fail,
    save: (c) => void changes.push(c),
    load: () => loaded,
    idle: () => Promise.resolve(),
  };
}

function jvmWith(store: DiskStore | null): { jvm: ReturnType<typeof createJvm>; downloaded: string[] } {
  reinitializeClasses();
  const downloaded: string[] = [];
  const jvm = createJvm({ store, messageDialog: () => undefined, download: (p) => void downloaded.push(p) });
  return { jvm, downloaded };
}

const fileRec = (path: string, s: string): DiskRecord => ({ key: diskKey(path), path, kind: "file", bytes: bytes(s) });
const dirRec = (path: string): DiskRecord => ({ key: diskKey(path), path, kind: "dir" });

test("a change's record: the key is the path in capitals; a delete leaves none", () => {
  assert.deepEqual(recordOf({ kind: "dir", path: "C:\\Courses" }), { key: "C:\\COURSES", path: "C:\\Courses", kind: "dir" });
  assert.deepEqual(recordOf({ kind: "file", path: "C:\\a\\B.htm", bytes: bytes("x") }), { key: "C:\\A\\B.HTM", path: "C:\\a\\B.htm", kind: "file", bytes: bytes("x") });
  assert.equal(recordOf({ kind: "delete", path: "C:\\a\\B.htm" }), null);
});

test("every change is written through: folders made, a file closed after writing, a delete, in order, as spelled on disk", async () => {
  const store = fakeStore();
  const { jvm } = jvmWith(store);
  store.release();
  await jvm.restored;
  jvm.placeFile("C:\\Courses\\One\\index.htm", bytes("one"));
  jvm.placeFile("c:\\COURSES\\ONE\\INDEX.HTM", bytes("two")); // the same file, named in other capitals
  const fs = fileSystem("test");
  assert.equal(fs.createNew("C:\\Courses\\empty.txt"), "created");
  const h = fs.openForAppend("C:\\Courses\\One\\index.htm");
  assert.ok("handle" in h);
  fs.write(h.handle, bytes("+"));
  fs.close(h.handle);
  assert.equal(fs.deleteFile("C:\\Courses\\empty.txt"), true);
  assert.equal(fs.deleteFile("C:\\Courses\\none.txt"), false, "nothing to delete: nothing saved");
  assert.equal(fs.createDirectory("C:\\Courses"), false, "a folder already there: nothing saved");
  assert.deepEqual(
    store.changes.map((c) => (c.kind === "file" ? `${c.kind} ${c.path} ${text(c.bytes)}` : `${c.kind} ${c.path}`)),
    [
      "dir C:\\Courses",
      "dir C:\\Courses\\One",
      "file C:\\Courses\\One\\index.htm one",
      "file C:\\Courses\\One\\index.htm two",
      "file C:\\Courses\\empty.txt ",
      "file C:\\Courses\\One\\index.htm two+",
      "delete C:\\Courses\\empty.txt",
    ],
  );
});

test("a file closed in the downloads folder is downloaded and not kept", async () => {
  const store = fakeStore();
  const { jvm, downloaded } = jvmWith(store);
  store.release();
  await jvm.restored;
  jvm.placeFile("C:\\Downloads\\TestLog_1_2_345.htm", bytes("log"));
  assert.deepEqual(downloaded, ["C:\\Downloads\\TestLog_1_2_345.htm"]);
  assert.deepEqual(store.changes, []);
});

test("restore puts the kept files back quietly: folders keep their spelling, nothing is saved again or downloaded", async () => {
  const store = fakeStore([
    fileRec("C:\\Courses\\One\\index.htm", "kept"),
    fileRec("C:\\Downloads\\old.htm", "handed over before"),
    dirRec("C:\\Courses\\One"),
    dirRec("C:\\Courses"),
    dirRec("C:\\Empty"),
    fileRec("\\\\server\\share\\x.htm", "a path the disk does not model"),
  ]);
  const { jvm, downloaded } = jvmWith(store);
  const warned: string[] = [];
  const warn = console.warn;
  console.warn = (m: string) => void warned.push(m);
  try {
    store.release();
    await jvm.restored;
  } finally {
    console.warn = warn;
  }
  assert.equal(text(jvm.readFile("C:\\Courses\\One\\index.htm")), "kept");
  assert.equal(jvm.readFile("C:\\Downloads\\old.htm"), null, "a downloads record is left out");
  assert.equal(fileSystem("test").attributes("C:\\Empty"), "directory");
  assert.equal(fileSystem("test").canonicalize("C:\\COURSES\\ONE"), "C:\\Courses\\One");
  assert.deepEqual(downloaded, []);
  assert.deepEqual(store.changes, []);
  assert.equal(warned.length, 1);
  assert.match(warned[0], /file \\\\server\\share\\x\.htm not restored/);
  // After restore, the JVM's own changes are saved again.
  jvm.placeFile("C:\\Courses\\One\\index.htm", bytes("new"));
  assert.equal(store.changes.length, 1);
});

test("what the JVM writes before the kept disk is read wins over the kept copy", async () => {
  const store = fakeStore([fileRec("C:\\fakepath\\sco.htm", "old pick"), fileRec("C:\\fakepath\\other.htm", "kept")]);
  const { jvm } = jvmWith(store);
  jvm.placeFile("C:\\FAKEPATH\\SCO.HTM", bytes("new pick"));
  const fs = fileSystem("test");
  const open = fs.openForWrite("C:\\fakepath\\open.htm"); // opened, not yet closed, when restore runs
  assert.ok("handle" in open);
  store.changes.length = 0;
  store.release();
  await jvm.restored;
  assert.equal(text(jvm.readFile("C:\\fakepath\\sco.htm")), "new pick");
  assert.equal(text(jvm.readFile("C:\\fakepath\\other.htm")), "kept");
  fs.write(open.handle, bytes("mine"));
  fs.close(open.handle);
  assert.equal(text(jvm.readFile("C:\\fakepath\\open.htm")), "mine");
  // The folder was made as "FAKEPATH" by the first write, so the file is spelled in it as on disk.
  assert.deepEqual(store.changes.map((c) => c.path), ["C:\\FAKEPATH\\open.htm"]);
});

test("a kept disk that cannot be read leaves the JVM's disk as it is; with no store, nothing is kept", async () => {
  const store = fakeStore();
  const { jvm } = jvmWith(store);
  const warned: string[] = [];
  const warn = console.warn;
  console.warn = (m: string) => void warned.push(m);
  try {
    store.fail(new Error("blocked"));
    await jvm.restored;
  } finally {
    console.warn = warn;
  }
  assert.deepEqual(warned, ["page host: the kept disk was not read: Error: blocked"]);
  await jvm.saved();
  const none = jvmWith(null).jvm;
  await none.restored;
  await none.saved();
  none.placeFile("C:\\fakepath\\x.htm", bytes("x"));
  assert.equal(text(none.readFile("C:\\fakepath\\x.htm")), "x");
});

test("the worker's copy of the kept disk's schema and of diskPathOf matches web/host's", () => {
  const sw = readFileSync(new URL("../web/sw.ts", import.meta.url), "utf8");
  assert.ok(sw.includes(`const DISK_DB = ${JSON.stringify(DISK_DB)};`));
  assert.ok(sw.includes(`const DISK_DB_VERSION = ${DISK_DB_VERSION};`));
  assert.ok(sw.includes(`const DISK_STORE = ${JSON.stringify(DISK_STORE)};`));
  assert.ok(sw.includes(`createObjectStore(DISK_STORE, { keyPath: "key" })`));
  assert.ok(sw.includes(`.get(path.toUpperCase())`), "the worker's key is diskKey's");
  assert.equal(diskKey("c:\\a\\b"), "c:\\a\\b".toUpperCase());
  const store = readFileSync(new URL("../web/host/disk-store.ts", import.meta.url), "utf8");
  assert.ok(store.includes(`createObjectStore(DISK_STORE, { keyPath: "key" })`));
  const jvm = readFileSync(new URL("../web/host/jvm.ts", import.meta.url), "utf8");
  // The function's text from its head to its last return, each line's // comment dropped, spaces collapsed.
  const body = (src: string): string => {
    const at = src.indexOf("function diskPathOf(sitePath: string): string | null {");
    assert.ok(at >= 0, "diskPathOf not found");
    const last = "return `${m[1].toUpperCase()}:\\\\${names.join(\"\\\\\")}`;";
    const end = src.indexOf(last, at);
    assert.ok(end >= 0, "diskPathOf's last return not found");
    return src
      .slice(at, end + last.length)
      .split("\n")
      .map((l) => l.replace(/\s\/\/ .*$/, ""))
      .join(" ")
      .replace(/\s+/g, " ");
  };
  assert.equal(body(sw), body(jvm));
});
