/**
 * Differential test of the Java-semantics shim (port/src/java/) against the real JDK.
 * Golden data: oracle/jdk-golden.json, produced by oracle/jdk-oracle.js on Java 8 from oracle/jdk-cases.json.
 * The shim runs with profile "8" here, because that is the runtime the golden came from; the profile-"6"
 * differences are tested separately against their documented JDK 6 behavior.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import type { JdkCase } from "../oracle/jdk-cases.ts";
import { UNSUPPORTED } from "../oracle/jdk-cases.ts";
import { URI, URISyntaxException, URI_MASKS } from "../src/java/net/URI.ts";
import { JavaHashSet, JavaLinkedHashSet, JavaLinkedList } from "../src/java/collections.ts";
import { JavaStack, JavaVector, StringTokenizer, asJava, deref, compareJavaDouble, javaCharAt, javaDigit, javaRound, arraycopy, javaStringCompare, javaSubstring, javaTrim, parseJavaDouble, parseJavaInt, parseJavaLong, setJavaProfile } from "../src/java/runtime.ts";
import { javaMatches, javaReplaceAll, javaReplaceFirst, javaSplit } from "../src/java/regex.ts";
import { JavaHashtable } from "../src/java/Hashtable.ts";
import { JavaRandom, SEED_UNIQUIFIER_START, seedUniquifierStep } from "../src/java/Random.ts";
import { PropertyResourceBundle, parseProperties } from "../src/java/properties.ts";
import { javaBooleanValueOf, javaCharToLowerCase, javaCharToUpperCase, javaEqualsIgnoreCase, javaGetType, javaIsISOControl, javaIsSpaceChar, javaToLowerCase, javaToUpperCase, javaToUpperCaseLocale } from "../src/java/casing.ts";
import { javaGetBytes, javaNewString } from "../src/java/charset.ts";
import { JavaArrayList, type JavaIterator } from "../src/java/collections.ts";
import { javaIsLowerCase, javaIsUpperCase } from "../src/java/casing.ts";
import { javaDigitRadix, javaIntegerToString, javaObjectArrayStringValueOf, javaReplaceChar, parseJavaIntRadix } from "../src/java/runtime.ts";
import { JavaDate, setHostClock } from "../src/java/Date.ts";
import { JavaSimpleDateFormat } from "../src/java/SimpleDateFormat.ts";
import { JavaTimeZone, setHostZone } from "../src/java/TimeZone.ts";
import { ZONE_OFFSETS } from "../src/java/ZoneOffsets.ts";
import { JavaByteInputStream, JavaDataInputStream, JavaFile, JavaFileInputStream, JavaFileOutputStream, JavaOutputStreamWriter, setHostFileSystem } from "../src/java/io.ts";
import type { JavaOutputStream } from "../src/java/io.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";
import { Pattern as JavaPattern } from "../src/java/regex.ts";
import { JavaCalendar, JavaGregorianCalendar } from "../src/java/calendar.ts";
import { javaMathAbsLong, javaMathLog } from "../src/java/math.ts";
import { JavaArrays, JavaHashMap } from "../src/java/collections.ts";
import { JavaStringBuffer } from "../src/java/StringBuffer.ts";
import { messageFormat } from "../src/java/MessageFormat.ts";
import type { HashMapKey, LogOp, LogRec } from "../oracle/jdk-cases.ts";
import { ConsoleHandler, FileHandler, Formatter, type Handler, Level, LogManager, LogRecord, Logger, SimpleFormatter } from "../src/java/logging.ts";
import { JavaProperties } from "../src/java/properties.ts";
import { setSystemErr } from "../src/java/system.ts";
import { javaValueOf } from "../src/java/runtime.ts";
import { JavaException, javaConcat, javaIdentityHashCode, javaObjectHashCode, javaSuperclassName } from "../src/java/runtime.ts";
import { javaCaseInsensitiveCompare, javaRegionMatches } from "../src/java/casing.ts";
import { JavaDateFormatSymbols, JavaLocale } from "../src/java/Locale.ts";
import { JavaURL, javaParseUtilDecode } from "../src/java/URL.ts";
import { javaHashCode } from "../src/java/Hashtable.ts";
import { System as JavaSystem, setSystemProperty } from "../src/java/system.ts";

// The jdk oracle's JVM runs with -Duser.timezone=America/New_York (oracle/run-oracle.ts), so its default zone
// comes from the property. GregorianCalendar's constructor reads the default zone (src/java/calendar.ts).
setSystemProperty("user.timezone", "America/New_York");

/** MathOps.digitCountRuns on the port's side: FormatUtils' expression with javaMathLog, as runs. */
function digitCountRuns(from: number, to: number): string {
  const LOG_10 = javaMathLog(10);
  const runs: string[] = [];
  let last = -1;
  let run = 0;
  for (let v = from; v <= to; v++) {
    const digits = Math.trunc(javaMathLog(v) / LOG_10) + 1;
    if (digits !== last && run > 0) {
      runs.push(`${last}:${run}`);
      run = 0;
    }
    last = digits;
    run++;
  }
  if (run > 0) runs.push(`${last}:${run}`);
  return runs.join(",");
}
import { javaIntRem, javaLongDiv, javaLongRem, javaLongShl, javaLongShr, javaLongToInt, javaLongUshr, toJavaLong } from "../src/java/runtime.ts";
import type { CharIoOp, LongOp, PrintWriterOp } from "../oracle/jdk-cases.ts";
import { JavaBufferedWriter, JavaFileReader, JavaFileWriter, javaUtf8Decode } from "../src/java/chario.ts";
import { JavaPrintWriter } from "../src/java/PrintWriter.ts";
import { JavaBufferedReader, JavaRuntime, setHostExec } from "../src/java/process.ts";
import { JavaInputStreamReader } from "../src/java/InputStreamReader.ts";
import { JavaPushbackInputStream } from "../src/java/PushbackInputStream.ts";
import { arraycopyChars, charCode, getChars, newChars, stringFromChars, stringOfChars } from "../src/java/chars.ts";

type Result = { ret: unknown } | { thr: string };

/** java.io.ByteArrayOutputStream, for case "osw": the bytes written so far. */
class ByteSink implements JavaOutputStream {
  bytes: number[] = [];
  write$BII(b: Uint8Array, off: number, len: number): void {
    for (let i = off; i < off + len; i++) this.bytes.push(b[i]);
  }
  flush(): void {}
  close(): void {}
}

/** jdk-oracle.js bytesSummary: "<length>:<hex>", or "<length>:..<hex of the last 8 bytes>" past 40 bytes. */
function bytesSummary(b: number[]): string {
  const from = b.length > 40 ? b.length - 8 : 0;
  return b.length + ":" + (from > 0 ? ".." : "") + b.slice(from).map((x) => x.toString(16).padStart(2, "0")).join("");
}

function longOp(op: LongOp, a: bigint, b: bigint): string {
  const n = Number(b);
  switch (op) {
    case "add": return String(toJavaLong(a + b));
    case "sub": return String(toJavaLong(a - b));
    case "mul": return String(toJavaLong(a * b));
    case "div": return String(javaLongDiv(a, b));
    case "rem": return String(javaLongRem(a, b));
    case "shl": return String(javaLongShl(a, n));
    case "shr": return String(javaLongShr(a, n));
    case "ushr": return String(javaLongUshr(a, n));
    case "cmp": return String(a < b ? -1 : a === b ? 0 : 1);
    case "l2i": return String(javaLongToInt(a));
    case "abs": return String(javaMathAbsLong(a));
    // -0 written out: String(-0) is "0", which would hide JavaScript's -7 % 7 from the JVM's 0.
    case "irem": {
      const r = javaIntRem(Number(a), n);
      return Object.is(r, -0) ? "-0" : String(r);
    }
  }
}

const root = new URL("../oracle/", import.meta.url);
const cases = JSON.parse(readFileSync(new URL("jdk-cases.json", root), "utf8")) as JdkCase[];
const golden = JSON.parse(readFileSync(new URL("jdk-golden.json", root), "utf8")) as { results: Result[] };

function doubleBits(d: number): string {
  const v = new DataView(new ArrayBuffer(8));
  v.setFloat64(0, d);
  return v.getBigInt64(0).toString();
}

