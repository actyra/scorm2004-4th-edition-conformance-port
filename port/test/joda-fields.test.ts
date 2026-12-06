/**
 * The date-time-field batch of the Joda cycle against the original jar: every step of
 * oracle/scenarios/joda-fields.json, replayed on the translations, must equal oracle/golden/joda-fields.json
 * (recorded from joda-time-1.1.jar on Java 8 by oracle/call-oracle.js). DateTimeField, BaseDateTimeField,
 * PreciseDurationDateTimeField and DecoratedDateTimeField are abstract: their members run under the concrete
 * fields. Two test doubles (test/lib/doubles.ts) stand in for inputs no translated class makes yet.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/DurationFieldType.ts";
import "../src/org/joda/time/DateTimeFieldType.ts";
import "../src/org/joda/time/IllegalFieldValueException.ts";
import "../src/org/joda/time/field/FieldUtils.ts";
import "../src/org/joda/time/field/PreciseDurationField.ts";
import "../src/org/joda/time/field/MillisDurationField.ts";
import "../src/org/joda/time/field/UnsupportedDurationField.ts";
import "../src/org/joda/time/field/ScaledDurationField.ts";
import "../src/org/joda/time/field/PreciseDateTimeField.ts";
import "../src/org/joda/time/field/UnsupportedDateTimeField.ts";
import "../src/org/joda/time/field/OffsetDateTimeField.ts";
import "../src/org/joda/time/field/DividedDateTimeField.ts";
import "../src/org/joda/time/field/RemainderDateTimeField.ts";
import "../src/org/joda/time/field/ZeroIsMaxDateTimeField.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/joda-fields.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/joda-fields.json", import.meta.url));

test("golden matches the scenario file", () => {
  assert.deepEqual(
    golden.scenarios.map((s) => [s.name, s.results.length]),
    scenarios.map((s) => [s.name, s.steps.length]),
  );
});

scenarios.forEach((scenario, k) => {
  test(`${scenario.name}: ${scenario.steps.length} calls equal the original`, () => {
    const got = replay(scenario);
    const problems = diff(scenario, golden.scenarios[k].results, got);
    assert.equal(problems.length, 0, problems.join("\n"));
  });
});

const IFVE = "org.joda.time.IllegalFieldValueException";
const CM4 = "(Ljava/lang/String;Ljava/lang/Number;Ljava/lang/Number;Ljava/lang/Number;)Ljava/lang/String;";

test("a Number argument that is not an int, or an unknown double, is a harness error, as in the oracle", () => {
  for (const v of [1.5, 2147483648, -2147483649, Number.NaN]) {
    const s: Scenario = { name: "harness", steps: [{ static: IFVE, method: "createMessage", desc: CM4, args: ["f", v, 0, 1] }] };
    assert.throws(() => replay(s), /Number argument .* is not an int/);
  }
  // The ends of the int range are Integers, not harness errors.
  const edges: Scenario = { name: "harness", steps: [{ static: IFVE, method: "createMessage", desc: CM4, args: ["f", -2147483648, null, 2147483647] }] };
  assert.deepEqual(replay(edges), [{ ret: "Value -2147483648 for f must not be larger than 2147483647" }]);
  assert.throws(() => replay({ name: "harness", steps: [{ double: "noSuchDouble" }] }), /unknown double noSuchDouble/);
});
