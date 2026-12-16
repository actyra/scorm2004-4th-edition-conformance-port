/*
 * Oracle: runs the JDK behaviors the port reproduces (port/src/java/) on the real Java 8 runtime.
 *
 *   node --experimental-strip-types oracle/run-oracle.ts jdk oracle/jdk-cases.json oracle/jdk-golden.json
 *
 * Each case's result is {ret} or {thr: "<Throwable.toString()>"}, so exception classes AND messages are
 * compared. No ADL class is involved.
 */
load(__DIR__ + "jjs/wellformed.js");

var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JString = Java.type("java.lang.String");
var Integer = Java.type("java.lang.Integer");
var JLong = Java.type("java.lang.Long");
var JDouble = Java.type("java.lang.Double");
var Hashtable = Java.type("java.util.Hashtable");
var Vector = Java.type("java.util.Vector");
var LinkedList = Java.type("java.util.LinkedList");
var HashSet = Java.type("java.util.HashSet");
var Properties = Java.type("java.util.Properties");
var Pattern = Java.type("java.util.regex.Pattern");
var ByteArrayInputStream = Java.type("java.io.ByteArrayInputStream");
var Throwable = Java.type("java.lang.Throwable");
var StringTokenizer = Java.type("java.util.StringTokenizer");
var System = Java.type("java.lang.System");
var URI = Java.type("java.net.URI");
var JRandom = Java.type("java.util.Random");
var JBoolean = Java.type("java.lang.Boolean");
var URISyntaxException = Java.type("java.net.URISyntaxException");
var LongOps = Java.type("portoracle.LongOps");
var MathOps = Java.type("portoracle.MathOps");
var Clock = Java.type("portoracle.Clock");
var JDate = Java.type("java.util.Date");
var SimpleDateFormat = Java.type("java.text.SimpleDateFormat");
var TimeZone = Java.type("java.util.TimeZone");
var Calendar = Java.type("java.util.Calendar");
var JFile = Java.type("java.io.File");

/**
 * Case fsOps: each op on a fresh temporary folder T (its canonical path), written "${T}" in paths and in the
 * record. Ops: exists / isDirectory / mkdir / mkdirs / list / listFiles / canonical (getCanonicalPath) p; write p text (new FileOutputStream(
 * new File(p)), write("_" + text bytes, 1, length), close); read p n (new FileInputStream(new File(p)), read(new
 * byte[n]) until -1, or once when n is 0: the counts and the text read, then close); readClosed p (open, close,
 * then read(byte[0]) and read(byte[4])); writeClosed p (open for write, close, then write(byte[0], 0, 0) and
 * write(byte[1], 0, 1)). Each op records { ret } or { thr }. T is deleted after.
 */
function fsOps(ops) {
  var tmp = String(Files.createTempDirectory("port-fs").toFile().getCanonicalPath());
  var abs = function (s) { return str(s.split("${T}").join(tmp)); };
  var rel = function (s) { return s === null ? null : String(s).split(tmp).join("${T}"); };
  var FOS = Java.type("java.io.FileOutputStream")["(java.io.File)"];
  var FIS = Java.type("java.io.FileInputStream")["(java.io.File)"];
  var ascii = function (t) { return Java.to(t.split("").map(function (ch) { return ch.charCodeAt(0); }), "byte[]"); };
  var out = ops.map(function (op) {
    try {
      var f = new JFile(abs(op[1]));
      switch (op[0]) {
        case "exists": return { ret: f.exists() };
        case "isDirectory": return { ret: f.isDirectory() };
        case "isFile": return { ret: f.isFile() };
        case "length": return { ret: String(f.length()) };
        case "mkdir": return { ret: f.mkdir() };
        case "mkdirs": return { ret: f.mkdirs() };
        case "list": { var l = f.list(); return { ret: l === null ? null : Java.from(l).map(String) }; }
        case "canonical": return { ret: rel(f.getCanonicalPath()) };
        case "listFiles": { var lf = f.listFiles(); return { ret: lf === null ? null : Java.from(lf).map(function (x) { return rel(x.getPath()); }) }; }
        case "write": { var w = new FOS(f); w.write(ascii("_" + op[2]), 1, op[2].length); w.close(); return { ret: "written" }; }
        case "read": {
          var r = new FIS(f);
          var buf = new (Java.type("byte[]"))(op[2]);
          var counts = [];
          var text = "";
          for (;;) {
            var n = r.read(buf);
            counts.push(n);
            if (n <= 0) break;
            for (var k = 0; k < n; k++) text += String.fromCharCode(buf[k] & 0xff);
          }
          r.close();
          return { ret: { counts: counts, text: text } };
        }
        case "readClosed": {
          var rc = new FIS(f);
          rc.close();
          var empty = rc.read(Java.to([], "byte[]"));
          try { rc.read(Java.to([0, 0, 0, 0], "byte[]")); return { ret: ["read", empty] }; } catch (e2) { if (!(e2 instanceof Throwable)) throw e2; return { ret: [rel(e2.toString()), empty] }; }
        }
        case "writeClosed": {
          var wc = new FOS(f);
          wc.close();
          var once = function (b, n) { try { wc.write(b, 0, n); return "written"; } catch (e3) { if (!(e3 instanceof Throwable)) throw e3; return rel(e3.toString()); } };
          return { ret: [once(Java.to([], "byte[]"), 0), once(ascii("x"), 1)] };
        }
        default: throw new Error("bad fsOps op " + op[0]);
      }
    } catch (e) {
      if (!(e instanceof Throwable)) throw e;
      return { thr: rel(e.toString()) };
    }
  });
  Files.walk(Paths.get(tmp)).sorted(java.util.Comparator.reverseOrder()).forEach(function (q) { Files.delete(q); });
  return out;
}

/** A string as case charIo records it: as it is up to 64 chars, else { len, head, tail } (16 chars each end). */
function shownText(s) {
  if (s === null) return null;
  var t = String(s);
  return t.length <= 64 ? t : { len: t.length, head: t.substring(0, 16), tail: t.substring(t.length - 16) };
}

/** Unsigned bytes as case charIo records them: the list up to 64, else { len, head, tail } (16 each end). */
function shownBytes(b) {
  return b.length <= 64 ? b : { len: b.length, head: b.slice(0, 16), tail: b.slice(b.length - 16) };
}

/**
 * Case printWriter (oracle/jdk-cases.ts PrintWriterOp): one PrintWriter(OutputStream) over a UTF-8
 * PrintStream on a ByteArrayOutputStream; each op records { ret } or { thr }, bytes the buffer so far as
 * case charIo records bytes. The default charset must be UTF-8, as the port assumes (src/java/PrintWriter.ts).
 */
function printWriterOps(ops) {
  var cs = String(Java.type("java.nio.charset.Charset").defaultCharset().name());
  if (cs !== "UTF-8") throw new Error("printWriter: the default charset is " + cs + ", not UTF-8");
  var PW = Java.type("java.io.PrintWriter")["(java.io.OutputStream)"];
  var buf = new (Java.type("java.io.ByteArrayOutputStream"))();
  var ps = new (Java.type("java.io.PrintStream"))(buf, true, "UTF-8");
  var pw = null;
  return ops.map(function (op) {
    try {
      switch (op[0]) {
        case "new": pw = new PW(ps); return { ret: "made" };
        case "newNull": pw = new PW(null); return { ret: "made" };
        case "print": {
          var text = null;
          if (op[1] !== null) { var parts = []; for (var k = 0; k < op[2]; k++) parts.push(op[1]); text = str(parts.join("")); }
          pw["print(java.lang.String)"](text);
          return { ret: "printed" };
        }
        case "char": pw["print(char)"](Java.type("java.lang.Character").valueOf(op[1])); return { ret: "printed" };
        case "int": pw["print(int)"](op[1]); return { ret: "printed" };
        case "println": pw.println(); return { ret: "printed" };
        case "flush": pw.flush(); return { ret: "flushed" };
        case "bytes": {
          var raw = buf.toByteArray();
          var b = [];
          for (var i = 0; i < raw.length; i++) b.push(raw[i] & 0xff);
          return { ret: shownBytes(b) };
        }
        default: throw new Error("bad printWriter op " + op[0]);
      }
    } catch (e) {
      if (!(e instanceof Throwable)) throw e;
      return { thr: String(e.toString()) };
    }
  });
}

/**
 * Case pushback: a file holding the bytes, new PushbackInputStream(new FileInputStream(file), size), then each op: read n
 * off len (a new byte[n], read(b, off, len)): [count, bytes]; byte: read(); available; unread text off len (the text's
 * chars as bytes); unreadAfter k: the bytes the last read gave from k on, as ADL pushes back what follows a mark of k
 * bytes (nothing when there are none); under: read() of the FileInputStream itself; close. { ret } or { thr } each.
 */
