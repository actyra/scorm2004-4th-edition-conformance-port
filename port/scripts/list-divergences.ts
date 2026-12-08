/**
 * Lists the JDK parity cases where the shim knowingly differs from Java 8, into
 * oracle/known-divergences.json, and checks the claim made for them: every one of them has a capital
 * sigma whose word contains a supplementary character (casing.ts isFinalCased; the BreakIterator
 * surrogate-pair behavior is not ported). test/jdk-shim.test.ts then requires the mismatches to be
 * exactly this list, so the divergence can neither grow nor quietly shrink.
 *
 *   node --experimental-strip-types scripts/list-divergences.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { javaToLowerCase } from "../src/java/casing.ts";

const PORT = resolve(import.meta.dirname, "..");
type Case = { fn: string; s?: string | null };
const cases = JSON.parse(readFileSync(join(PORT, "oracle/jdk-cases.json"), "utf8")) as Case[];
const golden = JSON.parse(readFileSync(join(PORT, "oracle/jdk-golden.json"), "utf8")) as { results: { ret?: number[] }[] };

const REASON =
  "Final sigma next to a supplementary character: JDK 8u's word BreakIterator restarts mid-surrogate-pair in isBoundary(i) = following(i - 1) == i (casing.ts isFinalCased).";

const out: { fn: string; s: string; reason: string }[] = [];
cases.forEach((c, i) => {
  if (c.fn !== "toLowerCase" || typeof c.s !== "string") return;
  const want = golden.results[i].ret;
  if (want === undefined) return;
  if (String.fromCharCode(...want) === javaToLowerCase(c.s)) return;
  const supplementary = /[\ud800-\udbff][\udc00-\udfff]/.test(c.s);
  if (!c.s.includes("Σ") || !supplementary) {
    throw new Error(`list-divergences: case #${i} differs outside the documented class: ${JSON.stringify(c.s)}`);
  }
  out.push({ fn: c.fn, s: c.s, reason: REASON });
});
writeFileSync(join(PORT, "oracle/known-divergences.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`${out.length} known divergences, all in the documented class`);
