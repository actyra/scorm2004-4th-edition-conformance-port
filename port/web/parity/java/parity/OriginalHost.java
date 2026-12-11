package parity;

import com.sun.java.browser.plugin2.liveconnect.v1.Bridge;
import com.sun.java.browser.plugin2.liveconnect.v1.ConversionDelegate;
import com.sun.java.browser.plugin2.liveconnect.v1.InvocationDelegate;
import com.sun.java.browser.plugin2.liveconnect.v1.Result;
import java.applet.Applet;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.lang.reflect.Constructor;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;
import netscape.javascript.JSObject;
import sun.plugin2.liveconnect.JavaClass;

/**
 * The original's side of the parity document (web/parity/run.ts): ADL's own applet classes, from the
 * installer's unmodified jars, run on Java 8 for pages that are open in Chrome. What the Java plug-in did
 * between a page and an applet is done here over a pipe: web/parity/original-server.ts starts this process and
 * passes lines between it and the page's stand-in (web/parity/original-jvm.ts).
 *
 * A line in, fields parted by tabs: C id applet class window (make the applet and run init), S id applet
 * (start), X id applet (stop and destroy), M id applet method value... (the page calls a method), A id value
 * (the page's answer to a J), E id value (the page's error for a J).
 * A line out: R id value, or F id text (the call's result, or its error's toString()), and J id object
 * operation value... (an applet's JSObject call, which the page is to perform).
 * A value: n, s<text>, b0, b1, i<int>, d<double>, o<page object's number>:<its String(value)>, v (void). Text is
 * escaped as %XXXX per UTF-16 unit.
 *
 * Calls from the page run on one thread; while such a call waits for the page to perform a J, calls the page
 * makes inside it run on that thread too, nested, as the plug-in ran them. start() gets its own thread, as on
 * the plug-in (SCORTEDriver.start() spins until the log applet is registered). A thread ADL starts waits for
 * its own J's answer.
 *
 * A method is chosen and its arguments converted by the plug-in's own JavaClass and DefaultConversionDelegate
 * (plugin.jar), as oracle/liveconnect-oracle.js does.
 */
public final class OriginalHost {
    private static PrintStream out;
    private static final BlockingQueue<String[]> main = new LinkedBlockingQueue<String[]>();
    private static final Map<String, BlockingQueue<String[]>> waiting = new HashMap<String, BlockingQueue<String[]>>();
    private static final AtomicInteger nextCall = new AtomicInteger(1);
    private static final Map<String, Applet> applets = new HashMap<String, Applet>();
    private static Thread mainThread;
    private static Bridge bridge;

    private OriginalHost() {
    }

    public static void main(String[] args) throws Exception {
        out = System.out;
        // What ADL's classes print goes to the log, not into the pipe.
        System.setOut(System.err);
        mainThread = Thread.currentThread();
        // The machine ADL's classes see is the one the port's page host gives its own (web/host/jvm.ts HOST_PROPERTIES):
        // the JVM sets java.version itself, so these are set once it has started.
        for (String name : System.getProperties().stringPropertyNames()) {
            if (name.startsWith("parity.") && !name.equals("parity.user.dir")) {
                System.setProperty(name.substring(7), System.getProperty(name));
            }
        }
        Class<?> d = Class.forName("sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo$DefaultConversionDelegate");
        Constructor<?> c = d.getDeclaredConstructor(Class.forName("sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo"));
        c.setAccessible(true);
        bridge = new PluginBridge((ConversionDelegate) c.newInstance(new Object[] {null}));
        Thread reader = new Thread("pipe") {
            public void run() {
                read();
            }
        };
        reader.setDaemon(true);
        reader.start();
        send("READY", System.getProperty("java.version"));
        while (true) {
            handle(main.take());
        }
    }

    private static void read() {
        try {
            BufferedReader in = new BufferedReader(new InputStreamReader(System.in, "US-ASCII"));
            for (String line = in.readLine(); line != null; line = in.readLine()) {
                String[] f = line.split("\t", -1);
                if (f[0].equals("A") || f[0].equals("E")) {
                    BlockingQueue<String[]> q;
                    synchronized (waiting) {
                        q = waiting.remove(f[1]);
                    }
                    (q == null ? main : q).put(f);
                } else {
                    main.put(f);
                }
            }
        } catch (Exception e) {
            e.printStackTrace();
        }
        Runtime.getRuntime().halt(0);
    }