function withFile(bytes, f) {
  var tmp = Files.createTempFile("port-in", ".bin");
  var signed = Java.to(bytes.map(function (b) { return b > 127 ? b - 256 : b; }), "byte[]");
  Files.write(tmp, signed);
  try { return f(tmp.toFile()); } finally { Files.delete(tmp); }
}
function pushback(c) {
  return withFile(c.bytes, function (file) {
    var fis = new (Java.type("java.io.FileInputStream")["(java.io.File)"])(file);
    var made = null;
    var last = null;
    var out = c.ops.map(function (op) {
      try {
        if (made === null) made = new (Java.type("java.io.PushbackInputStream"))(fis, c.size | 0);
        switch (op[0]) {
          case "read": { var b = new (Java.type("byte[]"))(op[1]); var n = made.read(b, op[2] | 0, op[3] | 0); last = { b: b, n: n }; return { ret: [n, Java.from(b)] }; }
          case "byte": return { ret: made.read() };
          case "under": return { ret: fis.read() };
          case "available": return { ret: made.available() };
          case "unread": { var u = Java.to(op[1].split("").map(function (ch) { var k = ch.charCodeAt(0); return k > 127 ? k - 256 : k; }), "byte[]"); made.unread(u, op[2] | 0, op[3] | 0); return { ret: "unread" }; }
          case "unreadAfter": { var left = last.n - op[1]; if (left > 0) made.unread(last.b, op[1] | 0, left | 0); return { ret: left }; }
          case "close": made.close(); return { ret: "closed" };
          default: throw new Error("bad pushback op " + op[0]);
        }
      } catch (e) {
        if (!(e instanceof Throwable)) throw e;
        return { thr: String(e.toString()) };
      }
    });
    fis.close();
    return out;
  });
}
/** Case fileReader: a file holding the bytes, read by new FileReader(File) (charset null) or new InputStreamReader(new FileInputStream(file), charset), a char[] of each size in turn: the chars each read gives, or -1. */
function fileReader(c) {
  return withFile(c.bytes, function (file) {
    var r = c.charset === null ? new (Java.type("java.io.FileReader")["(java.io.File)"])(file) : new (Java.type("java.io.InputStreamReader")["(java.io.InputStream,java.lang.String)"])(new (Java.type("java.io.FileInputStream")["(java.io.File)"])(file), str(c.charset));
    var out = c.reads.map(function (n) {
      var cb = new (Java.type("char[]"))(n);
      var got = r.read(cb, 0, n);
      return got < 0 ? got : Java.from(cb).slice(0, got).map(function (ch) { return ("000" + (typeof ch === "number" ? ch : String(ch).charCodeAt(0)).toString(16)).slice(-4); }).join(" ");
    });
    r.close();
    return out;
  });
}
/**
 * Case charIo: ops on a fresh temporary folder T, written "${T}" as in fsOps, over objects named by id (see
 * oracle/jdk-cases.ts CharIoOp). The default charset must be UTF-8, as the port assumes (src/java/chario.ts).
 * Each op records { ret } or { thr }. T is deleted after; objects left open are closed first.
 */
function charIo(ops) {
  var cs = String(Java.type("java.nio.charset.Charset").defaultCharset().name());
  if (cs !== "UTF-8") throw new Error("charIo: the default charset is " + cs + ", not UTF-8");
  var tmp = String(Files.createTempDirectory("port-chario").toFile().getCanonicalPath());
  var abs = function (s) { return s === null ? null : str(s.split("${T}").join(tmp)); };
  var rel = function (s) { return s === null ? null : String(s).split(tmp).join("${T}"); };
  var FileWriter = Java.type("java.io.FileWriter")["(java.io.File)"];
  var FileReader = Java.type("java.io.FileReader")["(java.io.File)"];
  var BufferedWriter = Java.type("java.io.BufferedWriter")["(java.io.Writer)"];
  var BufferedReader = Java.type("java.io.BufferedReader")["(java.io.Reader)"];
  var FOS = Java.type("java.io.FileOutputStream")["(java.io.File)"];
  var objs = {};
  var obj = function (id) { return id === null ? null : objs[id]; };
  // File(String) named: new File(null) would not choose between File(String) and File(URI).
  var NewFile = Java.type("java.io.File")["(java.lang.String)"];
  var file = function (p) { return new NewFile(abs(p)); };
  var out = ops.map(function (op) {
    try {
      switch (op[0]) {
        case "fw": objs[op[1]] = new FileWriter(file(op[2])); return { ret: "made" };
        case "bw": objs[op[1]] = new BufferedWriter(obj(op[2])); return { ret: "made" };
        case "fr": objs[op[1]] = new FileReader(file(op[2])); return { ret: "made" };
        case "br": objs[op[1]] = new BufferedReader(obj(op[2])); return { ret: "made" };
        case "write": {
          var text = null;
          if (op[2] !== null) { var parts = []; for (var k = 0; k < op[3]; k++) parts.push(op[2]); text = str(parts.join("")); }
          objs[op[1]]["write(java.lang.String)"](text);
          return { ret: "written" };
        }
        case "newLine": objs[op[1]].newLine(); return { ret: "written" };
        case "close": objs[op[1]].close(); return { ret: "closed" };
        case "ready": return { ret: objs[op[1]].ready() };
        case "readLine": return { ret: shownText(objs[op[1]].readLine()) };
        case "bytes": {
          var raw = Files.readAllBytes(Paths.get(abs(op[1])));
          var b = [];
          for (var i = 0; i < raw.length; i++) b.push(raw[i] & 0xff);
          return { ret: shownBytes(b) };
        }
        case "put": {
          var all = [];
          op[2].forEach(function (seg) { for (var n = 0; n < seg[1]; n++) seg[0].forEach(function (x) { all.push(x > 127 ? x - 256 : x); }); });
          var w = new FOS(file(op[1]));
          w["write(byte[])"](Java.to(all, "byte[]"));
          w.close();
          return { ret: "put" };
        }
        case "str": return { ret: rel(file(op[1]).toString()) };
        default: throw new Error("bad charIo op " + op[0]);
      }
    } catch (e) {
      if (!(e instanceof Throwable)) throw e;
      return { thr: rel(e.toString()) };
    }
  });
  Object.keys(objs).forEach(function (id) { try { objs[id].close(); } catch (e) { if (!(e instanceof Throwable)) throw e; } });
  Files.walk(Paths.get(tmp)).sorted(java.util.Comparator.reverseOrder()).forEach(function (q) { Files.delete(q); });
  return out;
}

/**
 * Case utf8Decode: each byte sequence read to its end by an InputStreamReader in the default charset (UTF-8),
 * as FileReader reads; the chars as 4-digit hex UTF-16 units joined by spaces.
 */
function utf8Decode(seqs) {
  var cs = String(Java.type("java.nio.charset.Charset").defaultCharset().name());
  if (cs !== "UTF-8") throw new Error("utf8Decode: the default charset is " + cs + ", not UTF-8");
  var ISR = Java.type("java.io.InputStreamReader")["(java.io.InputStream)"];
  return seqs.map(function (seq) {
    var r = new ISR(new ByteArrayInputStream(Java.to(seq.map(function (x) { return x > 127 ? x - 256 : x; }), "byte[]")));
    var units = [];
    for (var c = r.read(); c !== -1; c = r.read()) units.push(("000" + c.toString(16)).slice(-4));
    r.close();
    return units.join(" ");
  });
}

/**
 * Case logging: java.util.logging and the Properties / System property calls LogConfig makes, as ops in order on
 * a fresh temporary folder T, written "${T}" as in fsOps. Before the ops: LogManager.reset() and System.err
 * pointed at a buffer (handlers made after that write into it). Ops, each recording { ret } or { thr }:
 *   write p text (bytes, one per char) / mkdir p;
 *   setProp k v / clearProp k (System.setProperty / clearProperty; the previous value);
 *   readConfig (LogManager.readConfiguration()) / getProperty n (LogManager.getProperty);
 *   level n (Logger.getLogger(n).getLevel()) / handlers n (getHandlers' class names) / noParent n
 *   (setUseParentHandlers(false));
 *   fileHandler id pattern append / consoleHandler id / handlerLevel id / setFormatter id kind ("simple",
 *   "plain", "npe", "headed" or null) / addHandler n id / close id / many count pattern (that many FileHandlers on
 *   pattern, append false, kept until the end);
 *   log n level msg (logp(level, "C", "m", msg) on logger n) / publish id rec / format rec, where rec is
 *   { level, msg, millis, cls, method, logger } and format is new SimpleFormatter().format(record);
 *   props p keys (new Properties().load(new FileInputStream(p)), then getProperty of each key);
 *   files (every entry under T, sorted: [path, "dir"], or [path, size, text as UTF-8]; a .lck file only its
 *   size, as its channel may still hold a lock).
 * "plain" is a Formatter written here: "<logger> <level> <message>", no line end; "npe" returns the message
 * and throws NullPointerException for a null one (Objects.requireNonNull); "headed" returns the message, with
 * the head "<head>" and the tail "<tail>". A null rec publishes null. The result is { ops, err }:
 * err is what reached System.err, "\tat ..." frames removed (the port prints none). After the ops every
 * handler made is closed, the logging reset, the properties set cleared, System.err restored and T deleted
 * as far as it can be (a lock leaked by a failed FileHandler keeps its file open).
 */
