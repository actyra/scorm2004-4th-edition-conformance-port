package portoracle.agent;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.lang.instrument.ClassFileTransformer;
import java.lang.instrument.Instrumentation;
import java.security.ProtectionDomain;
import java.util.ArrayList;
import java.util.List;

/**
 * The oracle's clock, made a host input (docs/design/translation-conventions.md section 4, "The clock").
 * A Java agent (java.lang.instrument, public API in Java 8) that, in the classes below, sends every call of
 * System.currentTimeMillis() to portoracle.Clock.currentTimeMillis(), which answers the time a scenario
 * pinned. Nothing else in a class changes.
 *
 * Which classes: java.util.Date (its no-argument constructor is this(System.currentTimeMillis())),
 * java.util.GregorianCalendar and sun.util.locale.provider.CalendarProviderImpl (the
 * paths of Calendar.getInstance() and new GregorianCalendar() that take "now"), and every class under
 * org/adl/ (SCORTETester calls System.currentTimeMillis() itself; ledger/jdk-surface.json). Any other
 * class keeps the real clock: the JVM's own timing (logging records, waits, Nashorn's Date) must not stop.
 *
 * How: a class file's call names a Methodref constant (class System, name and type
 * currentTimeMillis()J). The agent appends two constants, the Utf8 "portoracle/Clock" and a Class naming
 * it, and points each such Methodref at the new Class. Every instruction, offset, attribute and stack map
 * stays byte for byte (a stack map names classes by constant index, and no existing index moves), and the
 * method's descriptor is unchanged, so the verifier sees the same code calling a static method of the same
 * type. oracle/probes/clock-probe.js runs this rewrite over the runtime's and the ADL jars' class files
 * and lists what it changes.
 *
 * In classes under org/adl/ only, two more static calls are sent elsewhere the same way, to
 * portoracle.Dialogs (oracle/stubs/portoracle/Dialogs.java): System.exit(int) and
 * JOptionPane.showMessageDialog(Component, Object, String, int), which ADL's MessageBox calls. The first would
 * end the recording JVM, the second waits on a person; the stub logs each call for the recording instead.
 * Each target class gets its own Utf8 and Class constants, appended in the order of the rules, the clock's
 * first, so a class that calls only the clock is rewritten byte for byte as before.
 *
 * A class already loaded when the agent starts (java.util.Date is) is retransformed; retransformation
 * may change a constant pool. Any failure halts the JVM: a recording must never go on with a real clock
 * where a pinned one was meant.
 */
public final class ClockAgent {
    private ClockAgent() {
    }

    /** Whether the agent rewrites the class with this internal name. */
    public static boolean wanted(String name) {
        return name.equals("java/util/Date")
            || name.equals("java/util/GregorianCalendar")
            || name.equals("sun/util/locale/provider/CalendarProviderImpl")
            || name.startsWith("org/adl/");
    }

    public static void premain(String agentArgs, Instrumentation inst) {
        ClassFileTransformer t = new ClassFileTransformer() {
            public byte[] transform(ClassLoader loader, String name, Class<?> redefined, ProtectionDomain pd, byte[] bytes) {
                if (name == null || !wanted(name)) {
                    return null;
                }
                try {
                    byte[] out = redirect(name, bytes);
                    if (out != null) {
                        portoracle.Clock.noteRewritten(name);
                    }
                    return out;
                } catch (Throwable e) {
                    System.err.println("ClockAgent: cannot rewrite " + name + ": " + e);
                    Runtime.getRuntime().halt(70);
                    return null;
                }
            }
        };
        inst.addTransformer(t, true);
        List<Class<?>> loaded = new ArrayList<Class<?>>();
        for (Class<?> c : inst.getAllLoadedClasses()) {
            if (!c.isArray() && !c.isPrimitive() && wanted(c.getName().replace('.', '/'))) {
                loaded.add(c);
            }
        }
        try {
            if (!loaded.isEmpty()) {
                inst.retransformClasses(loaded.toArray(new Class<?>[0]));
            }
        } catch (Throwable e) {
            System.err.println("ClockAgent: cannot retransform " + loaded + ": " + e);
            Runtime.getRuntime().halt(70);
        }
    }

    /** A static call the agent sends elsewhere: owner, name and descriptor, and the class that answers it. */
    private static final String[][] CLOCK = {{"java/lang/System", "currentTimeMillis", "()J", "portoracle/Clock"}};

    /**
     * The calls sent elsewhere in classes under org/adl/ only: the clock, and what the original shows the person
     * at the machine or does to the JVM (oracle/stubs/portoracle/Dialogs.java). Each is a static method, so the
     * stand-in has the same name and descriptor and the instruction stays as it is.
     */
    private static final String[][] ADL = {
        {"java/lang/System", "currentTimeMillis", "()J", "portoracle/Clock"},
        {"java/lang/System", "exit", "(I)V", "portoracle/Dialogs"},
        {"javax/swing/JOptionPane", "showMessageDialog", "(Ljava/awt/Component;Ljava/lang/Object;Ljava/lang/String;I)V", "portoracle/Dialogs"},
    };

