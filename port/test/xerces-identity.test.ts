/**
 * Java compares references where the port's `===` on strings compares content. In the Xerces methods the SAX
 * parse runs and in every translated Xerces method (the fixpoint of step 2 translates methods the parse never
 * ran, #118), the reference comparisons (scripts/xerces-identity.ts reads them from the jar) must be exactly
 * the sites ledger/xerces-identity.json classifies, each method with its reason:
 *  - kind "interned": every String operand is an interned constant, a SymbolTable symbol or null, so Java's
 *    == and the port's === agree, and dropping String.intern (ledger/jdk-shims.json) changes nothing;
 *  - kind "object": the operands are not strings, and the method's translation settles the comparison.
 * A site the jar has and the file does not (a member newly recorded as executed, or newly translated) fails
 * here until it is classified.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { identitySites, touchedMethods } from "../scripts/xerces-identity.ts";
import { loadLedger, measure, XERCES_LIBRARY } from "../ledger/check.ts";

interface Classified {
  sites: string[];
  kind: "interned" | "object";
  reason: string;
}
const file = JSON.parse(readFileSync(new URL("../ledger/xerces-identity.json", import.meta.url), "utf8")) as { methods: Record<string, Classified> };
/** The methods the parse runs, with every translated Xerces method added (a member tag on a method key). */
function scope(): Record<string, string[]> {
  const out = new Map(Object.entries(touchedMethods()).map(([c, ks]) => [c, new Set(ks)]));
  const ledger = loadLedger();
  const coverage = measure(ledger);
  for (const u of ledger.units) {
    if (u.library !== XERCES_LIBRARY || u.kind !== "java-class") continue;
    const cls = u.id.slice("java:".length);
    for (const m of u.members) {
      if (!m.key.includes("(") || !coverage.marks.has(`${u.id}#${m.key}`)) continue;
      if (!out.has(cls)) out.set(cls, new Set());
      out.get(cls)!.add(m.key);
    }
  }
  return Object.fromEntries([...out].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([c, ks]) => [c, [...ks].sort()]));
}
const scanned = identitySites(scope());

test("the translated methods widen the parse's: the two the fixpoint added are scanned, and the parse's alone miss them", () => {
  const ctx = "org.apache.xerces.util.NamespaceSupport$Context#getURI(Ljava/lang/String;)Ljava/lang/String;";
  const idx = "org.apache.xerces.util.XMLAttributesImpl#getIndex(Ljava/lang/String;Ljava/lang/String;)I";
  const parseOnly = identitySites();
  assert.deepEqual([ctx in parseOnly, idx in parseOnly], [false, false]);
  assert.deepEqual([scanned[ctx], scanned[idx]], [["ne@23"], ["eq@48"]]);
});

test("the classified sites are the reference comparisons the jar has, method by method", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(file.methods).map(([m, c]) => [m, c.sites])), scanned);
  assert.deepEqual([Object.keys(scanned).length, Object.values(scanned).flat().length], [39, 131]);
});

test("each method has a kind and a reason; the non-string comparisons are XMLMessageFormatter's Locale and the DOM's nodes", () => {
  for (const [m, c] of Object.entries(file.methods)) {
    assert.ok(c.kind === "interned" || c.kind === "object", `${m}: kind ${c.kind}`);
    assert.ok(c.reason.length > 40, `${m}: no reason`);
  }
  const objects = Object.entries(file.methods).filter(([, c]) => c.kind === "object");
  const dom = objects.filter(([m]) => m.startsWith("org.apache.xerces.dom."));
  assert.deepEqual(objects.filter((o) => !dom.includes(o)).map(([m, c]) => [m.slice(0, m.indexOf("#")), c.sites]), [["org.apache.xerces.impl.msg.XMLMessageFormatter", ["eq@12"]]]);
  // One DOM method compares two strings by reference, and both are symbols: the rest compare nodes, documents and nulls.
  assert.deepEqual([dom.length, dom.flatMap(([, c]) => c.sites).length], [15, 37]);
  assert.deepEqual(Object.entries(file.methods).filter(([m, c]) => m.startsWith("org.apache.xerces.dom.") && c.kind !== "object").map(([m]) => m), ["org.apache.xerces.dom.DeferredDocumentImpl#lookupElementDefinition(Ljava/lang/String;)I"]);
  const strings = Object.values(file.methods).filter((c) => c.kind === "interned").flatMap((c) => c.sites);
  assert.equal(strings.length, 93);
});

test("the String.intern shim's evidence names this file and the count", () => {
  const shims = JSON.parse(readFileSync(new URL("../ledger/jdk-shims.json", import.meta.url), "utf8")) as Record<string, string>;
  const intern = shims["java/lang/String.intern:()Ljava/lang/String;"];
  assert.match(intern, /ledger\/xerces-identity\.json, 93 sites/);
  assert.match(intern, /test\/xerces-identity\.test\.ts/);
});
