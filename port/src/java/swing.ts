/**
 * javax.swing, as far as ADL's classes reach it: the JPanel ADL's MessageBox extends, the JFrame it makes as a
 * dialog's parent, and JOptionPane.showMessageDialog(Component, Object, String, int), which shows a modal
 * message box until the person presses OK. Nothing visual is ported here: what a dialog shows is the host's
 * (setHostMessageDialog), as a page is the host's for JSObject. The host decides how to show it; the port
 * gives it the four arguments and waits for nothing, so a host that cannot block (a browser page) shows it
 * and returns, which is what the original does once the person has pressed OK.
 *
 * Evidence: the oracle records each call ADL's code makes, in place of showing it (oracle/stubs/portoracle/
 * Dialogs.java, sent there by oracle/agent/ClockAgent.java), and the replay's double logs the same entry:
 * replay support-verifier.test.ts.
 *
 * What these are not: a real JFrame is a top-level window (made, not shown, by MessageBox), and a real JPanel
 * has a layout and children; the port keeps neither, since no ADL code reads them.
 */
import { JavaComponent } from "./applet.ts";
import { registerClass } from "./classes.ts";

/** The host's message dialog: the parent component (or null), String.valueOf(message), the title, the type. */
export type HostMessageDialog = (parent: JavaComponent | null, message: string, title: string | null, messageType: number) => void;

let messageDialog: HostMessageDialog | null = null;

/** Installs the host's message dialog (null: none, and a dialog is refused). */
export function setHostMessageDialog(d: HostMessageDialog | null): void {
  messageDialog = d;
}

/**
 * javax.swing.JPanel: the base class of ADL's MessageBox, which is the only way the port makes one (no ADL
 * code says new JPanel()). Its constructor keeps nothing here.
 */
export abstract class JavaJPanel extends JavaComponent {
  static override readonly $javaName: string = "javax.swing.JPanel";
  protected init$(): void {
    // super(): javax.swing.JComponent, whose state (a FlowLayout, double buffering) nothing reads.
  }
}

/** javax.swing.JFrame: a dialog's parent. new JFrame() makes a window that is never shown; nothing is kept. */
export class JavaJFrame extends JavaComponent {
  static override readonly $javaName: string = "javax.swing.JFrame";
  static new$(): JavaJFrame {
    return new JavaJFrame();
  }
}

/** javax.swing.JOptionPane: its one static method ADL calls. */
export const JavaJOptionPane = {
  /**
   * showMessageDialog(Component, Object, String, int): the message as String.valueOf gives it (ADL passes a
   * String; null shows "null"), to the host's dialog. Refused without one: a dialog shown to nobody would be a
   * guess at what the person saw.
   */
  showMessageDialog(parent: JavaComponent | null, message: string | null, title: string | null, messageType: number): void {
    if (messageDialog === null) throw new Error("JOptionPane.showMessageDialog: the host has not installed a message dialog (setHostMessageDialog)");
    messageDialog(parent, message === null ? "null" : message, title, messageType);
  },
};

registerClass(JavaJFrame);
