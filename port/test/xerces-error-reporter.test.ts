/**
 * Xerces's XMLErrorReporter against the original jar: every step of
 * oracle/scenarios/xerces-error-reporter.json, replayed on the translation, must equal
 * oracle/golden/xerces-error-reporter.json (recorded from xercesImpl.jar on Java 8 by
 * oracle/call-oracle.js, with System.err recorded per step: the handler and manager doubles print there).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/org/adl/validator/packagechecker/parsers/SchematronResultContentHandler.ts";
import "../src/org/apache/xerces/impl/XMLErrorReporter.ts";
import "../src/org/apache/xerces/impl/msg/XMLMessageFormatter.ts";
import "../src/java/Locale.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-error-reporter.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-error-reporter.json", import.meta.url));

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
  const all = golden.scenarios.flatMap((s) => s.results.map((r) => ({ thr: r.thr, err: r.err, ret: r.ret })));
  // Each severity reached the handler, and a fatal error both threw after it and did not.
  for (const m of ["warning d ", "error d ", "fatalError d "]) assert.ok(all.some((r) => r.err?.startsWith(m)), m);
  assert.ok(all.some((r) => r.err?.startsWith("fatalError ") && r.thr !== undefined));
  assert.ok(all.some((r) => r.err?.startsWith("fatalError ") && r.thr === undefined));
  // The message a domain with no formatter gives, with a null argument.
  assert.ok(all.some((r) => r.err === "warning d k :::::-1:-1:d#k?null&b&null\r\n"));
  // The manager's own exception comes through from getProperty, and nothing a script wrapped it in.
  assert.ok(all.some((r) => r.thr === "org.apache.xerces.xni.XNIException: unknown http://apache.org/xml/properties/internal/error-handler"));
  assert.ok(all.every((r) => r.thr === undefined || !/\.js:/.test(r.thr)));
  assert.ok(all.some((r) => r.thr === "java.lang.ClassCastException: org.adl.validator.packagechecker.parsers.SchematronResultContentHandler cannot be cast to org.apache.xerces.xni.parser.XMLErrorHandler"));
  // reset's catch: getFeature threw, and reset went on.
  const reset = golden.scenarios.find((s) => s.name === "XMLErrorReporter: reset")!;
  const at = scenarios.find((s) => s.name === "XMLErrorReporter: reset")!.steps.findIndex((s) => s.method === "reset" && JSON.stringify(s.args) === JSON.stringify([{ ref: "noFeature" }]));
  assert.deepEqual([reset.results[at].thr, reset.results[at + 1].ret, reset.results[at - 2].ret], [undefined, false, true]);
});

test("org.apache.xerces.impl.XMLErrorReporter: the tagged members are those the SAX parse runs, the fields they read, and getLocale", () => {
  const cls = "org.apache.xerces.impl.XMLErrorReporter";
  const executed = (JSON.parse(readFileSync(new URL("../oracle/sax-touched.json", import.meta.url), "utf8")) as { executed: Record<string, string[]> }).executed;
  const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;
  const text = readFileSync(new URL("../src/org/apache/xerces/impl/XMLErrorReporter.ts", import.meta.url), "utf8");
  const tagged = [...text.matchAll(/^\s*\/\/ @port java:org\.apache\.xerces\.impl\.XMLErrorReporter(#\S+)?$/gm)].map((m) => m[1] ?? "(unit)");
  const fields = slice[cls].members.filter((m) => !m.includes("("));
  // getLocale(): the parse does not run it, but XMLEntityManager.createReader calls it (#113).
  assert.deepEqual(tagged.sort(), [...executed[cls], ...fields, "getLocale()Ljava/util/Locale;"].map((m) => "#" + m).sort());
});

for (const [cls, file] of [
  ["org.apache.xerces.util.MessageFormatter", "util/MessageFormatter.ts"],
  ["org.apache.xerces.xni.parser.XMLComponent", "xni/parser/XMLComponent.ts"],
  ["org.apache.xerces.xni.parser.XMLComponentManager", "xni/parser/XMLComponentManager.ts"],
]) {
  test(`${cls}: an interface with no slice member, so its unit tag only`, () => {
    const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[]; interface: boolean }> }).classes;
    assert.deepEqual([slice[cls].interface, slice[cls].members], [true, []]);
    const tags = [...readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8").matchAll(/^\s*\/\/ @port java:(\S+)$/gm)].map((m) => m[1]);
    assert.deepEqual(tags, [cls]);
  });
}
