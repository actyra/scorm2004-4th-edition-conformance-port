/**
 * Every member tag (`@port java:<class>#<key>`) must sit directly above a declaration that uses the name
 * ledger/ts-names.json assigns (scripts/ts-names.ts). Translators never choose names; this test is how
 * that is enforced. A tag may be followed by further tags and comments before its declaration.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tsName } from "../ledger/ts-names.ts";

const SRC = fileURLToPath(new URL("../src/org/", import.meta.url));

function files(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (n.endsWith(".ts")) out.push(p);
  }
  return out;
}

const TAG = /^\s*(?:\/\/|\*|\/\*\*?)\s*@port\s+(java:[^#\s]+)#(\S+)\s*(?:\*\/)?\s*$/;
const DECL = /^\s*(?:(?:export|public|private|protected|static|readonly|declare|abstract|override|async)\s+)*([A-Za-z_$][\w$]*)\s*[(:=<;!?]/;

test("translated members use the names from ledger/ts-names.json", () => {
  const problems: string[] = [];
  let checked = 0;
  for (const f of files(SRC)) {
    const lines = readFileSync(f, "utf8").split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = TAG.exec(line);
      if (!m) return;
      const [, unit, key] = m;
      let j = i + 1;
      while (j < lines.length && (TAG.test(lines[j]) || /^\s*(\/\/|\/\*|\*)/.test(lines[j]))) j++;
      const d = DECL.exec(lines[j] ?? "");
      const want = key === "<clinit>()V" ? "$clinit" : tsName(unit, key);
      const got = d?.[1] === "constructor" ? "constructor" : d?.[1];
      checked++;
      if (got !== want) problems.push(`${relative(SRC, f)}:${j + 1} ${unit}#${key}: declared ${JSON.stringify(got)}, table says ${want}`);
    });
  }
  assert.ok(checked > 0);
  assert.equal(problems.length, 0, problems.join("\n"));
});
