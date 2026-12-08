/**
 * The duration-field batch of the Joda cycle against the original jar: every step of
 * oracle/scenarios/joda-durations.json, replayed on the translations, must equal
 * oracle/golden/joda-durations.json (recorded from joda-time-1.1.jar on Java 8 by oracle/call-oracle.js,
 * with identity hash codes pinned to 1 by run-oracle.ts). BaseDurationField and DecoratedDurationField are
 * abstract: their members run under PreciseDurationField and ScaledDurationField.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/DurationFieldType.ts";
import "../src/org/joda/time/field/UnsupportedDurationField.ts";
import "../src/org/joda/time/field/FieldUtils.ts";
import "../src/org/joda/time/field/BaseDurationField.ts";
import "../src/org/joda/time/field/PreciseDurationField.ts";
import "../src/org/joda/time/field/MillisDurationField.ts";
import "../src/org/joda/time/field/DecoratedDurationField.ts";
import "../src/org/joda/time/field/ScaledDurationField.ts";
import { diff, loadJson, paramDescriptors, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/joda-durations.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/joda-durations.json", import.meta.url));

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

test("paramDescriptors splits primitives, arrays and class types", () => {
  assert.deepEqual(paramDescriptors("()V"), []);
  assert.deepEqual(paramDescriptors("(JI)J"), ["J", "I"]);
  assert.deepEqual(paramDescriptors("(Lorg/joda/time/DurationField;Lorg/joda/time/DurationFieldType;I)V"), ["Lorg/joda/time/DurationField;", "Lorg/joda/time/DurationFieldType;", "I"]);
  assert.deepEqual(paramDescriptors("([J[[Ljava/lang/String;Z)V"), ["[J", "[[Ljava/lang/String;", "Z"]);
});

/** A one-step scenario calling FieldUtils.safeToInt(J) with the given argument. */
const safeToInt = (arg: unknown): Scenario => ({ name: "harness", steps: [{ static: "org.joda.time.field.FieldUtils", method: "safeToInt", desc: "(J)I", args: [arg] }] });

test("a long argument past 2^53, or a malformed or out-of-range {long}, is a harness error, as in the oracle", () => {
  assert.throws(() => replay(safeToInt(2 ** 53)), /not a safe integer/);
  assert.throws(() => replay(safeToInt({ long: "12x" })), /decimal text/);
  assert.throws(() => replay(safeToInt({ long: 5 })), /decimal text/);
  assert.throws(() => replay(safeToInt({ long: "9223372036854775808" })), /outside the long range/);
  assert.throws(() => replay(safeToInt({ long: "-9223372036854775809" })), /outside the long range/);
  const notLong: Scenario = { name: "harness", steps: [{ static: "org.joda.time.field.FieldUtils", method: "safeAdd", desc: "(II)I", args: [{ long: "1" }, 2] }] };
  assert.throws(() => replay(notLong), /\{long\} argument for parameter type I/);
  // A ref no earlier step named, as an argument: a harness error, not whatever passing undefined would do.
  const unknownRef: Scenario = { name: "harness", steps: [{ new: "org.joda.time.field.PreciseDurationField", desc: "(Lorg/joda/time/DurationFieldType;J)V", args: [{ ref: "nowhere" }, 1000] }] };
  assert.throws(() => replay(unknownRef), /unknown ref nowhere/);
  // The edges themselves are longs, not harness errors.
  assert.deepEqual(replay(safeToInt({ long: "-9223372036854775808" })), [{ thr: "java.lang.ArithmeticException: Value cannot fit in an int: -9223372036854775808" }]);
  assert.deepEqual(replay(safeToInt(2 ** 53 - 1)), [{ thr: "java.lang.ArithmeticException: Value cannot fit in an int: 9007199254740991" }]);
});
