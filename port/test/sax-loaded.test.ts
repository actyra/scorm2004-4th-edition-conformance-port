/**
 * The classes a plain ADL SAX parse loads (oracle/sax-loaded.json, scripts/sax-loaded.ts; docs/design/cp-xml.md
 * section 6, step 2), and what step 2's plan takes from them:
 *  - every one is in the Xerces slice (ledger/xerces-slice.json), so the slice bounds step 2 from above;
 *  - JAXP's SAXParser runs on StandardParserConfiguration, a DTDConfiguration that adds the schema
 *    validator only when the schema feature is on (ADL's SAX parse does not set it): the DTD validator, its
 *    processor and the DTD datatype validators load for a manifest with no DTD at all; no schema class does;
 *  - DTDGrammar and the content models load only when a DTD is present (WF-22's internal subset);
 *  - a malformed manifest loads nothing a well-formed one did not.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAX_LOADED_INPUTS, SAX_LOADED_PATH, type SaxLoaded } from "../scripts/sax-loaded.ts";

const loaded = JSON.parse(readFileSync(SAX_LOADED_PATH, "utf8")) as SaxLoaded;
const slice = JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, unknown> };
const of = (id: string) => loaded.loaded.find((l) => l.id === id)!.classes;

test("the three parses are recorded, in order", () => {
  assert.equal(loaded.format, 1);
  assert.deepEqual(loaded.loaded.map((l) => l.id), SAX_LOADED_INPUTS);
  assert.deepEqual(loaded.loaded.map((l) => l.classes.length), [122, 0, 12]);
  // The record is a set, sorted: the JVM's load order varies from run to run.
  for (const l of loaded.loaded) assert.deepEqual(l.classes, [...l.classes].sort(), l.id);
});

test("every class a SAX parse loads is in the Xerces slice", () => {
  const all = loaded.loaded.flatMap((l) => l.classes);
  assert.deepEqual(all.filter((c) => !(c in slice.classes)), []);
  assert.equal(new Set(all).size, all.length);
});

test("JAXP's SAXParser runs on StandardParserConfiguration: the DTD validator loads with no DTD, no schema class does", () => {
  const cm = of("CM-01");
  for (const c of ["org.apache.xerces.jaxp.SAXParserFactoryImpl", "org.apache.xerces.parsers.DTDConfiguration", "org.apache.xerces.parsers.StandardParserConfiguration", "org.apache.xerces.impl.dtd.XMLDTDValidator", "org.apache.xerces.impl.dtd.XMLDTDProcessor", "org.apache.xerces.impl.XMLDTDScannerImpl", "org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl", "org.apache.xerces.impl.XMLNamespaceBinder"]) {
    assert.ok(cm.includes(c), c);
  }
  const all = loaded.loaded.flatMap((l) => l.classes);
  assert.ok(!all.some((c) => c.startsWith("org.apache.xerces.impl.xs.") && !c.startsWith("org.apache.xerces.impl.xs.psvi.")), "a schema class loaded");
});

test("DTDGrammar and the content models load only for a DTD", () => {
  assert.ok(!of("CM-01").includes("org.apache.xerces.impl.dtd.DTDGrammar"));
  assert.ok(of("WF-22").includes("org.apache.xerces.impl.dtd.DTDGrammar"));
  assert.ok(of("WF-22").every((c) => c.startsWith("org.apache.xerces.impl.dtd.") || c.startsWith("org.apache.xerces.xni.grammars.")), of("WF-22").join(", "));
});
