package portoracle;

import java.awt.Component;
import java.util.ArrayList;
import java.util.List;

/**
 * What the original shows the person at the machine, made a recorded host output: the oracle's stand-in for
 * JOptionPane.showMessageDialog, JOptionPane.showConfirmDialog and System.exit as ADL's classes call them.
 * oracle/agent/ClockAgent.java points those three calls in every class under org/adl/ here, with the same
 * names and descriptors; no other class changes, so the JVM's own exit and Swing's own dialogs stay real.
 *
 * Why: a dialog is modal (a recording would wait on a person), and System.exit would end the recording JVM.
 * Each call is logged instead, for call-oracle.js's dialogCalls step, and the replay's doubles
 * (test/lib/doubles.ts) log the same entries:
 *   ["message", parent class or null, String.valueOf(message), title, messageType]
 *   ["confirm", parent class or null, String.valueOf(message), title, optionType]
 *   ["exit", status]
 *   ["save", parent class or null, the chooser's selected file's path or null]   (StubChooser.java)
 * A message dialog then returns, as the real one does once the person presses OK. A confirm dialog returns
 * the answer a confirmAnswer step queued (the option the person chose, or CLOSED_OPTION, -1, for closing the
 * box). exit does not return, as the real one never does: it throws Exit, an Error, so no handler ADL wrote
 * (they catch Exception) runs, and the step records thr "portoracle.Exit".
 *
 * On the boot class path (run-oracle.ts puts .tools/oracle-stubs there), as Clock is.
 */
public final class Dialogs {
    /** What exit throws, once it has logged the call. */
    public static final class Exit extends Error {
        private static final long serialVersionUID = 1L;

        Exit() {
            super();
        }

        @Override
        public String toString() {
            return "portoracle.Exit";
        }
    }

    /**
     * A dialog the stubs do not model, or a save or confirm dialog with no answer queued: a harness error, never a value
     * a recording keeps (call-oracle.js checks unanswered() after each step).
     */
    public static final class NotModeled extends Error {
        private static final long serialVersionUID = 1L;

        NotModeled(String what) {
            super("portoracle: " + what + " is not modeled by the oracle's stubs");
            synchronized (Dialogs.class) {
                unanswered = true;
            }
        }
    }

    private static final List<Object[]> log = new ArrayList<Object[]>();

    /** The answers saveAnswer steps queued for StubChooser's save dialogs, oldest first. */
    private static final List<Object[]> saveAnswers = new ArrayList<Object[]>();

    /** The answers confirmAnswer steps queued for confirm dialogs, oldest first. */
    private static final List<Integer> confirmAnswers = new ArrayList<Integer>();

    private static boolean unanswered = false;

    private Dialogs() {
    }

    /** Logs one dialog call (StubChooser's). */
    static synchronized void log(Object... entry) {
        log.add(entry);
    }

    /** Queues the answer to the next save dialog: {option} or {0, directory, name}. */
    public static synchronized void queueSaveAnswer(Object[] answer) {
        saveAnswers.add(answer);
    }

    /** The next queued save answer; with none, the dialog is unanswered (a harness error). */
    static synchronized Object[] nextSaveAnswer() {
        if (saveAnswers.isEmpty()) {
            unanswered = true;
            throw new NotModeled("a save dialog with no answer queued");
        }
        return saveAnswers.remove(0);
    }

    /** Whether a dialog went unanswered or unmodeled since the last call; the flag is cleared. */
    public static synchronized boolean unanswered() {
        boolean u = unanswered;
        unanswered = false;
        return u;
    }

    /** Queues the answer to the next confirm dialog: the option chosen, or -1 for a closed box. */
    public static synchronized void queueConfirmAnswer(int answer) {
        confirmAnswers.add(Integer.valueOf(answer));
    }

    /** How many queued save and confirm answers no dialog took; both queues are emptied. */
    public static synchronized int dropAnswers() {
        int n = saveAnswers.size() + confirmAnswers.size();
        saveAnswers.clear();
        confirmAnswers.clear();
        return n;
    }

    /** JOptionPane.showMessageDialog(Component, Object, String, int), logged; returns as after OK. */
    public static synchronized void showMessageDialog(Component parent, Object message, String title, int messageType) {
        log.add(new Object[] {"message", parent == null ? null : parent.getClass().getName(), String.valueOf(message), title, Integer.valueOf(messageType)});
    }

    /**
     * JOptionPane.showConfirmDialog(Component, Object, String, int), logged; returns the next queued answer.
     * With none queued the dialog is unanswered (a harness error).
     */
    public static synchronized int showConfirmDialog(Component parent, Object message, String title, int optionType) {
        log.add(new Object[] {"confirm", parent == null ? null : parent.getClass().getName(), String.valueOf(message), title, Integer.valueOf(optionType)});
        if (confirmAnswers.isEmpty()) {
            unanswered = true;
            throw new NotModeled("a confirm dialog with no answer queued");
        }
        return confirmAnswers.remove(0).intValue();
    }

    /** System.exit(int), logged; throws Exit instead of ending the JVM. */
    public static void exit(int status) {
        synchronized (Dialogs.class) {
            log.add(new Object[] {"exit", Integer.valueOf(status)});
        }
        throw new Exit();
    }

    /** The calls logged since the last take, oldest first; the log is emptied. */
    public static synchronized Object[][] take() {
        Object[][] out = log.toArray(new Object[0][]);
        log.clear();
        return out;
    }
}
