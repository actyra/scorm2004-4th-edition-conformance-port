package portoracle;

/**
 * Builds call-oracle argument arrays on the Java side. Nashorn hands any java.lang.Double (or Integer,
 * Float...) that reaches a script back as a JS number, and converting a JS number to Object picks the
 * box from its value (Integer when integral), not from the parameter's type: a Double parameter then
 * gets an Integer and reflection refuses it ("argument type mismatch"). Each setter here boxes for the
 * declared parameter type, and the array never passes through script code.
 */
public final class Box {
    private Box() {
    }

    public static Object[] newArgs(int n) {
        return new Object[n];
    }

    public static void set(Object[] a, int i, Object v) {
        a[i] = v;
    }

    public static void setDouble(Object[] a, int i, double v) {
        a[i] = Double.valueOf(v);
    }

    public static void setFloat(Object[] a, int i, double v) {
        a[i] = Float.valueOf((float) v);
    }

    /** From decimal text, so values beyond 2^53 arrive exactly. */
    public static void setLong(Object[] a, int i, String v) {
        a[i] = Long.valueOf(v);
    }

    public static void setInt(Object[] a, int i, int v) {
        a[i] = Integer.valueOf(v);
    }

    public static void setShort(Object[] a, int i, int v) {
        a[i] = Short.valueOf((short) v);
    }

    public static void setByte(Object[] a, int i, int v) {
        a[i] = Byte.valueOf((byte) v);
    }

    public static void setBoolean(Object[] a, int i, boolean v) {
        a[i] = Boolean.valueOf(v);
    }

    /** The first char of s. */
    public static void setChar(Object[] a, int i, String s) {
        a[i] = Character.valueOf(s.charAt(0));
    }

    /** array[k] = src[si], through reflection, so a box built above reaches a typed array unchanged. */
    public static void arraySet(Object array, int k, Object[] src, int si) {
        java.lang.reflect.Array.set(array, k, src[si]);
    }

    /** v.add(src[si]), for the "vector" step, so a box reaches the Vector unchanged. */
    @SuppressWarnings({"rawtypes", "unchecked"})
    public static void vectorAdd(java.util.Vector v, Object[] src, int si) {
        v.add(src[si]);
    }

    /** f.set(holder, src[si]), for the "set" step (an ADL field assigned directly, as ADL code does). */
    public static void fieldSet(java.lang.reflect.Field f, Object holder, Object[] src, int si) throws IllegalAccessException {
        f.set(holder, src[si]);
    }

    /** Throws e as it is: a script's throw of a Java exception wraps it in Nashorn's own. */
    public static void raise(Throwable e) throws Throwable {
        throw e;
    }
}