    /** The class file of the class with this internal name, rewritten as the agent does, or null when unchanged. */
    public static byte[] redirect(String name, byte[] b) throws IOException {
        return redirect(b, name.startsWith("org/adl/") ? ADL : CLOCK);
    }

    /**
     * The class file with each Methodref to System.currentTimeMillis()J sent to portoracle/Clock, or null
     * when it has none (the clock rule alone, as for java.util.Date; oracle/probes/clock-probe.js).
     */
    public static byte[] redirect(byte[] b) throws IOException {
        return redirect(b, CLOCK);
    }

    /**
     * The class file with each Methodref matching a rule pointed at the rule's class, or null when none
     * matches. Per class the rules name: a Utf8 and a Class constant appended, in the order of the rules.
     */
    private static byte[] redirect(byte[] b, String[][] rules) throws IOException {
        ByteArrayInputStream bin = new ByteArrayInputStream(b);
        DataInputStream in = new DataInputStream(bin);
        if (in.readInt() != 0xCAFEBABE) {
            throw new IOException("not a class file");
        }
        in.readUnsignedShort(); // minor
        in.readUnsignedShort(); // major
        int count = in.readUnsignedShort();
        int poolStart = 10;
        int[] tag = new int[count];
        String[] utf = new String[count];
        int[] a = new int[count];
        int[] bb = new int[count];
        int[] at = new int[count]; // offset of the entry's first index (a), for Methodrefs
        for (int i = 1; i < count; i++) {
            int pos = b.length - bin.available();
            int t = in.readUnsignedByte();
            tag[i] = t;
            switch (t) {
                case 1:
                    utf[i] = in.readUTF();
                    break;
                case 3:
                case 4:
                    in.readInt();
                    break;
                case 5:
                case 6:
                    in.readLong();
                    i++;
                    break;
                case 7:
                case 8:
                case 16:
                case 19:
                case 20:
                    a[i] = in.readUnsignedShort();
                    break;
                case 9:
                case 10:
                case 11:
                case 12:
                case 17:
                case 18:
                    at[i] = pos + 1;
                    a[i] = in.readUnsignedShort();
                    bb[i] = in.readUnsignedShort();
                    break;
                case 15:
                    in.readUnsignedByte();
                    in.readUnsignedShort();
                    break;
                default:
                    throw new IOException("constant " + i + ": unknown tag " + t);
            }
        }
        int poolEnd = b.length - bin.available();
        List<Integer> targets = new ArrayList<Integer>();
        List<String> owners = new ArrayList<String>();
        List<String> targetOwner = new ArrayList<String>();
        for (int i = 1; i < count; i++) {
            if (tag[i] != 10) {
                continue;
            }
            int cls = a[i];
            int nat = bb[i];
            if (tag[cls] != 7 || tag[nat] != 12) {
                continue;
            }
            for (String[] r : rules) {
                if (r[0].equals(utf[a[cls]]) && r[1].equals(utf[a[nat]]) && r[2].equals(utf[bb[nat]])) {
                    targets.add(i);
                    targetOwner.add(r[3]);
                    if (!owners.contains(r[3])) {
                        owners.add(r[3]);
                    }
                    break;
                }
            }
        }
        if (targets.isEmpty()) {
            return null;
        }
        // The owners in rule order, so a class's appended constants do not depend on which call comes first.
        List<String> ordered = new ArrayList<String>();
        for (String[] r : rules) {
            if (owners.contains(r[3]) && !ordered.contains(r[3])) {
                ordered.add(r[3]);
            }
        }
        if (count + 2 * ordered.size() > 0xFFFF) {
            throw new IOException("constant pool full");
        }
        byte[] pool = new byte[poolEnd - poolStart];
        System.arraycopy(b, poolStart, pool, 0, pool.length);
        for (int k = 0; k < targets.size(); k++) {
            int newClass = count + 2 * ordered.indexOf(targetOwner.get(k)) + 1;
            int off = at[targets.get(k)] - poolStart;
            pool[off] = (byte) (newClass >> 8);
            pool[off + 1] = (byte) newClass;
        }
        ByteArrayOutputStream bout = new ByteArrayOutputStream(b.length + 32);
        DataOutputStream out = new DataOutputStream(bout);
        out.write(b, 0, 8);
        out.writeShort(count + 2 * ordered.size());
        out.write(pool);
        for (int k = 0; k < ordered.size(); k++) {
            out.writeByte(1);
            out.writeUTF(ordered.get(k));
            out.writeByte(7);
            out.writeShort(count + 2 * k);
        }
        out.write(b, poolEnd, b.length - poolEnd);
        out.flush();
        return bout.toByteArray();
    }
}