function fromBits(bits: string): number {
  const v = new DataView(new ArrayBuffer(8));
  v.setBigInt64(0, BigInt(bits));
  return v.getFloat64(0);
}

function vectorOps(ops: [string, ...(string | number | null)[]][]): Result[] {
  let v: JavaVector<string | null> = new JavaVector<string | null>();
  return ops.map(([op, a, b]) => {
    try {
      let r: unknown;
      switch (op) {
        case "add": r = v.add(a as string); break;
        case "get": r = v.get(a as number); break;
        case "elementAt": r = v.elementAt(a as number); break;
        case "insertElementAt": v.insertElementAt(a as string, b as number); r = null; break;
        case "removeElementAt": v.removeElementAt(a as number); r = null; break;
        case "removeAt": r = v.removeAt(a as number); break;
        case "set": r = v.set(a as number, b as string); break;
        case "setElementAt": v.setElementAt(a as string, b as number); r = null; break;
        case "firstElement": r = v.firstElement(); break;
        case "lastElement": r = v.lastElement(); break;
        case "indexOf": r = v.indexOf(a); break;
        case "contains": r = v.contains(a); break;
        case "addElement": v.addElement(a as string | null); r = null; break;
        case "removeAllElements": v.removeAllElements(); r = null; break;
        case "isEmpty": r = v.isEmpty(); break;
        case "clear": v.clear(); r = null; break;
        case "copy": v = JavaVector.new$Collection(v); r = v.size(); break;
        case "newStack": v = JavaStack.new$() as JavaStack<string | null>; r = v.size(); break;
        case "push": r = (v as JavaStack<string | null>).push(a as string | null); break;
        case "pop": r = (v as JavaStack<string | null>).pop(); break;
        case "peek": r = (v as JavaStack<string | null>).peek(); break;
        case "copyNull": v = JavaVector.new$Collection<string | null>(null); r = v.size(); break;
        case "newCap": v = JavaVector.new$I(a as number) as JavaVector<string | null>; r = v.size(); break;
        case "newCap2": v = JavaVector.new$II(a as number, b as number) as JavaVector<string | null>; r = v.size(); break;
        case "setSize": v.setSize(a as number); r = null; break;
        case "ensureCapacity": v.ensureCapacity(a as number); r = null; break;
        case "cloneThenAdd": { const first = v; v = v.clone(); first.add(a as string); r = v.size(); break; }
        case "size": r = v.size(); break;
        default: throw new Error("bad op " + op);
      }
      return { ret: r };
    } catch (e) {
      const j = asJava(e);
      if (j === null) throw e;
      return { thr: j.toString() };
    }
  });
}

/** The jdk-oracle's "plain" formatter (oracle/jdk-oracle.js loggingOps): "<logger> <level> <message>". */
class PlainFormatter extends Formatter {
  format(r: LogRecord): string {
    return javaValueOf(r.getLoggerName()) + " " + r.getLevel().getName() + " " + javaValueOf(r.getMessage());
  }
}

/** The jdk-oracle's "npe" formatter: the message, NullPointerException for a null one (Objects.requireNonNull). */
class NpeFormatter extends Formatter {
  format(r: LogRecord): string {
    return deref(r.getMessage());
  }
}

/** The jdk-oracle's "headed" formatter: the message, the head "<head>" and the tail "<tail>". */
class HeadedFormatter extends Formatter {
  format(r: LogRecord): string {
    return javaValueOf(r.getMessage());
  }
  override getHead(): string {
    return "<head>";
  }
  override getTail(): string {
    return "<tail>";
  }
}

/**
 * jdk-oracle case logging (oracle/jdk-oracle.js loggingOps), on a fresh MemoryFileSystem with "${T}": the
 * logging reset first (Logger.resetAll, a fresh JVM's, then LogManager.reset, as the oracle runs it), System.err
 * recorded, no host clock (no record here is formatted with the time unless its millis were set).
 */
function loggingCase(ops: LogOp[]): { ops: Result[]; err: string } {
  const fs = new MemoryFileSystem(["${T}"]);
  setHostFileSystem(fs);
  let err = "";
  setSystemErr((t) => (err += t));
  Logger.resetAll();
  Logger.reset();
  const handlers = new Map<string, Handler>();
  const propsSet: string[] = [];
  const record = (rec: LogRec | null): LogRecord | null => {
    if (rec === null) return null;
    const r = LogRecord.new$OS(Level.parse(rec.level), rec.msg);
    r.setMillis(BigInt(rec.millis));
    r.setSourceClassName(rec.cls);
    r.setSourceMethodName(rec.method);
    r.setLoggerName(rec.logger);
    return r;
  };
  const onHandler = new Set(["handlerLevel", "setFormatter", "close", "publish"]);
  try {
    const out = ops.map((op): Result => {
      const [name, a, b, c] = op as [string, ...any[]];
      if ((onHandler.has(name) && !handlers.has(a)) || (name === "addHandler" && b !== null && !handlers.has(b))) return { ret: "no handler" };
      try {
        switch (name) {
          case "write": {
            const h = fs.openForWrite(a);
            if ("reason" in h) throw new Error(h.reason);
            fs.write(h.handle, Uint8Array.from(b as string, (ch) => ch.charCodeAt(0)));
            fs.close(h.handle);
            return { ret: "written" };
          }
          case "mkdir": return { ret: new JavaFile(a).mkdir() };
          case "setProp": {
            const prev = JavaSystem.setProperty(a, b);
            propsSet.push(a);
            return { ret: prev };
          }
          case "clearProp": {
            const prev = JavaSystem.getProperty(a);
            setSystemProperty(a, null);
            return { ret: prev };
          }
          case "readConfig": LogManager.getLogManager().readConfiguration(); return { ret: "read" };
          case "getProperty": return { ret: LogManager.getLogManager().getProperty(a) };
          case "level": return { ret: Logger.getLogger(a).getLevel()?.getName() ?? null };
          case "handlers": return { ret: Logger.getLogger(a).getHandlers().map((h) => (h.constructor as unknown as { $javaName: string }).$javaName) };
          case "noParent": Logger.getLogger(a).setUseParentHandlers(false); return { ret: "set" };
          case "fileHandler": handlers.set(a, FileHandler.new$SZ(b, c)); return { ret: "made" };
          case "consoleHandler": handlers.set(a, ConsoleHandler.new$()); return { ret: "made" };
          case "handlerLevel": return { ret: handlers.get(a)!.getLevel().getName() };
          case "setFormatter": handlers.get(a)!.setFormatter(b === "simple" ? new SimpleFormatter() : b === "plain" ? new PlainFormatter() : b === "npe" ? new NpeFormatter() : b === "headed" ? new HeadedFormatter() : null); return { ret: "set" };
          case "addHandler": Logger.getLogger(a).addHandler(b === null ? null : handlers.get(b)!); return { ret: "added" };
          case "close": handlers.get(a)!.close(); return { ret: "closed" };
          case "many": {
            for (let i = 0; i < (a as number); i++) handlers.set("many" + i, FileHandler.new$SZ(b, false));
            return { ret: a };
          }
          case "log": {
            // logp(level, "C", "m", msg): the port's level methods take the source explicitly.
            const l = Logger.getLogger(a);
            const src = { cls: "C", method: "m" };
            const level = b as string;
            if (level === "FINER") l.finer(c, src);
            else if (level === "FINE") l.fine(c, src);
            else if (level === "INFO") l.info(c, src);
            else if (level === "WARNING") l.warning(c, src);
            else if (level === "SEVERE") l.severe(c, src);
            else throw new Error("bad log level " + level);
            return { ret: "logged" };
          }
          case "publish": handlers.get(a)!.publish(record(b)); return { ret: "published" };
          case "format": return { ret: new SimpleFormatter().format(record(a)!) };
          case "props": {
            const p = JavaProperties.new$();
            const input = JavaFileInputStream.new$S(a);
            p.load(input);
            input.close();
            return {
              ret: (b as (string | null)[]).map((k): Result => {
                try {
                  return { ret: p.getProperty(k) };
                } catch (e) {
                  const j = asJava(e);
                  if (j === null) throw e;
                  return { thr: j.toString() };
                }
              }),
            };
          }
          case "files": {
            const entries: (string | number)[][] = [];
            const under = (path: string): boolean => path.startsWith("${T}\\");
            for (const d of fs.dirs) if (under(d)) entries.push([d, "dir"]);
            for (const [path, bytes] of fs.files) {
              if (!under(path)) continue;
              if (path.endsWith(".lck")) entries.push([path, bytes.length]);
              else entries.push([path, bytes.length, new TextDecoder("utf-8").decode(bytes)]);
            }
            entries.sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
            return { ret: entries };
          }
          default: throw new Error("bad logging op " + name);
        }
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        return { thr: j.toString() };
      }
    });
    return { ops: out, err };
  } finally {
    // The oracle closes every handler; their output after the ops is not recorded, so the port drops them.
    Logger.resetAll();
    for (const k of propsSet) setSystemProperty(k, null);
    setSystemErr(() => {});
    setHostFileSystem(null);
  }
}

