/**
 * The classes ADL's SAX parse loads over the whole parse corpus (oracle/sax-loaded.json, scripts/sax-loaded.ts;
 * docs/design/cp-xml.md section 6, step 2), and what step 2's plan takes from them:
 *  - every input was parsed in both runs, and no Xerces class loaded outside a parse;
 *  - every class is in the Xerces slice (ledger/xerces-slice.json), so the slice bounds step 2 from above;
 *  - with the verifier off, 115 classes load: those whose code runs. The verifier adds 19 it only names;
 *  - JAXP's SAXParser runs on StandardParserConfiguration, a DTDConfiguration that adds the schema
 *    validator only when the schema feature is on (ADL's SAX parse does not set it): the DTD validator, its
 *    processor and the DTD datatype validators run for a manifest with no DTD at all; no schema class loads;
 *  - no code of Xerces's byte readers runs: ADL's FileHandler hands Xerces a Reader, never a byte stream;
 *  - DTDGrammar and the internal entity are first loaded by the input with a DTD (WF-22), the exceptions by
 *    the first malformed one.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAX_LOADED_PATH, union, type SaxLoaded } from "../scripts/sax-loaded.ts";

const loaded = JSON.parse(readFileSync(SAX_LOADED_PATH, "utf8")) as SaxLoaded;
const slice = JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, unknown> };
const [off, on] = loaded.runs;
const X = "org.apache.xerces.";
const first = (run: typeof off, id: string) => run.firstLoads.find((f) => f.id === id)?.classes ?? [];

test("both runs parsed the whole corpus, and every class loaded inside a parse", () => {
  assert.equal(loaded.format, 2);
  assert.deepEqual(loaded.runs.map((r) => [r.verifier, r.inputs, r.outside]), [["off", 215, []], ["on", 215, []]]);
  assert.deepEqual(off.firstLoads.map((f) => [f.id, f.classes.length]), [["API", 104], ["WF-01", 2], ["WF-22", 9]]);
  assert.deepEqual(on.firstLoads.map((f) => [f.id, f.classes.length]), [["API", 122], ["WF-22", 12]]);
  // A set, sorted: the JVM's load order varies from run to run.
  for (const r of loaded.runs) for (const f of r.firstLoads) assert.deepEqual(f.classes, [...f.classes].sort(), `${r.verifier} ${f.id}`);
});

test("every class is in the Xerces slice; the verifier only adds classes", () => {
  const all = [...union(off), ...union(on)];
  assert.deepEqual(all.filter((c) => !(c in slice.classes)), []);
  for (const r of loaded.runs) assert.equal(new Set(union(r)).size, union(r).length, r.verifier);
  assert.deepEqual(union(off).filter((c) => !union(on).includes(c)), []);
  assert.deepEqual([union(off).length, union(on).length], [115, 134]);
});

test("JAXP's SAXParser runs on StandardParserConfiguration: the DTD validator runs with no DTD, no schema class loads", () => {
  for (const c of ["jaxp.SAXParserFactoryImpl", "parsers.DTDConfiguration", "parsers.StandardParserConfiguration", "impl.dtd.XMLDTDValidator", "impl.dtd.XMLDTDProcessor", "impl.XMLDTDScannerImpl", "impl.dv.dtd.DTDDVFactoryImpl", "impl.XMLNamespaceBinder"]) {
    assert.ok(first(off, "API").includes(X + c), c);
  }
  assert.ok(!union(on).some((c) => c.startsWith(X + "impl.xs.") && !c.startsWith(X + "impl.xs.psvi.")), "a schema class loaded");
});

test("no code of Xerces's byte readers runs: they are only named", () => {
  const readers = ["impl.io.ASCIIReader", "impl.io.UCSReader", "impl.io.UTF8Reader", "impl.XMLEntityManager$RewindableInputStream"].map((c) => X + c);
  for (const c of readers) {
    assert.ok(!union(off).includes(c), c);
    assert.ok(union(on).includes(c), c);
  }
  assert.ok(!union(on).some((c) => c.includes("EncodingMap")));
});

test("DTDGrammar is first loaded for a DTD, the exceptions for the first malformed input", () => {
  // WF-22's internal subset declares an entity and references it: the grammar and the internal entity.
  assert.deepEqual(first(off, "WF-22"), ["impl.XMLEntityManager$InternalEntity", "impl.dtd.DTDGrammar", "impl.dtd.DTDGrammar$QNameHashtable", "impl.dtd.XMLContentSpec", "impl.dtd.XMLDTDDescription", "impl.dtd.models.ContentModelValidator", "impl.validation.EntityState", "xni.grammars.Grammar", "xni.grammars.XMLGrammarDescription"].map((c) => X + c));
  assert.deepEqual(first(off, "WF-01"), [X + "xni.XNIException", X + "xni.parser.XMLParseException"]);
});