    private static synchronized void send(String... fields) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < fields.length; i++) {
            if (i > 0) {
                b.append('\t');
            }
            b.append(fields[i]);
        }
        out.print(b.append('\n'));
        out.flush();
    }

    private static void handle(String[] f) {
        try {
            if (f[0].equals("C")) {
                Applet a = (Applet) Class.forName(f[3]).newInstance();
                applets.put(f[2], a);
                JSObject.windows.put(a, new PageObject(f[4], ""));
                a.init();
                send("R", f[1], "v");
            } else if (f[0].equals("S") || f[0].equals("X")) {
                life(applets.get(f[2]), f[0].equals("S"));
                send("R", f[1], "v");
            } else if (f[0].equals("M")) {
                Applet a = applets.get(f[2]);
                Object[] args = new Object[f.length - 4];
                for (int i = 0; i < args.length; i++) {
                    args[i] = value(f[i + 4]);
                }
                Result[] r = new Result[1];
                new JavaClass(a.getClass(), bridge).invoke(f[3], a, args, false, false, r);
                Object v = r[0].value();
                send("R", f[1], v == Void.TYPE ? "v" : text(v));
            } else {
                throw new IllegalStateException("unexpected line " + f[0]);
            }
        } catch (Throwable e) {
            Throwable t = e instanceof java.lang.reflect.InvocationTargetException && e.getCause() != null ? e.getCause() : e;
            t.printStackTrace();
            send("F", f[1], escape(t.toString()));
        }
    }

    private static void life(final Applet a, final boolean start) {
        new Thread("applet") {
            public void run() {
                if (start) {
                    a.start();
                } else {
                    a.stop();
                    a.destroy();
                }
            }
        }.start();
    }

    /** Has the page perform one operation on one of its objects, and waits for its answer. */
    private static Object page(String object, String op, Object... args) {
        String id = String.valueOf(nextCall.getAndIncrement());
        boolean onMain = Thread.currentThread() == mainThread;
        BlockingQueue<String[]> mine = new LinkedBlockingQueue<String[]>();
        if (!onMain) {
            synchronized (waiting) {
                waiting.put(id, mine);
            }
        }
        String[] f = new String[4 + args.length];
        f[0] = "J";
        f[1] = id;
        f[2] = object;
        f[3] = op;
        for (int i = 0; i < args.length; i++) {
            f[4 + i] = text(args[i]);
        }
        send(f);
        try {
            while (true) {
                String[] got = (onMain ? main : mine).take();
                if ((got[0].equals("A") || got[0].equals("E")) && got[1].equals(id)) {
                    if (got[0].equals("E")) {
                        throw new RuntimeException("netscape.javascript.JSException: " + unescape(got[2]));
                    }
                    return value(got[2]);
                }
                handle(got);
            }
        } catch (InterruptedException e) {
            throw new RuntimeException(e);
        }
    }

    private static Object value(String s) {
        switch (s.charAt(0)) {
            case 's':
                return unescape(s.substring(1));
            case 'b':
                return Boolean.valueOf(s.equals("b1"));
            case 'i':
                return Integer.valueOf(s.substring(1));
            case 'd':
                return Double.valueOf(s.substring(1));
            case 'o':
                int at = s.indexOf(':');
                return new PageObject(s.substring(1, at), unescape(s.substring(at + 1)));
            default:
                return null;
        }
    }

    private static String text(Object v) {
        if (v == null) {
            return "n";
        }
        if (v instanceof Boolean) {
            return ((Boolean) v).booleanValue() ? "b1" : "b0";
        }
        if (v instanceof Number) {
            return "d" + v;
        }
        if (v instanceof PageObject) {
            return "o" + ((PageObject) v).number + ":";
        }
        if (v instanceof String || v instanceof Character) {
            return "s" + escape(v.toString());
        }
        throw new IllegalArgumentException("the parity bridge passes no " + v.getClass().getName());
    }

    private static String escape(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c >= '0' && c <= '9' || c == ' ' || c == '.' || c == '_' || c == '-') {
                b.append(c);
            } else {
                b.append(String.format("%%%04x", (int) c));
            }
        }
        return b.toString();
    }

    private static String unescape(String s) {
        StringBuilder b = new StringBuilder();
        for (int i = 0; i < s.length(); i++) {
            if (s.charAt(i) == '%') {
                b.append((char) Integer.parseInt(s.substring(i + 1, i + 5), 16));
                i += 4;
            } else {
                b.append(s.charAt(i));
            }
        }
        return b.toString();
    }

    /** An object of a page: its window, or what one of the operations below answered. */
    private static final class PageObject extends JSObject {
        final String number;
        private final String shown;

        PageObject(String number, String shown) {
            this.number = number;
            this.shown = shown;
        }

        public Object call(String methodName, Object[] args) {
            Object[] all = new Object[1 + (args == null ? 0 : args.length)];
            all[0] = methodName;
            for (int i = 1; i < all.length; i++) {
                all[i] = args[i - 1];
            }
            return page(number, "call", all);
        }

        // The plug-in's interface: the code is the applet's own, run in its page.
        public Object eval(String s) {
            return page(number, "eval", s);
        }

        public Object getMember(String name) {
            return page(number, "getMember", name);
        }

        public void setMember(String name, Object value) {
            page(number, "setMember", name, value);
        }

        public void removeMember(String name) {
            page(number, "removeMember", name);
        }

        public Object getSlot(int index) {
            return page(number, "getSlot", Integer.valueOf(index));
        }

        public void setSlot(int index, Object value) {
            page(number, "setSlot", Integer.valueOf(index), value);
        }

        public String toString() {
            return shown;
        }
    }

    /** The plug-in's conversions, with its one default delegate (LiveConnectSupport.PerAppletInfo). */
    private static final class PluginBridge implements Bridge {
        private final ConversionDelegate delegate;

        PluginBridge(ConversionDelegate delegate) {
            this.delegate = delegate;
        }

        public void register(InvocationDelegate d) {
        }

        public void unregister(InvocationDelegate d) {
        }

        public void register(ConversionDelegate d) {
        }

        public void unregister(ConversionDelegate d) {
        }

        public int conversionCost(Object value, Object type) {
            return delegate.conversionCost(value, type);
        }

        public Object convert(Object value, Object type) throws Exception {
            Object[] got = new Object[1];
            if (delegate.convert(value, type, got)) {
                return got[0];
            }
            throw new IllegalArgumentException("Object " + value + " can not be converted to " + type);
        }
    }
}
