/**
 * The classes XMLEntityManager needs before it is translated, and the harness it will be recorded with, against
 * the original jar: every step of oracle/scenarios/xerces-entity-leaves.json, replayed on the translation, must
 * equal oracle/golden/xerces-entity-leaves.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js,
 * with System.err recorded where the doubles print there).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/java/io.ts";
import "../src/java/Locale.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/io/UCSReader.ts";
import "../src/org/apache/xerces/impl/validation/ValidationManager.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import "../src/org/apache/xerces/xni/parser/XMLConfigurationException.ts";
import "../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import "../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";
import { makeDouble } from "./lib/doubles.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-entity-leaves.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-entity-leaves.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} steps equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n").slice(0, 4000));
  });
});

const results = (name: string) => golden.scenarios.find((s) => s.name === name)!.results;

test("the golden holds the cases the scenarios were written for", () => {
  // reset's catch of XNIException took the XMLConfigurationException getFeature threw: the flag, true before, is false.
  const byName = results("XMLComponentManager double: answers by name, through XMLErrorReporter.reset");
  assert.deepEqual([byName[4].ret, byName[6].thr, byName[7].ret], [true, undefined, false]);
  // getProperty's was not caught, and it prints with its own package.
  assert.ok(byName.some((r) => r.thr === "org.apache.xerces.xni.parser.XMLConfigurationException: http://apache.org/xml/properties/internal/error-handler"));
  assert.ok(byName.some((r) => r.thr === "org.apache.xerces.xni.XNIException: unknown http://apache.org/xml/properties/internal/error-handler"));
  // The resolver answered the ref as it was when called, not as it was when made.
  const entity = results("Entity doubles: the handler prints, the resolver prints and answers");
  assert.deepEqual(entity.filter((r) => r.ret === true || r.ret === false).map((r) => r.ret), [true, true, false]);
  // The failing close threw after printing; the other closed quietly.
  const close = results("inputStream double: close throws when asked, through UCSReader.close");
  assert.deepEqual([close[2].thr, close[2].err, close[5].thr], ["java.io.IOException: close", "close\r\n", undefined]);
  // user.dir was the scenario's, both times.
  assert.equal(results("userDir: a fixed folder")[1].ret, "C:\\work\\dir\\a\\b.xml");
  assert.equal(results("userDir: the scenario's own folder")[1].ret, "${FILES}\\sub\\c.xml");
});

test("the replay refuses a double step's keys on the wrong double, and malformed answers, as the oracle does", () => {
  const refs = { h: {} };
  const refusals: [string, Record<string, unknown>, RegExp][] = [
    ["xmlComponentManager", { features: { a: 1 } }, /features must map names to a boolean or "xce"/],
    ["xmlComponentManager", { features: ["a"] }, /features must map names/],
    ["xmlComponentManager", { properties: { a: "h" } }, /properties must map names to a ref, null or "xce"/],
    ["xmlComponentManager", { properties: { a: { ref: "missing" } } }, /properties must map names/],
    ["xmlComponentManager", { properties: { a: { ref: "h", x: 1 } } }, /properties must map names/],
    ["xmlEntityResolver", {}, /resolves must be a ref or null/],
    ["xmlEntityResolver", { resolves: { ref: "missing" } }, /resolves must be a ref or null/],
    ["inputStream", { bytes: "", closes: "rte" }, /closes must be "ioe" when given/],
    ["xmlErrorHandler", { features: {} }, /features and properties belong to the xmlComponentManager double only/],
    ["xmlErrorHandler", { properties: {} }, /features and properties belong to the xmlComponentManager double only/],
    ["xmlEntityResolver", { byId: [] }, /byId must map system ids to a ref or null, without resolves/],
    ["xmlEntityResolver", { byId: { a: { ref: "missing" } } }, /byId must map system ids/],
    ["xmlEntityResolver", { byId: { a: null }, resolves: null }, /byId must map system ids/],
    ["xmlErrorHandler", { resolves: null }, /resolves and byId belong to the xmlEntityResolver double only/],
    ["xmlErrorHandler", { byId: {} }, /resolves and byId belong to the xmlEntityResolver double only/],
    ["xmlErrorHandler", { closes: "ioe" }, /avails and closes belong to the inputStream double only/],
    ["saxErrorHandler", { throws: { other: { ref: "h" } } }, /throws must map warning, error and fatalError to a ref/],
    ["saxErrorHandler", { throws: { warning: { ref: "missing" } } }, /throws must map warning, error and fatalError to a ref/],
    ["saxErrorHandler", { throws: [] }, /throws must map warning, error and fatalError to a ref/],
    ["saxErrorHandler", { source: null }, /source belongs to the saxEntityResolver double only/],
    ["saxEntityResolver", {}, /give exactly one of source, a ref or null, and throws, a ref/],
    ["saxEntityResolver", { source: null, throws: { ref: "h" } }, /give exactly one of source/],
    ["saxEntityResolver", { source: { ref: "missing" } }, /give exactly one of source/],
    ["saxEntityResolver", { throws: null }, /give exactly one of source/],
    ["xmlErrorHandler", { throws: {} }, /throws belongs to the saxErrorHandler, saxEntityResolver and saxHandler doubles only/],
    ["xmlErrorHandler", { source: null }, /source belongs to the saxEntityResolver double only/],
    // #128: the classLoader double.
    ["classLoader", { resources: { a: "h" } }, /resources must map names to a ref or null/],
    ["classLoader", { resources: { a: { ref: "missing" } } }, /resources must map names to a ref or null/],
    ["classLoader", { resources: [] }, /resources must map names to a ref or null/],
    ["classLoader", { loadThrows: { a: null } }, /loadThrows must map class names to a ref/],
    ["classLoader", { loadThrows: { a: { ref: "missing" } } }, /loadThrows must map class names to a ref/],
    ["classLoader", { throws: { ref: "h" } }, /throws belongs to the saxErrorHandler, saxEntityResolver and saxHandler doubles only/],
    ["xmlErrorHandler", { resources: {} }, /resources and loadThrows belong to the classLoader double only/],
    ["inputStream", { bytes: "", loadThrows: {} }, /resources and loadThrows belong to the classLoader double only/],
  ];
  for (const [name, step, msg] of refusals) assert.throws(() => makeDouble(name, step, refs), msg, `${name} ${JSON.stringify(step)}`);
  // The entity doubles refuse a null resource identifier, as the oracle's do.
  const h = makeDouble("xmlEntityHandler") as { startEntity$SOS(n: null, id: null, e: null): void };
  assert.throws(() => h.startEntity$SOS(null, null, null), /a null resource identifier/);
});

test("the replay refuses a userDir that is not a path, and ${FILES} in one without files", () => {
  assert.throws(() => replay({ name: "u", steps: [], userDir: "" }), /userDir must be a path/);
  assert.throws(() => replay({ name: "u", steps: [], userDir: 7 as unknown as string }), /userDir must be a path/);
  assert.throws(() => replay({ name: "u", steps: [], userDir: "${FILES}\\x" }), /\$\{FILES\} in a scenario without files: true/);
});

test("the replay refuses a javaHome that is not a path, and a contextLoader step that names no classLoader double (#128)", () => {
  assert.throws(() => replay({ name: "j", steps: [], javaHome: "" }), /javaHome must be a path/);
  assert.throws(() => replay({ name: "j", steps: [], javaHome: 7 as unknown as string }), /javaHome must be a path/);
  assert.throws(() => replay({ name: "j", steps: [], javaHome: "${FILES}" }), /\$\{FILES\} in a scenario without files: true/);
  for (const contextLoader of ["other", { ref: "missing" }, { ref: "in" }, { ref: "in", x: 1 }, 7]) {
    const steps = [{ double: "inputStream", bytes: "", as: "in" }, { contextLoader }] as unknown as Scenario["steps"];
    assert.throws(() => replay({ name: "c", steps }), /contextLoader step: give "scenario", null or a ref to a classLoader double/, JSON.stringify(contextLoader));
  }
});

/** The members a translated file tags for cls. */
const tagsOf = (cls: string, file: string): string[] =>
  [...readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8").matchAll(/^\s*\/\/ @port java:(\S+)$/gm)]
    .map((m) => m[1])
    .filter((t) => t === cls || t.startsWith(cls + "#"))
    .map((t) => (t === cls ? "(unit)" : t.slice(cls.length + 1)));
const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[]; interface: boolean }> }).classes;

