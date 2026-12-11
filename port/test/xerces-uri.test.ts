/**
 * Xerces's URI, XMLResourceIdentifierImpl and XMLEntityDecl against the original jar: every step of
 * oracle/scenarios/xerces-uri.json, replayed on the translation, must equal oracle/golden/xerces-uri.json
 * (recorded from xercesImpl.jar on Java 8 by oracle/call-oracle.js).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import "../src/org/apache/xerces/impl/dtd/XMLEntityDecl.ts";
import "../src/org/apache/xerces/util/URI.ts";
import "../src/org/apache/xerces/util/XMLResourceIdentifierImpl.ts";
import { openCalls } from "../scripts/xerces-open-calls.ts";
import { diff, loadJson, replay } from "./lib/call-replay.ts";
import type { Golden, Scenario } from "./lib/call-replay.ts";

const scenarios = loadJson<Scenario[]>(new URL("../oracle/scenarios/xerces-uri.json", import.meta.url));
const golden = loadJson<Golden>(new URL("../oracle/golden/xerces-uri.json", import.meta.url));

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

/** The text a scenario's toString() gave for the URI made from these arguments, or the exception. */
function result(name: string, args: unknown[]): unknown {
  const k = scenarios.findIndex((s) => s.name === name);
  const at = scenarios[k].steps.findIndex((s) => s.new !== undefined && JSON.stringify(s.args) === JSON.stringify(args));
  assert.ok(at >= 0, `${name}: no step makes ${JSON.stringify(args)}`);
  const made = golden.scenarios[k].results[at];
  if (made.thr !== undefined) return made.thr;
  const as = scenarios[k].steps[at].as;
  const after = scenarios[k].steps.findIndex((s, i) => i > at && s.call === as && s.method === "toString");
  return golden.scenarios[k].results[after].ret;
}

test("the golden holds what the original is kept for", () => {
  const malformed = "org.apache.xerces.util.URI$MalformedURIException: ";
  // A port past an int is no port; one past 65535 that fits an int is refused.
  assert.equal(result("URI: the authority", ["ab://h:99999999999/p"]), "ab://h/p");
  assert.equal(result("URI: the authority", ["ab://h:65536/p"]), malformed + "Invalid port number!");
  // The untrimmed text's digit: " 1" is taken where "1" is not.
  assert.equal(result("URI: the host", ["ab://1"]), malformed + "Host is not a well formed address!");
  assert.equal(result("URI: the host", ["ab:// 1"]), "ab:// 1");
  // RFC 2396 appendix C: a ".." with no segment left to remove stays.
  const c = "URI: relative texts (RFC 2396 appendix C)";
  assert.equal(result(c, [{ ref: "base" }, "g"]), "http://a/b/c/g");
  assert.equal(result(c, [{ ref: "base" }, "../../g"]), "http://a/g");
  assert.equal(result(c, [{ ref: "base" }, "../../../g"]), "http://a/../g");
  // No scenario is all exceptions: each has a step that returned a string or a boolean.
  for (const s of golden.scenarios) assert.ok(s.results.some((r) => r.ret !== undefined && r.ret !== null && typeof r.ret !== "object"), s.name);
});

for (const [cls, file] of [
  ["org.apache.xerces.util.URI", "util/URI.ts"],
  ["org.apache.xerces.util.URI$MalformedURIException", "util/URI.ts"],
  ["org.apache.xerces.util.XMLResourceIdentifierImpl", "util/XMLResourceIdentifierImpl.ts"],
  ["org.apache.xerces.impl.dtd.XMLEntityDecl", "impl/dtd/XMLEntityDecl.ts"],
]) {
  test(`${cls}: the unit tag, and every member the slice reaches`, () => {
    const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;
    const text = readFileSync(new URL(`../src/org/apache/xerces/${file}`, import.meta.url), "utf8");
    const tagged = [...text.matchAll(/^\s*\/\/ @port java:(\S+)$/gm)].map((m) => m[1]).filter((t) => t === cls || t.startsWith(cls + "#"));
    assert.deepEqual(tagged.sort(), [cls, ...slice[cls].members.map((m) => `${cls}#${m}`)].sort());
  });
}

test("what the executed methods call and the SAX parse does not run (scripts/xerces-open-calls.ts)", () => {
  const all = openCalls(["org.apache.xerces.impl.XMLEntityManager"]);
  const of = (cls: string) => all.filter((c) => c.member.startsWith(cls + "#")).map((c) => c.member.slice(cls.length + 1));
  // Every Xerces URI member but its static initializer and equals, which nothing calls by name.
  const slice = (JSON.parse(readFileSync(new URL("../ledger/xerces-slice.json", import.meta.url), "utf8")) as { classes: Record<string, { members: string[] }> }).classes;
  const uri = "org.apache.xerces.util.URI";
  const notCalled = ["<clinit>()V", "equals(Ljava/lang/Object;)Z"];
  assert.deepEqual(of(uri), slice[uri].members.filter((m) => m.includes("(") && !notCalled.includes(m)).sort());
  // The manager's own: the byte stream and external entity branches.
  assert.deepEqual(
    of("org.apache.xerces.impl.XMLEntityManager").map((m) => m.slice(0, m.indexOf("("))),
    ["createReader", "fixURI", "getDeclaredEntities", "getEncodingName", "resolveEntity"],
  );
  assert.equal(all.length, 63);
  // The whole parse's.
  const whole = openCalls();
  assert.deepEqual([whole.length, whole.reduce((n, c) => n + c.instructions, 0)], [338, 9747]);
});