/** A string as case charIo records it (oracle/jdk-oracle.js shownText). */
function shownText(t: string | null): unknown {
  return t === null || t.length <= 64 ? t : { len: t.length, head: t.substring(0, 16), tail: t.substring(t.length - 16) };
}

/** Bytes as case charIo records them (oracle/jdk-oracle.js shownBytes). */
function shownBytes(b: number[]): unknown {
  return b.length <= 64 ? b : { len: b.length, head: b.slice(0, 16), tail: b.slice(b.length - 16) };
}

type CharIoObject = JavaFileWriter | JavaBufferedWriter | JavaFileReader | JavaBufferedReader;

/** Jdk-oracle case charIo (oracle/jdk-oracle.js charIo), on a MemoryFileSystem whose root is "${T}". */
/** Case printWriter (oracle/jdk-oracle.js printWriterOps): the port's PrintWriter over a collector of the text it is handed, read as UTF-8 bytes. */
function printWriterCase(ops: PrintWriterOp[]): Result[] {
  let text = "";
  const stream = { print: (x: unknown): void => { text += String(x); } };
  let pw: JavaPrintWriter | null = null;
  return ops.map((op): Result => {
    try {
      switch (op[0]) {
        case "new": pw = JavaPrintWriter.new$OutputStream(stream); return { ret: "made" };
        case "newNull": pw = JavaPrintWriter.new$OutputStream(null); return { ret: "made" };
        case "print": deref(pw).print$S(op[1] === null ? null : (op[1] as string).repeat(op[2] as number)); return { ret: "printed" };
        case "char": deref(pw).print$C(op[1] as number); return { ret: "printed" };
        case "int": deref(pw).print$I(op[1] as number); return { ret: "printed" };
        case "println": deref(pw).println(); return { ret: "printed" };
        case "flush": deref(pw).flush(); return { ret: "flushed" };
        case "bytes": return { ret: shownBytes([...Buffer.from(text, "utf8")]) };
        default: throw new Error("bad printWriter op " + String(op[0]));
      }
    } catch (e) {
      const j = asJava(e);
      if (j === null) throw e;
      return { thr: j.toString() };
    }
  });
}

function charIoCase(ops: CharIoOp[]): Result[] {
  setHostFileSystem(new MemoryFileSystem(["${T}"]));
  const objs = new Map<string, CharIoObject>();
  const obj = (id: unknown): CharIoObject | null => (id === null ? null : objs.get(id as string)!);
  const file = (p: unknown): JavaFile => new JavaFile(p as string | null);
  try {
    return ops.map((op) => {
      try {
        const id = op[1] as string;
        switch (op[0]) {
          case "fw": objs.set(id, JavaFileWriter.new$File(file(op[2]))); return { ret: "made" };
          case "bw": objs.set(id, JavaBufferedWriter.new$Writer(obj(op[2]) as JavaFileWriter | null)); return { ret: "made" };
          case "fr": objs.set(id, JavaFileReader.new$File(file(op[2]))); return { ret: "made" };
          case "br": objs.set(id, new JavaBufferedReader(obj(op[2]) as JavaFileReader | null)); return { ret: "made" };
          case "write": {
            const text = op[2] === null ? null : (op[2] as string).repeat(op[3] as number);
            (obj(id) as JavaBufferedWriter | JavaFileWriter).write$S(text);
            return { ret: "written" };
          }
          case "newLine": (obj(id) as JavaBufferedWriter).newLine(); return { ret: "written" };
          case "close": deref(obj(id)).close(); return { ret: "closed" };
          case "ready": return { ret: (obj(id) as JavaBufferedReader).ready() };
          case "readLine": return { ret: shownText((obj(id) as JavaBufferedReader).readLine()) };
          case "bytes": {
            const r = JavaFileInputStream.new$File(file(op[1]));
            const buf = new Uint8Array(4096);
            const b: number[] = [];
            for (let n = r.read$B(buf); n > 0; n = r.read$B(buf)) b.push(...buf.subarray(0, n));
            r.close();
            return { ret: shownBytes(b) };
          }
          case "put": {
            const all: number[] = [];
            for (const [bytes, n] of op[2] as [number[], number][]) for (let k = 0; k < n; k++) all.push(...bytes);
            const w = JavaFileOutputStream.new$File(file(op[1]));
            w.write$BII(Uint8Array.from(all), 0, all.length);
            w.close();
            return { ret: "put" };
          }
          case "str": return { ret: file(op[1]).toString() };
          default: throw new Error("bad charIo op " + String(op[0]));
        }
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        return { thr: j.toString() };
      }
    });
  } finally {
    setHostFileSystem(null);
  }
}

/** A file holding the bytes, on a MemoryFileSystem installed for f. */
function withFile<T>(bytes: readonly number[], f: (file: JavaFile) => T): T {
  setHostFileSystem(new MemoryFileSystem(["${T}"]));
  try {
    const file = new JavaFile("${T}\\in.bin");
    const w = JavaFileOutputStream.new$File(file);
    w.write$BII(Uint8Array.from(bytes), 0, bytes.length);
    w.close();
    return f(file);
  } finally {
    setHostFileSystem(null);
  }
}
/** jdk-oracle case pushback (oracle/jdk-oracle.js). */
function pushbackCase(c: { bytes: number[]; size: number; ops: (string | number)[][] }): unknown {
  return withFile(c.bytes, (file) => {
    const fis = JavaFileInputStream.new$File(file);
    let made: JavaPushbackInputStream | null = null;
    let last = { b: new Int8Array(0), n: 0 };
    return c.ops.map((op) => {
      try {
        made ??= JavaPushbackInputStream.new$OI(fis, c.size);
        switch (op[0]) {
          case "read": {
            const b = new Int8Array(op[1] as number);
            last = { b, n: made.read$BII(b, op[2] as number, op[3] as number) };
            return { ret: [last.n, [...b]] };
          }
          case "byte": return { ret: made.read() };
          case "under": return { ret: fis.read() };
          case "available": return { ret: made.available() };
          case "unread": made.unread$BII(Uint8Array.from(op[1] as string, (ch) => ch.charCodeAt(0)), op[2] as number, op[3] as number); return { ret: "unread" };
          case "unreadAfter": {
            const left = last.n - (op[1] as number);
            if (left > 0) made.unread$BII(last.b, op[1] as number, left);
            return { ret: left };
          }
          case "close": made.close(); return { ret: "closed" };
          default: throw new Error("bad pushback op " + op[0]);
        }
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        return { thr: j.toString() };
      }
    });
  });
}
/** jdk-oracle case fileReader (oracle/jdk-oracle.js). */
function fileReaderCase(c: { bytes: number[]; charset: string | null; reads: number[] }): unknown {
  return withFile(c.bytes, (file) => {
    const r = c.charset === null ? JavaInputStreamReader.newFileReader$File(file) : JavaInputStreamReader.new$OS(JavaFileInputStream.new$File(file), c.charset);
    const out = c.reads.map((n) => {
      const cb = new Uint16Array(n);
      const got = r.read$CII(cb, 0, n);
      return got < 0 ? got : [...cb.subarray(0, got)].map((u) => u.toString(16).padStart(4, "0")).join(" ");
    });
    r.close();
    return out;
  });
}
/** One op of jdk-oracle case fsOps (oracle/jdk-oracle.js fsOps), on the installed MemoryFileSystem. */
function fsOp([op, path, arg]: [string, string, ...(string | number)[]]): Result {
  const ascii = (t: string): Uint8Array => Uint8Array.from(t, (ch) => ch.charCodeAt(0));
  try {
    const f = new JavaFile(path);
    switch (op) {
      case "exists": return { ret: f.exists() };
      case "isDirectory": return { ret: f.isDirectory() };
      case "isFile": return { ret: f.isFile() };
      case "length": return { ret: String(f.length()) };
      case "mkdir": return { ret: f.mkdir() };
      case "mkdirs": return { ret: f.mkdirs() };
      case "list": return { ret: f.list() };
      case "listFiles": return { ret: f.listFiles()?.map((x) => x.getPath()) ?? null };
      case "canonical": return { ret: f.getCanonicalPath() };
      case "write": {
        const text = arg as string;
        const w = JavaFileOutputStream.new$File(f);
        w.write$BII(ascii("_" + text), 1, text.length);
        w.close();
        return { ret: "written" };
      }
      case "read": {
        const r = JavaFileInputStream.new$File(f);
        const buf = new Uint8Array(arg as number);
        const counts: number[] = [];
        let text = "";
        for (;;) {
          const n = r.read$B(buf);
          counts.push(n);
          if (n <= 0) break;
          for (let k = 0; k < n; k++) text += String.fromCharCode(buf[k]);
        }
        r.close();
        return { ret: { counts, text } };
      }
      case "readClosed": {
        const rc = JavaFileInputStream.new$File(f);
        rc.close();
        const empty = rc.read$B(new Uint8Array(0));
        try {
          rc.read$B(new Uint8Array(4));
          return { ret: ["read", empty] };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { ret: [j.toString(), empty] };
        }
      }
      case "writeClosed": {
        const wc = JavaFileOutputStream.new$File(f);
        wc.close();
        const once = (b: Uint8Array, n: number): string => {
          try {
            wc.write$BII(b, 0, n);
            return "written";
          } catch (e) {
            const j = asJava(e);
            if (j === null) throw e;
            return j.toString();
          }
        };
        return { ret: [once(new Uint8Array(0), 0), once(ascii("x"), 1)] };
      }
      default: throw new Error("bad fsOps op " + op);
    }
  } catch (e) {
    const j = asJava(e);
    if (j === null) throw e;
    return { thr: j.toString() };
  }
}

