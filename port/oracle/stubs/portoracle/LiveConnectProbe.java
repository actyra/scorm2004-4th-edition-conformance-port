/*
 * For oracle/liveconnect-oracle.js: the class the Java 8 plug-in's own LiveConnect code
 * (sun.plugin2.liveconnect.JavaClass, with LiveConnectSupport's DefaultConversionDelegate) calls, one method
 * per parameter shape ADL's page applets have (web/host/applet-methods.ts): String, boolean, File, several of
 * them, and none; and Boolean, the box, which the port models too though no page applet has it; returns of String, a null String, boolean and void; one static method; one mixed-case name
 * (the plug-in's lower-case lookup); one pair of overloads (its choice by conversion cost). Each method answers
 * what it was given, so the record shows each conversion's result. web/host/liveconnect.ts's replay test
 * (test/liveconnect.test.ts) has the same methods.
 */
package portoracle;

import java.io.File;

public class LiveConnectProbe {
    private static String show(String s) {
        return s == null ? "null" : "\"" + s + "\"";
    }

    public String s(String a) {
        return "s(" + show(a) + ")";
    }

    public String z(boolean a) {
        return "z(" + a + ")";
    }

    public String zb(Boolean a) {
        return "zb(" + a + ")";
    }

    public String f(File a) {
        return "f(" + (a == null ? "null" : "a File") + ")";
    }

    public String sz(String a, boolean b) {
        return "sz(" + show(a) + ", " + b + ")";
    }

    public String zzz(boolean a, boolean b, boolean c) {
        return "zzz(" + a + ", " + b + ", " + c + ")";
    }

    public String ssss(String a, String b, String c, String d) {
        return "ssss(" + show(a) + ", " + show(b) + ", " + show(c) + ", " + show(d) + ")";
    }

    public String none() {
        return "none()";
    }

    public String nothing() {
        return null;
    }

    public boolean yes() {
        return true;
    }

    public boolean no() {
        return false;
    }

    public void v(String a) {
    }

    public static String st(String a) {
        return "st(" + show(a) + ")";
    }

    public String getPath() {
        return "getPath()";
    }

    public String o(String a) {
        return "o(String " + show(a) + ")";
    }

    public String o(boolean a) {
        return "o(boolean " + a + ")";
    }
}
