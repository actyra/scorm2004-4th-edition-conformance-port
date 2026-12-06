/**
 * The carried jar resources are the jar's bytes. Independent of scripts/carry-resources.ts: this imports
 * every generated module, decodes it with carriedBytes (the function the port itself uses), hashes the
 * result and compares it with the SHA-256 the ledger recorded from the jar. It also checks that every
 * resource unit of the ledger has a module and that no module exists without a unit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { carriedBytes, carriedLatin1 } from "../src/resources/carried.ts";
import type { CarriedResource } from "../src/resources/carried.ts";
import { loadLedger } from "../ledger/check.ts";

const RES = new URL("../src/resources/", import.meta.url);
const ledger = loadLedger(); // ADL's resources and the Joda zone data (ledger/joda-slice.json "resources")
const units = ledger.units.filter((u) => u.kind === "resource");

/**
 * The modules in src/resources/ (at its top level) that are not one resource each: the two hand-written
 * ones and the generated index. Everything else is one generated module per resource.
 */
const HAND_WRITTEN = ["carried.ts", "bundles.ts", "index.ts"];

function modules(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...modules(p));
    else if (p.endsWith(".ts") && !(dir === root && HAND_WRITTEN.includes(name))) out.push(p);
  }
  return out;
}

const root = RES.pathname.replace(/^\/([A-Za-z]:)/, "$1");
const found = modules(root).map((p) => relative(root, p).split(sep).join("/").replace(/\.ts$/, ""));

test("one module per ledger resource unit, and no others", () => {
  const want = units.map((u) => u.id.slice("resource:".length)).sort();
  assert.deepEqual([...found].sort(), want);
});

test("the index holds every carried module under its jar path, and nothing else", async () => {
  const { CARRIED } = (await import(pathToFileURL(join(root, "index.ts")).href)) as { CARRIED: ReadonlyMap<string, CarriedResource> };
  assert.deepEqual([...CARRIED.keys()].sort(), units.map((u) => u.id.slice("resource:".length)).sort());
  for (const [path, r] of CARRIED) {
    const mod = (await import(pathToFileURL(join(root, ...path.split("/")) + ".ts").href)) as { default: CarriedResource };
    assert.equal(r, mod.default, path);
  }
});

for (const u of units) {
  const path = u.id.slice("resource:".length);
  test(`carried bytes hash to the jar's: ${path}`, async () => {
    const mod = (await import(pathToFileURL(join(root, ...path.split("/")) + ".ts").href)) as { default: CarriedResource };
    const r = mod.default;
    assert.equal(r.path, path);
    assert.equal(r.sha256, u.sha256);
    const bytes = carriedBytes(r);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), u.sha256);
    // Latin-1 view is one char per byte, so it round-trips to the same bytes.
    const text = carriedLatin1(r);
    assert.equal(text.length, bytes.length);
    assert.equal(createHash("sha256").update(Buffer.from(text, "latin1")).digest("hex"), u.sha256);
  });
}