function loggingOps(ops) {
  var LogManager = Java.type("java.util.logging.LogManager");
  var Logger = Java.type("java.util.logging.Logger");
  var Level = Java.type("java.util.logging.Level");
  var LogRecord = Java.type("java.util.logging.LogRecord");
  var SimpleFormatter = Java.type("java.util.logging.SimpleFormatter");
  var Plain = Java.extend(Java.type("java.util.logging.Formatter"), {
    format: function (r) { return String(r.getLoggerName()) + " " + r.getLevel().getName() + " " + String(r.getMessage()); }
  });
  var ByteArrayOutputStream = Java.type("java.io.ByteArrayOutputStream");
  var PrintStream = Java.type("java.io.PrintStream");
  var tmp = String(Files.createTempDirectory("port-log").toFile().getCanonicalPath());
  var abs = function (s) { return s === null ? null : str(String(s).split("${T}").join(tmp)); };
  var rel = function (s) { return s === null ? null : String(s).split(tmp).join("${T}"); };
  var manager = LogManager.getLogManager();
  manager.reset();
  var keptErr = System.err;
  var errBytes = new ByteArrayOutputStream();
  System.setErr(new PrintStream(errBytes, true, "UTF-8"));
  var handlers = {};
  var propsSet = [];
  // LogManager holds loggers weakly: each one used here is kept, as ADL's fields keep theirs.
  var loggers = {};
  var logger = function (n) { var k = "=" + n; if (!loggers[k]) loggers[k] = Logger.getLogger(str(n)); return loggers[k]; };
  var NpeFormatter = Java.extend(Java.type("java.util.logging.Formatter"), {
    format: function (r) { return java.util.Objects.requireNonNull(r.getMessage()); }
  });
  var HeadedFormatter = Java.extend(Java.type("java.util.logging.Formatter"), {
    format: function (r) { return String(r.getMessage()); },
    getHead: function (h) { return "<head>"; },
    getTail: function (h) { return "<tail>"; }
  });
  var record = function (rec) {
    if (rec === null) return null;
    var r = new LogRecord(Level.parse(rec.level), str(rec.msg));
    r.setMillis(JLong.parseLong(rec.millis));
    r.setSourceClassName(str(rec.cls));
    r.setSourceMethodName(str(rec.method));
    r.setLoggerName(str(rec.logger));
    return r;
  };
  var out;
  try {
    out = ops.map(function (op) {
      // An op on a handler whose constructor threw names it, as the port's replay does.
      var onHandler = { handlerLevel: 1, setFormatter: 1, close: 1, publish: 1 };
      if ((onHandler[op[0]] && !handlers[op[1]]) || (op[0] === "addHandler" && op[2] !== null && !handlers[op[2]])) return { ret: "no handler" };
      try {
        switch (op[0]) {
          case "write": { var b = Java.to(op[2].split("").map(function (ch) { return ch.charCodeAt(0); }), "byte[]"); Files.write(Paths.get(abs(op[1])), b); return { ret: "written" }; }
          case "mkdir": return { ret: new JFile(abs(op[1])).mkdir() };
          case "setProp": { var pv = System.setProperty(abs(op[1]), abs(op[2])); propsSet.push(op[1]); return { ret: pv === null ? null : rel(pv) }; }
          case "clearProp": { var cv = System.clearProperty(str(op[1])); return { ret: cv === null ? null : rel(cv) }; }
          case "readConfig": manager.readConfiguration(); return { ret: "read" };
          case "getProperty": { var gp = manager.getProperty(str(op[1])); return { ret: gp === null ? null : String(gp) }; }
          case "level": { var lv = logger(op[1]).getLevel(); return { ret: lv === null ? null : String(lv.getName()) }; }
          case "handlers": return { ret: Java.from(logger(op[1]).getHandlers()).map(function (h) { return String(h.getClass().getName()); }) };
          case "noParent": logger(op[1]).setUseParentHandlers(false); return { ret: "set" };
          case "fileHandler": { var fh = new (Java.type("java.util.logging.FileHandler")["(java.lang.String,boolean)"])(abs(op[2]), op[3]); handlers[op[1]] = fh; return { ret: "made" }; }
          case "consoleHandler": handlers[op[1]] = new (Java.type("java.util.logging.ConsoleHandler"))(); return { ret: "made" };
          case "handlerLevel": return { ret: String(handlers[op[1]].getLevel().getName()) };
          case "setFormatter": handlers[op[1]].setFormatter(op[2] === "simple" ? new SimpleFormatter() : op[2] === "plain" ? new Plain() : op[2] === "npe" ? new NpeFormatter() : op[2] === "headed" ? new HeadedFormatter() : null); return { ret: "set" };
          case "addHandler": logger(op[1]).addHandler(op[2] === null ? null : handlers[op[2]]); return { ret: "added" };
          case "close": handlers[op[1]].close(); return { ret: "closed" };
          case "many": {
            for (var mi = 0; mi < op[1]; mi++) handlers["many" + mi] = new (Java.type("java.util.logging.FileHandler")["(java.lang.String,boolean)"])(abs(op[2]), false);
            return { ret: op[1] };
          }
          case "log": logger(op[1])["logp(java.util.logging.Level,java.lang.String,java.lang.String,java.lang.String)"](Level.parse(op[2]), "C", "m", str(op[3])); return { ret: "logged" };
          case "publish": handlers[op[1]].publish(record(op[2])); return { ret: "published" };
          case "format": return { ret: String(new SimpleFormatter().format(record(op[1]))) };
          case "props": {
            var p = new Properties();
            var input = new (Java.type("java.io.FileInputStream")["(java.lang.String)"])(abs(op[1]));
            p.load(input);
            input.close();
            return { ret: op[2].map(function (k) { try { var v = p.getProperty(str(k)); return { ret: v === null ? null : String(v) }; } catch (e4) { if (!(e4 instanceof Throwable)) throw e4; return { thr: String(e4.toString()) }; } }) };
          }
          case "files": {
            var entries = [];
            Files.walk(Paths.get(tmp)).forEach(function (q) {
              var name = rel(q.toString());
              if (name === "${T}") return;
              if (Files.isDirectory(q)) entries.push([name, "dir"]);
              else if (/\.lck$/.test(name)) entries.push([name, Number(Files.size(q))]);
              else entries.push([name, Number(Files.size(q)), String(new JString(Files.readAllBytes(q), "UTF-8"))]);
            });
            entries.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
            return { ret: entries };
          }
          default: throw new Error("bad logging op " + op[0]);
        }
      } catch (e) {
        if (!(e instanceof Throwable)) throw e;
        return { thr: rel(e.toString()) };
      }
    });
  } finally {
    Object.keys(handlers).forEach(function (id) { handlers[id].close(); });
    manager.reset();
    propsSet.forEach(function (k) { System.clearProperty(str(k)); });
    System.setErr(keptErr);
  }
  var err = String(new JString(errBytes.toByteArray(), "UTF-8")).split("\r\n").filter(function (l) { return !/^\tat /.test(l); }).join("\r\n");
  Files.walk(Paths.get(tmp)).sorted(java.util.Comparator.reverseOrder()).forEach(function (q) { try { Files.delete(q); } catch (e5) { if (!(e5 instanceof Throwable)) throw e5; } });
  return { ops: out, err: rel(err) };
}

// The raw components a parse leaves in a java.net.URI (each getter returns its field as parsed).
function uriParts(u) {
  return {
    scheme: js(u.getScheme()), ssp: js(u.getRawSchemeSpecificPart()), authority: js(u.getRawAuthority()),
    userInfo: js(u.getRawUserInfo()), host: js(u.getHost()), port: u.getPort() | 0, path: js(u.getRawPath()),
    query: js(u.getRawQuery()), fragment: js(u.getRawFragment()), opaque: u.isOpaque(),
  };
}

var args = arguments;
var cases = JSON.parse(String(new JString(Files.readAllBytes(Paths.get(args[1])), "UTF-8")));

function js(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean" || typeof v === "number") return v;
  return String(v);
}

function jarr(a) {
  var out = [];
  for (var i = 0; i < a.length; i++) out.push(String(a[i]));
  return out;
}

function str(s) {
  return s === null ? null : new JString(s);
}

/** A method receiver: calling a method on null is a NullPointerException in Java (Nashorn says TypeError). */
var NPE = Java.type("java.lang.NullPointerException");
function recv(s) {
  if (s === null) throw new NPE();
  return new JString(s);
}

/*
 * Nashorn treats java.lang.String values as JavaScript strings, so s.split(...) / s.substring(...) /
 * s.charAt(...) / s.trim() in this script would run JAVASCRIPT's methods. Every String method is therefore
 * invoked through reflection on java.lang.String, which runs exactly the JDK code ADL's bytecode calls.
 */
