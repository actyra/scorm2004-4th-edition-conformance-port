/**
 * cp-xml.md section 6 entry 5 (#120) against the original jar: the DTD content models
 * (org.apache.xerces.impl.dtd.models) and the DTD datatype validators (org.apache.xerces.impl.dv and .dv.dtd).
 * Every step of oracle/scenarios/xerces-dtd-dv.json, replayed on the translation, must equal
 * oracle/golden/xerces-dtd-dv.json (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 *
 * DTDDVFactoryImpl is imported because Class.forName finds a translated class only once its module is loaded
 * (src/java/Thread.ts); the tests below pin that lookup and its two refusals.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/apache/xerces/xni/QName.ts";
import "../src/org/apache/xerces/util/AugmentationsImpl.ts";
import "../src/org/apache/xerces/impl/validation/ValidationState.ts";
import "../src/org/apache/xerces/impl/dtd/models/CMStateSet.ts";
import "../src/org/apache/xerces/impl/dtd/models/CMLeaf.ts";
import "../src/org/apache/xerces/impl/dtd/models/CMAny.ts";
import "../src/org/apache/xerces/impl/dtd/models/CMBinOp.ts";
import "../src/org/apache/xerces/impl/dtd/models/CMUniOp.ts";
import "../src/org/apache/xerces/impl/dtd/models/DFAContentModel.ts";
import "../src/org/apache/xerces/impl/dtd/models/MixedContentModel.ts";
import "../src/org/apache/xerces/impl/dtd/models/SimpleContentModel.ts";
import "../src/org/apache/xerces/impl/dv/dtd/DTDDVFactoryImpl.ts";
import "../src/org/apache/xerces/impl/dv/DatatypeException.ts";
import "../src/org/apache/xerces/impl/dv/InvalidDatatypeValueException.ts";
import "../src/org/apache/xerces/impl/dv/DVFactoryException.ts";
import { DTDDVFactory } from "../src/org/apache/xerces/impl/dv/DTDDVFactory.ts";
import { DTDDVFactoryImpl } from "../src/org/apache/xerces/impl/dv/dtd/DTDDVFactoryImpl.ts";
import { JavaClass } from "../src/java/Thread.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-dtd-dv.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-dtd-dv.json", import.meta.url));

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

test("Class.forName finds a loaded translated class and newInstance calls its new$; other names are refused", () => {
  const made = JavaClass.forName("org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl").newInstance();
  assert.ok(made instanceof DTDDVFactoryImpl);
  assert.ok(DTDDVFactory.getInstance$() instanceof DTDDVFactoryImpl);
  // A name the port does not carry, and no name at all: a plain Error, which no Java catch takes.
  assert.throws(() => JavaClass.forName("java.lang.Object"), (e: unknown) => e instanceof Error && /only a translated class whose module is loaded/.test(e.message));
  assert.throws(() => JavaClass.forName(null), (e: unknown) => e instanceof Error && /Class\.forName\(null\)/.test(e.message));
  // A translated class with no no-argument factory (its one constructor takes the item validator).
  const list = JavaClass.forName("org.apache.xerces.impl.dv.dtd.ListDatatypeValidator");
  assert.throws(() => list.newInstance(), (e: unknown) => e instanceof Error && /no no-argument factory/.test(e.message));
});
