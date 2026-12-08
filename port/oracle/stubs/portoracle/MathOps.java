package portoracle;

/**
 * Floating-point evidence for the Joda slice, computed by the JVM (oracle/jdk-oracle.js cases "logBits"
 * and "digitCountRuns"). Nashorn would run a script's arithmetic as its own; these run Java's.
 */
public final class MathOps {
    /** Joda-Time 1.1 FormatUtils: private static final double LOG_10 = Math.log(10); */
    private static final double LOG_10 = Math.log(10);

    private MathOps() {
    }

    /** The raw bits of Math.log(Double.parseDouble(d)), as decimal text. */
    public static String logBits(String d) {
        return Long.toString(Double.doubleToRawLongBits(Math.log(Double.parseDouble(d))));
    }

    /**
     * FormatUtils.appendPaddedInteger's digit count for every int from..to (inclusive), exactly as Joda
     * computes it for a value of 10000 or more, (int) (Math.log(value) / LOG_10) + 1, as runs
     * "count:length,count:length,...", in order.
     */
    public static String digitCountRuns(int from, int to) {
        StringBuilder out = new StringBuilder();
        int last = -1;
        int run = 0;
        for (long v = from; v <= to; v++) {
            int digits = (int) (Math.log((int) v) / LOG_10) + 1;
            if (digits != last && run > 0) {
                out.append(last).append(':').append(run).append(',');
                run = 0;
            }
            last = digits;
            run++;
        }
        if (run > 0) out.append(last).append(':').append(run);
        return out.toString();
    }
}
