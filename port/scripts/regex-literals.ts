/**
 * Collects every regular expression ADL's Java hands to the JDK: the pattern argument of String.split,
 * replaceAll, replaceFirst, matches and of Pattern.compile / Pattern.matches, in every decompiled class
 * the ledger lists. Writes oracle/regex-literals.json (committed), which the jdk oracle's cases are built
 * from, so the shim is checked on exactly the patterns the original uses.
 *
 *   npm run decompile            (once; port/decompiled is not committed)
 *   node --experimental-strip-types scripts/regex-literals.ts
 *
 * A pattern that is not a string literal (a variable, a concatenation) is listed under "dynamic" with
 * its file and line: those call sites need a decision when their class is translated.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadLedger, PORT_ROOT } from "../ledger/check.ts";

const CFR = join(PORT_ROOT, "decompiled", "cfr");
const OUT = join(PORT_ROOT, "oracle", "regex-literals.json");

const CALL = /(?:\.(split|replaceAll|replaceFirst|matches)|Pattern\.(compile|matches))\(\s*/g;
const LITERAL = /^"((?:[^"\\]|\\.)*)"\s*[,)]/;

/** A Java string literal's value. */
function unescapeJava(s: string): string {
  return s.replace(/\\(u+[0-9a-fA-F]{4}|[0-7]{1,3}|.)/g, (_m, e: string) => {
    if (e[0] === "u") return String.fromCharCode(parseInt(e.replace(/^u+/, ""), 16));
    if (/^[0-7]/.test(e)) return String.fromCharCode(parseInt(e, 8));
    return ({ n: "\n", t: "\t", r: "\r", f: "\f", b: "\b" } as Record<string, string>)[e] ?? e;
  });
}

interface Site {
  file: string;
  line: number;
  call: string;
}

const literals = new Map<string, { tests: Set<string>; sites: Site[] }>();
const dynamic: (Site & { text: string })[] = [];

const ledger = loadLedger();
for (const u of ledger.units) {
  if (u.kind !== "java-class" || u.id.includes("$")) continue; // inner classes live in the outer file
  if (u.library !== undefined) continue; // ADL's call sites only; a library slice's JDK use is in joda-slice.json
  const cls = u.id.slice("java:".length);
  const jar = u.locations[0].replace(/\.jar$/, "");
  const file = join(CFR, jar, ...cls.split(".")) + ".java";
  if (!existsSync(file)) throw new Error(`missing decompiled source ${file}; run npm run decompile`);
  const text = readFileSync(file, "utf8");
  const rel = `decompiled/cfr/${jar}/${cls.split(".").join("/")}.java`;
  for (const m of text.matchAll(CALL)) {
    const at = m.index + m[0].length;
    const line = text.slice(0, m.index).split("\n").length;
    const call = m[1] ?? "Pattern." + m[2];
    const lit = LITERAL.exec(text.slice(at, at + 2000));
    if (lit) {
      const value = unescapeJava(lit[1]);
      const e = literals.get(value) ?? { tests: new Set<string>(), sites: [] };
      u.tests.forEach((t) => e.tests.add(t));
      e.sites.push({ file: rel, line, call });
      literals.set(value, e);
    } else {
      dynamic.push({ file: rel, line, call, text: text.slice(at, text.indexOf("\n", at)).trim().slice(0, 120) });
    }
  }
}

const out = {
  generator: "scripts/regex-literals.ts",
  literals: [...literals]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([pattern, e]) => ({ pattern, tests: [...e.tests].sort(), sites: e.sites })),
  dynamic,
};
writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`${out.literals.length} literal patterns, ${dynamic.length} dynamic call sites -> ${OUT}`);
