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

/**
 * java.lang.Math.abs(int): the argument negated when it is negative. Negating Integer.MIN_VALUE overflows,
 * so Java returns Integer.MIN_VALUE itself (-2147483648), where JavaScript's Math.abs gives 2147483648.
 * Joda-Time 1.1 reaches that case: BasicWeekyearDateTimeField.set passes Math.abs(year) to
 * verifyValueBounds, and GJMonthOfYearDateTimeField.add(long, int) takes Math.abs of a month count that a
 * caller can make Integer.MIN_VALUE.
 */
export function javaMathAbsInt(a: number): number {
  return (a < 0 ? -a : a) | 0;
}

/**
 * java.lang.Math.abs(long): the argument negated when it is negative, wrapped to 64 bits, so that
 * Long.MIN_VALUE gives Long.MIN_VALUE, as in Java (GJMonthOfYearDateTimeField.add(long, long)).
 */
export function javaMathAbsLong(a: bigint): bigint {
  return a < 0n ? BigInt.asIntN(64, -a) : a;
}
