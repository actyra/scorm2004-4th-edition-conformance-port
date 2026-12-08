/**
 * The Xerces methods ADL's SAX parse executes (oracle/sax-touched.json, scripts/sax-touched.ts; docs/design/cp-xml.md
 * section 6, step 2), recorded exactly by a JDI tracer, and how it agrees with the records it is checked against:
 *  - every executed member is one the slice (ledger/xerces-slice.json) reaches for its class: the slice is
 *    sound for the SAX parse (it was not until #93 added AccessController's callbacks);
 *  - the classes with an executed member are the verifier-off class set (oracle/sax-loaded.json) less the
 *    classes that declare no code at all, the interfaces;
 *  - it is a set, sorted, and the members step 2 takes from it are named here.
 * It says which methods ran, not which branches: the coverage gate still needs Java 8 scenarios for the
 * branches of a translated method that the corpus does not take.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SAX_TOUCHED_PATH, groupTouched, type SaxTouched } from "../scripts/sax-touched.ts";
import { SAX_LOADED_PATH, union, type SaxLoaded } from "../scripts/sax-loaded.ts";
import { loadXercesClasses, XERCES_SLICE_PATH, type XercesSlice } from "../scripts/xerces-slice.ts";

const touched = JSON.parse(readFileSync(SAX_TOUCHED_PATH, "utf8")) as SaxTouched;
const slice = JSON.parse(readFileSync(XERCES_SLICE_PATH, "utf8")) as XercesSlice;
const off = union((JSON.parse(readFileSync(SAX_LOADED_PATH, "utf8")) as SaxLoaded).runs.find((r) => r.verifier === "off")!);
const X = "org.apache.xerces.";
const executed = Object.entries(touched.executed);

test("the record is a sorted set of members, grouped by class", () => {
  assert.equal(touched.format, 1);
  const lines = executed.flatMap(([c, ms]) => ms.map((m) => `${c}#${m}`));
  assert.deepEqual(touched.executed, groupTouched([...lines].reverse()));
  assert.equal(new Set(lines).size, lines.length);
  assert.deepEqual([executed.length, lines.length], [82, 476]);
});

test("every executed member is one the slice reaches for its class", () => {
  const outside = executed.flatMap(([c, ms]) => ms.filter((m) => !(slice.classes[c]?.members ?? []).includes(m)).map((m) => `${c}#${m}`));
  assert.deepEqual(outside, []);
  // The four the slice missed before #93: actions AccessController.doPrivileged runs.
  for (const n of [1, 2, 3, 4]) assert.ok(touched.executed[`${X}util.SecuritySupport12$${n}`]?.includes("run()Ljava/lang/Object;"), `SecuritySupport12$${n}`);
});

test("the classes with an executed member are the verifier-off set less those that declare no code", () => {
  assert.deepEqual(Object.keys(touched.executed).filter((c) => !off.includes(c)), []);
  const info = loadXercesClasses();
  const without = off.filter((c) => !(c in touched.executed));
  // Each declares no method with code: an interface without a static initializer.
  assert.deepEqual(without.filter((c) => info.get(c)!.methods.some((m) => m.code)), []);
  assert.ok(without.every((c) => slice.classes[c].interface), without.filter((c) => !slice.classes[c].interface).join(", "));
  assert.equal(without.length, 33);
});

test("the members step 2 starts from are among those that ran", () => {
  const ran = (c: string, m: string) => (touched.executed[X + c] ?? []).includes(m);
  // XMLChar's tables are built, and names are checked against them.
  assert.ok(ran("util.XMLChar", "<clinit>()V"));
  assert.ok(ran("util.XMLChar", "isContent(I)Z"));
  // Malformed inputs format their messages through XMLMessageFormatter and the error reporter.
  assert.ok(ran("impl.msg.XMLMessageFormatter", "formatMessage(Ljava/util/Locale;Ljava/lang/String;[Ljava/lang/Object;)Ljava/lang/String;"));
  // Fewer methods run than the slice reaches in the same classes: the slice's entry points are the whole CP
  // test, schema validation included, so step 2 takes the methods that ran, not each class whole.
  const all = executed.reduce((n, [, ms]) => n + ms.length, 0);
  const reachable = off.reduce((n, c) => n + slice.classes[c].members.filter((k) => k.includes("(")).length, 0);
  assert.ok(all < reachable, `${all} executed of ${reachable} the slice reaches in the same classes`);
});
