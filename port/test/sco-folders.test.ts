/**
 * D9 (docs/design/page-host.md): SCOs of more than one file. The port's SCO folders page (web/sco-folders.ts)
 * plans a picked folder's changes to the kept disk; the JVM (web/host/jvm.ts) reads the kept disk again on the
 * page's news and serves a picked file from the one folder holding the same file. The page in a browser, and
 * the SCO it serves, are checked in web/verify/sco-folder-e2e.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { reinitializeClasses } from "../src/java/classes.ts";
import { diskKey, SCO_FOLDERS, type DiskChange, type DiskRecord, type DiskStore } from "../web/host/disk-store.ts";
import { createJvm } from "../web/host/jvm.ts";
import { foldersOn, planFolder } from "../web/sco-folders.ts";

const bytes = (s: string): Uint8Array => new TextEncoder().encode(s);
const show = (c: DiskChange): string => (c.kind === "file" ? `file ${c.path} ${new TextDecoder().decode(c.bytes)}` : `${c.kind} ${c.path}`);

test("a picked folder's plan: the SCO folders root and each folder first, shortest first, then each file", () => {
  const plan = planFolder([
    { rel: "My SCO/scripts/deep/x.js", bytes: bytes("x") },
    { rel: "My SCO/index.htm", bytes: bytes("i") },
    { rel: "My SCO/scripts/sco.js", bytes: bytes("s") },
  ]);
  assert.deepEqual(plan.map(show), [
    "dir C:\\SCOs",
    "dir C:\\SCOs\\My SCO",
    "dir C:\\SCOs\\My SCO\\scripts",
    "dir C:\\SCOs\\My SCO\\scripts\\deep",
    "file C:\\SCOs\\My SCO\\scripts\\deep\\x.js x",
    "file C:\\SCOs\\My SCO\\index.htm i",
    "file C:\\SCOs\\My SCO\\scripts\\sco.js s",
  ]);
});

test("a picked folder is refused whole when a path cannot be a Windows path, or when nothing or a lone file is given", () => {
  assert.throws(() => planFolder([]), /no files were picked/);
  assert.throws(() => planFolder([{ rel: "index.htm", bytes: bytes("") }]), /index\.htm is not in a folder/);
  for (const bad of ["A/b:c.htm", "A/b?.htm", "A/b*.htm", 'A/b".htm', "A/b<.htm", "A/b>.htm", "A/b|.htm", "A/b\\c.htm", "A//b.htm", "A/./b.htm", "A/../b.htm", "A/b.", "A/b ", "A/b\u0001.htm"]) {
    assert.throws(() => planFolder([{ rel: "A/ok.htm", bytes: bytes("") }, { rel: bad, bytes: bytes("") }]), /cannot be a Windows path/, bad);
  }
});

test("the folders on the disk: each folder under SCO_FOLDERS once, whatever its case, with its file count", () => {
  const rec = (path: string, kind: "dir" | "file"): DiskRecord => (kind === "dir" ? { key: diskKey(path), path, kind } : { key: diskKey(path), path, kind, bytes: bytes("") });
  assert.deepEqual(
    foldersOn([
      rec("C:\\SCOs", "dir"),
      rec("C:\\SCOs\\beta", "dir"),
      rec("C:\\SCOs\\beta\\a.htm", "file"),
      rec("C:\\SCOS\\BETA\\b.htm", "file"),
      rec("C:\\SCOs\\Alpha\\sub\\c.js", "file"),
      rec("C:\\fakepath\\d.htm", "file"),
    ]),
    [
      { name: "Alpha", files: 1 },
      { name: "beta", files: 2 },
    ],
  );
  assert.deepEqual(foldersOn([]), []);
});

/** A store holding records, which the test can add to as the folders page does. */
function sharedStore(): DiskStore & { records: DiskRecord[] } {
  const records: DiskRecord[] = [];
  return { records, save: () => undefined, load: () => Promise.resolve([...records]), idle: () => Promise.resolve() };
}

