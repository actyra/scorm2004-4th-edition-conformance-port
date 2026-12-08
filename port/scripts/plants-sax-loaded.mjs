/**
 * Shows that test/sax-loaded.test.ts and test/sax-jdk.test.ts discriminate: plants one fault at a time in
 * the probe (oracle/sax-loaded.js), its harness (scripts/sax-loaded.ts) or the part (a) list
 * (scripts/sax-jdk.ts). A probe or harness plant records oracle/sax-loaded.json again with it (Java 8); then
 * the recording or the tests must fail. Restores every file afterwards.
 *
 *   node scripts/plants-sax-loaded.mjs        (from port/; needs JAVA8_HOME, as npm run sax-loaded)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const GOLDEN = "oracle/sax-loaded.json";
const S = "scripts/sax-loaded.ts";
const J = "oracle/sax-loaded.js";
const T = "scripts/sax-jdk.ts";
const plants = [
  [S, "classes from every jar counted, not only Xerces's", "if (m && JARS.test(m[2]))", "if (m)"],
  [S, "the verifier off in the wrong run", "...(verifier === \"off\" ? [\"-J-Xverify:none\"] : [])", "...(verifier === \"on\" ? [\"-J-Xverify:none\"] : [])"],
  [S, "the classes kept in load order, not sorted", "classes: current.classes.sort() }", "classes: current.classes }"],
  [S, "the JVM run without -verbose:class", "const flags = [\"-J-verbose:class\", ", "const flags = ["],
  // Two faults are equivalent here and not planted: giving the parse the unescaped path changes only
  // WF-27#%41's parse, which loads no class an earlier input did not; and running PackageProcessor between
  // the markers adds nothing, since it loads no Xerces class (both runs' "outside" lists are empty).
  [J, "the parse not run", "    WSP.newInstance().performParse(manifest);\n", ""],
  [T, "the list read from the verifier-on run", "loaded.runs.find((r) => r.verifier === \"off\")", "loaded.runs.find((r) => r.verifier === \"on\")"],
  [T, "shimmed members kept on the list", "if (!(r in shims)) missing[r]", "missing[r]"],
];

const node = (args) => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { stdio: "pipe", encoding: "utf8", maxBuffer: 1 << 26 });
    return [];
  } catch (e) {
    return (String(e.stdout) + String(e.stderr)).split("\n").map((l) => l.trim()).filter((l) => /^not ok|^Error:/.test(l));
  }
};
const files = [GOLDEN, S, J, T];
const orig = new Map(files.map((f) => [f, readFileSync(f, "utf8")]));
const restore = () => {
  for (const [f, t] of orig) writeFileSync(f, t);
};
let missed = 0;
try {
  for (const [file, name, from, to] of plants) {
    const text = orig.get(file);
    if (text.split(from).length !== 2) throw new Error(`${file}: the plant "${name}" does not occur exactly once`);
    writeFileSync(file, text.replace(from, () => to));
    const gen = file === T ? [] : node([S]);
    const failed = gen.length > 0 ? gen : node(["--test", "test/sax-loaded.test.ts", "test/sax-jdk.test.ts"]);
    if (failed.length === 0) missed++;
    console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.slice(0, 3).map((l) => l.slice(0, 200)).join("\n        ")}` : ""}`);
    restore();
  }
} finally {
  restore();
}
process.exit(missed === 0 ? 0 : 1);
