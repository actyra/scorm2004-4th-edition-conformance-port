/**
 * The third-party licenses and notices (NOTICE, section 3; scripts/third-party-notices.ts):
 *  - third-party/ holds the licenses byte for byte: Joda-Time's LICENSE.txt and NOTICE.txt as the jar in
 *    legacy/ ships them, Xerces-J 2.1.0's LICENSE as git blob 70cb54a0 of the release's tag, and JDOM's and
 *    Jaxen's LICENSE.txt as their jars ship them;
 *  - every translated Joda file, and every file under src/org/apache/, and src/java/jdom.ts and jaxen.ts, begins with its notice, and the rule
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
import { JAXEN_NOTICE, JDOM_NOTICE, JODA_NOTICE, REPO, XERCES_NOTICE, covered, jaxenLicense, jdomLicense, missing, xercesLicense } from "../scripts/third-party-notices.ts";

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

test("JDOM's license is the jar's, byte for byte", () => {
  const b = third("jdom-1.1/LICENSE.txt");
  assert.ok(b.equals(jarEntry("jdom.jar", "META-INF/LICENSE.txt")));
  // It goes into a source file as it is: one comment.
  assert.match(b.toString("latin1"), /^\/\*(?:(?!\*\/)[\s\S])*\*\/\n+$/);
  assert.equal(jdomLicense(), b.toString("latin1"));
});

test("Jaxen's license is the jar's, byte for byte", () => {
  const b = third("jaxen-1.1.1/LICENSE.txt");
  assert.ok(b.equals(jarEntry("jaxen-1.1.1.jar", "META-INF/LICENSE.txt")));
  assert.match(b.toString("latin1"), /^\/\*(?:(?!\*\/)[\s\S])*\*\/\n+$/);
  assert.equal(jaxenLicense(), b.toString("latin1"));
});

test("every covered file begins with its notice", () => {
  assert.deepEqual(missing(), []);
  const joda = covered().filter((c) => c.notice === JODA_NOTICE);
  assert.equal(joda.length, 64);
  assert.deepEqual(covered().filter((c) => c.notice === jdomLicense() + JDOM_NOTICE).map((c) => c.file.replace(/^.*[\\/]/, "")), ["jdom.ts"]);
  assert.deepEqual(covered().filter((c) => c.notice === jaxenLicense() + JAXEN_NOTICE).map((c) => c.file.replace(/^.*[\\/]/, "")), ["jaxen.ts"]);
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
    mkdirSync(join(src, "java"));
    writeFileSync(join(src, "java", "jdom.ts"), JDOM_NOTICE + body); // the license text is missing
    writeFileSync(join(src, "java", "jaxen.ts"), JAXEN_NOTICE + body);
    writeFileSync(join(src, "java", "io.ts"), body); // no third-party code
    const found = missing(src).map((p) => p.replace(/^.*\/(?=org\/|java\/)/, ""));
    // covered() lists the Joda files, then the Xerces files, then Jaxen's and JDOM's.
    assert.deepEqual(found, ["org/joda/time/Bare.ts", "org/apache/xerces/impl/Bare.ts", "java/jaxen.ts", "java/jdom.ts"]);
    writeFileSync(join(src, "java", "jdom.ts"), jdomLicense() + JDOM_NOTICE + body);
    writeFileSync(join(src, "java", "jaxen.ts"), jaxenLicense() + JAXEN_NOTICE + body);
    assert.equal(missing(src).length, 2);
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
  assert.ok(notice.includes("This product includes software developed by the\n     JDOM Project (http://www.jdom.org/)."));
  assert.ok(notice.includes("Copyright 2003-2006 The Werken Company"));
  assert.ok(notice.includes("70cb54a0d2d243f0896b5a75d4d454f71893eb62"));
  assert.ok(readme.includes("This product includes software developed by the Apache Software Foundation (http://www.apache.org/)."));
  assert.ok(readme.includes("This product includes software developed by the JDOM Project (http://www.jdom.org/)."));
  assert.ok(readme.includes("This product includes software developed by Joda.org (http://www.joda.org/)."));
});

test("the site serves the notices and licenses", () => {
  const src = readFileSync(join(REPO, "port", "scripts", "build-web.ts"), "utf8");
  for (const to of ["NOTICE.txt", "LICENSE.txt", "third-party/joda-time-1.1/LICENSE.txt", "third-party/joda-time-1.1/NOTICE.txt", "third-party/xerces-j-2.1.0/LICENSE.txt", "third-party/jdom-1.1/LICENSE.txt", "third-party/jaxen-1.1.1/LICENSE.txt"]) {
    assert.ok(src.includes(`["${to}", `), to);
  }
  assert.ok(src.includes('<a href="NOTICE.txt">Notices and licenses</a>'));
});
