/**
 * What step 3 of docs/design/cp-xml.md section 6 rests on: the Xerces methods ADL's DOM parse and ADL's calls on the
 * Document run on Java 8 (oracle/dom-touched.json, scripts/dom-touched.ts), and the facts its plan is made from:
 *  - the trace's driver calls every DOM and Xerces member ADL's classes refer to, so the trace does not depend on
 *    where the corpus leads ADL's code;
 *  - no layer of the DOM refers to a later one (scripts/dom-layers.ts);
 *  - no code of the suite can add an event listener or set the parser's DOMBuilderFilter.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { loadLedger } from "../ledger/check.ts";
import { layerOf, upwardReferences } from "../scripts/dom-layers.ts";
import { DOM_TOUCHED_PATH } from "../scripts/dom-touched.ts";
import { domRequired } from "../scripts/sax-frontier.ts";
import { buildDomJdkTodo, DOM_JDK_TODO_PATH, serializeSaxJdkTodo } from "../scripts/sax-jdk.ts";
import { groupTouched, type SaxTouched } from "../scripts/sax-touched.ts";
import { XERCES_SLICE_PATH, type XercesSlice } from "../scripts/xerces-slice.ts";

const touched = JSON.parse(readFileSync(DOM_TOUCHED_PATH, "utf8")) as SaxTouched;
const slice = JSON.parse(readFileSync(XERCES_SLICE_PATH, "utf8")) as XercesSlice;
const surface = JSON.parse(readFileSync(new URL("../ledger/jdk-surface.json", import.meta.url), "utf8")) as { units: Record<string, string[]> };
const driver = readFileSync(new URL("../oracle/DomParseDriver.java", import.meta.url), "utf8");

test("the record is a sorted set of members of the slice, grouped by class", () => {
  const lines = Object.entries(touched.executed).flatMap(([c, ms]) => ms.map((m) => `${c}#${m}`));
  assert.deepEqual(touched.executed, groupTouched([...lines].reverse()));
  assert.deepEqual([Object.keys(touched.executed).length, new Set(lines).size, lines.length], [108, 671, 671]);
  assert.deepEqual(lines.filter((l) => !(slice.classes[l.split("#")[0]]?.members ?? []).includes(l.slice(l.indexOf("#") + 1))), []);
});

test("the driver calls every DOM and Xerces member ADL's classes refer to, all of them the CP test's", () => {
  const used = Object.entries(surface.units).flatMap(([unit, refs]) => refs.filter((r) => /^org\/(w3c\/dom|apache\/xerces)\//.test(r)).map((r) => ({ unit, r })));
  const members = [...new Set(used.map((u) => u.r))].sort();
  assert.equal(members.length, 30);
  // A w3c.dom member is called as written; a Xerces one through the Method of its name, or newInstance.
  const missing = members.filter((r) => {
    const name = /\.([^.:]+):/.exec(r)![1];
    if (name === "<init>") return !driver.includes('Class.forName("org.apache.xerces.parsers.DOMParser"') || !driver.includes("raw.newInstance()");
    return r.startsWith("org/w3c/") ? !driver.includes(`.${name}(`) : !driver.includes(`getMethod("${name}"`);
  });
  assert.deepEqual(missing, []);
  const tests = new Map(loadLedger().units.map((u) => [u.id, u.tests]));
  for (const { unit } of used) assert.deepEqual(tests.get(unit), ["cp"], unit);
});

test("no layer refers to a later one", () => {
  assert.deepEqual(upwardReferences(), []);
  const count = (l: string): number => [...domRequired().members.keys()].filter((c) => layerOf(c) === l).length;
  assert.deepEqual(["core", "document", "deferred", "parser"].map(count), [29, 7, 16, 2]);
  // Every class has one: layerOf throws otherwise. DOMErrorHandlerWrapper is made by CoreDocumentImpl's constructor.
  assert.equal(layerOf("org.apache.xerces.util.DOMErrorHandlerWrapper"), "core");
  assert.throws(() => layerOf("org.apache.xerces.impl.xs.XMLSchemaValidator"), /is in no layer/);
});

test("NodeImpl.cloneNode's clone() runs CoreDocumentImpl's override", () => {
  // It calls java.lang.Object.clone() on `this`, which the frontier once took for an array's.
  assert.ok(domRequired().members.get("org.apache.xerces.dom.CoreDocumentImpl")!.includes("clone()Ljava/lang/Object;"));
});

test("nothing in the suite turns mutation events on, or sets a DOMBuilderFilter", () => {
  const has = (cls: string, member: string): boolean => (slice.classes[`org.apache.xerces.${cls}`]?.members ?? []).some((m) => m.startsWith(member));
  // DocumentImpl.setEventListeners, the one writer of true into mutationEvents, and addEventListener, its caller.
  assert.ok(has("dom.DocumentImpl", "setMutationEvents("));
  for (const m of ["setEventListeners(", "addEventListener("]) for (const c of ["DocumentImpl", "CoreDocumentImpl", "NodeImpl"]) assert.ok(!has(`dom.${c}`, m), `${c}.${m}`);
  // DOMBuilderImpl, the one class that sets fDOMFilter.
  assert.ok(has("parsers.AbstractDOMParser", "fDOMFilter:"));
  assert.ok(slice.classes["org.apache.xerces.parsers.DOMBuilderImpl"] === undefined);
});

test("the list of JDK members step 3 needs is what its inputs give", () => {
  const text = readFileSync(DOM_JDK_TODO_PATH, "utf8");
  assert.equal(text, serializeSaxJdkTodo(buildDomJdkTodo()));
  const todo = JSON.parse(text) as { classes: number; referenced: number; missing: Record<string, string[]> };
  assert.deepEqual([todo.classes, todo.referenced, Object.keys(todo.missing).length], [155, 248, 26]);
});
