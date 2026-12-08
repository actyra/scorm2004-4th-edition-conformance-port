/**
 * java.lang.Math.log, for the one use the translated code has: Joda-Time 1.1's FormatUtils, which takes
 * the number of decimal digits of an int of 10000 or more as (int) (Math.log(value) / LOG_10) + 1, with
 * LOG_10 = Math.log(10), to decide how many zeros to pad with.
 *
 * This is JavaScript's Math.log, which is NOT bit-identical with Java 8's: HotSpot's intrinsic and V8's
 * fdlibm-derived log differ by one ulp on some arguments (116 of 24,582 measured: near each power of ten
 * from 10^4 to 10^18, and a seeded sample of longs). The digit count is what the slice observes, and it can
 * only change where log(value) / LOG_10 lies within a few ulps of an integer, that is, at or next to a
 * power of ten; jdk-oracle case "digitCountRuns" checks every int within 10000 of each power of ten from
 * 10^4 to 10^9 (all the ints the slice can pass), and "logBits" checks LOG_10 itself and lists, in
 * oracle/known-divergences.json, every measured argument where the two logs differ (each by exactly one
 * ulp). Any other use of Math.log needs evidence of its own.
 */
export function javaMathLog(d: number): number {
  return Math.log(d);
}
