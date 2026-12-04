/*
 * Oracle: replays SCO RTE test scenarios against the ORIGINAL SCORM 2004 4th Ed. Test Suite classes
 * (SCOTest.jar and friends from legacy/) under jjs (Java 8), recording everything they produce.
 *
 * Do not run this by hand; oracle/run-oracle.ts builds the stub, the test home and the command line:
 *   jjs -J-Xbootclasspath/p:<stub classes> -J-Dscorm.home=<home> oracle/sco-oracle.js -- <lib> <scenarios.json> <raw-out.json>
 * SCORM4ED_TS10ST_HOME must be set to <home> in the environment (CTSEnvironmentVariable reads it via cmd.exe).
 *
 * A scenario is what the two applet pages of the SCO test do, in order:
 *   ["log", method, ...args]  - Log.htm's LogManagerInterfaceApplet (registered as "logInterface")
 *   ["sco", method, ...args]  - SCORTEInstructions.htm's SCORTEDriver (registered as "APIImplementation")
 * Both applets are real instances whose init() runs as the browser would run it. Each call's record holds
 * its return value or exception and every channel the harness captures (see jjs/harness.js).
 */
load(__DIR__ + "jjs/harness.js");

var args = arguments;
if (args.length < 3) {
  print("usage: jjs ... sco-oracle.js -- <lib dir> <scenarios.json> <raw out.json>");
  exit(2);
}
var System = Java.type("java.lang.System");
H.setLib(args[0]);
H.setHome(System.getProperty("scorm.home"));
var scenarios = H.readJson(args[1]);

function invoke(target, m, a) {
  switch (a.length) {
    case 0: return target[m]();
    case 1: return target[m](a[0]);
    case 2: return target[m](a[0], a[1]);
    case 3: return target[m](a[0], a[1], a[2]);
    case 4: return target[m](a[0], a[1], a[2], a[3]);
    case 14: return target[m](a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12], a[13]);
    default: throw new Error("no invoker for " + a.length + " arguments (" + m + ")");
  }
}

function ret(v) {
  if (v === null || v === undefined) return null;
  return typeof v === "boolean" ? v : String(v);
}

var JSObject = H.JSObject;
var out = {
  generator: "sco-oracle.js",
  jvm: String(System.getProperty("java.version")),
  env: { "os.name": String(System.getProperty("os.name")), "os.version": String(System.getProperty("os.version")), "java.version": String(System.getProperty("java.version")) },
  scenarios: [],
};

for (var s = 0; s < scenarios.length; s++) {
  var sc = scenarios[s];
  H.freshLoader();
  H.captureLogging();
  JSObject.windows.clear();

  // The two applets, constructed as the plug-in constructs them (public no-arg constructor).
  var log = H.cls("org.adl.logging.LogManagerInterfaceApplet").getConstructor().newInstance();
  var sco = H.cls("org.adl.testsuite.rte.sco.SCORTEDriver").getConstructor().newInstance();
  JSObject.windows.put(log, H.recordingWindow("log"));
  JSObject.windows.put(sco, H.recordingWindow("sco"));
  JSObject.window = H.recordingWindow("unmapped");
  var targets = { log: log, sco: sco };
  var apiError = H.field("org.adl.api.ecmascript.APIErrorManager", "mCurrentErrorCode");

  H.capture(); // discard anything left over from the previous scenario's threads
  var results = [];
  for (var c = 0; c < sc.calls.length; c++) {
    var call = sc.calls[c];
    var rec = { ret: null, thr: null };
    try {
      rec.ret = ret(invoke(targets[call[0]], call[1], call.slice(2)));
      if (call[0] === "log" && call[1] === "init" || call[0] === "sco" && call[1] === "init") H.captureLogging();
    } catch (e) {
      rec.thr = H.thrown(e);
    }
    var ch = H.capture();
    rec.page = ch.page;
    rec.jul = ch.jul;
    rec.out = ch.out;
    rec.files = ch.files;
    if (ch.quiescenceTimeout) rec.quiescenceTimeout = true;
    rec.err = apiError.getInt(null);
    results.push(rec);
  }
  out.scenarios.push({ name: sc.name, results: results });
  if ((s + 1) % 25 === 0) H.log("sco-oracle: " + (s + 1) + "/" + scenarios.length);
}
H.writeJson(args[2], out);
H.log("sco-oracle: " + out.scenarios.length + " scenarios written to " + args[2] + " (jvm " + out.jvm + ")");
System.exit(0); // ADL's writer and Timer threads are non-daemon and never end on their own
