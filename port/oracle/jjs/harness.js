/*
 * Shared jjs (Nashorn, Java 8) harness for the oracles that run the ORIGINAL ADL classes.
 *
 * Isolation: every scenario gets a fresh URLClassLoader over legacy/.../lib's jars (java40.jar excluded), in
 * the order of the SCO test pages' applet archive list or, for an "lms" scenario, the LMS test applet's,
 * so every static field of every ADL class starts from its class initializer, exactly as in a freshly
 * launched browser JVM. There is no hand-written list of statics to reset, so none can be missed. The ADL
 * jars must therefore NOT be on jjs's own classpath (parent-first delegation would share them).
 *
 * Nothing in ADL's code is suppressed or replaced: its log-writer threads run for real. After every call
 * the harness waits for quiescence (both message collections empty and every writer thread parked in
 * ADLMessageCollection.hasMessages() or finished), then takes what each channel produced during the call:
 *   page  - JSObject.call/eval/... made by ADL code, per page window and per thread
 *   jul   - java.util.logging records of the org.adl.util.debug.* loggers at Level.ALL, per thread
 *           (the shipped adllog.properties prints SEVERE only; ALL is the superset a port must reproduce)
 *   out   - System.out text (all threads; ADL writes it only from catch blocks)
 *   files - text appended to every file under the test home since the previous call (UTF-16 logs decoded)
 * Entries from different threads are kept in separate lists because their interleaving is a race.
 *
 * LogManager.readConfiguration() is made a no-op (java.util.logging.config.class=java.lang.Object) so that
 * LogConfig.configure cannot reset the capture handler. Levels never steer ADL's control flow; ADL only
 * calls Logger.entering/finer/info/... and never isLoggable, so this changes no recorded behavior.
 */
load(__DIR__ + "wellformed.js");

