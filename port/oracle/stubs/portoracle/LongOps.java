package portoracle;

import java.util.Calendar;
import java.util.GregorianCalendar;

/**
 * The JVM's own long instructions for the jdk oracle (oracle/jdk-oracle.js, cases "long" and
 * "calendarMax"). A script cannot do long arithmetic itself: Nashorn turns a long into a double as soon
 * as script code computes with it. Each method here is compiled by javac to the one instruction it
 * names (ladd, lsub, lmul, ldiv, lrem, lshl, lshr, lushr, lcmp, l2i, and irem on two ints), and operands and results cross into
 * the script as decimal text, so nothing passes through a double.
 */
public final class LongOps {
    private LongOps() {
    }

    public static String apply(String op, String a, String b) {
        long x = Long.parseLong(a);
        long y = Long.parseLong(b);
        int n = (int) y;
        if (op.equals("add")) return Long.toString(x + y);
        if (op.equals("sub")) return Long.toString(x - y);
        if (op.equals("mul")) return Long.toString(x * y);
        if (op.equals("div")) return Long.toString(x / y);
        if (op.equals("rem")) return Long.toString(x % y);
        if (op.equals("shl")) return Long.toString(x << n);
        if (op.equals("shr")) return Long.toString(x >> n);
        if (op.equals("ushr")) return Long.toString(x >>> n);
        if (op.equals("cmp")) return Integer.toString(x < y ? -1 : x == y ? 0 : 1);
        if (op.equals("l2i")) return Integer.toString((int) x);
        if (op.equals("abs")) return Long.toString(Math.abs(x));
        // irem on the int operands (SymbolTable's hash % fTableSize): both must be ints.
        if (op.equals("irem")) return Integer.toString(Math.toIntExact(x) % Math.toIntExact(y));
        throw new IllegalArgumentException("unknown op " + op);
    }

    /** new GregorianCalendar(year, month, day).getActualMaximum(field), as DateTimeValidator.validate calls it. */
    public static int calendarMax(int year, int month, int day, int field) {
        Calendar c = new GregorianCalendar(year, month, day);
        return c.getActualMaximum(field);
    }
}
