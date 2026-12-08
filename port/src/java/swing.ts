/**
 * javax.swing, as far as ADL's classes reach it: the JPanel ADL's MessageBox extends, the JFrame it makes as a
 * dialog's parent, JOptionPane.showMessageDialog(Component, Object, String, int), which shows a modal
 * message box until the person presses OK, and JOptionPane.showConfirmDialog(Component, Object, String, int),
 * which asks a question and answers what they chose. Nothing visual is ported here: what a dialog shows is the host's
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
import { JavaFile } from "./io.ts";
import { deref, throwJava } from "./runtime.ts";
import { System } from "./system.ts";

/** The host's message dialog: the parent component (or null), String.valueOf(message), the title, the type. */
export type HostMessageDialog = (parent: JavaComponent | null, message: string, title: string | null, messageType: number) => void;

let messageDialog: HostMessageDialog | null = null;

/** Installs the host's message dialog (null: none, and a dialog is refused). */
export function setHostMessageDialog(d: HostMessageDialog | null): void {
  messageDialog = d;
}

/**
 * The host's confirm dialog: the parent component (or null), String.valueOf(message), the title, the option
 * type; it answers the option the person chose (YES_OPTION 0, NO_OPTION 1, CANCEL_OPTION 2) or CLOSED_OPTION
 * (-1) for a box they closed. The answer is needed before the call returns, as Swing's modal box gives it.
 */
export type HostConfirmDialog = (parent: JavaComponent | null, message: string, title: string | null, optionType: number) => number;

let confirmDialog: HostConfirmDialog | null = null;