var H = (function () {
  var Files = Java.type("java.nio.file.Files");
  var Paths = Java.type("java.nio.file.Paths");
  var JString = Java.type("java.lang.String");
  var JClass = Java.type("java.lang.Class");
  var JThread = Java.type("java.lang.Thread");
  var ThreadState = Java.type("java.lang.Thread.State");
  var URLClassLoader = Java.type("java.net.URLClassLoader");
  var ClassLoader = Java.type("java.lang.ClassLoader");
  var StaticClass = Java.type("jdk.internal.dynalink.beans.StaticClass");
  var ConcurrentLinkedQueue = Java.type("java.util.concurrent.ConcurrentLinkedQueue");
  var JSObject = Java.type("netscape.javascript.JSObject");
  var Logger = Java.type("java.util.logging.Logger");
  var Level = Java.type("java.util.logging.Level");
  var Handler = Java.type("java.util.logging.Handler");
  var PrintStream = Java.type("java.io.PrintStream");
  var ByteArrayOutputStream = Java.type("java.io.ByteArrayOutputStream");
  var System = Java.type("java.lang.System");
  var Throwable = Java.type("java.lang.Throwable");
  var StandardCharsets = Java.type("java.nio.charset.StandardCharsets");

  System.setProperty("java.util.logging.config.class", "java.lang.Object");

  var unsafeField = JClass.forName("sun.misc.Unsafe").getDeclaredField("theUnsafe");
  unsafeField.setAccessible(true);
  var U = unsafeField.get(null);

  // ---------------------------------------------------------------- class loading
  // The <applet archive="..."> list of SCORTEInstructions.htm and Log.htm, in the plug-in's search order.
  // xalan.jar and MetadataTest.jar are named there but were never shipped; java40.jar is replaced by the stub.
  var ARCHIVE = "saxon8.jar,jdom.jar,xercesImpl.jar,xml-apis.jar,xmlParserAPIs.jar,xalan.jar,ant.jar,java40.jar," +
    "debug.jar,util.jar,adlvalidator.jar,testsuiteutil.jar,ContentPackageTest.jar,MetadataTest.jar,SCOTest.jar," +
    "cmidatamodel.jar,joda-time-1.1.jar,jaxen-1.1.1.jar";
  // The LMS test's applet (TestSuite/LMSRTE/LMSControls.htm) loads its own list, in this order.
  var LMS_ARCHIVE = "debug.jar,util.jar,testsuiteutil.jar,java40.jar,cmidatamodel.jar,LMSTest.jar,joda-time-1.1.jar";
  var jarUrls = null;
  var lmsJarUrls = null;
  function urls(libDir, archive) {
    var list = [];
    archive.split(",").forEach(function (name) {
      var p = Paths.get(libDir, name);
      if (name !== "java40.jar" && Files.exists(p)) list.push(p);
    });
    return Java.to(list.map(function (p) { return p.toUri().toURL(); }), "java.net.URL[]");
  }
  function setLib(libDir) {
    jarUrls = urls(libDir, ARCHIVE);
    lmsJarUrls = urls(libDir, LMS_ARCHIVE);
  }

  var loader = null;
  var types = {};
  /**
   * New loader for a new scenario. Its parent, the application loader, has no ADL jars on it. archive "lms"
   * loads the LMS test applet's list; anything else but undefined is a harness error.
   */
  function freshLoader(archive) {
    if (archive !== undefined && archive !== "lms") throw new Error("unknown archive " + archive);
    loader = new URLClassLoader(archive === "lms" ? lmsJarUrls : jarUrls, ClassLoader.getSystemClassLoader());
    types = {};
  }
  function cls(name) {
    return JClass.forName(name, true, loader);
  }
  /** Nashorn static-class object (what Java.type returns) for a class of the current scenario's loader. */
  function type(name) {
    if (!types[name]) types[name] = StaticClass.forClass(cls(name));
    return types[name];
  }
  function field(className, name) {
    var f = cls(className).getDeclaredField(name);
    f.setAccessible(true);
    return f;
  }
  function getStatic(className, name) {
    return field(className, name).get(null);
  }
  function allocate(className) {
    return U.allocateInstance(cls(className));
  }

  // ---------------------------------------------------------------- recording
  var pageQ = new ConcurrentLinkedQueue();
  var julQ = new ConcurrentLinkedQueue();

  function jstr(v) {
    return v === null || v === undefined ? null : String(v);
  }
  function threadName() {
    return String(JThread.currentThread().getName());
  }

  /** A page window that records every LiveConnect access. Returns null, as a void JS function would. */
  function recordingWindow(label) {
    function rec(entry) {
      pageQ.add(Java.to([threadName(), JSON.stringify([label].concat(entry))], "java.lang.Object[]"));
    }
    var W = Java.extend(JSObject, {
      call: function (name, args) {
        var a = [];
        if (args !== null) for (var i = 0; i < args.length; i++) a.push(jstr(args[i]));
        rec(["call", jstr(name), a]);
        return null;
      },
      eval: function (s) { rec(["eval", jstr(s)]); return null; },
      getMember: function (n) { rec(["getMember", jstr(n)]); return null; },
      setMember: function (n, v) { rec(["setMember", jstr(n), jstr(v)]); },
      removeMember: function (n) { rec(["removeMember", jstr(n)]); },
      getSlot: function (i) { rec(["getSlot", String(i)]); return null; },
      setSlot: function (i, v) { rec(["setSlot", String(i), jstr(v)]); },
    });
    return new W();
  }

  var Capture = Java.extend(Handler, {
    publish: function (r) {
      var params = r.getParameters();
      var p = null;
      if (params !== null) {
        p = [];
        for (var i = 0; i < params.length; i++) p.push(jstr(params[i]));
      }
      var entry = [String(r.getLoggerName()), String(r.getLevel().getName()), jstr(r.getSourceClassName()),
        jstr(r.getSourceMethodName()), jstr(r.getMessage()), p];
      julQ.add(Java.to([threadName(), JSON.stringify(entry)], "java.lang.Object[]"));
    },
    flush: function () {},
    close: function () {},
  });
  var capture = new Capture();
  capture.setLevel(Level.ALL);
  var LOGGERS = ["org.adl.util.debug.testsuite", "org.adl.util.debug.sequencer", "org.adl.util.debug.samplerte",
    "org.adl.util.debug.validator", "org.adl.util.debug.datamodel", "org.adl.util.debug.misc"];

  /**
   * The configured loggers, held strongly. LogManager keeps a logger only through a weak reference: if a
   * garbage collection ran between captureLogging() and ADL's own Logger.getLogger(name) (a field
   * initializer such as XMLMessageFormatter's mLogger), ADL got a new logger at the default level with no
   * capture handler, and its FINER records went unrecorded. That made goldens depend on GC timing: the
   * formatter golden's first scenario lost all 756 of its jul records when it was regenerated.
   */
  var heldLoggers = [];

  /** Leaves exactly one handler, the capture, on each ADL logger (LogConfig.configure adds console/file ones). */
  function captureLogging() {
    heldLoggers = [];
    LOGGERS.forEach(function (n) {
      var lg = Logger.getLogger(n);
      heldLoggers.push(lg);
      var hs = lg.getHandlers();
      for (var i = 0; i < hs.length; i++) if (hs[i] !== capture) lg.removeHandler(hs[i]);
      if (lg.getHandlers().length === 0) lg.addHandler(capture);
      lg.setUseParentHandlers(false);
      lg.setLevel(Level.ALL);
    });
  }
  // Logging runs in the browser's own Logger publish path, which can be a different thread; publish() above
  // is invoked synchronously on the logging thread, so threadName() is the producer.

  var realOut = System.out;
  var outBuf = new ByteArrayOutputStream();
  var outStream = new PrintStream(outBuf, true, "UTF-8");
  System.setOut(outStream);
  function log(s) {
    realOut.println(s);
  }

  // ---------------------------------------------------------------- quiescence
  var writerThreads = [];
  /** The current loader's writer threads (statics of DetailedLogWriter / SummaryLogWriter), null when not made. */
  var detailedWriter = null;
  var summaryWriter = null;
  /** Registers the current loader's writer threads (statics of DetailedLogWriter / SummaryLogWriter). */
  function trackWriters() {
    writerThreads = [];
    detailedWriter = getStatic("org.adl.logging.DetailedLogWriter", "DetailedLogWriterThread");
    summaryWriter = getStatic("org.adl.logging.SummaryLogWriter", "mSummaryLogWriterThread");
    if (detailedWriter !== null) writerThreads.push(detailedWriter);
    if (summaryWriter !== null) writerThreads.push(summaryWriter);
  }
  /** Whether a writer thread can still take messages: made, started, not ended. */
  function draining(t) {
    if (t === null) return false;
    var st = t.getState();
    return st !== ThreadState.NEW && st !== ThreadState.TERMINATED;
  }
  /**
   * The message queues some writer can still drain. A queue whose writer was never made or started, or has
   * left run(), stays as it is: waiting for it to empty could only time out.
   */
  function collections() {
    var out = [];
    if (draining(detailedWriter)) try { out.push(type("org.adl.logging.DetailedLogMessageCollection").getInstance()); } catch (e) {}
    if (draining(summaryWriter)) try { out.push(type("org.adl.logging.SummaryLogMessageCollection").getInstance()); } catch (e) {}
    return out;
  }
  function parked(t) {
    var st = t.getState();
    if (st === ThreadState.TERMINATED || st === ThreadState.NEW) return true;
    if (st !== ThreadState.WAITING) return false;
    var trace = t.getStackTrace();
    for (var i = 0; i < trace.length; i++) {
      if (String(trace[i].getMethodName()) === "hasMessages") return true;
    }
    return false;
  }
  /** Waits until the writers have consumed everything queued so far (max ~10 s, then reports a timeout). */
  function quiesce() {
    for (var spin = 0; spin < 2000; spin++) {
      trackWriters();
      var busy = false;
      collections().forEach(function (c) { if (c.getSize() > 0) busy = true; });
      writerThreads.forEach(function (t) { if (!parked(t)) busy = true; });
      if (!busy) {
        // Parked with an empty queue twice in a row, 2 ms apart: nothing is between getMessage() and write().
        JThread.sleep(2);
        var again = false;
        collections().forEach(function (c) { if (c.getSize() > 0) again = true; });
        writerThreads.forEach(function (t) { if (!parked(t)) again = true; });
        if (!again) return true;
      }
      JThread.sleep(5);
    }
    return false;
  }

  // ---------------------------------------------------------------- files
  var home = null;
  var seen = {};
  var seenDirs = {};
  /** The folder whose files fileDeltas() and folders dirDeltas() report; null: none. */
  function setHome(dir) {
    home = dir === null ? null : Paths.get(dir);
    seen = {};
    seenDirs = {};
  }
  /** The folders under the home made since the last call, relative with "/", in Files.walk's order. */
  function dirDeltas() {
    var out = [];
    if (home === null || !Files.exists(home)) return out;
    var it = Files.walk(home).iterator();
    while (it.hasNext()) {
      var p = it.next();
      if (!Files.isDirectory(p) || p.equals(home)) continue;
      var rel = String(home.relativize(p)).replace(/\\/g, "/");
      if (!(rel in seenDirs)) {
        seenDirs[rel] = true;
        out.push(rel);
      }
    }
    return out;
  }
  function decode(bytes) {
    if (bytes.length >= 2 && ((bytes[0] & 255) === 0xfe && (bytes[1] & 255) === 0xff || (bytes[0] & 255) === 0xff && (bytes[1] & 255) === 0xfe)) {
      return String(new JString(bytes, StandardCharsets.UTF_16));
    }
    return String(new JString(bytes, StandardCharsets.UTF_8));
  }
  /** Text appended to each file under the home since the last call: { relativePath: text }. */
  function fileDeltas() {
    var out = {};
    if (home === null || !Files.exists(home)) return out;
    var it = Files.walk(home).iterator();
    while (it.hasNext()) {
      var p = it.next();
      if (!Files.isRegularFile(p)) continue;
      var rel = String(home.relativize(p)).replace(/\\/g, "/");
      // A FileHandler's lock file: an open handler holds a region lock on it, which makes reading it fail on
      // Windows, and it is always empty (a new empty file is not reported anyway).
      if (/\.lck$/i.test(rel)) continue;
      if (/\.(gif|jpg|png|xsl|css|js)$/i.test(rel)) {
        if (!(rel in seen)) { seen[rel] = "copied"; out[rel] = "<copied " + Files.size(p) + " bytes>"; }
        continue;
      }
      var text = decode(Files.readAllBytes(p));
      var prev = seen[rel] || "";
      if (text !== prev) {
        out[rel] = text.indexOf(prev) === 0 ? text.substring(prev.length) : "<rewritten>" + text;
        seen[rel] = text;
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- per-call capture
  function group(q) {
    var by = {};
    var x;
    while ((x = q.poll()) !== null) {
      var t = String(x[0]);
      (by[t] = by[t] || []).push(JSON.parse(String(x[1])));
    }
    return by;
  }
  function takeOut() {
    outStream.flush();
    var s = String(new JString(outBuf.toByteArray(), "UTF-8"));
    outBuf.reset();
    return s;
  }
  /** Everything produced since the previous capture(), after waiting for the writer threads. */
  function capture_() {
    var quiet = quiesce();
    var rec = { page: group(pageQ), jul: group(julQ), out: takeOut(), files: fileDeltas(), dirs: dirDeltas() };
    if (!quiet) rec.quiescenceTimeout = true;
    return rec;
  }

  /** Live threads whose class is an ADL class (found without loading or initializing anything). */
  function adlThreads() {
    var out = [];
    var it = JThread.getAllStackTraces().keySet().iterator();
    while (it.hasNext()) {
      var t = it.next();
      if (String(t.getClass().getName()).indexOf("org.adl.") === 0 && t.isAlive()) out.push(String(t.getName()));
    }
    return out;
  }

  /**
   * capture() for code that starts no threads: no quiescence wait (which reads ADL statics and so
   * initializes classes the scenario never touched). Throws if an ADL thread is alive, because then the
   * full capture() is required for the records to be complete.
   */
  function captureLight() {
    var running = adlThreads();
    if (running.length > 0) throw new Error("captureLight: ADL threads are running (" + running.join(", ") + "); use capture()");
    return { page: group(pageQ), jul: group(julQ), out: takeOut(), files: fileDeltas(), dirs: dirDeltas() };
  }

  /** Java Throwable -> recorded class name (java.lang / java.util prefixes dropped, as the 1.2 oracle did). */
  function thrown(e) {
    if (e instanceof Throwable) return String(e.getClass().getName()).replace(/^java\.(lang|util)\./, "");
    throw e; // a Nashorn/script error is a bug in the oracle, not recorded behavior
  }

  function readJson(path) {
    return JSON.parse(String(new JString(Files.readAllBytes(Paths.get(path)), "UTF-8")));
  }
  // Lone surrogates escaped (wellformed.js), so Java's UTF-8 encoder cannot turn them into "?".
  function writeJson(path, obj) {
    Files.write(Paths.get(path), new JString(wellFormedJson(JSON.stringify(obj)) + "\n").getBytes("UTF-8"));
  }

  return {
    U: U, setLib: setLib, freshLoader: freshLoader, cls: cls, type: type, field: field, getStatic: getStatic,
    allocate: allocate, recordingWindow: recordingWindow, captureLogging: captureLogging, capture: capture_,
    captureLight: captureLight, adlThreads: adlThreads, isCapture: function (h) { return h === capture; },
    setHome: setHome, thrown: thrown, jstr: jstr, readJson: readJson, writeJson: writeJson, log: log,
    JSObject: JSObject, loader: function () { return loader; },
  };
})();
