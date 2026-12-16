/**
 * The notices that third-party code translated into the port must carry (NOTICE, section 3; third-party/).
 *
 *  - Joda-Time 1.1 is licensed under the Apache License 2.0. Section 4(b) asks modified files to carry a
 *    prominent notice that they were changed: each translated file (one with a `// @port java:` tag) under
 *    src/org/joda/ begins with JODA_NOTICE.
 *  - Xerces-J 2.1.0 is licensed under the Apache Software License 1.1. Its clause 1 asks redistributed source
 *    to retain the copyright notice, the conditions and the disclaimer: each file under src/org/apache/ begins
 *    with the release's LICENSE text (third-party/xerces-j-2.1.0/LICENSE) as a comment, then XERCES_NOTICE.
 *  - JDOM 1.1's license asks redistributed source to retain the copyright notice, the conditions and the
 *    disclaimer: src/java/jdom.ts, a shim written from its classes, begins with the jar's license text
 *    (third-party/jdom-1.1/LICENSE.txt, itself a comment), then JDOM_NOTICE.
 *  - Jaxen 1.1.1's license asks the same: src/java/jaxen.ts, a shim written from its classes, begins with the jar's
 *    license text (third-party/jaxen-1.1.1/LICENSE.txt, itself a comment), then JAXEN_NOTICE.
 *
 *   node --experimental-strip-types --no-warnings scripts/third-party-notices.ts           adds missing notices
 *   node --experimental-strip-types --no-warnings scripts/third-party-notices.ts --check   lists files without
 *
 * Deterministic and idempotent: a file that already begins with its notice is left as it is.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const port = join(dirname(fileURLToPath(import.meta.url)), "..");
export const REPO = join(port, "..");

export const JODA_NOTICE =
  "// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to\n" +
  "// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.\n";

/** The Xerces release's LICENSE, as it ships (a C-style comment block), with LF line ends. */
export function xercesLicense(): string {
  return readFileSync(join(REPO, "third-party", "xerces-j-2.1.0", "LICENSE"), "latin1");
}

export const XERCES_NOTICE =
  "// Derived from Apache Xerces-J 2.1.0, under the license above: translated to TypeScript, so changed from\n" +
  "// the original. License: third-party/xerces-j-2.1.0/LICENSE; see NOTICE.\n";

/** The license in jdom.jar's META-INF, as it ships (a C-style comment block), with LF line ends. */
export function jdomLicense(): string {
  return readFileSync(join(REPO, "third-party", "jdom-1.1", "LICENSE.txt"), "latin1");
}

export const JDOM_NOTICE =
  "// Derived from JDOM 1.1 (http://www.jdom.org/), under the license above: rewritten in TypeScript as far as the\n" +
  "// port needs it, so changed from the original. License: third-party/jdom-1.1/LICENSE.txt; see NOTICE.\n";

/** The license in jaxen-1.1.1.jar's META-INF, as it ships (a C-style comment block), with LF line ends. */
export function jaxenLicense(): string {
  return readFileSync(join(REPO, "third-party", "jaxen-1.1.1", "LICENSE.txt"), "latin1");
}

export const JAXEN_NOTICE =
  "// Derived from Jaxen 1.1.1 (http://jaxen.org/), under the license above: rewritten in TypeScript as far as the port\n" +
  "// needs it, so changed from the original. License: third-party/jaxen-1.1.1/LICENSE.txt; see NOTICE.\n";

function files(dir: string): string[] {
  let out: string[] = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return out; // no such folder yet (src/org/apache/ before the first Xerces file)
  }
  for (const e of entries) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out = out.concat(files(p));
    else if (e.name.endsWith(".ts")) out.push(p);
  }
  return out.sort();
}

/** Each file the rules cover, with the notice it must begin with. */
export function covered(srcDir = join(port, "src")): { file: string; notice: string }[] {
  const out: { file: string; notice: string }[] = [];
  for (const f of files(join(srcDir, "org", "joda"))) {
    if (/^\/\/ @port java:/m.test(readFileSync(f, "utf8"))) out.push({ file: f, notice: JODA_NOTICE });
  }
  const xerces = xercesLicense() + XERCES_NOTICE;
  for (const f of files(join(srcDir, "org", "apache"))) out.push({ file: f, notice: xerces });
  for (const f of files(join(srcDir, "java"))) {
    if (basename(f) === "jdom.ts") out.push({ file: f, notice: jdomLicense() + JDOM_NOTICE });
    if (basename(f) === "jaxen.ts") out.push({ file: f, notice: jaxenLicense() + JAXEN_NOTICE });
  }
  return out;
}

/** The files that do not begin with their notice, as paths relative to the repository. */
export function missing(srcDir?: string): string[] {
  return covered(srcDir)
    .filter(({ file, notice }) => !readFileSync(file, "utf8").startsWith(notice))
    .map(({ file }) => relative(REPO, file).replace(/\\/g, "/"));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (process.argv.includes("--check")) {
    const m = missing();
    if (m.length) {
      console.error(`third-party-notices: ${m.length} file(s) without their notice:\n  ${m.join("\n  ")}`);
      process.exit(1);
    }
    console.log(`third-party-notices: all ${covered().length} covered files carry their notice`);
  } else {
    let n = 0;
    for (const { file, notice } of covered()) {
      const t = readFileSync(file, "utf8");
      if (!t.startsWith(notice)) {
        writeFileSync(file, notice + t);
        n++;
      }
    }
    console.log(`third-party-notices: added the notice to ${n} file(s)`);
  }
}
