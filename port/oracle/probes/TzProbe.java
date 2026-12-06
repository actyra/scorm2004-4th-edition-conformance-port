import java.util.TimeZone;

/**
 * Shows when Java 8 sets user.timezone: prints the property before and after the first TimeZone.getDefault(),
 * and, given the argument "joda" with joda-time-1.1.jar on the class path, Joda's default zone when
 * DateTimeZone loads before anything else reads the default zone. A Java program, not a jjs script: jjs
 * itself reads the default zone while it starts, so a jjs script finds the property already set.
 *
 *   javac --release 8 -d <out> oracle/probes/TzProbe.java          (any JDK 9 or later)
 *   <java 8>/bin/java -cp <out> TzProbe
 *   <java 8>/bin/java -cp "<out>;<suite lib>/joda-time-1.1.jar" TzProbe joda
 *
 * On jre1.8.0_491, Windows, host zone Eastern (2026-12-06):
 *   before getDefault: user.timezone=[]
 *   TimeZone.getDefault: America/New_York
 *   after getDefault: user.timezone=[America/New_York]
 * and with "joda":
 *   before getDefault: user.timezone=[]
 *   joda default (loaded first): America/New_York
 *   after joda: user.timezone=[America/New_York]
 *   TimeZone.getDefault: America/New_York
 *   after getDefault: user.timezone=[America/New_York]
 * So the property starts as "", not unset (that would print "[null]"), and Joda, loaded first, gets forID("")
 * (which throws), falls back to forTimeZone(TimeZone.getDefault()), and that read writes the property.
 */
public class TzProbe {
    public static void main(String[] args) throws Exception {
        System.out.println("before getDefault: user.timezone=[" + System.getProperty("user.timezone") + "]");
        if (args.length > 0 && args[0].equals("joda")) {
            Class<?> c = Class.forName("org.joda.time.DateTimeZone");
            Object dz = c.getMethod("getDefault").invoke(null);
            System.out.println("joda default (loaded first): " + dz);
            System.out.println("after joda: user.timezone=[" + System.getProperty("user.timezone") + "]");
        }
        TimeZone tz = TimeZone.getDefault();
        System.out.println("TimeZone.getDefault: " + tz.getID());
        System.out.println("after getDefault: user.timezone=[" + System.getProperty("user.timezone") + "]");
    }
}
