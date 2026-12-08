/**
 * Shows that the Content Package parse golden's checks discriminate: plants one fault at a time in the oracle
 * (oracle/cp-parse.js) or its harness (scripts/cp-parse-golden.ts), records the golden again with it (Java 8,
 * about three minutes each), and requires the recording to fail or test/cp-parse.test.ts to fail on it.
 * Restores every file afterwards.
 *
 *   node scripts/plants-cp-parse.mjs        (from port/; needs JAVA8_HOME, as npm run cp-parse-golden)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const GOLDEN = "oracle/cp-parse.golden.json";
const plants = [
  ["oracle/cp-parse.js", "the recorder swallows errors instead of running ADL's handler", "    error: function (e) { events.push(event(\"error\", e)); Java.super(self).error(e); },", "    error: function (e) { events.push(event(\"error\", e)); },"],
  ["oracle/cp-parse.js", "the recorder swallows fatal errors", "    fatalError: function (e) { events.push(event(\"fatalError\", e)); Java.super(self).fatalError(e); }", "    fatalError: function (e) { events.push(event(\"fatalError\", e)); }"],
  ["oracle/cp-parse.js", "Xerces's default handler output filtered out", "return l !== \"\" && !/^\\s+at /.test(l)", "return l !== \"\" && !/^\\[Fatal/.test(l) && !/^\\s+at /.test(l)"],
  ["oracle/cp-parse.js", "the oracle's JSON printed with non-ASCII characters in the JVM's charset", "  print(parts.join(\"\"));", "  print(s);"],
  ["oracle/cp-parse.js", "System.err captured as UTF-8, not the JVM's charset Xerces writes in", "r.stderr = String(buffer.toString())", "r.stderr = String(buffer.toString(\"UTF-8\"))"],
  ["oracle/cp-parse.js", "logging made on first use, inside a captured step", "java.util.logging.LogManager.getLogManager().getLogger(\"\").getHandlers();\n", ""],
  ["oracle/cp-parse.js", "the SAX and schema parses read the path as given, not PackageProcessor's", "  var manifest = rootDirectory + xmlFileName;", "  var manifest = given;"],
  ["oracle/cp-parse.js", "ADLDOMParser reads PackageProcessor's path, not ContentPackageTester's", "dom.parseForWellformedness(given, true, false)", "dom.parseForWellformedness(manifest, true, false)"],
  ["scripts/cp-parse-golden.ts", "the default charset not pinned to Cp1252", "\"-J-Dfile.encoding=Cp1252\"]", "\"-J-Dfile.encoding=UTF-8\"]"],
  // The oracle prints JSON, so a path's backslashes reach the output escaped; the unescaped spelling never
  // occurs there, and leaving it out changes nothing.
  ["scripts/cp-parse-golden.ts", "the corpus path as JSON writes it not normalized", ", JSON.stringify(back).slice(1, -1)]);", "]);"],
];

const node = (args) => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { stdio: "pipe", encoding: "utf8", maxBuffer: 1 << 26 });
    return [];
  } catch (e) {
    const lines = (String(e.stdout) + String(e.stderr)).split("\n").map((l) => l.trim());
    return lines.filter((l) => /^not ok|^Error:/.test(l));
  }
};
const goldenOrig = readFileSync(GOLDEN, "utf8");
const originals = new Map();
const restore = () => {
  for (const [f, t] of originals) writeFileSync(f, t);
  writeFileSync(GOLDEN, goldenOrig);
};
let missed = 0;
try {
  for (const [file, name, from, to] of plants) {
    if (!originals.has(file)) originals.set(file, readFileSync(file, "utf8"));
    const orig = originals.get(file);
    if (orig.split(from).length !== 2) throw new Error(`${file}: the plant "${name}" does not occur exactly once`);
    writeFileSync(file, orig.replace(from, () => to));
    const gen = node(["scripts/cp-parse-golden.ts"]);
    const failed = gen.length > 0 ? gen : node(["--test", "test/cp-parse.test.ts"]);
    if (failed.length === 0) missed++;
    console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.slice(0, 3).map((l) => l.slice(0, 200)).join("\n        ")}` : ""}`);
    restore();
  }
} finally {
  restore();
}
process.exit(missed === 0 ? 0 : 1);
