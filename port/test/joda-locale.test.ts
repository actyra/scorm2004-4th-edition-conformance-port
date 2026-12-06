/**
 * GJLocaleSymbols, the Joda cycle's third batch, against the original jar: every step of
 * oracle/scenarios/joda-locale.json, replayed on the translation, must equal oracle/golden/joda-locale.json
 * (recorded from joda-time-1.1.jar on Java 8 by oracle/call-oracle.js). The Locales are the port's
 * java.util.Locale (src/java/Locale.ts), made by the replay from its constructor table.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import "../src/org/joda/time/cycle.ts"; // the Joda class cycle, in its order (src/org/joda/time/cycle.ts)
import { JavaDateFormatSymbols, JavaLocale } from "../src/java/Locale.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/joda-locale.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/joda-locale.json", import.meta.url));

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

test("DateFormatSymbols refuses a Locale whose names the port does not carry, and the replay a JDK constructor it does not list", () => {
  for (const [lang, country] of [["en", ""], ["en", "GB"], ["de", "DE"]]) {
    assert.throws(() => JavaDateFormatSymbols.new$O(JavaLocale.new$SS(lang, country)), /DateFormatSymbols for the locale .* is not supported by the port/);
  }
  const s: Scenario = { name: "harness", steps: [{ new: "java.util.Locale", desc: "(Ljava/lang/String;)V", args: ["en"] }] };
  assert.throws(() => replay(s), /JDK constructor java\.util\.Locale\(Ljava\/lang\/String;\)V is not supported/);
});