var STR = JString.class;
var INT = Java.type("int").class;
function m(name, types) {
  return STR.getMethod(name, Java.to(types, "java.lang.Class[]"));
}
var M = {
  split1: m("split", [STR]), split2: m("split", [STR, INT]), replaceAll: m("replaceAll", [STR, STR]),
  replaceFirst: m("replaceFirst", [STR, STR]), substring1: m("substring", [INT]), substring2: m("substring", [INT, INT]),
  charAt: m("charAt", [INT]), trim: m("trim", []),
  toLowerCase: m("toLowerCase", []), toUpperCase: m("toUpperCase", []), toUpperCaseLocale: m("toUpperCase", [Java.type("java.util.Locale").class]), equalsIgnoreCase: m("equalsIgnoreCase", [STR]), compareTo: m("compareTo", [STR]),
  getBytes: m("getBytes", [STR]), lastIndexOf: m("lastIndexOf", [STR]),
  concat: m("concat", [STR]), regionMatches: m("regionMatches", [Java.type("boolean").class, INT, STR, INT, INT]), hashCode: m("hashCode", []),
  replaceChar: m("replace", [Java.type("char").class, Java.type("char").class]),
};
var Character = Java.type("java.lang.Character");

/** A Java String's UTF-16 code units, so the result never depends on how a lone surrogate is written out. */
function units(s) {
  var j = String(s); // Nashorn strings are Java strings: charCodeAt gives the UTF-16 units, lone surrogates kept
  var out = [];
  for (var i = 0; i < j.length; i++) out.push(j.charCodeAt(i));
  return out;
}

/**
 * Every mapping of one case table that is not the identity, as [codePoint, [utf16 units...]]:
 *   charUpper / charLower: Character.toUpperCase(char) / toLowerCase(char), every char 0..0xFFFF;
 *   strUpper / strLower:   String.toUpperCase() / toLowerCase() of the one-code-point string, every
 *                          code point except the surrogate range (a lone surrogate maps to itself).
 */
function caseTable(which) {
  var out = [];
  if (which === "getType") {
    // Character.getType(int) for every code point, as runs [firstCodePoint, type] (a run lasts until the
    // next entry's first code point).
    var last = -1;
    for (var t = 0; t <= 0x10ffff; t++) {
      var ty = Character.getType(t) | 0;
      if (ty !== last) out.push([t, ty]);
      last = ty;
    }
    return out;
  }
  if (which === "spaceIso") {
    // Character.isSpaceChar(char) and isISOControl(char) for every char where either is true.
    for (var w = 0; w <= 0xffff; w++) {
      var sp = Character["isSpaceChar(char)"](String.fromCharCode(w)) ? 1 : 0;
      var ic = Character["isISOControl(char)"](String.fromCharCode(w)) ? 1 : 0;
      if (sp || ic) out.push([w, sp, ic]);
    }
    return out;
  }
  if (which === "isCase") {
    // Character.isUpperCase(char) and isLowerCase(char) for every char where either is true.
    for (var q = 0; q <= 0xffff; q++) {
      var up = Character["isUpperCase(char)"](String.fromCharCode(q)) ? 1 : 0;
      var low = Character["isLowerCase(char)"](String.fromCharCode(q)) ? 1 : 0;
      if (up || low) out.push([q, up, low]);
    }
    return out;
  }
  if (which === "digit16") {
    // Character.digit(char, 16) for every char, where it is not -1 (what Integer.parseInt(s, 16) calls).
    for (var x = 0; x <= 0xffff; x++) {
      var d16 = Character["digit(char,int)"](String.fromCharCode(x), 16) | 0;
      if (d16 !== -1) out.push([x, d16]);
    }
    return out;
  }
  if (which === "digit") {
    // Character.digit(char, 10) for every char, where it is not -1 (what Integer.parseInt calls).
    for (var u = 0; u <= 0xffff; u++) {
      var d = Character["digit(char,int)"](String.fromCharCode(u), 10) | 0;
      if (d !== -1) out.push([u, d]);
    }
    return out;
  }
  var cpMax = which.indexOf("char") === 0 ? 0xffff : 0x10ffff;
  for (var cp = 0; cp <= cpMax; cp++) {
    if (which.indexOf("str") === 0 && cp >= 0xd800 && cp <= 0xdfff) continue;
    if (which === "charUpper" || which === "charLower") {
      var r = which === "charUpper" ? Character["toUpperCase(char)"](String.fromCharCode(cp)) : Character["toLowerCase(char)"](String.fromCharCode(cp));
      var code = String(r).charCodeAt(0);
      if (code !== cp) out.push([cp, [code]]);
    } else {
      var s = new JString(Character.toChars(cp));
      var t = call(which === "strUpper" ? M.toUpperCase : M.toLowerCase, s);
      if (String(t) !== String(s)) out.push([cp, units(t)]);
    }
  }
  return out;
}
function call(method, target) {
  try {
    return method.invoke(target, Java.to(Array.prototype.slice.call(arguments, 2), "java.lang.Object[]"));
  } catch (e) {
    if (e instanceof Java.type("java.lang.reflect.InvocationTargetException")) throw e.getCause();
    throw e;
  }
}

/** A byte array as "<length>:<hex>", or "<length>:..<hex of the last 8 bytes>" when longer than 40 bytes. */
function bytesSummary(b) {
  var from = b.length > 40 ? b.length - 8 : 0;
  var h = "";
  for (var i = from; i < b.length; i++) h += ((b[i] & 255) < 16 ? "0" : "") + (b[i] & 255).toString(16);
  return b.length + ":" + (from > 0 ? ".." : "") + h;
}

/**
 * Case "chars" (oracle/jdk-cases.ts): char and char[] as src/java/chars.ts gives them to Xerces. An array is
 * given as its text (null for null) and recorded as the code units it holds afterwards; a char as its code.
 */
var CharArray = Java.type("char[]");
function charArray(s) {
  return s === null ? null : new JString(s).toCharArray();
}
// Nashorn gives a Java char to script code as a one-character string (a char[] element as a Character
// object), so a code is read with String(x).charCodeAt(0); "| 0" on it would give 0.
function code(ch) {
  return String(ch).charCodeAt(0);
}
function codes(a) {
  var out = [];
  for (var i = 0; i < a.length; i++) out.push(code(a[i]));
  return out;
}
function textCodes(s) {
  var out = [];
  for (var i = 0; i < s.length(); i++) out.push(code(s.charAt(i)));
  return out;
}
function chars(c) {
  switch (c.op) {
    case "newArray": return codes(java.lang.reflect.Array.newInstance(java.lang.Character.TYPE, c.n | 0));
    // By reflection, as case "charAt" does: Nashorn treats a java.lang.String as a script string, whose
    // charAt(-1) is "" instead of Java's exception.
    case "charAt": return code(call(M.charAt, new JString(c.s), java.lang.Integer.valueOf(c.i)));
    case "getChars": {
      var dst = charArray(c.dst);
      call(JString.class.getMethod("getChars", Java.to([INT, INT, CharArray.class, INT], "java.lang.Class[]")), new JString(c.s),
        java.lang.Integer.valueOf(c.b), java.lang.Integer.valueOf(c.e), dst, java.lang.Integer.valueOf(c.db));
      return codes(dst);
    }
    case "arraycopy": {
      var src = charArray(c.src);
      var to = c.dst === "same" ? src : charArray(c.dst);
      java.lang.System.arraycopy(src, c.sp | 0, to, c.dp | 0, c.n | 0);
      return codes(to);
    }
    case "newString": {
      var a = charArray(c.a);
      var s;
      try {
        s = c.off === undefined
          ? JString.class.getConstructor(Java.to([CharArray.class], "java.lang.Class[]")).newInstance(Java.to([a], "java.lang.Object[]"))
          : JString.class.getConstructor(Java.to([CharArray.class, INT, INT], "java.lang.Class[]")).newInstance(Java.to([a, java.lang.Integer.valueOf(c.off), java.lang.Integer.valueOf(c.n)], "java.lang.Object[]"));
      } catch (e) {
        if (e instanceof Java.type("java.lang.reflect.InvocationTargetException")) throw e.getCause();
        throw e;
      }
      return textCodes(s);
    }
    default: throw new Error("bad chars op " + c.op);
  }
}