/** Installs the host's confirm dialog (null: none, and a confirm dialog is refused). */
export function setHostConfirmDialog(d: HostConfirmDialog | null): void {
  confirmDialog = d;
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

/** javax.swing.JOptionPane: the static methods ADL calls. */
export const JavaJOptionPane = {
  /**
   * showConfirmDialog(Component, Object, String, int): the message as String.valueOf gives it, to the host's
   * confirm dialog, and the host's answer returned. Refused without one, as showMessageDialog is.
   */
  showConfirmDialog(parent: JavaComponent | null, message: string | null, title: string | null, optionType: number): number {
    if (confirmDialog === null) throw new Error("JOptionPane.showConfirmDialog: the host has not installed a confirm dialog (setHostConfirmDialog)");
    return confirmDialog(parent, message === null ? "null" : message, title, optionType);
  },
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

/**
 * The host's save dialog, what JFileChooser.showSaveDialog shows: given the parent component and the chooser's
 * selected file's path (the name it offers, or null), the person's answer. Approve (0) names the folder they
 * chose and the name they typed; cancel (1) and the dialog's error (-1) name neither.
 */
export interface SaveDialogAnswer {
  option: number;
  directory?: string;
  name?: string;
}
export type HostSaveDialog = (parent: JavaComponent | null, selectedFile: string | null) => SaveDialogAnswer;

let saveDialog: HostSaveDialog | null = null;

/** Installs the host's save dialog (null: none, and a save dialog is refused). */
export function setHostSaveDialog(d: HostSaveDialog | null): void {
  saveDialog = d;
}

/**
 * javax.swing.JFileChooser, the members ADL's log save uses (LogManagerInterfaceApplet$PrivilegedSaveLog):
 * new JFileChooser(), setSelectedFile, showSaveDialog, getCurrentDirectory, getSelectedFile. Java 8's
 * (rt.jar 1.8.0_491, decompiled): the fields are returned as they are; setSelectedFile keeps the file and,
 * for an absolute one outside the current directory, makes its parent the current directory; on approve the
 * chosen folder is the current directory and new File(folder, typed name) the selected file.
 *
 * What the port does not have: the chooser's default directory, which Java takes from the machine (the
 * user's Documents folder, FileSystemView.getDefaultDirectory). So the current directory is unknown until
 * a save dialog is approved, and reading it before is refused; and an absolute selected file, which would
 * compare against that unknown directory, is refused too. ADL's save offers a relative name (Log.htm's
 * "TestLog_<month>_<date>_<hour><min>") and reads the directory only after an approve.
 *
 * Evidence: the oracle runs Java's own JFileChooser with only the dialog replaced (oracle/stubs/portoracle/
 * StubChooser.java answers it the way this class applies the host's answer): replay log-applet.test.ts.
 */
export class JavaJFileChooser extends JavaComponent {
  static override readonly $javaName: string = "javax.swing.JFileChooser";
  /** JFileChooser.APPROVE_OPTION, CANCEL_OPTION and ERROR_OPTION. */
  static readonly APPROVE_OPTION: number = 0;
  static readonly CANCEL_OPTION: number = 1;
  static readonly ERROR_OPTION: number = -1;

  private currentDirectory: JavaFile | null = null;
  private selectedFile: JavaFile | null = null;

  static new$(): JavaJFileChooser {
    return new JavaJFileChooser();
  }

  setSelectedFile(file: JavaFile | null): void {
    if (file !== null && file.isAbsolute()) {
      throw new Error(`JFileChooser.setSelectedFile: "${file.getPath()}" is absolute; Java compares it with the default directory, which only the machine knows: not supported by the port`);
    }
    this.selectedFile = file;
  }

  getSelectedFile(): JavaFile | null {
    return this.selectedFile;
  }

  getCurrentDirectory(): JavaFile | null {
    if (this.currentDirectory === null) {
      throw new Error("JFileChooser.getCurrentDirectory: before a save dialog is approved, Java gives the machine's default directory (the user's Documents folder): not supported by the port");
    }
    return this.currentDirectory;
  }

  /**
   * showSaveDialog(Component): the host's dialog, which is modal in Java; refused without one, and refused
   * for an answer that is not approve with a folder and a name, cancel, or error.
   */
  showSaveDialog(parent: JavaComponent | null): number {
    if (saveDialog === null) throw new Error("JFileChooser.showSaveDialog: the host has not installed a save dialog (setHostSaveDialog)");
    const answer = saveDialog(parent, this.selectedFile === null ? null : this.selectedFile.getPath());
    if (answer.option === JavaJFileChooser.APPROVE_OPTION) {
      if (typeof answer.directory !== "string" || typeof answer.name !== "string") throw new Error("JFileChooser.showSaveDialog: an approve answer names the folder and the name");
      // A name with a folder in it, or an empty one, would make Java's setSelectedFile move the current
      // directory; what Swing's dialog does with such a name is not modeled. A person types a plain name.
      if (/[\\/:]/.test(answer.name) || answer.name === "" || answer.name === "." || answer.name === "..") {
        throw new Error(`JFileChooser.showSaveDialog: the host's answer names "${answer.name}", which is not a plain file name`);
      }
      const dir = new JavaFile(answer.directory);
      this.currentDirectory = dir;
      this.selectedFile = JavaFile.new$FS(dir, answer.name);
    } else if (answer.option !== JavaJFileChooser.CANCEL_OPTION && answer.option !== JavaJFileChooser.ERROR_OPTION) {
      throw new Error(`JFileChooser.showSaveDialog: the host answered ${answer.option}, which is not approve (0), cancel (1) or error (-1)`);
    }
    return answer.option;
  }
}

const WINDOWS_LAF = "com.sun.java.swing.plaf.windows.WindowsLookAndFeel";
const METAL_LAF = "javax.swing.plaf.metal.MetalLookAndFeel";

/** javax.swing.UIManager: the two static methods ADL's log save calls first. No look is ported. */
export const JavaUIManager = {
  /**
   * getSystemLookAndFeelClassName(): Java 8 gives the property swing.systemlaf when it is set; otherwise, when
   * os.name contains "Windows" (sun.awt.OSInfo.getOSType, read at each call), the Windows look and feel. Any
   * other system needs the toolkit's answer (GTK, Aqua, Motif, Metal), which the port does not have: refused.
   */
  getSystemLookAndFeelClassName(): string {
    const laf = System.getProperty("swing.systemlaf");
    if (laf !== null) return laf;
    const os = System.getProperty("os.name");
    if (os !== null && os.includes("Windows")) return WINDOWS_LAF;
    throw new Error(`UIManager.getSystemLookAndFeelClassName: os.name ${JSON.stringify(os)} is not Windows; the toolkit decides the look there: not supported by the port`);
  },
  /**
   * setLookAndFeel(String): Java 8 sets Metal for Metal's name and otherwise loads and instantiates the named
   * class. The port has no look to set, so the Windows look and Metal are accepted and change nothing. A name
   * in the JRE's own packages names a look the port does not model: refused. Any other name is a class Java
   * does not find, ClassNotFoundException with the name (replay log-applet, swing.systemlaf set).
   */
  setLookAndFeel(className: string | null): void {
    const name = deref(className);
    if (name === WINDOWS_LAF || name === METAL_LAF) return;
    if (/^(javax\.swing\.|com\.sun\.|sun\.|com\.apple\.|java\.)/.test(name)) {
      throw new Error(`UIManager.setLookAndFeel: ${name} is not modeled by the port`);
    }
    throwJava("ClassNotFoundException", name);
  },
};

registerClass(JavaJFrame);
registerClass(JavaJFileChooser);
