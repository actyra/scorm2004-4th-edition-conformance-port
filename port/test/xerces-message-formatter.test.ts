/**
 * Xerces's XMLMessageFormatter against the original jar: every step of
 * oracle/scenarios/xerces-message-formatter.json, replayed on the translation, must equal
 * oracle/golden/xerces-message-formatter.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js). With it, src/java/MessageFormat.ts's refusals, which no Java catch may take.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/java/Locale.ts";
import { messageFormat } from "../src/java/MessageFormat.ts";
import { JavaDate } from "../src/java/Date.ts";
import { caught } from "../src/java/runtime.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-message-formatter.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-message-formatter.json", import.meta.url));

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

test("the golden holds the cases the scenarios were written for", () => {
  const all = golden.scenarios.flatMap((s) => s.results.map((r) => JSON.stringify(r)));
  // The missing key's message is the key itself (Xerces passes it as the message), and a null key is
  // getString's NullPointerException, which the MissingResourceException catch does not take.
  assert.ok(all.includes(JSON.stringify({ thr: "java.util.MissingResourceException: NoSuchMessageKey" })));
  assert.ok(all.includes(JSON.stringify({ thr: "java.lang.NullPointerException" })));
  // Formatted against not: one quote against two.
  assert.ok(all.includes(JSON.stringify({ ret: "The ' = ' character must follow \"{0}\" in the XML declaration." })));
  assert.ok(all.includes(JSON.stringify({ ret: "The '' = '' character must follow \"{0}\" in the XML declaration." })));
  // The reload by reference: the equal but distinct Locale is not the first one.
  const reload = golden.scenarios.find((s) => s.name.includes("by Locale reference"))!.results.map((r) => JSON.stringify(r));
  assert.ok(reload.includes(JSON.stringify({ ret: false })));
});

test("no XMLMessages pattern throws in Java 8's MessageFormat (the FormatFailed catch is dead)", () => {
  // The jdk-oracle cases put every value of XMLMessages.properties through MessageFormat.format with five
  // arguments and with none (oracle/jdk-cases.ts messageFormatCases); the exemption in XMLMessageFormatter.ts
  // rests on none of them throwing.
  const cases = (JSON.parse(readFileSync(new URL("../oracle/jdk-cases.json", import.meta.url), "utf8")) as { fn: string; pattern?: string | null; args?: unknown[] | null }[]);
  const results = (JSON.parse(readFileSync(new URL("../oracle/jdk-golden.json", import.meta.url), "utf8")) as { results: ({ ret: unknown } | { thr: string })[] }).results;
  const sample = "An internal error occurred while formatting the following message:\n  ";
  const first = cases.findIndex((c) => c.fn === "messageFormat" && c.pattern === sample);
  assert.ok(first > 0);
  // From the bundle's first value (the case before FormatFailed's) to the end: three cases per value.
  const start = first - 3;
  const bundle = cases.slice(start).filter((c) => c.fn === "messageFormat" && c.args !== null);
  assert.equal(bundle.length, 213 * 2);
  for (let i = start; i < cases.length; i++) {
    if (cases[i].fn !== "messageFormat" || cases[i].args === null) continue;
    assert.ok("ret" in results[i], `case ${i} throws: ${JSON.stringify(results[i])}`);
  }
});

test("MessageFormat refuses what the port has no formatter for, past every Java catch", () => {
  const refusals: [string, unknown[]][] = [
    ["{0,number}", ["1"]],
    ["{0,foo}", ["1"]],
    ["{0, date }", ["1"]],
    ["{0}", [1]],
    ["{0}", [1n]],
    ["{0}", [true]],
    ["{0}", [JavaDate.new$J(0n)]],
  ];
  for (const [pattern, args] of refusals) {
    let thrown: unknown = undefined;
    try {
      messageFormat(pattern, args);
    } catch (e) {
      thrown = e;
    }
    assert.ok(thrown instanceof Error && /not supported by the port/.test(thrown.message), `${pattern} ${String(args[0])}`);
    // caught(e, "Exception"), the translation of catch (Exception), rethrows it.
    assert.throws(() => caught(thrown, "Exception"), (e) => e === thrown);
  }
  // An argument that is not referenced is not looked at.
  assert.equal(messageFormat("{1}", [1, "b"]), "b");
});

test("org.apache.xerces.impl.msg.XMLMessageFormatter: the tagged members are those the SAX parse runs, and the fields they read", () => {
  const cls = "org.apache.xerces.impl.msg.XMLMessageFormatter";
  const executed = (JSON.parse(readFileSync(new URL("../oracle/sax-touched.json", import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed;
  const text = readFileSync(new URL("../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts", import.meta.url), "utf8");
  const tagged = [...text.matchAll(/^\s*\/\/ @port java:org\.apache\.xerces\.impl\.msg\.XMLMessageFormatter(#\S+)?$/gm)].map((m) => m[1] ?? "(unit)");
  assert.deepEqual(tagged.sort(), [...executed[cls], "fLocale:Ljava/util/Locale;", "fResourceBundle:Ljava/util/ResourceBundle;"].map((m) => "#" + m).sort());
});
