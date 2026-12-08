package portoracle;

import java.awt.Component;
import java.io.File;
import javax.swing.JFileChooser;

/**
 * The oracle's stand-in for javax.swing.JFileChooser in ADL's classes (oracle/agent/ClockAgent.java replaces
 * the class there; LogManagerInterfaceApplet's save is the one user). It is a real JFileChooser: its
 * constructor, setSelectedFile, getCurrentDirectory and getSelectedFile are Java's own. Only the dialogs are
 * replaced, since a real one waits on a person:
 * showSaveDialog logs ["save", parent class or null, the selected file's path or null] (Dialogs, read by
 * call-oracle.js's dialogCalls step) and takes the next answer a saveAnswer step queued:
 * - [0, directory, name], approve: the person chose that folder and typed that name. As Swing's approve does,
 *   the folder becomes the current directory and new File(folder, name) the selected file. The folder must
 *   exist (setCurrentDirectory ignores one that does not, and the chooser's own default, the recording
 *   user's Documents folder, would then reach the record), so call-oracle.js checks it. The name must be a
 *   plain file name (call-oracle.js checks that too): with a folder in it, or empty, setSelectedFile here
 *   would move the current directory, which a person's approve in Swing's dialog does not.
 * - [1], cancel; [-1], the dialog failed (JFileChooser.ERROR_OPTION): nothing changes.
 * A dialog with no answer queued is a harness error (Dialogs.unanswered). The open and custom dialogs, which
 * no ADL code shows, are refused.
 *
 * On the boot class path (run-oracle.ts puts .tools/oracle-stubs there), as Dialogs is.
 */
public class StubChooser extends JFileChooser {
    private static final long serialVersionUID = 1L;

    public StubChooser() {
        super();
    }

    @Override
    public int showSaveDialog(Component parent) {
        File selected = getSelectedFile();
        Dialogs.log("save", parent == null ? null : parent.getClass().getName(), selected == null ? null : selected.getPath());
        Object[] answer = Dialogs.nextSaveAnswer();
        int option = ((Integer) answer[0]).intValue();
        if (option == APPROVE_OPTION) {
            File dir = new File((String) answer[1]);
            setCurrentDirectory(dir);
            setSelectedFile(new File(dir, (String) answer[2]));
        }
        return option;
    }

    @Override
    public int showOpenDialog(Component parent) {
        throw new Dialogs.NotModeled("JFileChooser.showOpenDialog");
    }

    @Override
    public int showDialog(Component parent, String approveButtonText) {
        throw new Dialogs.NotModeled("JFileChooser.showDialog");
    }
}
