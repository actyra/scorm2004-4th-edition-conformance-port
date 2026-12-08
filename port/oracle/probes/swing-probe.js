// What Swing does in the oracle's JVM for LogManagerInterfaceApplet$PrivilegedSaveLog.run():
// UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName()), new JFileChooser(),
// setSelectedFile(new File(name)), getSelectedFile(), getCurrentDirectory(), and showSaveDialog(applet).
// Run twice, with and without -Djava.awt.headless=true. showSaveDialog is called only when headless (it opens
// a modal dialog otherwise, which would wait for a person).
//
//   jjs oracle/probes/swing-probe.js
//   jjs -J-Djava.awt.headless=true oracle/probes/swing-probe.js
var GE = Java.type("java.awt.GraphicsEnvironment");
var UIManager = Java.type("javax.swing.UIManager");
var JFileChooser = Java.type("javax.swing.JFileChooser");
var File = Java.type("java.io.File");
var System = Java.type("java.lang.System");

function step(name, f) {
  try {
    var v = f();
    print(name + " -> " + (v === undefined ? "(void)" : String(v)));
  } catch (e) {
    var t = e instanceof Java.type("java.lang.Throwable") ? e : e.getCause ? e.getCause() : e;
    print(name + " threw " + (t && t.getClass ? t.getClass().getName() + ": " + t.getMessage() : String(e)));
  }
}

print("java.version " + System.getProperty("java.version") + ", os.name " + System.getProperty("os.name") + ", sun.os.patch.level " + System.getProperty("sun.os.patch.level"));
step("isHeadless", function () { return GE.isHeadless(); });
step("getSystemLookAndFeelClassName", function () { return UIManager.getSystemLookAndFeelClassName(); });
step("setLookAndFeel(system)", function () { UIManager.setLookAndFeel(UIManager.getSystemLookAndFeelClassName()); });
var chooser = null;
step("new JFileChooser()", function () { chooser = new JFileChooser(); return chooser.getClass().getName(); });
if (chooser !== null) {
  step("getCurrentDirectory", function () { return chooser.getCurrentDirectory(); });
  step("setSelectedFile(File(\"2026-12-08 10.00.00\"))", function () { chooser.setSelectedFile(new File("2026-12-08 10.00.00")); });
  step("getSelectedFile", function () { return chooser.getSelectedFile(); });
  step("getCurrentDirectory after", function () { return chooser.getCurrentDirectory(); });
  if (GE.isHeadless()) step("showSaveDialog(null)", function () { return chooser.showSaveDialog(null); });
}
System.exit(0);