function run(c) {
  switch (c.fn) {
    case "split": {
      var s = recv(c.s);
      return jarr(c.limit === undefined ? call(M.split1, s, c.re) : call(M.split2, s, c.re, java.lang.Integer.valueOf(c.limit)));
    }
    case "replaceAll": return js(call(M.replaceAll, recv(c.s), c.re, str(c.rep)));
    case "replaceFirst": return js(call(M.replaceFirst, recv(c.s), c.re, str(c.rep)));
    case "replaceChar": return js(call(M.replaceChar, recv(c.s), Character["valueOf(char)"](c.from), Character["valueOf(char)"](c.to)));
    case "matches": return Pattern.compile(c.re).matcher(str(c.s)).matches();
    case "hashtable": {
      var h = c.cap === undefined ? new Hashtable() : new Hashtable(c.cap | 0);
      c.ops.forEach(function (op) {
        var key = typeof op[1] === "number" ? Integer.valueOf(op[1] | 0) : new JString(op[1]);
        if (op[0] === "put") h.put(key, new JString(op[2]));
        else if (op[0] === "clear") h.clear();
        else h.remove(key);
      });
      var keys = [];
      var e = h.keys();
      while (e.hasMoreElements()) keys.push(js(e.nextElement()));
      var vals = [];
      e = h.elements();
      while (e.hasMoreElements()) vals.push(js(e.nextElement()));
      return { keys: keys, values: vals, empty: h.isEmpty() };
    }
    case "properties": {
      var p = new Properties();
      p.load(new ByteArrayInputStream(new JString(c.text).getBytes("ISO-8859-1")));
      var out = [];
      var it = p.stringPropertyNames().iterator();
      while (it.hasNext()) {
        var k = it.next();
        out.push([String(k), String(p.getProperty(k))]);
      }
      out.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
      return out;
    }
    case "messageFormat": {
      // MessageFormat.format(String, Object...) by reflection, so a null array reaches it as (Object[]) null.
      var fmt = Java.type("java.text.MessageFormat").class.getMethod("format", Java.to([STR, Java.type("java.lang.Object[]").class], "java.lang.Class[]"));
      var margs = c.args === null ? null : Java.to(c.args.map(function (a) {
        return a === null ? null : typeof a === "string" ? new JString(a) : new (Java.type("java.lang.StringBuffer"))(new JString(a.sb));
      }), "java.lang.Object[]");
      return js(call(fmt, null, c.pattern === null ? null : new JString(c.pattern), margs));
    }
    case "bundleKeys": {
      var b = new (Java.type("java.util.PropertyResourceBundle"))(new ByteArrayInputStream(new JString(c.text).getBytes("ISO-8859-1")));
      var ks = [];
      var en = b.getKeys();
      while (en.hasMoreElements()) ks.push(String(en.nextElement()));
      return ks;
    }
    case "parseInt": return Integer.parseInt(str(c.s));
    case "parseLong": return String(JLong.parseLong(str(c.s)));
    case "parseDouble": return String(JDouble.doubleToRawLongBits(JDouble.parseDouble(str(c.s)))); // exact bits
    case "substring": return js(c.end === undefined ? call(M.substring1, new JString(c.s), java.lang.Integer.valueOf(c.begin)) : call(M.substring2, new JString(c.s), java.lang.Integer.valueOf(c.begin), java.lang.Integer.valueOf(c.end)));
    case "charAt": return String(call(M.charAt, new JString(c.s), java.lang.Integer.valueOf(c.i)));
    case "trim": return js(call(M.trim, new JString(c.s)));
    case "caseTable": return caseTable(c.which);
    case "uri": {
      var u;
      try {
        u = new URI(str(c.s));
      } catch (e) {
        // URISyntaxException: its parts as well as the message. Anything else (NPE, NumberFormatException)
        // is recorded as {thr}, as for every other case.
        if (e instanceof URISyntaxException) {
          return { syntax: { reason: String(e.getReason()), index: e.getIndex() | 0, input: String(e.getInput()), message: String(e.toString()) } };
        }
        throw e;
      }
      return uriParts(u);
    }
    case "uriEquals": return new URI(c.a).equals(new URI(c.b));
    case "uriMasks": {
      // Every static long field named L_* or H_* that the JVM's URI declares, sorted by name: the
      // set is the JDK's, not the port's, so a mask the port lacks (or adds) shows up as a mismatch.
      var Modifier = Java.type("java.lang.reflect.Modifier");
      var fields = URI.class.getDeclaredFields();
      var names = [];
      var byName = {};
      for (var k = 0; k < fields.length; k++) {
        var f = fields[k];
        var name = String(f.getName());
        if (!Modifier.isStatic(f.getModifiers()) || String(f.getType().getName()) !== "long" || !/^[LH]_/.test(name)) continue;
        f.setAccessible(true);
        names.push(name);
        byName[name] = String(JLong.toString(f.getLong(null)));
      }
      names.sort();
      var masks = {};
      names.forEach(function (n) { masks[n] = byName[n]; });
      return masks;
    }
    case "toLowerCase": return units(call(M.toLowerCase, recv(c.s)));
    case "toUpperCase": return units(call(M.toUpperCase, recv(c.s)));
    case "equalsIgnoreCase": return call(M.equalsIgnoreCase, recv(c.a), str(c.b));
    case "compareTo": return call(M.compareTo, recv(c.a), str(c.b));
    case "getBytes": {
      var b = call(M.getBytes, recv(c.s), str(c.cs));
      var bytes = [];
      for (var k = 0; k < b.length; k++) bytes.push(b[k] | 0);
      return bytes;
    }
    case "compareDouble": return JDouble.compare(JDouble.longBitsToDouble(JLong.parseLong(c.a)), JDouble.longBitsToDouble(JLong.parseLong(c.b)));
    case "floor": return String(JDouble.doubleToRawLongBits(java.lang.Math.floor(JDouble.longBitsToDouble(JLong.parseLong(c.x)))));
    case "round": return String(java.lang.Long.toString(java.lang.Math.round(JDouble.longBitsToDouble(JLong.parseLong(c.x)))));
    case "fileName":
      return String(new (Java.type("java.io.File")["(java.lang.String)"])(str(c.path)).getName());
    case "filePath":
      return String(new (Java.type("java.io.File")["(java.lang.String)"])(str(c.path)).getPath());
    case "fileAbsolute": {
      // Java 8's WinNTFileSystem reads user.dir at each resolve, so the case sets it, then puts it back.
      var userDirBefore = System.getProperty("user.dir");
      System.setProperty("user.dir", str(c.userDir));
      try {
        return String(new (Java.type("java.io.File")["(java.lang.String)"])(str(c.path)).getAbsolutePath());
      } finally {
        System.setProperty("user.dir", userDirBefore);
      }
    }
    case "lmsLinkName": {
      var name = new (Java.type("java.io.File")["(java.lang.String)"])(c.path).getName();
      var pieces = java.util.regex.Pattern.compile(c.p).split(name);
      var out = name;
      for (var k = 0; k < pieces.length; k++) out = out.replaceAll(pieces[k], "");
      return String(out);
    }
    case "osw": {
      var baos = new java.io.ByteArrayOutputStream();
      var osw = new java.io.OutputStreamWriter(baos, "UTF-16");
      var olog = [];
      c.ops.forEach(function (op) {
        try {
          switch (op[0]) {
            case "w": osw["write(java.lang.String)"](str(op[1])); break;
            case "r": osw["write(java.lang.String)"](new JString(new Array(op[2] + 1).join(op[1]))); break;
            case "f": osw.flush(); break;
            case "c": osw.close(); break;
            default: throw new Error("bad osw op " + op[0]);
          }
          olog.push({ ret: bytesSummary(baos.toByteArray()) });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          olog.push({ thr: String(e.toString()) });
        }
      });
      return olog;
    }
    case "fosOpen": {
      var fos = new (Java.type("java.io.FileOutputStream")["(java.lang.String)"])(str(c.path));
      fos.close();
      return "opened";
    }
    case "oswNew": {
      try {
        // The (OutputStream, String) constructor by name: with a null name Nashorn cannot choose the overload.
        new (Java.type("java.io.OutputStreamWriter")["(java.io.OutputStream,java.lang.String)"])(c.out ? new (Java.type("java.io.ByteArrayOutputStream"))() : null, c.cs);
        return "made";
      } catch (e) {
        if (!(e instanceof Throwable)) throw e;
        return String(e.toString());
      }
    }
    case "fosClosed": {
      // A temporary file, deleted after: the case only needs an open stream.
      var tmp = java.io.File.createTempFile("port-fos", ".bin");
      try {
        var fc = new (Java.type("java.io.FileOutputStream")["(java.io.File)"])(tmp);
        var outcomes = [];
        c.ops.forEach(function (op) {
          try {
            if (op === "c") fc.close();
            else if (op === "f") fc.flush();
            else if (op === "e") fc["write(byte[],int,int)"](Java.to([], "byte[]"), 0, 0);
            else fc["write(byte[],int,int)"](Java.to([65], "byte[]"), 0, 1);
            outcomes.push("ok");
          } catch (e) {
            if (!(e instanceof Throwable)) throw e;
            outcomes.push(String(e.toString()));
          }
        });
        return outcomes;
      } finally {
        tmp.delete();
      }
    }
    case "patternCompile":
      return String(java.util.regex.Pattern.compile(c.p).pattern());
    case "patternSplit":
      return Java.from(java.util.regex.Pattern.compile(c.p).split(str(c.s))).map(String);
    case "execMissing": {
      try {
        var p = java.lang.Runtime.getRuntime().exec(c.command);
        p.destroy();
        return "started";
      } catch (e) {
        if (!(e instanceof Throwable)) throw e;
        return String(e.toString());
      }
    }
    case "readLines": {
      var br = new (Java.type("java.io.BufferedReader"))(new (Java.type("java.io.StringReader"))(c.text));
      var lines = [];
      for (var line = br.readLine(); ; line = br.readLine()) {
        lines.push(line === null ? null : String(line));
        if (line === null) break;
      }
      br.close();
      return lines;
    }
    case "arrayString": {
      var arr = c.length === null ? null : java.lang.reflect.Array.newInstance(Java.type(c.cls).class, c.length | 0);
      return String(java.util.Objects.toString(arr));
    }
    case "linkedList": {
      var ll = new LinkedList();
      var lit = null;
      var llog = [];
      c.ops.forEach(function (op) {
        try {
          var r;
          switch (op[0]) {
            case "add": r = ll.add(new JString(op[1])); break;
            case "removeFirst": r = ll.removeFirst(); break;
            case "size": r = ll.size(); break;
            case "it": lit = ll.iterator(); r = "it"; break;
            case "hasNext": r = lit.hasNext(); break;
            case "next": r = lit.next(); break;
            case "str": r = ll.toString(); break;
            case "null": r = ll.add(null); break;
            case "self": r = ll.add(ll); break;
            case "get": r = ll.get(parseInt(op[1], 10)); break;
            // remove(int), not remove(Object): chosen by signature, as a JavaScript number could box.
            case "remove": r = ll["remove(int)"](parseInt(op[1], 10)); break;
            default: throw new Error("bad linkedList op " + op[0]);
          }
          llog.push({ ret: js(r) });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          llog.push({ thr: String(e.toString()) });
        }
      });
      return llog;
    }
    case "newString": {
      // The (byte[], String) constructor by name: with a null name Nashorn cannot choose the overload.
      var nb = c.bytes === null ? null : Java.to(c.bytes.map(function (b) { return b > 127 ? b - 256 : b; }), "byte[]");
      return units(new (JString["(byte[],java.lang.String)"])(nb, str(c.cs)));
    }
    case "parseIntRadix": return Integer["parseInt(java.lang.String,int)"](str(c.s), c.radix) | 0;
    case "intToString": return String(Integer["toString(int,int)"](c.i, c.radix));
    case "fisOpen": {
      var fis = new (Java.type("java.io.FileInputStream")["(java.io.File)"])(c.path === null ? null : new JFile(str(c.path)));
      fis.close();
      return "opened";
    }
    case "fileChild": {
      var fc0 = new (JFile["(java.io.File,java.lang.String)"])(c.parent === null ? null : new JFile(str(c.parent)), str(c.child));
      return [String(fc0.getPath()), fc0.getParent() === null ? null : String(fc0.getParent())];
    }
    case "fileParent": {
      var fp = new JFile(str(c.path));
      var pf = fp.getParentFile();
      return [fp.getParent() === null ? null : String(fp.getParent()), pf === null ? null : String(pf.getPath()), pf === null || pf.getParent() === null ? null : String(pf.getParent())];
    }
    case "fsOps": return fsOps(c.ops);
    case "pushback": return pushback(c);
    case "fileReader": return fileReader(c);
    case "charIo": return charIo(c.ops);
    case "printWriter": return printWriterOps(c.ops);
    case "utf8Decode": return utf8Decode(c.seqs);
    case "logging": return loggingOps(c.ops);
    case "format": {
      // new SimpleDateFormat reads the clock (Calendar.getInstance): pinned, so nothing reads it unpinned.
      var keptZone = TimeZone.getDefault();
      TimeZone.setDefault(TimeZone.getTimeZone(c.zone));
      if (String(TimeZone.getDefault().getID()) !== c.zone) throw new Error("format: zone " + c.zone + " is not this runtime's");
      System.setProperty(Clock.PROPERTY, "0");
      try {
        var sdf = new SimpleDateFormat(str(c.pattern));
        // DateFormat.format(Date), the overload ADL calls: plain format(null) would pick Format.format(Object).
        return String(sdf["format(java.util.Date)"](c.ms === null ? null : new JDate(JLong.parseLong(c.ms))));
      } finally {
        System.clearProperty(Clock.PROPERTY);
        TimeZone.setDefault(keptZone);
      }
    }
    case "calendarSecond": {
      // Calendar.getInstance() reads the clock through CalendarProviderImpl, which the agent rewrites: pinned.
      var keptCalZone = TimeZone.getDefault();
      TimeZone.setDefault(TimeZone.getTimeZone(c.zone));
      if (String(TimeZone.getDefault().getID()) !== c.zone) throw new Error("calendarSecond: zone " + c.zone + " is not this runtime's");
      System.setProperty(Clock.PROPERTY, c.ms);
      try {
        return Calendar.getInstance().get(13) | 0;
      } finally {
        System.clearProperty(Clock.PROPERTY);
        TimeZone.setDefault(keptCalZone);
      }
    }
    case "clock": {
      if (c.read === "long") return String(JLong.toString(new JDate(JLong.parseLong(c.ms)).getTime()));
      if (c.read !== "now") throw new Error("bad clock read " + c.read);
      System.setProperty(Clock.PROPERTY, c.ms);
      try {
        return String(JLong.toString(new JDate().getTime()));
      } finally {
        System.clearProperty(Clock.PROPERTY);
      }
    }
    case "arrayListIter": {
      var al = new (Java.type("java.util.ArrayList"))();
      var it = null;
      var alog = [];
      c.ops.forEach(function (op) {
        try {
          var r = null;
          switch (op[0]) {
            case "add": r = al.add(new JString(op[1])); break;
            case "it": it = al.iterator(); r = "it"; break;
            case "hasNext": r = it.hasNext(); break;
            case "next": r = js(it.next()); break;
            case "str": r = js(al.toString()); break;
            case "null": r = al.add(null); break;
            case "self": r = al.add(al); break;
            case "contains": r = al.contains(new JString(op[1])); break;
            case "containsNull": r = al.contains(null); break;
            case "remove": r = js(al.remove(java.lang.Integer.parseInt(op[1]))); break;
            case "addAll":
              var more = new (Java.type("java.util.ArrayList"))();
              op.slice(1).forEach(function (x) { more.add(new JString(x)); });
              r = al.addAll(more);
              break;
            case "addAllNull": r = al.addAll(null); break;
            case "addAllSelf": r = al.addAll(al); break;
            default: throw new Error("bad arrayListIter op " + op[0]);
          }
          alog.push({ ret: r });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          alog.push({ thr: String(e.toString()) });
        }
      });
      return alog;
    }
    case "hashOrder": {
      var coll = c.kind === "set" ? new HashSet() : c.cap === null ? new java.util.HashMap() : new java.util.HashMap(c.cap | 0);
      var keysOf = function () { return c.kind === "set" ? coll : coll.keySet(); };
      var hit = null;
      var hlog2 = [];
      var jkey = function (k) { return k === null ? null : new JString(k); };
      c.ops.forEach(function (op) {
        try {
          var r = null;
          switch (op[0]) {
            case "put": r = js(coll.put(jkey(op[1]), new JString("v"))); break;
            case "add": r = coll.add(jkey(op[1])); break;
            case "keys": {
              r = [];
              for (var ki = keysOf().iterator(); ki.hasNext();) { var kk = ki.next(); r.push(kk === null ? null : String(kk)); }
              break;
            }
            case "it": hit = keysOf().iterator(); r = "it"; break;
            case "hasNext": r = hit.hasNext(); break;
            case "next": { var nk = hit.next(); r = nk === null ? null : String(nk); break; }
            case "size": r = coll.size() | 0; break;
            default: throw new Error("bad hashOrder op " + op[0]);
          }
          hlog2.push({ ret: r });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          hlog2.push({ thr: String(e.toString()) });
        }
      });
      return hlog2;
    }
    case "linkedSet": {
      var ls = new (Java.type("java.util.LinkedHashSet"))();
      var lit = null;
      var llog = [];
      var lkey = function (k) { return k === null ? null : new JString(k); };
      c.ops.forEach(function (op) {
        try {
          var r = null;
          switch (op[0]) {
            case "add": r = ls.add(lkey(op[1])); break;
            case "addAll":
            case "removeAll":
              var other = op[0] === "addAll" ? new (Java.type("java.util.LinkedHashSet"))() : new HashSet();
              op.slice(1).forEach(function (x) { other.add(lkey(x)); });
              r = op[0] === "addAll" ? ls.addAll(other) : ls.removeAll(other);
              break;
            case "addAllNull": r = ls.addAll(null); break;
            case "addAllSelf": r = ls.addAll(ls); break;
            case "removeAllNull": r = ls.removeAll(null); break;
            case "contains": r = ls.contains(lkey(op[1])); break;
            case "size": r = ls.size() | 0; break;
            case "str": r = js(ls.toString()); break;
            case "it": lit = ls.iterator(); r = "it"; break;
            case "hasNext": r = lit.hasNext(); break;
            case "next": { var ln = lit.next(); r = ln === null ? null : String(ln); break; }
            default: throw new Error("bad linkedSet op " + op[0]);
          }
          llog.push({ ret: r });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          llog.push({ thr: String(e.toString()) });
        }
      });
      return llog;
    }
    case "hashSet": {
      var sa = new HashSet();
      var sb = new HashSet();
      var addsA = c.a.map(function (x) { return sa.add(x === null ? null : new JString(x)); });
      var addsB = c.b.map(function (x) { return sb.add(x === null ? null : new JString(x)); });
      return { addsA: addsA, addsB: addsB, ab: sa.equals(sb), ba: sb.equals(sa), self: sa.equals(sa), other: sa.equals(new JString("x")) };
    }
    case "lastIndexOf": return call(M.lastIndexOf, recv(c.s), str(c.t));
    case "fileSeparator": return String(java.io.File.separator);
    // Nashorn hands a Java char over as a one-character string.
    case "fileSeparatorChar": return String(java.io.File.separatorChar);
    case "long": return String(LongOps.apply(c.op, c.a, c.b));
    case "calendarMax": return LongOps.calendarMax(c.y, c.m, c.d, c.field);
    case "logBits": return String(MathOps.logBits(c.s));
    case "digitCountRuns": return String(MathOps.digitCountRuns(c.from, c.to));
    case "concat": return String(call(M.concat, recv(c.a), str(c.b)));
    case "regionMatches": {
      var I = java.lang.Integer;
      return call(M.regionMatches, recv(c.s), java.lang.Boolean.valueOf(c.ignoreCase), I.valueOf(c.to), str(c.other), I.valueOf(c.oo), I.valueOf(c.len));
    }
    case "stringHash": return call(M.hashCode, recv(c.s)) | 0;
    case "chars": return chars(c);
    case "throwable": {
      // Built by reflection, so the (String) constructor is the one called, with the message as given.
      var K = java.lang.Class.forName(c.cls);
      var t = c.msg === null ? K.getConstructor().newInstance() : K.getConstructor(Java.to([STR], "java.lang.Class[]")).newInstance(Java.to([c.msg], "java.lang.Object[]"));
      var chain = [];
      for (var sc = K.getSuperclass(); sc !== null; sc = sc.getSuperclass()) {
        chain.push(String(sc.getSimpleName()));
        if (String(sc.getName()) === "java.lang.Throwable") break;
      }
      var tm = t.getMessage();
      return { str: String(t.toString()), msg: tm === null ? null : String(tm), chain: chain };
    }
    case "hashMap": {
      var hm = new java.util.HashMap(c.cap | 0);
      var objs = [];
      var key = function (k) {
        if (k === null || typeof k === "string") return k === null ? null : new JString(k);
        if (objs[k.o] === undefined) objs[k.o] = new java.lang.Object();
        return objs[k.o];
      };
      var hlog = [];
      for (var hi = 0; hi < c.ops.length; hi++) {
        var op = c.ops[hi];
        var r = op[0] === "put" ? hm.put(key(op[1]), new JString(op[2])) : hm.get(key(op[1]));
        hlog.push(r === null ? null : String(r));
      }
      return { log: hlog, size: hm.size() | 0, str: hm.size() === 0 ? String(hm.toString()) : null };
    }
    case "identityHash": {
      var hs = [];
      for (var ih = 0; ih < c.n; ih++) hs.push(new java.lang.Object().hashCode() | 0);
      for (var ii = 0; ii < c.n; ii++) hs.push(System.identityHashCode(new java.lang.Object()) | 0);
      return hs;
    }
    case "identityHashNull":
      return System.identityHashCode(null) | 0;
    case "dateFormatSymbols": {
      // Every array GJLocaleSymbols reads, element by element (null entries kept as null).
      var dfs = new java.text.DateFormatSymbols(new java.util.Locale(str(c.lang), str(c.country)));
      var arr = function (a) {
        var out = [];
        for (var di = 0; di < a.length; di++) out.push(js(a[di]));
        return out;
      };
      return {
        eras: arr(dfs.getEras()), weekdays: arr(dfs.getWeekdays()), shortWeekdays: arr(dfs.getShortWeekdays()),
        months: arr(dfs.getMonths()), shortMonths: arr(dfs.getShortMonths()), amPm: arr(dfs.getAmPmStrings()),
      };
    }
    case "caseInsensitive":
      // String.CASE_INSENSITIVE_ORDER.compare(a, b), the exact int (GJLocaleSymbols' TreeMaps use it).
      return java.lang.String.CASE_INSENSITIVE_ORDER.compare(str(c.a), str(c.b)) | 0;
    case "locale": {
      // new Locale(language, country): what it keeps (Java 8 lowercases the language, uppercases the
      // country and maps the old ISO codes he/yi/id to iw/ji/in), its toString, equals to a second Locale
      // made from the other pair, and whether it equals the default Locale.
      var lo = new java.util.Locale(str(c.lang), str(c.country));
      var lo2 = new java.util.Locale(str(c.lang2), str(c.country2));
      return { language: js(lo.getLanguage()), country: js(lo.getCountry()), str: js(lo.toString()), equals: lo.equals(lo2), isDefault: lo.equals(java.util.Locale.getDefault()) };
    }
    case "url": {
      var url = new java.net.URL(c.spec === null ? null : str(c.spec));
      return {
        protocol: js(url.getProtocol()), authority: js(url.getAuthority()), userInfo: js(url.getUserInfo()), host: js(url.getHost()),
        port: url.getPort() | 0, path: js(url.getPath()), query: js(url.getQuery()), ref: js(url.getRef()), file: js(url.getFile()),
        str: String(url.toString()),
      };
    }
    case "parseDecode": return units(Java.type("sun.net.www.ParseUtil").decode(str(c.s)));
    case "localeConst": {
      var le = java.util.Locale.ENGLISH;
      return { language: js(le.getLanguage()), country: js(le.getCountry()), str: js(le.toString()), same: le === java.util.Locale.ENGLISH, isDefault: le.equals(java.util.Locale.getDefault()) };
    }
    case "upperLocale": {
      var ul = c.locale === "ENGLISH" ? java.util.Locale.ENGLISH : c.locale === null ? null : new java.util.Locale(str(c.locale[0]), str(c.locale[1]));
      return units(call(M.toUpperCaseLocale, recv(c.s), ul));
    }
    case "dataInput": {
      // A DataInputStream over the bytes, read op by op: z readBoolean, b readByte, ub readUnsignedByte,
      // us readUnsignedShort, i readInt, l readLong (decimal text), utf readUTF (UTF-16 units). The values
      // read, then what the first failing read threw, if one did; reading stops there.
      var bytes = Java.to(c.bytes.map(function (x) { return x > 127 ? x - 256 : x; }), "byte[]");
      var din = new java.io.DataInputStream(new java.io.ByteArrayInputStream(bytes));
      var got = [];
      for (var di = 0; di < c.ops.length; di++) {
        var op = c.ops[di];
        try {
          if (op === "z") got.push(din.readBoolean());
          else if (op === "b") got.push(din.readByte());
          else if (op === "ub") got.push(din.readUnsignedByte());
          else if (op === "us") got.push(din.readUnsignedShort());
          else if (op === "i") got.push(din.readInt());
          else if (op === "l") got.push(String(java.lang.Long.toString(din.readLong())));
          else if (op === "utf") got.push(units(din.readUTF()));
          else throw new Error("unknown dataInput op " + op);
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          got.push({ thr: String(e.toString()) });
          break;
        }
      }
      return got;
    }
    case "arraysBinarySearch": {
      // Arrays.binarySearch(long[], long), the longs parsed from decimal text so none loses precision.
      var LongArray = Java.type("long[]");
      var sa = new LongArray(c.a.length);
      for (var si = 0; si < c.a.length; si++) sa[si] = java.lang.Long.parseLong(c.a[si]);
      return java.util.Arrays["binarySearch(long[],long)"](sa, java.lang.Long.parseLong(c.key)) | 0;
    }
    case "arraysEquals": {
      // Arrays.equals on long[] / int[] / Object[], the overload named explicitly (null arguments).
      var mk = function (v) {
        if (v === null) return null;
        var r;
        if (c.kind === "J") {
          r = new (Java.type("long[]"))(v.length);
          for (var mi = 0; mi < v.length; mi++) r[mi] = java.lang.Long.parseLong(v[mi]);
        } else if (c.kind === "I") {
          r = new (Java.type("int[]"))(v.length);
          for (var mj = 0; mj < v.length; mj++) r[mj] = v[mj] | 0;
        } else {
          r = new (Java.type("java.lang.Object[]"))(v.length);
          for (var mk2 = 0; mk2 < v.length; mk2++) r[mk2] = v[mk2] === null ? null : new java.lang.String(v[mk2]);
        }
        return r;
      };
      var ex = mk(c.a);
      var ey = c.same === true ? ex : mk(c.b);
      var sig = c.kind === "J" ? "equals(long[],long[])" : c.kind === "I" ? "equals(int[],int[])" : "equals(java.lang.Object[],java.lang.Object[])";
      return java.util.Arrays[sig](ex, ey);
    }
    case "stringBuffer": {
      var sb;
      if (c.init === undefined) sb = new java.lang.StringBuffer();
      else {
        try {
          sb = java.lang.StringBuffer.class.getConstructor(Java.to([STR], "java.lang.Class[]")).newInstance(Java.to([str(c.init)], "java.lang.Object[]"));
        } catch (e) {
          // As call() does for methods: record what the constructor threw, not reflection's wrapper.
          if (e instanceof Java.type("java.lang.reflect.InvocationTargetException")) throw e.getCause();
          throw e;
        }
      }
      for (var si = 0; si < c.ops.length; si++) {
        var sop = c.ops[si];
        // By reflection with the exact parameter type, so append(String) and append(char) are the ones run.
        if (sop[0] === "s") java.lang.StringBuffer.class.getMethod("append", Java.to([STR], "java.lang.Class[]")).invoke(sb, Java.to([str(sop[1])], "java.lang.Object[]"));
        else {
          // The char as a boxed Character, read by String.charAt from a one-unit string (Nashorn has no
          // number-to-char conversion); reflection unboxes it for append(char).
          var boxed = call(M.charAt, new JString(String.fromCharCode(sop[1])), java.lang.Integer.valueOf(0));
          java.lang.StringBuffer.class.getMethod("append", Java.to([Java.type("char").class], "java.lang.Class[]")).invoke(sb, Java.to([boxed], "java.lang.Object[]"));
        }
      }
      return units(sb.toString());
    }
    case "stringBufferOps": {
      // Each op by reflection with its exact parameter types; charAt's char comes back as its code unit.
      var sbo = new java.lang.StringBuffer();
      var SB = java.lang.StringBuffer.class;
      var sboLog = [];
      c.ops.forEach(function (op) {
        try {
          var r;
          switch (op[0]) {
            case "s": SB.getMethod("append", Java.to([STR], "java.lang.Class[]")).invoke(sbo, Java.to([str(op[1])], "java.lang.Object[]")); r = null; break;
            case "c": {
              var boxedC = call(M.charAt, new JString(String.fromCharCode(op[1])), java.lang.Integer.valueOf(0));
              SB.getMethod("append", Java.to([Java.type("char").class], "java.lang.Class[]")).invoke(sbo, Java.to([boxedC], "java.lang.Object[]"));
              r = null;
              break;
            }
            case "len": call(SB.getMethod("setLength", Java.to([INT], "java.lang.Class[]")), sbo, java.lang.Integer.valueOf(op[1])); r = null; break;
            case "at": r = code(call(SB.getMethod("charAt", Java.to([INT], "java.lang.Class[]")), sbo, java.lang.Integer.valueOf(op[1]))); break;
            case "length": r = Number(sbo.length()); break;
            case "str": r = units(sbo.toString()); break;
            default: throw new Error("bad stringBufferOps op " + op[0]);
          }
          sboLog.push({ ret: r });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          sboLog.push({ thr: String(e.toString()) });
        }
      });
      return sboLog;
    }
    case "random": {
      // The scrambled seed is read back by reflection, as decimal text, so a long lost on its way in shows.
      var r = new JRandom(JLong.valueOf(c.seed));
      var sf = JRandom.class.getDeclaredField("seed");
      sf.setAccessible(true);
      var scrambled = String(sf.get(r).toString());
      var ints = [];
      for (var i = 0; i < c.n; i++) ints.push(r.nextInt());
      return { scrambled: scrambled, ints: ints };
    }
    case "seedUniquifier": {
      // The static AtomicLong before and after each of n constructions, as decimal text.
      var uf = JRandom.class.getDeclaredField("seedUniquifier");
      uf.setAccessible(true);
      var al = uf.get(null);
      var vals = [String(al.toString())];
      for (var k = 0; k < c.n; k++) {
        new JRandom();
        vals.push(String(al.toString()));
      }
      return { values: vals };
    }
    case "containsKey": {
      var hk = new Hashtable();
      c.keys.forEach(function (k) { hk.put(typeof k === "number" ? Integer.valueOf(k | 0) : new JString(k), new JString("v")); });
      var probe = c.probe === null ? null : typeof c.probe === "number" ? Integer.valueOf(c.probe | 0) : new JString(c.probe);
      return hk.containsKey(probe);
    }
    case "booleanValueOf": return JBoolean.valueOf(str(c.s)).booleanValue();
    case "randomAbsRem": {
      var rr = new JRandom(JLong.valueOf(c.seed));
      var picks = [];
      // The remainder and abs are the JVM's, not Nashorn's double arithmetic: BigInteger.remainder has the sign of
      // the dividend as int % does, and abs(int) is chosen explicitly.
      var BigInteger = Java.type("java.math.BigInteger");
      var absInt = java.lang.Math["abs(int)"];
      for (var q = 0; q < c.n; q++) {
        var rem = BigInteger.valueOf(rr.nextInt()).remainder(BigInteger.valueOf(c.m | 0)).intValue();
        picks.push(absInt(rem));
      }
      return picks;
    }
    case "tokenizer": {
      // Tokens as UTF-16 units (a lone surrogate survives), the count before any nextToken(), and what one
      // nextToken() past the end throws.
      // d null: the one-argument constructor (default delimiters).
      var st = c.d === null ? new StringTokenizer(c.s === null ? null : new JString(c.s)) : new StringTokenizer(c.s === null ? null : new JString(c.s), new JString(c.d));
      var count = st.countTokens();
      var toks = [];
      while (st.hasMoreTokens()) toks.push(units(st.nextToken()));
      var after = null;
      try {
        st.nextToken();
      } catch (e) {
        if (!(e instanceof Throwable)) throw e;
        after = String(e.toString());
      }
      return { count: count, tokens: toks, after: after };
    }
    case "vector": {
      var v = new Vector();
      var log = [];
      c.ops.forEach(function (op) {
        try {
          var r;
          switch (op[0]) {
            case "add": r = v.add(new JString(op[1])); break;
            case "get": r = v.get(op[1]); break;
            case "elementAt": r = v.elementAt(op[1]); break;
            case "insertElementAt": v.insertElementAt(new JString(op[1]), op[2]); r = null; break;
            case "removeElementAt": v.removeElementAt(op[1]); r = null; break;
            case "removeAt": r = v["remove(int)"](op[1]); break;
            case "set": r = v.set(op[1], new JString(op[2])); break;
            case "setElementAt": v.setElementAt(new JString(op[1]), op[2]); r = null; break;
            case "firstElement": r = v.firstElement(); break;
            case "lastElement": r = v.lastElement(); break;
            case "indexOf": r = v.indexOf(new JString(op[1])); break;
            case "contains": r = v.contains(str(op[1])); break;
            case "addElement": v.addElement(str(op[1])); r = null; break;
            case "removeAllElements": v.removeAllElements(); r = null; break;
            case "isEmpty": r = v.isEmpty(); break;
            case "clear": v.clear(); r = null; break;
            case "copy": v = new Vector(v); r = v.size(); break;
            case "newStack": v = new java.util.Stack(); r = v.size(); break;
            case "push": r = v.push(str(op[1])); break;
            case "pop": r = v.pop(); break;
            case "peek": r = v.peek(); break;
            case "copyNull": v = new (Java.type("java.util.Vector")["(java.util.Collection)"])(null); r = v.size(); break;
            case "newCap": v = new (Java.type("java.util.Vector")["(int)"])(op[1]); r = v.size(); break;
            case "newCap2": v = new (Java.type("java.util.Vector")["(int,int)"])(op[1], op[2]); r = v.size(); break;
            case "setSize": v.setSize(op[1]); r = null; break;
            case "ensureCapacity": v.ensureCapacity(op[1]); r = null; break;
            case "cloneThenAdd": var first = v; v = v.clone(); first.add(new JString(op[1])); r = v.size(); break;
            case "size": r = v.size(); break;
            default: throw new Error("bad vector op " + op[0]);
          }
          log.push({ ret: js(r) });
        } catch (e) {
          if (!(e instanceof Throwable)) throw e;
          log.push({ thr: String(e.toString()) });
        }
      });
      return log;
    }
    default: throw new Error("unknown fn " + c.fn);
  }
}

var results = cases.map(function (c) {
  try {
    return { ret: run(c) };
  } catch (e) {
    if (!(e instanceof Throwable)) throw e;
    return { thr: String(e.toString()) };
  }
});
Files.write(Paths.get(args[2]), new JString(wellFormedJson(JSON.stringify({ generator: "jdk-oracle.js", jvm: String(System.getProperty("java.version")), results: results })) + "\n").getBytes("UTF-8"));
print("jdk-oracle: " + results.length + " cases");
System.exit(0);
