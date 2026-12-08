/**
 * java.applet.Applet, modeled without AWT: the base class of ADL's applets (SCORTEDriver, LMSTestApplet and
 * the others) and the value AppletList keeps. Nothing visual is ported here; the visuals stay with the open
 * UI fidelity question (HANDOFF), as the JSObject page host does.
 *
 * What the original's Applet is that this is not: in the oracle's JVM (not headless) an Applet is a real
 * java.awt.Panel, and its toString() names it with a counter per JVM ("java.applet.Applet[panel0,0,0,0x0,
 * invalid,layout=java.awt.FlowLayout]", then panel1, ...), with its size and layout. No ADL code turns an
 * applet into a string (decompiled/cfr searched 2026-12-07: the getApplet and getApplets callers, and every
 * string built inside the five Applet subclasses), so only the harness could record that text. Both
 * recorders write a java.awt.Component as {"obj": class, "str": "<component>"} instead, as they write an
 * identity hash (translation-conventions.md section 4, "Applets").
 */
import { registerClass } from "./classes.ts";

/**
 * java.awt.Component, modeled only as a type: what an Applet, a JPanel and a JFrame are (src/java/swing.ts).
 * The recorders write any Component as {"obj": class, "str": "<component>"} (above), so the replay tells a
 * component by this class.
 */
export abstract class JavaComponent {
  static readonly $javaName: string = "java.awt.Component";
}

export class JavaApplet extends JavaComponent {
  static override readonly $javaName: string = "java.applet.Applet";
  /** new Applet(): nothing the port keeps. */
  static new$(): JavaApplet {
    return new JavaApplet();
  }
}

registerClass(JavaApplet);