function run(c: JdkCase): unknown {
  switch (c.fn) {
    case "split": return javaSplit(c.s, c.re, c.limit ?? 0);
    case "replaceAll": return javaReplaceAll(c.s, c.re, c.rep);
    case "replaceFirst": return javaReplaceFirst(c.s, c.re, c.rep);
    case "replaceChar": return javaReplaceChar(deref(c.s), c.from, c.to);
    case "matches": return javaMatches(c.re, c.s);
    case "hashtable": {
      const h = c.cap === undefined ? new JavaHashtable<string | number, string>() : new JavaHashtable<string | number, string>(c.cap);
      for (const op of c.ops) {
        if (op[0] === "put") h.put(op[1], op[2]);
        else if (op[0] === "clear") h.clear();
        else h.remove(op[1]);
      }
      const keys: unknown[] = [];
      for (let e = h.keys(); e.hasMoreElements(); ) {
        const k = e.nextElement();
        keys.push(k);
      }
      const values: unknown[] = [];
      for (let e = h.elements(); e.hasMoreElements(); ) values.push(e.nextElement());
      return { keys, values, empty: h.isEmpty() };
    }
    case "messageFormat":
      return messageFormat(c.pattern, c.args === null ? null : c.args.map((a) => (a === null || typeof a === "string" ? a : JavaStringBuffer.new$S(a.sb))));
    case "properties": {
      const text = Buffer.from(c.text, "latin1").toString("latin1");
      return [...parseProperties(text)].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
    }
    case "bundleKeys": {
      const e = new PropertyResourceBundle("case", c.text).getKeys();
      const keys: string[] = [];
      while (e.hasMoreElements()) keys.push(e.nextElement());
      return keys;
    }
    case "parseInt": return parseJavaInt(c.s);
    case "parseLong": return parseJavaLong(c.s).toString();
    case "parseDouble": return doubleBits(parseJavaDouble(c.s));
    case "substring": return javaSubstring(c.s, c.begin, c.end);
    case "charAt": return javaCharAt(c.s, c.i);
    case "trim": return javaTrim(c.s);
    case "compareDouble": return compareJavaDouble(fromBits(c.a), fromBits(c.b));
    case "floor": return doubleBits(Math.floor(fromBits(c.x)));
    case "round": return javaRound(fromBits(c.x)).toString();
    case "vector": return vectorOps(c.ops);
    case "fileName": return new JavaFile(c.path).getName();
    case "fileAbsolute": {
      const before = JavaSystem.getProperty("user.dir");
      setSystemProperty("user.dir", c.userDir);
      try {
        return new JavaFile(c.path).getAbsolutePath();
      } finally {
        setSystemProperty("user.dir", before);
      }
    }
    case "filePath": return new JavaFile(c.path).getPath();
    case "osw": {
      const sink = new ByteSink();
      const osw = JavaOutputStreamWriter.new$OS(sink, "UTF-16");
      return c.ops.map((op) => {
        try {
          switch (op[0]) {
            case "w": osw.write$S(op[1] as string | null); break;
            case "r": osw.write$S((op[1] as string).repeat(op[2] as number)); break;
            case "f": osw.flush(); break;
            case "c": osw.close(); break;
            default: throw new Error("bad osw op " + op[0]);
          }
          return { ret: bytesSummary(sink.bytes) };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "fosOpen": {
      // The oracle opens in its working folder, where none of these names exists.
      setHostFileSystem(new MemoryFileSystem());
      try {
        JavaFileOutputStream.new$S(c.path).close();
        return "opened";
      } finally {
        setHostFileSystem(null);
      }
    }
    case "oswNew": {
      try {
        JavaOutputStreamWriter.new$OS(c.out ? new ByteSink() : null, c.cs);
        return "made";
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        return j.toString();
      }
    }
    case "fosClosed": {
      setHostFileSystem(new MemoryFileSystem(["tmp"]));
      try {
        const fc = JavaFileOutputStream.new$S("tmp\\port-fos.bin");
        return c.ops.map((op) => {
          try {
            if (op === "c") fc.close();
            else if (op === "f") fc.flush();
            else if (op === "e") fc.write$BII(new Uint8Array(0), 0, 0);
            else fc.write$BII(Uint8Array.of(65), 0, 1);
            return "ok";
          } catch (e) {
            const j = asJava(e);
            if (j === null) throw e;
            return j.toString();
          }
        });
      } finally {
        setHostFileSystem(null);
      }
    }
    case "lmsLinkName": {
      const name = new JavaFile(c.path).getName();
      let out = name;
      for (const piece of JavaPattern.compile(c.p).split(name)) out = javaReplaceAll(out, piece, "");
      return out;
    }
    case "patternSplit": return JavaPattern.compile(c.p).split(c.s);
    case "patternCompile": return JavaPattern.compile(c.p).pattern();
    case "execMissing": {
      // The host cannot start the program (src/java/process.ts): the runner returns null.
      setHostExec(() => null);
      try {
        JavaRuntime.getRuntime().exec(c.command);
        return "started";
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        return j.toString();
      } finally {
        setHostExec(null);
      }
    }
    case "readLines": {
      const br = new JavaBufferedReader({ text: c.text });
      const lines: (string | null)[] = [];
      for (let line = br.readLine(); ; line = br.readLine()) {
        lines.push(line);
        if (line === null) break;
      }
      br.close();
      return lines;
    }
    case "arrayString":
      return javaObjectArrayStringValueOf(c.length === null ? null : new Array<null>(c.length).fill(null), c.cls);
    case "linkedList": {
      const ll = new JavaLinkedList<string>();
      let lit: JavaIterator<string> | null = null;
      return c.ops.map(([op, a]) => {
        try {
          let r: unknown;
          switch (op) {
            case "add": r = ll.add(a as string); break;
            case "removeFirst": r = ll.removeFirst(); break;
            case "size": r = ll.size(); break;
            case "it": lit = ll.iterator(); r = "it"; break;
            case "hasNext": r = lit!.hasNext(); break;
            case "next": r = lit!.next(); break;
            case "str": r = ll.toString(); break;
            case "null": r = ll.add(null as unknown as string); break;
            case "self": r = ll.add(ll as unknown as string); break;
            case "get": {
              // As the oracle records (js): an object, here the list itself, by its text.
              const g: unknown = ll.get(Number.parseInt(a as string, 10));
              r = g !== null && typeof g === "object" ? String(g) : g;
              break;
            }
            case "remove": {
              const g: unknown = ll.remove(Number.parseInt(a as string, 10));
              r = g !== null && typeof g === "object" ? String(g) : g;
              break;
            }
            default: throw new Error("bad op " + op);
          }
          return { ret: r };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "newString": return units(javaNewString(c.bytes === null ? null : c.bytes.map((b) => (b > 127 ? b - 256 : b)), c.cs));
    case "parseIntRadix": return parseJavaIntRadix(c.s, c.radix);
    case "intToString": return javaIntegerToString(c.i, c.radix);
    case "format": {
      setHostZone(c.zone);
      JavaTimeZone.setDefault(null);
      const prop = JavaSystem.getProperty("user.timezone");
      setSystemProperty("user.timezone", c.zone);
      try {
        return JavaSimpleDateFormat.new$S(c.pattern).format(c.ms === null ? null : JavaDate.new$J(BigInt(c.ms)));
      } finally {
        setSystemProperty("user.timezone", prop);
        JavaTimeZone.setDefault(null);
        setHostZone(null);
      }
    }
    case "calendarSecond": {
      setHostZone(c.zone);
      JavaTimeZone.setDefault(null);
      const prop = JavaSystem.getProperty("user.timezone");
      setSystemProperty("user.timezone", c.zone);
      setHostClock(() => BigInt(c.ms));
      try {
        return JavaCalendar.getInstance().get(JavaCalendar.SECOND);
      } finally {
        setHostClock(null);
        setSystemProperty("user.timezone", prop);
        JavaTimeZone.setDefault(null);
        setHostZone(null);
      }
    }
    case "clock": {
      if (c.read === "long") return String(JavaDate.new$J(BigInt(c.ms)).getTime());
      setHostClock(() => BigInt(c.ms));
      try {
        return String(JavaDate.new$().getTime());
      } finally {
        setHostClock(null);
      }
    }
    case "fisOpen": {
      // The oracle opens in its working folder, where none of these names exists.
      setHostFileSystem(new MemoryFileSystem());
      try {
        JavaFileInputStream.new$File(c.path === null ? null : new JavaFile(c.path)).close();
        return "opened";
      } finally {
        setHostFileSystem(null);
      }
    }
    case "fileChild": {
      const f = JavaFile.new$FS(c.parent === null ? null : new JavaFile(c.parent), c.child);
      return [f.getPath(), f.getParent()];
    }
    case "fileParent": {
      const f = new JavaFile(c.path);
      const pf = f.getParentFile();
      return [f.getParent(), pf === null ? null : pf.getPath(), pf === null ? null : pf.getParent()];
    }
    case "pushback": return pushbackCase(c);
    case "fileReader": return fileReaderCase(c);
    case "logging": return loggingCase(c.ops);
    case "charIo": return charIoCase(c.ops);
    case "printWriter": return printWriterCase(c.ops);
    case "utf8Decode":
      return c.seqs.map((seq) => [...javaUtf8Decode(seq)].flatMap((ch) => ch.split("")).map((u) => u.charCodeAt(0).toString(16).padStart(4, "0")).join(" "));
    case "fsOps": {
      // "${T}" stands for the oracle's fresh temporary folder, a root here.
      setHostFileSystem(new MemoryFileSystem(["${T}"]));
      try {
        return c.ops.map((op) => fsOp(op as [string, string, ...(string | number)[]]));
      } finally {
        setHostFileSystem(null);
      }
    }
    case "arrayListIter": {
      const al = JavaArrayList.new$<string>();
      let it: JavaIterator<string> | null = null;
      return c.ops.map(([op, ...more]) => {
        const a = more[0];
        try {
          let r: unknown;
          switch (op) {
            case "add": r = al.add(a as string); break;
            case "it": it = al.iterator(); r = "it"; break;
            case "hasNext": r = deref(it).hasNext(); break;
            case "next": r = deref(it).next(); break;
            case "str": r = al.toString(); break;
            case "null": r = al.add(null as unknown as string); break;
            case "self": r = al.add(al as unknown as string); break;
            case "contains": r = al.contains(a as string); break;
            case "containsNull": r = al.contains(null); break;
            case "remove": r = al.remove$I(Number(a)); break;
            case "addAll": {
              const c2 = JavaArrayList.new$<string>();
              for (const x of more) c2.add(x);
              r = al.addAll(c2);
              break;
            }
            case "addAllNull": r = al.addAll(null); break;
            case "addAllSelf": r = al.addAll(al); break;
            default: throw new Error("bad op " + op);
          }
          return { ret: r };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "linkedSet": {
      const set = JavaLinkedHashSet.new$();
      let it: JavaIterator<string | null> | null = null;
      return c.ops.map(([op, ...more]) => {
        const k = more[0] as string | null;
        try {
          let r: unknown;
          switch (op) {
            case "add": r = set.add(k); break;
            case "addAll": {
              const other = JavaLinkedHashSet.new$();
              for (const x of more) other.add(x);
              r = set.addAll(other);
              break;
            }
            case "removeAll": {
              const other = JavaHashSet.new$();
              for (const x of more) other.add(x);
              r = set.removeAll(other);
              break;
            }
            case "addAllNull": r = set.addAll(null); break;
            case "addAllSelf": r = set.addAll(set); break;
            case "removeAllNull": r = set.removeAll(null); break;
            case "contains": r = set.contains(k); break;
            case "size": r = set.size(); break;
            case "str": r = set.toString(); break;
            case "it": it = set.iterator(); r = "it"; break;
            case "hasNext": r = deref(it).hasNext(); break;
            case "next": r = deref(it).next(); break;
            default: throw new Error("bad op " + op);
          }
          return { ret: r };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "hashSet": {
      const sa = new JavaHashSet();
      const sb = new JavaHashSet();
      const addsA = c.a.map((x) => sa.add(x));
      const addsB = c.b.map((x) => sb.add(x));
      return { addsA, addsB, ab: sa.equals(sb), ba: sb.equals(sa), self: sa.equals(sa), other: sa.equals("x") };
    }
    case "lastIndexOf": return deref(c.s).lastIndexOf(deref(c.t));
    case "fileSeparator": return JavaFile.separator;
    case "fileSeparatorChar": return JavaFile.separatorChar;
    case "long": return longOp(c.op, BigInt(c.a), BigInt(c.b));
    case "calendarMax": return new JavaGregorianCalendar(c.y, c.m, c.d).getActualMaximum(c.field);
    case "logBits": {
      const dv = new DataView(new ArrayBuffer(8));
      dv.setFloat64(0, javaMathLog(Number(c.s)));
      return dv.getBigInt64(0).toString();
    }
    case "digitCountRuns": return digitCountRuns(c.from, c.to);
    case "concat": return javaConcat(c.a, c.b);
    case "regionMatches": return javaRegionMatches(c.s, c.ignoreCase, c.to, c.other, c.oo, c.len);
    case "stringHash": return javaHashCode(c.s);
    case "chars": {
      // As the oracle does: an array given as its text, recorded as the code units it holds afterwards.
      const fromText = (s: string | null) => (s === null ? null : Uint16Array.from({ length: s.length }, (_, i) => s.charCodeAt(i)));
      switch (c.op) {
        case "newArray": return [...newChars(c.n)];
        case "charAt": return charCode(c.s, c.i);
        case "getChars": {
          const dst = fromText(c.dst);
          getChars(c.s, c.b, c.e, dst, c.db);
          return [...dst!];
        }
        case "arraycopy": {
          const src = fromText(c.src);
          const to = c.dst === "same" ? src : fromText(c.dst);
          // The plain arrays' shim on the same case: int[] and Object[] copy as char[] does.
          const plain = (a: Uint16Array | null): number[] | null => (a === null ? null : [...a]);
          const [srcP, dstP] = [plain(src), plain(to)];
          const toP = to === src ? srcP : dstP;
          let failed: string | null = null;
          try {
            arraycopy(srcP, c.sp, toP, c.dp, c.n);
          } catch (e) {
            failed = asJava(e)?.toString() ?? String(e);
          }
          try {
            arraycopyChars(src, c.sp, to, c.dp, c.n);
          } catch (e) {
            assert.equal(failed, asJava(e)?.toString());
            throw e;
          }
          assert.deepEqual([failed, toP], [null, plain(to)]);
          return [...to!];
        }
        case "newString": return units(c.off === undefined ? stringOfChars(fromText(c.a)) : stringFromChars(fromText(c.a), c.off, c.n!));
      }
      throw new Error("bad chars op");
    }
    case "throwable": {
      const simple = c.cls.slice(c.cls.lastIndexOf(".") + 1);
      const t = new JavaException(simple, c.msg);
      const chain: string[] = [];
      for (let sc = javaSuperclassName(simple); sc !== null; sc = javaSuperclassName(sc)) chain.push(sc);
      return { str: t.toString(), msg: t.getMessage(), chain };
    }
    case "hashOrder": {
      const set = c.kind === "set" ? new JavaHashSet() : null;
      const map = c.kind === "map" ? ((c.cap === null ? JavaHashMap.new$() : JavaHashMap.new$I(c.cap)) as JavaHashMap<string | null, string>) : null;
      const iterate = (): JavaIterator<string | null> => (set !== null ? set.iterator() : deref(map).keySet().iterator());
      let it: JavaIterator<string | null> | null = null;
      return c.ops.map(([op, k]) => {
        try {
          let r: unknown;
          switch (op) {
            case "put": r = deref(map).put(k as string | null, "v"); break;
            case "add": r = deref(set).add(k as string | null); break;
            case "keys": {
              const keys: (string | null)[] = [];
              for (const ki = iterate(); ki.hasNext(); ) keys.push(ki.next());
              r = keys;
              break;
            }
            case "it": it = iterate(); r = "it"; break;
            case "hasNext": r = deref(it).hasNext(); break;
            case "next": r = deref(it).next(); break;
            case "size": r = set !== null ? set.size() : deref(map).size(); break;
            default: throw new Error("bad op " + op);
          }
          return { ret: r };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "hashMap": {
      const hm = JavaHashMap.new$I(c.cap) as JavaHashMap<unknown, string>;
      const objs: object[] = [];
      const key = (k: HashMapKey): unknown => (k === null || typeof k === "string" ? k : (objs[k.o] ??= {}));
      const log = c.ops.map((op) => (op[0] === "put" ? hm.put(key(op[1]), op[2]) : hm.get(key(op[1]))));
      return { log, size: hm.size(), str: hm.size() === 0 ? hm.toString() : null };
    }
    case "identityHash": {
      // Fresh objects of a class without a hashCode of its own (the replay's view of java.lang.Object).
      const hs: number[] = [];
      for (let i = 0; i < 2 * c.n; i++) hs.push(javaObjectHashCode({}));
      return hs;
    }
    case "dataInput": {
      const din = JavaDataInputStream.new$O(new JavaByteInputStream(Uint8Array.from(c.bytes)));
      const got: unknown[] = [];
      for (const op of c.ops) {
        try {
          if (op === "z") got.push(din.readBoolean());
          else if (op === "b") got.push(din.readByte());
          else if (op === "ub") got.push(din.readUnsignedByte());
          else if (op === "us") got.push(din.readUnsignedShort());
          else if (op === "i") got.push(din.readInt());
          else if (op === "l") got.push(din.readLong().toString());
          else if (op === "utf") got.push(units(din.readUTF()));
          else throw new Error(`unknown dataInput op ${op}`);
        } catch (e) {
          if (!(e instanceof JavaException)) throw e;
          got.push({ thr: e.toString() });
          break;
        }
      }
      return got;
    }
    case "arraysBinarySearch":
      return JavaArrays.binarySearch$AJJ(c.a.map((x) => BigInt(x)), BigInt(c.key));
    case "arraysEquals": {
      const mk = (v: (string | number | null)[] | null): unknown[] | null => {
        if (v === null) return null;
        if (c.kind === "J") return v.map((x) => BigInt(x as string));
        return [...v];
      };
      const x = mk(c.a);
      const y = c.same === true ? x : mk(c.b);
      if (c.kind === "J") return JavaArrays.equals$AJAJ(x as bigint[] | null, y as bigint[] | null);
      if (c.kind === "I") return JavaArrays.equals$AIAI(x as number[] | null, y as number[] | null);
      return JavaArrays.equals$AOAO(x, y);
    }
    case "stringBuffer": {
      const sb = c.init === undefined ? JavaStringBuffer.new$() : JavaStringBuffer.new$S(c.init);
      for (const op of c.ops) {
        if (op[0] === "s") sb.append(op[1]);
        else sb.appendChar(op[1]);
      }
      return units(sb.toString());
    }
    case "stringBufferOps": {
      const sb = JavaStringBuffer.new$();
      return c.ops.map((op) => {
        try {
          let r: unknown;
          switch (op[0]) {
            case "s": sb.append(op[1]); r = null; break;
            case "c": sb.appendChar(op[1]); r = null; break;
            case "len": sb.setLength(op[1]); r = null; break;
            case "at": r = sb.charAt(op[1]); break;
            case "length": r = sb.length(); break;
            case "str": r = units(sb.toString()); break;
          }
          return { ret: r };
        } catch (e) {
          const j = asJava(e);
          if (j === null) throw e;
          return { thr: j.toString() };
        }
      });
    }
    case "random": {
      const r = new JavaRandom(BigInt(c.seed));
      const scrambled = String((r as unknown as { seed: bigint }).seed);
      const ints: number[] = [];
      for (let i = 0; i < c.n; i++) ints.push(r.nextInt());
      return { scrambled, ints };
    }
    case "seedUniquifier":
      // The JVM's current value cannot be computed here; the test after the parity loop checks it.
      return "checked separately";
    case "containsKey": {
      const h = new JavaHashtable<string | number | null, string>();
      for (const k of c.keys) h.put(k, "v");
      return h.containsKey(c.probe);
    }
    case "booleanValueOf": return javaBooleanValueOf(c.s);
    case "randomAbsRem": {
      // As Children.getValue writes it.
      const r = new JavaRandom(BigInt(c.seed));
      const picks: number[] = [];
      for (let i = 0; i < c.n; i++) picks.push(Math.abs(r.nextInt() % c.m));
      return picks;
    }
    case "tokenizer": {
      const st = c.d === null ? new StringTokenizer(c.s) : new StringTokenizer(c.s, c.d);
      const count = st.countTokens();
      const tokens: number[][] = [];
      while (st.hasMoreTokens()) tokens.push(units(st.nextToken()));
      let after: string | null = null;
      try {
        st.nextToken();
      } catch (e) {
        const j = asJava(e);
        if (j === null) throw e;
        after = j.toString();
      }
      return { count, tokens, after };
    }
    case "caseTable": return caseTable(c.which);
    case "toLowerCase": return units(javaToLowerCase(c.s));
    case "toUpperCase": return units(javaToUpperCase(c.s));
    case "url": {
      const url = JavaURL.new$S(c.spec);
      return {
        protocol: url.getProtocol(), authority: url.getAuthority(), userInfo: url.getUserInfo(), host: url.getHost(),
        port: url.getPort(), path: url.getPath(), query: url.getQuery(), ref: url.getRef(), file: url.getFile(),
        str: url.toString(),
      };
    }
    case "parseDecode": return units(javaParseUtilDecode(c.s));
    case "localeConst": {
      const le = JavaLocale.ENGLISH;
      return { language: le.getLanguage(), country: le.getCountry(), str: le.toString(), same: le === JavaLocale.ENGLISH, isDefault: le.equals(JavaLocale.getDefault()) };
    }
    case "upperLocale": return units(javaToUpperCaseLocale(c.s, c.locale === "ENGLISH" ? JavaLocale.ENGLISH : c.locale === null ? null : JavaLocale.new$SS(c.locale[0], c.locale[1])));
    case "equalsIgnoreCase": return javaEqualsIgnoreCase(c.a, c.b);
    case "compareTo": return javaStringCompare(deref(c.a), deref(c.b));
    case "caseInsensitive": return javaCaseInsensitiveCompare(c.a, c.b);
    case "identityHashNull": return javaIdentityHashCode(null);
    case "dateFormatSymbols": {
      const d = JavaDateFormatSymbols.new$O(JavaLocale.new$SS(c.lang, c.country));
      return { eras: d.getEras(), weekdays: d.getWeekdays(), shortWeekdays: d.getShortWeekdays(), months: d.getMonths(), shortMonths: d.getShortMonths(), amPm: d.getAmPmStrings() };
    }
    case "locale": {
      const lo = JavaLocale.new$SS(c.lang, c.country);
      return { language: lo.getLanguage(), country: lo.getCountry(), str: lo.toString(), equals: lo.equals(JavaLocale.new$SS(c.lang2, c.country2)), isDefault: lo.equals(JavaLocale.getDefault()) };
    }
    case "getBytes": return javaGetBytes(c.s, c.cs);
    case "uri": {
      let u: URI;
      try {
        u = URI.new$S(c.s);
      } catch (e) {
        if (e instanceof URISyntaxException) {
          return { syntax: { reason: e.getReason(), index: e.getIndex(), input: e.getInput(), message: e.toString() } };
        }
        throw e;
      }
      return u.rawComponents();
    }
    case "uriEquals": return URI.new$S(c.a).equals(URI.new$S(c.b));
    case "uriMasks": return Object.fromEntries(Object.keys(URI_MASKS).sort().map((n) => [n, BigInt.asIntN(64, URI_MASKS[n]).toString()]));
  }
}

function units(s: string): number[] {
  return Array.from({ length: s.length }, (_, i) => s.charCodeAt(i));
}

/** The shim's own version of an oracle case table, computed through its lookup functions. */
function caseTable(which: string): unknown[] {
  const out: unknown[] = [];
  if (which === "getType") {
    let last = -1;
    for (let cp = 0; cp <= 0x10ffff; cp++) {
      const t = javaGetType(cp);
      if (t !== last) out.push([cp, t]);
      last = t;
    }
    return out;
  }
  if (which === "spaceIso") {
    for (let c = 0; c <= 0xffff; c++) {
      const sp = javaIsSpaceChar(c) ? 1 : 0;
      const ic = javaIsISOControl(c) ? 1 : 0;
      if (sp || ic) out.push([c, sp, ic]);
    }
    return out;
  }
  if (which === "isCase") {
    for (let c = 0; c <= 0xffff; c++) {
      const up = javaIsUpperCase(c) ? 1 : 0;
      const low = javaIsLowerCase(c) ? 1 : 0;
      if (up || low) out.push([c, up, low]);
    }
    return out;
  }
  if (which === "digit16") {
    for (let c = 0; c <= 0xffff; c++) {
      const d = javaDigitRadix(String.fromCharCode(c), 16);
      if (d !== -1) out.push([c, d]);
    }
    return out;
  }
  if (which === "digit") {
    for (let c = 0; c <= 0xffff; c++) {
      const d = javaDigit(String.fromCharCode(c));
      if (d !== -1) out.push([c, d]);
    }
    return out;
  }
  if (which === "charUpper" || which === "charLower") {
    for (let c = 0; c <= 0xffff; c++) {
      const m = which === "charUpper" ? javaCharToUpperCase(c) : javaCharToLowerCase(c);
      if (m !== c) out.push([c, [m]]);
    }
    return out;
  }
  for (let cp = 0; cp <= 0x10ffff; cp++) {
    if (cp >= 0xd800 && cp <= 0xdfff) continue;
    const s = String.fromCodePoint(cp);
    const t = which === "strUpper" ? javaToUpperCase(s) : javaToLowerCase(s);
    if (t !== s) out.push([cp, units(t)]);
  }
  return out;
}

function result(c: JdkCase): Result {
  try {
    return { ret: run(c) };
  } catch (e) {
    const j = asJava(e);
    if (j === null) throw e;
    return { thr: j.toString() };
  }
}

test("golden covers every case", () => {
  assert.equal(golden.results.length, cases.length);
});

const byFn = new Map<string, number[]>();
cases.forEach((c, i) => {
  if (c.fn !== "seedUniquifier") byFn.set(c.fn, [...(byFn.get(c.fn) ?? []), i]);
});

/**
 * Random.seedUniquifier against the JVM. Its current value depends on how many Randoms the JVM has made, so
 * the golden holds the observed values: each must be the previous one times the port's multiplier, and the
 * first must be reachable from the port's starting value (the JVM has made few Randoms by then).
 */
test("jdk parity: seedUniquifier (start value and multiplier)", () => {
  const idx = cases.findIndex((c) => c.fn === "seedUniquifier");
  assert.ok(idx >= 0, "no seedUniquifier case");
  const values = ((golden.results[idx] as { ret: { values: string[] } }).ret.values).map((v) => BigInt(v));
  assert.equal(values.length, (cases[idx] as { n: number }).n + 1);
  for (let k = 1; k < values.length; k++) assert.equal(seedUniquifierStep(values[k - 1]), values[k], "step " + k);
  let v = SEED_UNIQUIFIER_START;
  let steps = 0;
  while (v !== values[0] && steps < 100000) {
    v = seedUniquifierStep(v);
    steps++;
  }
  assert.equal(v, values[0], "the JVM value is not reachable from the port's start within 100000 steps");
});

/**
 * Cases where the shim knowingly differs from Java 8, each with its reason (scripts/list-divergences.ts).
 * A listed case must still differ and an unlisted one must not, so the list is exact both ways.
 */
const divergences = JSON.parse(readFileSync(new URL("known-divergences.json", root), "utf8")) as { fn: string; s: string; reason: string }[];
const divergent = new Set(divergences.map((d) => `${d.fn}\u0000${d.s}`));
const isListed = (c: JdkCase): boolean => "s" in c && typeof c.s === "string" && divergent.has(`${c.fn}\u0000${c.s}`);

for (const [fn, idx] of byFn) {
  test(`jdk parity: ${fn} (${idx.length} cases)`, () => {
    setJavaProfile("8");
    const failures: string[] = [];
    let listed = 0;
    for (const i of idx) {
      const c = cases[i];
      const want = golden.results[i];
      const got = result(c);
      let same = true;
      try {
        assert.deepEqual(got, want);
      } catch {
        same = false;
      }
      if (isListed(c)) {
        listed++;
        if (same) failures.push(`#${i} ${JSON.stringify(c).slice(0, 160)}\n   listed in oracle/known-divergences.json but now equals Java: remove it`);
      } else if (!same) {
        failures.push(`#${i} ${JSON.stringify(c).slice(0, 160)}\n   want ${JSON.stringify(want).slice(0, 300)}\n   got  ${JSON.stringify(got).slice(0, 300)}`);
      }
    }
    setJavaProfile("6");
    assert.equal(failures.length, 0, `${failures.length} mismatches:\n` + failures.slice(0, 15).join("\n"));
    assert.equal(listed, divergences.filter((d) => d.fn === fn).length, "every listed divergence is a case of this suite");
  });
}

test("URI: every reg_name char is a server char, so parseAuthority's registry-only branch is dead", () => {
  // The masks themselves are checked against the JVM's fields by the uriMasks parity case.
  for (const server of ["SERVER", "SERVER_PERCENT"]) {
    assert.equal(URI_MASKS.L_REG_NAME & ~URI_MASKS[`L_${server}`], 0n, `L_REG_NAME has a char L_${server} lacks`);
    assert.equal(URI_MASKS.H_REG_NAME & ~URI_MASKS[`H_${server}`], 0n, `H_REG_NAME has a char H_${server} lacks`);
  }
});

test("patterns the shim refuses are not used by the SCO test, and are refused loudly", () => {
  const scanned = JSON.parse(readFileSync(new URL("regex-literals.json", root), "utf8")) as { literals: { pattern: string; tests: string[] }[] };
  for (const p of UNSUPPORTED) {
    const lit = scanned.literals.find((l) => l.pattern === p);
    assert.ok(lit, `UNSUPPORTED lists ${p}, which ADL does not use`);
    assert.ok(!lit.tests.includes("sco"), `${p} is used by the SCO test but the shim refuses it`);
    assert.throws(() => javaSplit("x", p), /not supported by the port/);
  }
  // \b asks of each character whether it is a letter, which for one outside the BMP takes both its units.
  assert.throws(() => javaSplit("\u{20000}  a", "\\b\\s{2,}\\b"), /not supported by the port \(code-point matching of a supplementary character\)/);
});

test("HashMap and HashSet iteration is refused where the order is not modeled", () => {
  // A key of another class: an object with no equals of its own, and one with an equals and hashCode.
  const plain = JavaHashMap.new$() as JavaHashMap<unknown, string>;
  plain.put("a", "1");
  plain.put({}, "2");
  assert.throws(() => plain.keySet().iterator(), /modeled only for String and null keys/);
  const valued = JavaHashMap.new$() as JavaHashMap<unknown, string>;
  valued.put({ equals: (o: unknown) => o === valued, hashCode: () => 7 }, "1");
  assert.throws(() => valued.keySet().iterator(), /modeled only for String and null keys/);
  // Nine keys in one bucket of a 64-slot table make a tree bin; eight do not.
  const bucketOf = (s: string): number => {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
    return (h ^ (h >>> 16)) & 63;
  };
  const same: string[] = [];
  for (let i = 0; same.length < 9; i++) if (bucketOf("q" + i) === 0) same.push("q" + i);
  const tree = JavaHashMap.new$I(64) as JavaHashMap<string, string>;
  for (const k of same.slice(0, 8)) tree.put(k, "v");
  assert.equal(tree.keySet().iterator().next(), same[0]);
  tree.put(same[8], "v");
  assert.throws(() => tree.keySet().iterator(), /tree bin is not modeled/);
  const set = new JavaHashSet();
  for (const k of same) set.add(k);
  assert.doesNotThrow(() => set.iterator(), "a HashSet() resizes below 64, so nine keys in a bucket of 16 are no tree bin");
});

test("nested character classes the shim cannot flatten are refused, each for its own reason", () => {
  // Java 8 negates only the members outside a nested class, and a range cannot end in a class escape: none of these
  // has a flat JavaScript equivalent, and no ADL pattern uses one.
  const refused: [string, string][] = [
    ["[^a[b]]", "negated class with a nested class"],
    ["[a[^b]]", "negated nested class"],
    ["[a-\\d]", "a range ending in \\d"],
    ["[a&&b]", "class intersection"],
    ["a{1234567890}", "a repetition of more than 9 digits"],
    ["a{1,1234567890}", "a repetition of more than 9 digits"],
  ];
  for (const [p, why] of refused) assert.throws(() => javaSplit("x", p), new RegExp(`not supported by the port \\(${why.replace(/\\/g, "\\\\")}\\)`), p);
});

test("GregorianCalendar refuses what it does not model: dates before 1583 and fields other than DAY_OF_MONTH", () => {
  assert.throws(() => new JavaGregorianCalendar(1582, 11, 31), /dates before 1583 are not supported by the port/);
  assert.throws(() => new JavaGregorianCalendar(1583, -1, 1), /dates before 1583 are not supported by the port/);
  assert.throws(() => new JavaGregorianCalendar(1583, 0, 0), /dates before 1583 are not supported by the port/);
  assert.throws(() => new JavaGregorianCalendar(2005, 0, 1).getActualMaximum(6), /only DAY_OF_MONTH is supported by the port/);
  assert.equal(new JavaGregorianCalendar(1583, 0, 1).getActualMaximum(JavaGregorianCalendar.DAY_OF_MONTH), 31);
});

test("System.currentTimeMillis and new Date() read only the host clock, once per call", () => {
  setHostClock(null);
  assert.throws(() => JavaSystem.currentTimeMillis(), /the time is not supported by the port without a host clock/);
  assert.throws(() => JavaDate.new$(), /new Date\(\) is not supported by the port without a host clock/);
  let reads = 0;
  setHostClock(() => BigInt(++reads));
  try {
    assert.equal(JavaDate.new$().getTime(), 1n);
    assert.equal(JavaDate.new$().getTime(), 2n); // read once per new Date(), never cached
    assert.equal(JavaSystem.currentTimeMillis(), 3n);
    assert.equal(JavaSystem.currentTimeMillis(), 4n);
  } finally {
    setHostClock(null);
  }
});

test("Calendar.getInstance reads the zone, then the clock; get refuses other fields, and an offset of part minutes (Monrovia's, before 1972-01-07T00:44:30Z)", () => {
  const prop = JavaSystem.getProperty("user.timezone");
  const at = (zone: string, ms: bigint, field = JavaCalendar.SECOND): number => {
    setHostZone(zone);
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
    setHostClock(() => ms);
    try {
      return JavaCalendar.getInstance().get(field);
    } finally {
      setHostClock(null);
      setSystemProperty("user.timezone", prop);
      JavaTimeZone.setDefault(null);
      setHostZone(null);
    }
  };
  try {
    // The default zone is derived first and written to an empty user.timezone, as Java 8's getInstance does.
    const order: string[] = [];
    setHostZone("UTC");
    JavaTimeZone.setDefault(null);
    setSystemProperty("user.timezone", "");
    setHostClock(() => {
      order.push(`clock with user.timezone ${JavaSystem.getProperty("user.timezone")}`);
      return 61000n;
    });
    assert.equal(JavaCalendar.getInstance().get(JavaCalendar.SECOND), 1);
    assert.deepEqual(order, ["clock with user.timezone UTC"]);
  } finally {
    setHostClock(null);
    setSystemProperty("user.timezone", prop);
    JavaTimeZone.setDefault(null);
    setHostZone(null);
  }
  assert.throws(() => at("UTC", 0n, 12), /Calendar.get\(12\): only SECOND is supported by the port/);
  assert.throws(() => at("Africa/Monrovia", 63593069999n), /Calendar.get\(SECOND\) is not supported by the port for Africa\/Monrovia at 63593069999/);
  assert.throws(() => at("Not/AZone", 0n), /TimeZone.getOffset is not supported by the port for Not\/AZone/);
  assert.equal(at("America/Chicago", 0n), 0);
  assert.equal(at("Africa/Monrovia", 63593070000n), 30);
  assert.equal(at("America/Chicago", 63593070000n), 30);
  assert.equal(at("America/New_York", 63593069999n), 29);
  // No zone's offset is part minutes from the cutoff on (a custom zone's cannot be, by its form).
  const part = [...ZONE_OFFSETS].flatMap(([zone, segs]) => segs.flatMap(([, offset], i) => (offset % 60000 !== 0 ? [[zone, segs[i + 1][0]]] : [])));
  assert.deepEqual(part, [["Africa/Monrovia", 63593070000]]);
  assert.throws(() => at("Europe/London", -1n), /offsets are carried from 1970 to 2100 only/);
});

test("String.toUpperCase(Locale) refuses tr, az and lt with a plain Error, once a char would change", () => {
  for (const lang of ["tr", "az", "lt"]) {
    const locale = JavaLocale.new$SS(lang, "");
    // Java reads the language only after it finds a char that changes, so a string with none comes back.
    assert.equal(javaToUpperCaseLocale("ABC-8", locale), "ABC-8");
    assert.equal(javaToUpperCaseLocale("", locale), "");
    assert.throws(
      () => javaToUpperCaseLocale("utf-8", locale),
      (e: unknown) => e instanceof Error && !(e instanceof JavaException) && e.message === `String.toUpperCase(Locale) for the language ${lang} is not supported by the port`,
    );
  }
});

test("a Hashtable keyed by objects of an identity-hashed class finds them by identity, and is not enumerated", () => {
  // Xerces's DOM nodes inherit Object.hashCode and equals ($identityHash). Java's order of them differs from run to
  // run, so the shim has none to give; one entry has only one order.
  class Node {
    readonly $identityHash = true as const;
  }
  const [a, b] = [new Node(), new Node()];
  const h = new JavaHashtable<Node, string>();
  assert.equal(h.put(a, "a"), null);
  const e = h.keys();
  assert.deepEqual([e.nextElement() === a, e.hasMoreElements()], [true, false]);
  assert.equal(h.put(b, "b"), null);
  assert.deepEqual([h.put(a, "c"), h.get(a), h.get(b), h.get(new Node()), h.size()], ["a", "c", "b", null, 2]);
  assert.throws(() => h.keys(), /no order of the original's/);
  assert.throws(() => h.elements(), /no order of the original's/);
  assert.equal(h.remove(a), "c");
  assert.equal(h.keys().nextElement(), b);
  // A class that does not say so is refused as a key.
  assert.throws(() => h.put({} as Node, "x"), /no Java hashCode/);
});