test("org.apache.xerces.xni.parser.XMLConfigurationException: every slice member is tagged", () => {
  const cls = "org.apache.xerces.xni.parser.XMLConfigurationException";
  assert.deepEqual(tagsOf(cls, "xni/parser/XMLConfigurationException.ts").sort(), ["(unit)", ...slice[cls].members].sort());
});

// Whole since #118, which added addValidationState and setEntityState with ValidationState
// (test/xerces-utilities.test.ts replays them).
test("org.apache.xerces.impl.validation.ValidationManager: every slice member is tagged", () => {
  const cls = "org.apache.xerces.impl.validation.ValidationManager";
  assert.deepEqual(tagsOf(cls, "impl/validation/ValidationManager.ts").sort(), ["(unit)", ...slice[cls].members].sort());
});

for (const [cls, file] of [
  ["org.apache.xerces.impl.XMLEntityHandler", "impl/XMLEntityHandler.ts"],
  ["org.apache.xerces.xni.parser.XMLEntityResolver", "xni/parser/XMLEntityResolver.ts"],
]) {
  test(`${cls}: an interface with no slice member, so its unit tag only`, () => {
    assert.deepEqual([slice[cls].interface, slice[cls].members], [true, []]);
    assert.deepEqual(tagsOf(cls, file), ["(unit)"]);
  });
}
