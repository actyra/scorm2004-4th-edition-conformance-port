/**
 * The Content Package parse golden (oracle/cp-parse.golden.json, scripts/cp-parse-golden.ts,
 * oracle/cp-parse.js; docs/design/cp-xml.md section 5) holds together. It is what the port's Xerces (step 2
 * on) is compared with, so these check the record, not the port:
 *  - it was made as documented: the pinned xml.xsd, no other request, the corpus of
 *    scripts/cp-parse-corpus.ts, the JVM flags, and no machine path in it;
 *  - the ErrorHandler boundary is recorded exactly: each message ADL's handler made is that event's
 *    getMessage() + " line: " + L + ", col: " + C, in order, and every other message is a String constant of
 *    the ADL class that holds the list;
 *  - where ADL set no ErrorHandler (an empty schemaLocation), Xerces's default handler wrote the same fatal
 *    error to System.err that the SAX parse reported;
 *  - the namespace-aware SAX parse and ADLDOMParser's DOM parse report the same fatal errors;
 *  - the Validator's checkers carry these messages: WELLFORMEDNESS the SAX parse's, SCHEMA_VALIDATION the
 *    schema parse's;
 *  - the 188 packages as shipped parse clean, and the mutations' verdicts are the recorded ones.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CP_PARSE_GOLDEN_PATH, FLAGS, type CpParseGolden, type CpParseInput, type ParseEvent, type AdlMessage } from "../scripts/cp-parse-golden.ts";
import { MUTATIONS } from "../scripts/cp-parse-corpus.ts";
import { XML_XSD_SHA256 } from "../scripts/xerces-loaded.ts";
import { readZipSync } from "../scripts/lib/zip.ts";
import { parseClass } from "../scripts/lib/classfile.ts";
import { SUITE } from "../ledger/generate.ts";

const text = readFileSync(CP_PARSE_GOLDEN_PATH, "utf8");
const golden = JSON.parse(text) as CpParseGolden;
const byId = new Map(golden.inputs.map((i) => [i.id, i]));
const packages = golden.inputs.filter((i) => !i.id.startsWith("WF-"));
const mutations = golden.inputs.filter((i) => i.id.startsWith("WF-"));
const LINE_COL = / line: -?\d+, col: -?\d+$/;
const format = (e: ParseEvent) => `${e[1]} line: ${e[2]}, col: ${e[3]}`;
const checker = (i: CpParseInput, name: string) => i.validator.checkers.find((c) => c.name === name);

/** The String constants of a class in adlvalidator.jar. */
function adlStrings(cls: string): Set<string> {
  for (const e of readZipSync(readFileSync(join(SUITE, "lib", "adlvalidator.jar")), (n) => n === cls.replace(/\./g, "/") + ".class")) return new Set(parseClass(e.data).strings);
  throw new Error(`${cls} not in adlvalidator.jar`);
}

test("the golden was made as documented", () => {
  assert.equal(golden.format, 1);
  assert.deepEqual(golden.flags, FLAGS);
  assert.equal(golden.xmlXsd.sha256, XML_XSD_SHA256);
  assert.ok(golden.xmlXsd.served > 0);
  assert.deepEqual(golden.refused, []);
  assert.equal(packages.length, 188);
  assert.deepEqual(golden.mutations, MUTATIONS.map((m) => ({ id: m.id, about: m.about })));
  assert.deepEqual(mutations.map((i) => i.id), MUTATIONS.map((m) => m.id));
  assert.deepEqual(golden.inputs.map((i) => i.id), [...golden.inputs.map((i) => i.id)].sort());
});

test("no machine path is in the golden", () => {
  assert.equal(/(^|[^A-Za-z])[A-Za-z]:(\\\\|\/)(?!\/)/.exec(text), null);
  // The temporary folder: mkdtemp's "cp-parse-" and six characters.
  assert.equal(/cp-parse-[A-Za-z0-9]{6}[\\/]/.exec(text), null);
  // PackageProcessor's rootDirectory: the folder, escaped by URIHandler.escapeSpecialCharacters.
  for (const i of golden.inputs) assert.equal(i.paths.rootDirectory, `{corpus}\\${i.id.replace(/%/g, "%25").replace(/#/g, "%23")}\\`, i.id);
  assert.equal(byId.get("WF-27#%41")!.paths.rootDirectory, "{corpus}\\WF-27%23%2541\\");
});

test("each handler message is its event's text with line and column, in order", () => {
  let events = 0;
  for (const i of golden.inputs) {
    for (const [part, p] of [["sax", i.sax], ["schema", i.schema]] as const) {
      const fromEvents = p.messages.filter((m) => LINE_COL.test(m[1]));
      assert.deepEqual(fromEvents.map((m) => m[1]), p.events.map(format), `${i.id} ${part}`);
      // ADL gives warnings, errors and fatal errors alike the message type 3.
      assert.ok(fromEvents.every((m) => m[0] === 3), `${i.id} ${part}`);
      events += p.events.length;
    }
  }
  assert.ok(events > 0);
});

test("every other message is a String constant of the ADL parser class", () => {
  const constants = { sax: adlStrings("org.adl.validator.packagechecker.parsers.ValidatorSaxParser"), schema: adlStrings("org.adl.validator.packagechecker.parsers.SchemaValidationDOMParser") };
  const seen = new Set<string>();
  for (const i of golden.inputs) {
    for (const [part, p] of [["sax", i.sax], ["schema", i.schema]] as const) {
      for (const m of p.messages.filter((x) => !LINE_COL.test(x[1]))) {
        assert.ok(constants[part].has(m[1]), `${i.id} ${part}: ${m[1]}`);
        seen.add(m[1]);
      }
    }
  }
  assert.deepEqual([...seen].sort(), ["SAXException thrown during validating parse", "The SchemaLocation attribute was not set"]);
});

