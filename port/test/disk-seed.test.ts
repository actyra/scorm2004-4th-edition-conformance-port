/**
 * D8 (docs/design/page-host.md): the page host's disk starts with the suite's own files the ported applets read
 * from its home, as the installer left them (web/host/jvm.ts SEEDED). The files are read here from the
 * installer's own folders (legacy/extracted), where the browser fetches them from the built site.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { reinitializeClasses } from "../src/java/classes.ts";
import { fileSystem } from "../src/java/io.ts";
import { LogFileGenerator } from "../src/org/adl/logging/LogFileGenerator.ts";
import type { DiskChange, DiskStore } from "../web/host/disk-store.ts";
import { createJvm, SEEDED, seededPath, SUITE_HOME } from "../web/host/jvm.ts";

const INSTALLED = new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/", import.meta.url);
const installed = (sitePath: string): Uint8Array => new Uint8Array(readFileSync(new URL(sitePath, INSTALLED)));

/** A store with nothing kept, recording what it is asked to save. */
function emptyStore(): DiskStore & { changes: DiskChange[] } {
  const changes: DiskChange[] = [];
  return { changes, save: (c) => void changes.push(c), load: () => Promise.resolve([]), idle: () => Promise.resolve() };
}

function quietly<T>(run: () => Promise<T>): Promise<{ value: T; warned: string[] }> {
  const warned: string[] = [];
  const warn = console.warn;
  console.warn = (m: string) => void warned.push(m);
  return run().then(
    (value) => {
      console.warn = warn;
      return { value, warned };
    },
    (e: unknown) => {
      console.warn = warn;
      throw e;
    },
  );
}

test("the seeded files are every file of the installer's TestSuite\\images and TestSuite\\xsl, and nothing else", () => {
  const listed = ["images", "xsl"].flatMap((d) => readdirSync(new URL(`TestSuite/${d}/`, INSTALLED)).map((n) => `TestSuite/${d}/${n}`));
  assert.deepEqual([...SEEDED].sort(), listed.sort());
  assert.equal(seededPath("TestSuite/xsl/LogMessageTranslaterSummary.xsl"), `${SUITE_HOME}\\TestSuite\\xsl\\LogMessageTranslaterSummary.xsl`);
});

test("the disk is seeded with the installer's bytes, quietly: nothing kept in the store, and what the JVM wrote first wins", async () => {
  reinitializeClasses();
  const store = emptyStore();
  const first = seededPath("TestSuite/xsl/LogMessageTranslaterSummary.xsl");
  const jvm = createJvm({ store, messageDialog: () => undefined, download: () => undefined, siteFile: (p) => Promise.resolve(installed(p)) });
  jvm.placeFile(first, new TextEncoder().encode("written first"));
  store.changes.length = 0;
  await jvm.restored;
  for (const p of SEEDED) {
    if (seededPath(p) === first) continue;
    assert.deepEqual(jvm.readFile(seededPath(p)), installed(p), p);
  }
  assert.equal(new TextDecoder().decode(jvm.readFile(first)!), "written first");
  assert.deepEqual(store.changes, []);
});

test("a seeded file the site does not give is reported and left out; the others are seeded", async () => {
  reinitializeClasses();
  const missing = "TestSuite/images/smallstop.gif";
  const broken = "TestSuite/images/smallinfo.gif";
  const jvm = createJvm({
    store: null,
    messageDialog: () => undefined,
    download: () => undefined,
    siteFile: (p) => (p === missing ? Promise.resolve(null) : p === broken ? Promise.reject(new Error("offline")) : Promise.resolve(installed(p))),
  });
  const { warned } = await quietly(() => jvm.restored);
  assert.deepEqual(warned.sort(), [`page host: ${broken} not seeded: Error: offline`, `page host: ${missing} not seeded: the site did not give it`]);
  assert.equal(jvm.readFile(seededPath(missing)), null);
  assert.equal(jvm.readFile(seededPath(broken)), null);
  assert.deepEqual(jvm.readFile(seededPath("TestSuite/images/smallcheck.gif")), installed("TestSuite/images/smallcheck.gif"));
});

test("ADL's LogFileGenerator, on the seeded disk, copies the suite's images and XSL into a new log folder's util folder", async () => {
  reinitializeClasses();
  const jvm = createJvm({ store: null, messageDialog: () => undefined, download: () => undefined, siteFile: (p) => Promise.resolve(installed(p)) });
  await jvm.restored;
  const lfg = LogFileGenerator.new$S(SUITE_HOME);
  // As SCORTETester.initializeSCOTester calls it: the log type "SCO" and the SCO's file name without its
  // folder or extension.
  const name = lfg.getLogName("SCO", "sco", true)!;
  const folder = lfg.getTestLogFolder()!;
  assert.ok(name.startsWith(folder), `${name} is in ${folder}`);
  const util = fileSystem("test").list(folder + "util");
  assert.deepEqual([...(util ?? [])].sort(), SEEDED.map((p) => p.slice(p.lastIndexOf("/") + 1)).sort());
  for (const p of SEEDED) assert.deepEqual(jvm.readFile(folder + "util\\" + p.slice(p.lastIndexOf("/") + 1)), installed(p), p);
});

test("without the seeded files, LogFileGenerator makes the log folder with no util folder, as on a damaged install", async () => {
  reinitializeClasses();
  const jvm = createJvm({ store: null, messageDialog: () => undefined, download: () => undefined, siteFile: () => Promise.resolve(null) });
  await quietly(() => jvm.restored);
  const lfg = LogFileGenerator.new$S(SUITE_HOME);
  lfg.getLogName("SCO", "sco", true);
  const folder = lfg.getTestLogFolder()!;
  assert.equal(fileSystem("test").attributes(folder.replace(/\\$/, "")), "directory");
  assert.equal(fileSystem("test").attributes(folder + "util"), null);
});
