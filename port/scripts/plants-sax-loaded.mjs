/**
 * Shows that test/sax-loaded.test.ts discriminates: plants one fault at a time in scripts/sax-loaded.ts,
 * records oracle/sax-loaded.json again with it (Java 8), requires the recording or the test to fail, and
 * restores both files.
 *
 *   node scripts/plants-sax-loaded.mjs        (from port/; needs JAVA8_HOME, as npm run sax-loaded)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const GOLDEN = "oracle/sax-loaded.json";
const S = "scripts/sax-loaded.ts";
const plants = [
  ["classes from every jar counted, not only Xerces's", "if (m && current && JARS.test(m[2].replace(/\\]$/, \"\")))", "if (m && current)"],
  ["each class counted for the wrong parse", "{ id: ids[Number(marker[1]) - 1], classes: [] }", "{ id: ids[Number(marker[1]) % ids.length], classes: [] }"],
  ["the classes kept in load order, not sorted", "  for (const o of out) o.classes.sort();", ""],
  ["the JVM run without -verbose:class", "const flags = [\"-J-verbose:class\", ...FLAGS];", "const flags = [...FLAGS];"],
];

const node = (args) => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { stdio: "pipe", encoding: "utf8", maxBuffer: 1 << 26 });
    return [];
  } catch (e) {
    return (String(e.stdout) + String(e.stderr)).split("\n").map((l) => l.trim()).filter((l) => /^not ok|^Error:/.test(l));
  }
};
const goldenOrig = readFileSync(GOLDEN, "utf8");
const orig = readFileSync(S, "utf8");
const restore = () => {
  writeFileSync(S, orig);
  writeFileSync(GOLDEN, goldenOrig);
};
let missed = 0;
try {
  for (const [name, from, to] of plants) {
    if (orig.split(from).length !== 2) throw new Error(`${S}: the plant "${name}" does not occur exactly once`);
    writeFileSync(S, orig.replace(from, () => to));
    const gen = node([S]);
    const failed = gen.length > 0 ? gen : node(["--test", "test/sax-loaded.test.ts"]);
    if (failed.length === 0) missed++;
    console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.slice(0, 3).map((l) => l.slice(0, 200)).join("\n        ")}` : ""}`);
    restore();
  }
} finally {
  restore();
}
process.exit(missed === 0 ? 0 : 1);
