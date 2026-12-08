// @port java:org.adl.util.MessageBox
// Translated from port/decompiled/vineflower/util/org/adl/util/MessageBox.java, read beside javap -c -p of
// util.jar (port/.tools/supportverifier.javap.txt). A JPanel that is never shown: its constructor shows a
// modal message dialog of the given kind, parented to a new JFrame, through the host's dialog
// (src/java/swing.ts).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/support-verifier.json):
// - ERROR (1) shows an error dialog (JOptionPane type 0), as SEVERE does; WARNING is type 2, INFO type 1.
// - SEVERE shows its dialog, then ends the JVM (System.exit(0), the host's exit).
// - Any other kind prints "message type was not specified" and shows nothing.
import { registerClass } from "../../../java/classes.ts";
import { JavaJFrame, JavaJOptionPane, JavaJPanel } from "../../../java/swing.ts";
import { System } from "../../../java/system.ts";

export class MessageBox extends JavaJPanel {
  static override readonly $javaName: string = "org.adl.util.MessageBox";

  // @port java:org.adl.util.MessageBox#SEVERE:I
  static readonly SEVERE: number = 0;
  // @port java:org.adl.util.MessageBox#ERROR:I
  static readonly ERROR: number = 1;
  // @port java:org.adl.util.MessageBox#WARNING:I
  static readonly WARNING: number = 2;
  // @port java:org.adl.util.MessageBox#INFO:I
  static readonly INFO: number = 3;

  // @port java:org.adl.util.MessageBox#<init>()V
  protected override init$(): void {
    super.init$();
  }
  private static new$(): MessageBox {
    const o = new MessageBox();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.MessageBox#<init>(ILjava/lang/String;Ljava/lang/String;)V
  private init$ISS(n: number, string: string | null, string2: string | null): void {
    super.init$();
    switch (n) {
      case 0: {
        this.severeBox(string, string2);
        break;
      }
      case 1: {
        this.errorBox(string, string2);
        break;
      }
      case 2: {
        this.warningBox(string, string2);
        break;
      }
      case 3: {
        this.infoBox(string, string2);
        break;
      }
      default: {
        System.out.println("message type was not specified");
      }
    }
  }
  static new$ISS(n: number, string: string | null, string2: string | null): MessageBox {
    const o = new MessageBox();
    o.init$ISS(n, string, string2);
    return o;
  }

  // @port java:org.adl.util.MessageBox#severeBox(Ljava/lang/String;Ljava/lang/String;)V
  severeBox(string: string | null, string2: string | null): void {
    JavaJOptionPane.showMessageDialog(JavaJFrame.new$(), string, string2, 0);
    System.exit(0);
  }

  // @port java:org.adl.util.MessageBox#errorBox(Ljava/lang/String;Ljava/lang/String;)V
  errorBox(string: string | null, string2: string | null): void {
    JavaJOptionPane.showMessageDialog(JavaJFrame.new$(), string, string2, 0);
  }

  // @port java:org.adl.util.MessageBox#warningBox(Ljava/lang/String;Ljava/lang/String;)V
  warningBox(string: string | null, string2: string | null): void {
    JavaJOptionPane.showMessageDialog(JavaJFrame.new$(), string, string2, 2);
  }

  // @port java:org.adl.util.MessageBox#infoBox(Ljava/lang/String;Ljava/lang/String;)V
  infoBox(string: string | null, string2: string | null): void {
    JavaJOptionPane.showMessageDialog(JavaJFrame.new$(), string, string2, 1);
  }
}

registerClass(MessageBox);
