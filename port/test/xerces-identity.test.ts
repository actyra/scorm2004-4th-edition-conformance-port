/**
 * Java compares references where the port's `===` on strings compares content. In the Xerces methods the SAX
 * parse runs, the reference comparisons (scripts/xerces-identity.ts reads them from the jar) must be exactly
 * the sites ledger/xerces-identity.json classifies, each method with its reason:
 *  - kind "interned": every String operand is an interned constant, a SymbolTable symbol or null, so Java's
 *    == and the port's === agree, and dropping String.intern (ledger/jdk-shims.json) changes nothing;
 *  - kind "object": the operands are not strings, and the method's translation settles the comparison.
 * A site the jar has and the file does not (a member newly recorded as executed) fails here until it is
 * classified.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { identitySites } from "../scripts/xerces-identity.ts";

interface Classified {
  sites: string[];
  kind: "interned" | "object";
  reason: string;
}
const file = JSON.parse(readFileSync(new URL("../ledger/xerces-identity.json", import.meta.url), "utf8")) as { methods: Record<string, Classified> };
const scanned = identitySites();

test("the classified sites are the reference comparisons the jar has, method by method", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(file.methods).map(([m, c]) => [m, c.sites])), scanned);
  assert.deepEqual([Object.keys(scanned).length, Object.values(scanned).flat().length], [11, 44]);
});

test("each method has a kind and a reason; the one non-string comparison is XMLMessageFormatter's Locale", () => {
  for (const [m, c] of Object.entries(file.methods)) {
    assert.ok(c.kind === "interned" || c.kind === "object", `${m}: kind ${c.kind}`);
    assert.ok(c.reason.length > 40, `${m}: no reason`);
  }
  const objects = Object.entries(file.methods).filter(([, c]) => c.kind === "object");
  assert.deepEqual(objects.map(([m, c]) => [m.slice(0, m.indexOf("#")), c.sites]), [["org.apache.xerces.impl.msg.XMLMessageFormatter", ["eq@12"]]]);
  const strings = Object.values(file.methods).filter((c) => c.kind === "interned").flatMap((c) => c.sites);
  assert.equal(strings.length, 43);
});

test("the String.intern shim's evidence names this file and the count", () => {
  const shims = JSON.parse(readFileSync(new URL("../ledger/jdk-shims.json", import.meta.url), "utf8")) as Record<string, string>;
  const intern = shims["java/lang/String.intern:()Ljava/lang/String;"];
  assert.match(intern, /ledger\/xerces-identity\.json, 43 sites/);
  assert.match(intern, /test\/xerces-identity\.test\.ts/);
});
