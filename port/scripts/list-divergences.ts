/**
 * Lists the JDK parity cases where the shim knowingly differs from Java 8, into
 * oracle/known-divergences.json, and checks the claim made for each class of them:
 *
 *   toLowerCase: every one has a capital sigma whose word contains a supplementary character
 *   (casing.ts isFinalCased; the BreakIterator surrogate-pair behavior is not ported).
 *
 *   logBits: Math.log(x) differs from Java 8's by exactly one ulp (math.ts: V8's log and HotSpot's
 *   intrinsic round differently on some arguments). The digit count FormatUtils derives from the log is
 *   checked separately, by the digitCountRuns cases, and does not differ.
 *
 * test/jdk-shim.test.ts then requires the mismatches to be exactly this list, so the divergence can
 * neither grow nor quietly shrink.
 *
 *   node --experimental-strip-types scripts/list-divergences.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { javaToLowerCase } from "../src/java/casing.ts";
import { javaMathLog } from "../src/java/math.ts";

const PORT = resolve(import.meta.dirname, "..");
type Case = { fn: string; s?: string | null };
const cases = JSON.parse(readFileSync(join(PORT, "oracle/jdk-cases.json"), "utf8")) as Case[];
const golden = JSON.parse(readFileSync(join(PORT, "oracle/jdk-golden.json"), "utf8")) as { results: { ret?: unknown }[] };

const SIGMA_REASON =
  "Final sigma next to a supplementary character: JDK 8u's word BreakIterator restarts mid-surrogate-pair in isBoundary(i) = following(i - 1) == i (casing.ts isFinalCased).";
const LOG_REASON =
  "Math.log differs from Java 8 by one ulp: V8's log and HotSpot's intrinsic round this argument differently (math.ts). FormatUtils' digit count is unaffected (digitCountRuns cases).";

/** The raw bits of a double, as a signed 64-bit integer. */
function bits(d: number): bigint {
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, d);
  return dv.getBigInt64(0);
}

const out: { fn: string; s: string; reason: string }[] = [];
cases.forEach((c, i) => {
  if (typeof c.s !== "string") return;
  const want = golden.results[i].ret;
  if (want === undefined) return;
  if (c.fn === "toLowerCase") {
    if (String.fromCharCode(...(want as number[])) === javaToLowerCase(c.s)) return;
    const supplementary = /[\ud800-\udbff][\udc00-\udfff]/.test(c.s);
    if (!c.s.includes("Σ") || !supplementary) {
      throw new Error(`list-divergences: case #${i} differs outside the documented class: ${JSON.stringify(c.s)}`);
    }
    out.push({ fn: c.fn, s: c.s, reason: SIGMA_REASON });
  } else if (c.fn === "logBits") {
    const got = bits(javaMathLog(Number(c.s)));
    const java = BigInt(want as string);
    if (got === java) return;
    // Both logs are positive here (every argument is above 1), so adjacent doubles have adjacent bits.
    const ulps = got > java ? got - java : java - got;
    if (ulps !== 1n || java <= 0n) {
      throw new Error(`list-divergences: case #${i} log(${c.s}) differs by ${ulps} ulps, outside the documented class`);
    }
    out.push({ fn: c.fn, s: c.s, reason: LOG_REASON });
  }
});
writeFileSync(join(PORT, "oracle/known-divergences.json"), JSON.stringify(out, null, 2) + "\n");
const by = (fn: string) => out.filter((d) => d.fn === fn).length;
console.log(`${out.length} known divergences (toLowerCase ${by("toLowerCase")}, logBits ${by("logBits")}), all in the documented classes`);
