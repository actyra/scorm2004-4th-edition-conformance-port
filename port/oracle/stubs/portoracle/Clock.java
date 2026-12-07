package portoracle;

/**
 * The oracle's clock: what System.currentTimeMillis() returns to the classes oracle/agent/ClockAgent.java
 * rewrites (java.util.Date's no-argument constructor, the Calendar paths that take "now", and every ADL
 * class). A scenario pins it with the System property portoracle.clock (decimal milliseconds since the
 * epoch); while that is unset the real clock answers, and the read is counted, so a harness that needs a
 * deterministic record can check that nothing read the clock unpinned (call-oracle.js does, per scenario).
 *
 * On the boot class path (run-oracle.ts puts .tools/oracle-stubs there), so java.util.Date, loaded by the
 * bootstrap loader, can resolve it.
 */
public final class Clock {
    /** The System property that pins the clock. */
    public static final String PROPERTY = "portoracle.clock";

    private static int unpinnedReads = 0;

    private static final java.util.Set<String> rewritten = new java.util.TreeSet<String>();

    private Clock() {
    }

    /** The pinned time, or the real one (counted) when none is pinned. */
    public static long currentTimeMillis() {
        String v = System.getProperty(PROPERTY);
        if (v != null) {
            return Long.parseLong(v);
        }
        synchronized (Clock.class) {
            unpinnedReads++;
        }
        return System.currentTimeMillis();
    }

    /** How many reads the real clock has answered since the JVM started. */
    public static synchronized int unpinnedReads() {
        return unpinnedReads;
    }

    /** Called by the agent for each class it rewrote (internal name, as "java/util/Date"). */
    public static synchronized void noteRewritten(String internalName) {
        rewritten.add(internalName);
    }

    /** The classes rewritten so far, sorted. */
    public static synchronized String[] rewritten() {
        return rewritten.toArray(new String[0]);
    }
}
