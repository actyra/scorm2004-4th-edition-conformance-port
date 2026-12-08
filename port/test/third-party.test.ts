/**
 * The third-party licenses and notices (NOTICE, section 3; scripts/third-party-notices.ts):
 *  - third-party/ holds the licenses byte for byte: Joda-Time's LICENSE.txt and NOTICE.txt as the jar in
 *    legacy/ ships them, and Xerces-J 2.1.0's LICENSE as git blob 70cb54a0 of the release's tag;
 *  - every translated Joda file, and every file under src/org/apache/, begins with its notice, and the rule
 *    finds a file that does not (shown on files written to a temporary folder);
 *  - NOTICE, README and the site carry the acknowledgments the licenses ask for.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readZipSync } from "../scripts/lib/zip.ts";
import { SUITE } from "../ledger/generate.ts";
import { JODA_NOTICE, REPO, XERCES_NOTICE, covered, missing, xercesLicense } from "../scripts/third-party-notices.ts";

const third = (p: string) => readFileSync(join(REPO, "third-party", p));
const jarEntry = (jar: string, name: string): Buffer => {
  for (const e of readZipSync(readFileSync(join(SUITE, "lib", jar)), (n) => n === name)) return Buffer.from(e.data);
  throw new Error(`${name} not in ${jar}`);
};
const gitBlob = (b: Buffer) => createHash("sha1").update(Buffer.concat([Buffer.from(`blob ${b.length}\0`), b])).digest("hex");

test("Joda-Time's license and notice are the jar's, byte for byte", () => {
  assert.ok(third("joda-time-1.1/LICENSE.txt").equals(jarEntry("joda-time-1.1.jar", "META-INF/LICENSE.txt")));
  assert.ok(third("joda-time-1.1/NOTICE.txt").equals(jarEntry("joda-time-1.1.jar", "META-INF/NOTICE.txt")));
  assert.match(third("joda-time-1.1/LICENSE.txt").toString("latin1"), /Apache License\s+Version 2\.0, January 2004/);
});

test("Xerces-J 2.1.0's license is the release's LICENSE, byte for byte", () => {
  const b = third("xerces-j-2.1.0/LICENSE");
  // https://github.com/apache/xerces2-j/blob/Xerces-J_2_1_0/LICENSE
  assert.equal(gitBlob(b), "70cb54a0d2d243f0896b5a75d4d454f71893eb62");
  assert.match(b.toString("latin1"), /^\/\*\n \* The Apache Software License, Version 1\.1\n/);
  assert.equal(xercesLicense(), b.toString("latin1"));
});

test("every covered file begins with its notice", () => {
  assert.deepEqual(missing(), []);
  const joda = covered().filter((c) => c.notice === JODA_NOTICE);
  assert.equal(joda.length, 64);
});

test("the rule finds a translated file without its notice", () => {
  const src = mkdtempSync(join(tmpdir(), "third-party-"));
  try {
    mkdirSync(join(src, "org", "joda", "time"), { recursive: true });
    mkdirSync(join(src, "org", "apache", "xerces", "impl"), { recursive: true });
    const body = "// @port java:org.example.A\nexport class A {}\n";
    writeFileSync(join(src, "org", "joda", "time", "Bare.ts"), body);
    writeFileSync(join(src, "org", "joda", "time", "Stamped.ts"), JODA_NOTICE + body);
    writeFileSync(join(src, "org", "joda", "time", "barrel.ts"), 'export * from "./Stamped.ts";\n'); // no @port: not a translation
    writeFileSync(join(src, "org", "apache", "xerces", "impl", "Bare.ts"), XERCES_NOTICE + body); // the license text is missing
    writeFileSync(join(src, "org", "apache", "xerces", "impl", "Stamped.ts"), xercesLicense() + XERCES_NOTICE + body);
    const found = missing(src).map((p) => p.replace(/^.*\/org\//, "org/"));
    // covered() lists the Joda files, then the Xerces files.
    assert.deepEqual(found, ["org/joda/time/Bare.ts", "org/apache/xerces/impl/Bare.ts"]);
  } finally {
    rmSync(src, { recursive: true, force: true });
  }
});

test("NOTICE and README carry the acknowledgments", () => {
  const notice = readFileSync(join(REPO, "NOTICE"), "utf8");
  const readme = readFileSync(join(REPO, "README.md"), "utf8");
  const jodaNotice = third("joda-time-1.1/NOTICE.txt").toString("latin1").split(/\r?\n/).slice(3).map((l) => l.trim()).filter(Boolean);
  assert.deepEqual(jodaNotice, ["This product includes software developed by", "Joda.org (http://www.joda.org/)."]);
  for (const l of jodaNotice) assert.ok(notice.includes(l), l);
  assert.ok(notice.includes("This product includes software developed by the\n     Apache Software Foundation (http://www.apache.org/)."));
  assert.ok(notice.includes("70cb54a0d2d243f0896b5a75d4d454f71893eb62"));
  assert.ok(readme.includes("This product includes software developed by the Apache Software Foundation (http://www.apache.org/)."));
  assert.ok(readme.includes("This product includes software developed by Joda.org (http://www.joda.org/)."));
});

test("the site serves the notices and licenses", () => {
  const src = readFileSync(join(REPO, "port", "scripts", "build-web.ts"), "utf8");
  for (const to of ["NOTICE.txt", "LICENSE.txt", "third-party/joda-time-1.1/LICENSE.txt", "third-party/joda-time-1.1/NOTICE.txt", "third-party/xerces-j-2.1.0/LICENSE.txt"]) {
    assert.ok(src.includes(`["${to}", `), to);
  }
  assert.ok(src.includes('<a href="NOTICE.txt">Notices and licenses</a>'));
});
