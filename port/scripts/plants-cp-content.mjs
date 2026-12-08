/**
 * Shows that the Content Package content golden's checks discriminate: plants one fault at a time in the
 * oracle (oracle/cp-content.js), records the golden again with it (Java 8), and requires the recording to fail
 * or test/cp-content.test.ts to fail on it. Restores every file afterwards.
 *
 *   node scripts/plants-cp-content.mjs        (from port/; needs JAVA8_HOME, as npm run cp-content-golden)
 *
 * Exit status 0 only when every plant was caught.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const GOLDEN = "oracle/cp-content.golden.json";
const O = "oracle/cp-content.js";
const plants = [
  [O, "character chunks read from the start of the buffer", "at(\"characters\", [chars(ch, s, n)])", "at(\"characters\", [chars(ch, 0, n)])"],
  [O, "the Locator's line read once, not at each call", "var e = [kind, locator === null ? -1 : locator.getLineNumber(),", "var e = [kind, locator === null ? -1 : 1,"],
  [O, "an attribute's type recorded as its value", "str(a.getType(i)), str(a.getValue(i))]", "str(a.getType(i)), str(a.getType(i))]"],
  [O, "no LexicalHandler set on ADL's parser", "  saxParser.setProperty(\"http://xml.org/sax/properties/lexical-handler\", self);\n", ""],
  [O, "no DeclHandler set on ADL's parser", "  saxParser.setProperty(\"http://xml.org/sax/properties/declaration-handler\", self);\n", ""],
  [O, "the DOM walk not descending into entity references", "case 5: return [\"&\", str(n.getNodeName()), kids()];", "case 5: return [\"&\", str(n.getNodeName()), []];"],
  [O, "attributes walked without their namespace", "as.push([str(a.getNodeName()), str(a.getNamespaceURI()),", "as.push([str(a.getNodeName()), null,"],
  [O, "the raw parse not namespace-aware", "raw.setFeature(\"http://xml.org/sax/features/namespaces\", true);", "raw.setFeature(\"http://xml.org/sax/features/namespaces\", false);"],
  [O, "the raw record taken from ADL's pruned Document", "var rawDoc = raw.getDocument();", "var rawDoc = dom.getDocument();"],
  [O, "the SAX parse given the path unescaped, not PackageProcessor's", "  var r = step(function () { return sax.performParse(manifest); });", "  var r = step(function () { return sax.performParse(given); });"],
  // Dropping the raw handler's warnings and errors is equivalent on this corpus: a parse that does not validate
  // reports neither for any input here, only fatal errors (oracle/cp-parse.golden.json's "dom" events).
  [O, "the raw ErrorHandler dropping fatal errors", ", fatalError: record(\"fatalError\") }));", " }));"],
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
const orig = readFileSync(O, "utf8");
const restore = () => {
  writeFileSync(O, orig);
  writeFileSync(GOLDEN, goldenOrig);
};
let missed = 0;
try {
  for (const [file, name, from, to] of plants) {
    if (orig.split(from).length !== 2) throw new Error(`${file}: the plant "${name}" does not occur exactly once`);
    writeFileSync(file, orig.replace(from, () => to));
    const gen = node(["scripts/cp-content-golden.ts"]);
    const failed = gen.length > 0 ? gen : node(["--test", "test/cp-content.test.ts"]);
    if (failed.length === 0) missed++;
    console.log(`${failed.length > 0 ? "caught" : "MISSED"}  ${name}${failed.length > 0 ? `\n        ${failed.slice(0, 3).map((l) => l.slice(0, 200)).join("\n        ")}` : ""}`);
    restore();
  }
} finally {
  restore();
}
process.exit(missed === 0 ? 0 : 1);
