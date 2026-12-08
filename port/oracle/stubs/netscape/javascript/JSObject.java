/*
 * Oracle-only stand-in for the browser's netscape.javascript.JSObject (Java Plug-in / LiveConnect).
 *
 * ADL's classes call JSObject.getWindow(applet) and then call()/eval() on that applet's page. Netscape's
 * java40.jar in legacy/ declares the abstract methods but not getWindow, and the JRE 8 plugin.jar version
 * refuses to work outside a browser ("This method should not be used unless loaded from plugin.jar").
 * This class keeps the same abstract surface, so ADL's call sites link unchanged, and resolves getWindow
 * from a table the oracle script fills: each applet maps to the recording window of the page it sits in
 * (SCORTEDriver -> the SCO test page, LogManagerInterfaceApplet -> Log.htm). Unmapped applets get `window`.
 *
 * Build: javac --release 8 -d <out> JSObject.java, then run the JVM with -Xbootclasspath/p:<out> so this
 * class wins over plugin.jar's. java40.jar is never put on the classpath.
 */
package netscape.javascript;

import java.applet.Applet;
import java.util.IdentityHashMap;
import java.util.Map;

public abstract class JSObject {
    /** Fallback page object, returned for applets that have no entry in {@link #windows}. */
    public static JSObject window;

    /** Page object per applet instance; the oracle fills this before the applet asks for its window. */
    public static final Map<Applet, JSObject> windows = new IdentityHashMap<Applet, JSObject>();

    protected JSObject() {
    }

    public static synchronized JSObject getWindow(Applet applet) {
        JSObject w = windows.get(applet);
        return w != null ? w : window;
    }

    public abstract Object call(String methodName, Object[] args);

    public abstract Object eval(String s);

    public abstract Object getMember(String name);

    public abstract void setMember(String name, Object value);

    public abstract void removeMember(String name);

    public abstract Object getSlot(int index);

    public abstract void setSlot(int index, Object value);
}