test("news on the disk channel: the JVM reads the kept disk again, and a picked file is served from its folder", async () => {
  reinitializeClasses();
  const store = sharedStore();
  let news: (() => void) | null = null;
  const jvm = createJvm({ store, messageDialog: () => undefined, download: () => undefined, siteFile: () => Promise.resolve(null), diskNews: (on) => void (news = on) });
  const warn = console.warn;
  console.warn = () => undefined;
  try {
    await jvm.restored;
  } finally {
    console.warn = warn;
  }
  jvm.placeFile("C:\\fakepath\\index.htm", bytes("<html>sco</html>"));
  assert.equal(jvm.servedPathOf("C:\\fakepath\\index.htm"), "C:\\fakepath\\index.htm", "no folder yet: the picked file itself");
  assert.equal(jvm.servedPathOf("C:\\fakepath\\none.htm"), null);

  // The folders page keeps a folder, then says so.
  for (const c of planFolder([
    { rel: "Course/index.htm", bytes: bytes("<html>sco</html>") },
    { rel: "Course/sco.js", bytes: bytes("js") },
    { rel: "Other/index.htm", bytes: bytes("<html>another</html>") },
  ])) {
    if (c.kind !== "delete") store.records.push(c.kind === "dir" ? { key: diskKey(c.path), path: c.path, kind: "dir" } : { key: diskKey(c.path), path: c.path, kind: "file", bytes: c.bytes });
  }
  assert.equal(jvm.readFile(`${SCO_FOLDERS}\\Course\\sco.js`), null, "not before the news");
  assert.ok(news !== null);
  (news as () => void)();
  await jvm.refresh();
  assert.equal(new TextDecoder().decode(jvm.readFile(`${SCO_FOLDERS}\\Course\\sco.js`)!), "js");
  assert.equal(jvm.servedPathOf("C:\\fakepath\\index.htm"), `${SCO_FOLDERS}\\Course\\index.htm`, "same name and bytes: from its folder");
  assert.equal(jvm.servedPathOf("C:\\FAKEPATH\\INDEX.HTM"), `${SCO_FOLDERS}\\Course\\index.htm`, "names match in any case");

  // A file of that name with other bytes is not the picked one.
  jvm.placeFile("C:\\fakepath\\index.htm", bytes("<html>changed</html>"));
  assert.equal(jvm.servedPathOf("C:\\fakepath\\index.htm"), "C:\\fakepath\\index.htm");

  // Two folders holding the same file: which one the tester meant cannot be told, so the picked file itself.
  jvm.placeFile("C:\\fakepath\\index.htm", bytes("<html>sco</html>"));
  store.records.push({ key: diskKey(`${SCO_FOLDERS}\\Copy\\index.htm`), path: `${SCO_FOLDERS}\\Copy\\index.htm`, kind: "file", bytes: bytes("<html>sco</html>") });
  await jvm.refresh();
  assert.equal(jvm.servedPathOf("C:\\fakepath\\index.htm"), "C:\\fakepath\\index.htm");
});

test("news after news: reading the kept disk again warns nothing and keeps each file once", async () => {
  reinitializeClasses();
  const store = sharedStore();
  for (const c of planFolder([{ rel: "Course/index.htm", bytes: bytes("i") }, { rel: "Course/a/b.js", bytes: bytes("b") }])) {
    if (c.kind !== "delete") store.records.push(c.kind === "dir" ? { key: diskKey(c.path), path: c.path, kind: "dir" } : { key: diskKey(c.path), path: c.path, kind: "file", bytes: c.bytes });
  }
  const warned: string[] = [];
  const warn = console.warn;
  console.warn = (...a: unknown[]) => void warned.push(a.join(" "));
  try {
    const jvm = createJvm({ store, messageDialog: () => undefined, download: () => undefined, siteFile: () => Promise.resolve(new Uint8Array(0)), diskNews: () => undefined });
    await jvm.restored;
    await jvm.refresh();
    await jvm.refresh();
    assert.deepEqual(warned, []);
    assert.equal(new TextDecoder().decode(jvm.readFile(`${SCO_FOLDERS}\\Course\\a\\b.js`)!), "b");
  } finally {
    console.warn = warn;
  }
});

test("with no store, a refresh reads nothing; with no browser, no channel is listened to", async () => {
  reinitializeClasses();
  const jvm = createJvm({ store: null, messageDialog: () => undefined, download: () => undefined, siteFile: () => Promise.resolve(null) });
  const warn = console.warn;
  console.warn = () => undefined;
  try {
    await jvm.refresh();
  } finally {
    console.warn = warn;
  }
  assert.equal(jvm.readFile(`${SCO_FOLDERS}\\x.htm`), null);
});