test("with no ErrorHandler set, Xerces's default handler printed the SAX parse's fatal error", () => {
  const noLocation = golden.inputs.filter((i) => i.schema.schemaLocation === "");
  assert.ok(noLocation.length > 0);
  for (const i of noLocation) {
    assert.deepEqual(i.schema.events, [], i.id);
    assert.deepEqual(i.schema.messages, [[3, "The SchemaLocation attribute was not set"], [3, "SAXException thrown during validating parse"]], i.id);
    assert.deepEqual(i.schema.stderr, i.sax.events.map((e) => `[Fatal Error] :${e[2]}:${e[3]}: ${e[1]}`), i.id);
  }
  // Nowhere else did a parse write to System.err.
  for (const i of golden.inputs.filter((x) => x.schema.schemaLocation !== "")) assert.deepEqual([i.sax.stderr, i.schema.stderr, i.schema.locationStderr, i.dom.stderr, i.validator.stderr], [[], [], [], [], []], i.id);
});

test("the SAX parse and ADLDOMParser report the same fatal errors", () => {
  for (const i of golden.inputs) {
    assert.deepEqual(i.dom.events, i.sax.events, i.id);
    assert.equal(i.dom.wellformed, i.sax.result === true, i.id);
  }
});

test("the Validator's checkers carry the parses' messages", () => {
  let wf = 0;
  let sv = 0;
  for (const i of golden.inputs) {
    const w = checker(i, "WELLFORMEDNESS");
    if (w !== undefined && i.sax.thrown === null) {
      const carried = (w.messages as AdlMessage[]).filter((m) => LINE_COL.test(m[1]));
      assert.deepEqual(carried, i.sax.messages.filter((m) => LINE_COL.test(m[1])), i.id);
      assert.equal(w.passed, i.sax.result, i.id);
      wf++;
    }
    const s = checker(i, "SCHEMA_VALIDATION");
    if (s !== undefined) {
      const carried = (s.messages as AdlMessage[]).filter((m) => LINE_COL.test(m[1]));
      assert.deepEqual(carried, i.schema.messages.filter((m) => LINE_COL.test(m[1])), i.id);
      assert.equal(s.passed, i.schema.result, i.id);
      sv++;
    }
  }
  assert.ok(wf > 200 && sv > 190, `${wf} WELLFORMEDNESS, ${sv} SCHEMA_VALIDATION`);
});

test("the 188 packages as shipped parse clean and pass every checker", () => {
  for (const i of packages) {
    assert.deepEqual([i.sax.result, i.sax.events, i.schema.result, i.schema.events, i.dom.wellformed, i.dom.events], [true, [], true, [], true, []], i.id);
    assert.equal(i.validator.thrown, null, i.id);
    assert.deepEqual(i.validator.checkers.map((c) => c.passed), i.validator.checkers.map(() => true), i.id);
    assert.equal(i.validator.checkers.length, 9, i.id);
  }
});

/**
 * The verdicts the original gives the mutations: the SAX parse's result, and what validate() threw. Read from
 * the golden when it was made; a change in them is a change in the record to be looked at.
 *  - WF-13 (an empty file): FileHandler returns no InputSource, and SAXParser.parse throws; the Validator
 *    throws it too, from WellformednessChecker.
 *  - WF-14 to WF-16 parse well-formed: FileHandler reads a file with no byte order mark through FileReader
 *    (the JVM's default charset, Cp1252), so the declared encoding is not used, and it picks UTF-16LE from
 *    WF-15's byte order mark. Then the Validator throws a NullPointerException from
 *    ManifestRootElementChecker (JDOM reads the bytes itself).
 *  - WF-22 is well-formed and fails schema validation with 62 errors.
 *  - WF-26 is not well-formed on this JVM: its UTF-8 "O with diaeresis" (C3 96), read as Cp1252, is
 *    A-tilde and U+2013, which may not appear in a name.
 *  - WF-27#%41 is CM-01 in a folder named with "#" and "%": every parse finds the file (the SAX parsers
 *    decode PackageProcessor's escaped path; ADLDOMParser is given the path unescaped).
 */
const VERDICTS: Record<string, [boolean | null, string | null]> = {
  "WF-13": [null, "java.lang.IllegalArgumentException: InputSource cannot be null"],
  "WF-14": [true, "java.lang.NullPointerException: null"],
  "WF-15": [true, "java.lang.NullPointerException: null"],
  "WF-16": [true, "java.lang.NullPointerException: null"],
  "WF-22": [true, null],
  "WF-23": [true, null],
  "WF-24": [true, null],
  "WF-27#%41": [true, null],
};

test("the mutations' verdicts are the recorded ones", () => {
  for (const i of mutations) {
    const [sax, thrown] = VERDICTS[i.id] ?? [false, null];
    assert.deepEqual([i.sax.result, i.validator.thrown], [sax, thrown], i.id);
    if (sax === false) assert.equal(i.sax.events.length, 1, `${i.id}: one fatal error`);
  }
  const ae = String.fromCharCode(0xc3);
  assert.equal(byId.get("WF-26")!.sax.events[0][1], `Attribute name "t${ae}" must be followed by the ' = ' character.`);
  assert.deepEqual(byId.get("WF-27#%41")!.validator.checkers.map((c) => c.passed), byId.get("CM-01")!.validator.checkers.map((c) => c.passed));
  assert.equal(byId.get("WF-22")!.schema.events.length, 62);
  assert.ok(byId.get("WF-22")!.schema.events.every((e) => e[0] === "error"));
});
