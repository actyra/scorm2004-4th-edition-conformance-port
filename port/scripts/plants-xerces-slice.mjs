/**
 * Shows that test/xerces-slice.test.ts discriminates on what the slice holds, not only on its being stale:
 * plants one defect at a time in the slicer or the RTA engine, regenerates ledger/xerces-slice.json with it,
 * runs the test, and requires a test other than "is current" to fail. Restores every file afterwards.
 *
 *   node scripts/plants-xerces-slice.mjs        (from port/; about two minutes)
 *
 * Exit status 0 only when every plant was caught and every equivalent left the slice unchanged.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const SLICE = "ledger/xerces-slice.json";
const plants = [
  ["scripts/xerces-slice.ts", "the services rule dropped", "      if (service === undefined || opts.noServices === true) return;", "      return;"],
  ["scripts/xerces-slice.ts", "the type-only rule dropped", "  for (const d of typeOnly) inSlice.add(d);\n", ""],
  ["scripts/xerces-slice.ts", "no constructor for a class named by a constant", "    namedConstructor: true,", "    namedConstructor: false,"],
  ["scripts/xerces-slice.ts", "no JDK bodies", "    jdkBodies: model.bodies,", "    jdkBodies: {},"],
  ["scripts/xerces-slice.ts", "SAXBuilder's reflection not modelled", '  "org.jdom.input.SAXBuilder#createParser()Lorg/xml/sax/XMLReader;": (a) =>', '  "x-none": (a) =>'],
  ["scripts/xerces-slice.ts", "rt.jar's org.w3c.dom copies analysed", "      if (shadowed.has(c.name)) {", "      if (false) {"],
  // Three mutants equivalent on the Joda jar (oracle/plants/joda-slice.json "equivalent"), not on these.
  ["scripts/lib/bytecode.ts", "decoder: ldc operand read as two bytes", "insn.cp = op === OP.ldc ? code[pc + 1] : v.getUint16(pc + 1);", "insn.cp = v.getUint16(pc + 1);"],
  ["scripts/lib/rta.ts", "Class.forName constants ignored", "        if (str !== undefined && info.has(str)) {", "        if (false) {"],
  ["scripts/lib/rta.ts", "virtual calls declared on JDK types not dispatched", "      if (op === OP.invokevirtual || op === OP.invokeinterface) virtual(owner, ms);\n      else if", "      if (false) virtual(owner, ms);\n      else if"],
];
/** Mutants that leave this slice unchanged, and why. */
const equivalent = [
  [
    "scripts/lib/rta.ts",
    "multianewarray not a type use",
    " || op === OP.multianewarray) {",
    ") {",
    "the one multianewarray in reached code (XSModelImpl's constructor, of XSNamedMap) sits beside an anewarray of the same class",
  ],
  [
    "scripts/xerces-slice.ts",
    "the exception-message callback dropped",
    '    rootVirtuals: [["java.lang.Throwable", "getMessage()Ljava/lang/String;"]],',
    "    rootVirtuals: [],",
    "the only Throwables in the two jars that override getMessage, DatatypeException and JDOMException, have it reached by direct calls",
  ],
];

const node = (args) => {
  try {
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", ...args], { stdio: "pipe", encoding: "utf8" });
    return [];
  } catch (e) {
    return (String(e.stdout) + String(e.stderr)).split("\n").map((l) => l.trim()).filter((l) => /^not ok|^Error:/.test(l));
  }
};
const sliceOrig = readFileSync(SLICE, "utf8");
const originals = new Map();
const plant = (file, from, to) => {
  if (!originals.has(file)) originals.set(file, readFileSync(file, "utf8"));
  const orig = originals.get(file);
  if (orig.split(from).length !== 2) throw new Error(`${file}: "${from}" does not occur exactly once`);
  writeFileSync(file, orig.replace(from, to));
};
const restore = () => {
  for (const [f, t] of originals) writeFileSync(f, t);
  writeFileSync(SLICE, sliceOrig);
};
let bad = 0;
try {
  for (const [file, name, from, to] of plants) {
    plant(file, from, to);
    const failed = [...node(["scripts/xerces-slice.ts"]), ...node(["--test", "test/xerces-slice.test.ts"])].filter((l) => !l.includes("is current"));
    const ok = failed.length > 0;
    if (!ok) bad++;
    console.log(`${ok ? "caught" : "MISSED"}  ${name}${ok ? `\n        ${failed.slice(0, 3).join("\n        ")}` : ""}`);
    restore();
  }
  for (const [file, name, from, to, reason] of equivalent) {
    plant(file, from, to);
    node(["scripts/xerces-slice.ts"]);
    const same = readFileSync(SLICE, "utf8") === sliceOrig;
    if (!same) bad++;
    console.log(`${same ? "equivalent" : "NOT EQUIVALENT"}  ${name}: ${reason}`);
    restore();
  }
} finally {
  restore();
}
process.exit(bad === 0 ? 0 : 1);
