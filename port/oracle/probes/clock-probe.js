// Where does the oracle's clock agent (oracle/agent/ClockAgent.java) act, and does it work?
//  1. Runs ClockAgent.redirect over every class file the agent would see that names
//     System.currentTimeMillis(): the runtime's rt.jar classes its wanted() accepts, and every class in the
//     suite's lib/*.jar (java40.jar excluded, as the call oracle's loader excludes it). Prints each class
//     the rewrite changes, and each class outside wanted() that also calls the method (kept on the real
//     clock), for the runtime's java.util and sun.util packages.
//  2. With the agent installed (run with -javaagent and the stubs on the boot class path, as run-oracle.ts
//     does), pins the clock and reads it back through new Date(), Calendar.getInstance() and
//     new GregorianCalendar(); then clears it and checks that a read is counted as unpinned.
//
//   jjs -J-Xbootclasspath/p:.tools/oracle-stubs -J-javaagent:.tools/oracle-agent/clock-agent.jar
//       -cp .tools/oracle-agent/classes oracle/probes/clock-probe.js -- <suite lib> "<java 8>/lib/rt.jar"
//
// On jre1.8.0_491 (2026-12-07): see docs/design/translation-conventions.md section 4, "The clock".
var System = Java.type("java.lang.System");
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var ZipFile = Java.type("java.util.zip.ZipFile");
var ByteArray = Java.type("byte[]");
var Agent = Java.type("portoracle.agent.ClockAgent");
var Clock = Java.type("portoracle.Clock");
var JString = Java.type("java.lang.String");

function bytesOf(zip, entry) {
  var in_ = zip.getInputStream(entry);
  var out = new (Java.type("java.io.ByteArrayOutputStream"))();
  var buf = new ByteArray(8192);
  var n;
  while ((n = in_.read(buf)) > 0) out.write(buf, 0, n);
  in_.close();
  return out.toByteArray();
}

/** Whether the class file names java/lang/System and currentTimeMillis (a cheap filter before the rewrite). */
function mentions(b) {
  var s = new JString(b, "ISO-8859-1");
  return s.contains("currentTimeMillis") && s.contains("java/lang/System");
}

function scan(jarPath, label, filter) {
  var zip = new ZipFile(jarPath);
  var rewritten = [];
  var realClock = [];
  var it = zip.entries();
  while (it.hasMoreElements()) {
    var e = it.nextElement();
    var n = String(e.getName());
    if (!/\.class$/.test(n)) continue;
    var internal = n.substring(0, n.length - 6);
    if (filter !== undefined && !filter(internal)) continue;
    var b = bytesOf(zip, e);
    if (!mentions(b)) continue;
    var r = Agent.redirect(b);
    if (r === null) continue;
    if (Agent.wanted(internal)) rewritten.push(internal);
    else realClock.push(internal);
  }
  zip.close();
  rewritten.sort();
  realClock.sort();
  rewritten.forEach(function (c) { print(label + " REWRITTEN " + c); });
  realClock.forEach(function (c) { print(label + " REAL-CLOCK " + c); });
  return rewritten.length;
}

var lib = arguments[0];
var rt = arguments[1];
var count = 0;
Java.from(Files.list(Paths.get(lib)).sorted().toArray()).forEach(function (p) {
  var name = String(p.getFileName());
  if (!/\.jar$/.test(name) || name === "java40.jar") return;
  count += scan(String(p), name);
});
print("ADL classes rewritten: " + count);
scan(rt, "rt.jar", function (n) { return /^(java\/util|sun\/util)\//.test(n); });

// 2. Live, through the installed agent.
var pinned = "1234567890123";
System.setProperty(Clock.PROPERTY, pinned);
var Date = Java.type("java.util.Date");
var Calendar = Java.type("java.util.Calendar");
var GregorianCalendar = Java.type("java.util.GregorianCalendar");
print("pinned " + pinned + ": new Date() " + new Date().getTime() + ", Calendar.getInstance() " + Calendar.getInstance().getTimeInMillis() + ", new GregorianCalendar() " + new GregorianCalendar().getTimeInMillis());
System.clearProperty(Clock.PROPERTY);
var before = Clock.unpinnedReads();
new Date();
print("unpinned read counted: " + (Clock.unpinnedReads() === before + 1));
print("agent rewrote at load: " + Java.from(Clock.rewritten()).join(", "));
