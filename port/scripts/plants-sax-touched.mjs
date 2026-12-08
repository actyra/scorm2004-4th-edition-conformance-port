/**
 * Shows that test/sax-touched.test.ts discriminates: plants one fault at a time in the tracer
 * (oracle/XercesTouched.java), the driver (oracle/SaxParseDriver.java), the harness (scripts/sax-touched.ts) or
 * the slice's callback table (scripts/xerces-slice.ts), records oracle/sax-touched.json again (the slice plant
 * regenerates ledger/xerces-slice.json instead), and requires the recording or the test to fail. Restores every
 * file afterwards.
 *
 *   node scripts/plants-sax-touched.mjs        (from port/; needs JAVA8_HOME and JDK_HOME, as npm run sax-touched)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const GOLDEN = "oracle/sax-touched.json";
const SLICE = "ledger/xerces-slice.json";
const T = "oracle/XercesTouched.java";
const D = "oracle/SaxParseDriver.java";
const H = "scripts/sax-touched.ts";
const S = "scripts/xerces-slice.ts";
const plants = [
  [T, "inner classes not armed", "    if (!armed.add(t)) return;\n", "    if (!armed.add(t)) return;\n    if (t.name().contains(\"$\")) return;\n"],
  [T, "no breakpoint on static initializers", "      if (m.isAbstract() || m.isNative() || m.location() == null) continue;", "      if (m.isAbstract() || m.isNative() || m.location() == null || m.name().equals(\"<clinit>\")) continue;"],
  [T, "a method recorded without its signature", "t.name() + \"#\" + m.name() + m.signature()", "t.name() + \"#\" + m.name() + \"()V\""],
  [T, "methods without code not skipped", "      if (m.isAbstract() || m.isNative() || m.location() == null) continue;\n", ""],
  [D, "the parse given the unescaped path", "        performParse.invoke(wsp.newInstance(), manifest);", "        performParse.invoke(wsp.newInstance(), d.getAbsolutePath() + File.separator + \"imsmanifest.xml\");"],
  [D, "no input parsed", "      if (!d.isDirectory()) continue;", "      if (!d.isDirectory() || d.isDirectory()) continue;"],
  [S, "AccessController's callbacks left out of the slice", "  [/^java\\/security\\/AccessController$/,", "  [/^java\\/security\\/NoSuchClass$/,"],
];
// Two faults are equivalent and not planted: a breakpoint left in place after it is hit records the same key
// again into a set; and dropping the walk over classes prepared before VMStart changes nothing, because with
// suspend=y no Xerces class is prepared before the VM starts. A third is equivalent on this machine only: running
// the target without the oracle's flags (Cp1252, en_US), which are this JVM's defaults here
// (java -XshowSettings:properties). The flags stay, so the record does not depend on the machine.

const node = (args) => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { stdio: "pipe", encoding: "utf8", maxBuffer: 1 << 26 });
    return [];
  } catch (e) {
    return (String(e.stdout) + String(e.stderr)).split("\n").map((l) => l.trim()).filter((l) => /^not ok|^Error:/.test(l));
  }
};
const files = [GOLDEN, SLICE, T, D, H, S];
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
    const gen = node([file === S ? "scripts/xerces-slice.ts" : H]);
    const failed = gen.length > 0 ? gen : node(["--test", "test/sax-touched.test.ts"]);
    if (failed.length === 0) missed++;
    console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.slice(0, 3).map((l) => l.slice(0, 200)).join("\n        ")}` : ""}`);
    restore();
  }
} finally {
  restore();
}
process.exit(missed === 0 ? 0 : 1);
