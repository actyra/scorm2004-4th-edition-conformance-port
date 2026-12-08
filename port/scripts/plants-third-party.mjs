/**
 * Shows that test/third-party.test.ts discriminates: plants one fault at a time in the license files, the
 * notices, the rule (scripts/third-party-notices.ts) or the site build, requires the test to fail, and
 * restores every file.
 *
 *   node scripts/plants-third-party.mjs        (from port/)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const JODA_FILE = "src/org/joda/time/base/AbstractDateTime.ts";
const plants = [
  [JODA_FILE, "a translated Joda file without its notice", "// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to\n// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.\n", ""],
  ["../third-party/joda-time-1.1/LICENSE.txt", "Joda's license with its line ends changed", "\r\n", "\n"],
  ["../third-party/joda-time-1.1/NOTICE.txt", "Joda's notice reworded", "Joda.org", "Joda"],
  ["../third-party/xerces-j-2.1.0/LICENSE", "Xerces's license without its trailing spaces", "All rights \n", "All rights\n"],
  ["scripts/third-party-notices.ts", "the rule not looking under src/org/apache/", "for (const f of files(join(srcDir, \"org\", \"apache\")))", "for (const f of files(join(srcDir, \"org\", \"apache-none\")))"],
  ["scripts/third-party-notices.ts", "the rule taking every Joda file, not only translations", "if (/^\\/\\/ @port java:/m.test(readFileSync(f, \"utf8\"))) out.push", "out.push"],
  ["../NOTICE", "NOTICE without the Apache acknowledgment", "This product includes software developed by the\n     Apache Software Foundation", "This product includes software from the\n     Apache Software Foundation"],
  ["../README.md", "README without the Joda acknowledgment", "- This product includes software developed by Joda.org (http://www.joda.org/).\n", ""],
  ["scripts/build-web.ts", "the site without NOTICE.txt", "  [\"NOTICE.txt\", \"NOTICE\"],\n", ""],
];

const run = () => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--test", "test/third-party.test.ts"], { stdio: "pipe", encoding: "utf8" });
    return [];
  } catch (e) {
    return String(e.stdout).split("\n").filter((l) => /^not ok/.test(l));
  }
};
let missed = 0;
for (const [file, name, from, to] of plants) {
  const orig = readFileSync(file, "latin1");
  if (orig.split(from).length < 2) throw new Error(`${file}: the plant "${name}" does not occur`);
  writeFileSync(file, orig.replace(from, () => to), "latin1");
  let failed;
  try {
    failed = run();
  } finally {
    writeFileSync(file, orig, "latin1");
  }
  if (failed.length === 0) missed++;
  console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.join("\n        ")}` : ""}`);
}
process.exit(missed === 0 ? 0 : 1);
