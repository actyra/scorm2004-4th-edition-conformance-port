/**
 * Replays call-oracle scenarios (oracle/call-oracle.js) against the translated classes and compares each
 * step's record with the golden one.
 *
 * Classes come from the registry (src/java/classes.ts): a test imports the modules it replays, and their
 * dependencies register themselves. Member names come from ledger/ts-names.json, the same table the
 * translations follow, and an instance call resolves through the Java superclass chain as the JVM would.
 * Before each scenario every registered class's static initializer runs again and the bundle cache is
 * cleared: the oracle's fresh class loader on the Java side. The replay runs with Java profile "8", the
 * oracle's JVM, and records the same channels: ret / thr, System.out, java.util.logging records.
 */
import { readFileSync } from "node:fs";
import { JavaException, JavaVector, asJava, setJavaProfile, throwJava } from "../../src/java/runtime.ts";
import { resetBundleCache } from "../../src/java/properties.ts";
import { setSystemErr, setSystemOut, setSystemProperty } from "../../src/java/system.ts";
import { JavaTimeZone, setHostZone } from "../../src/java/TimeZone.ts";
import { setHostExec } from "../../src/java/process.ts";
import { setHostClock } from "../../src/java/Date.ts";
import { cmdEchoRunner } from "./cmd-echo.ts";
import { JavaFileOutputStream, JavaOutputStreamWriter, setHostFileSystem } from "../../src/java/io.ts";
import { setHostNetwork, type HostNetwork } from "../../src/java/net/URLConnection.ts";
import { currentJavaThreadName, setHostSchedule, setHostSleep } from "../../src/java/threads.ts";
import { MemoryFileSystem } from "./memory-fs.ts";

/** The zone oracle/run-oracle.ts pins for every recording. */
const PINNED_ZONE = "America/New_York";
import { Level, LogRecord, Logger, forgetFileHandlerLocks } from "../../src/java/logging.ts";

/** The loggers the oracle's harness captures (oracle/jjs/harness.js LOGGERS): LogConfig's six. */
const ADL_LOGGERS = ["org.adl.util.debug.testsuite", "org.adl.util.debug.sequencer", "org.adl.util.debug.samplerte", "org.adl.util.debug.validator", "org.adl.util.debug.datamodel", "org.adl.util.debug.misc"];
import { JavaAttributes } from "../../src/java/sax.ts";
import { JavaComponent } from "../../src/java/applet.ts";
import { setHostConfirmDialog, setHostMessageDialog, setHostSaveDialog, type SaveDialogAnswer } from "../../src/java/swing.ts";
import { setHostExit } from "../../src/java/system.ts";
import { setHostWindows } from "../../src/java/JSObject.ts";
import type { JSObject } from "../../src/java/JSObject.ts";
import type { JavaIterator } from "../../src/java/collections.ts";
import { JavaHashtable, type Enumeration } from "../../src/java/Hashtable.ts";
import { JavaStringBuffer } from "../../src/java/StringBuffer.ts";
import { classForName, initClass, javaClassOf, reinitializeClasses } from "../../src/java/classes.ts";
import { loadLedger } from "../../ledger/check.ts";
import { declaringUnit, tsFactory, tsName } from "../../ledger/ts-names.ts";
import type { W3CNode } from "../../src/java/dom.ts";
import { domTree } from "./dom-tree.ts";
import { doubleNameOf, jsObjectLog, makeDouble, nodeName, setNodeRefs } from "./doubles.ts";
import { JavaClassLoader, type JavaClassLoaderObject } from "../../src/java/ClassLoader.ts";
import { setContextClassLoader } from "../../src/java/Thread.ts";
import type { LogStep } from "../../oracle/scenarios/messages.ts";

/** A logRecord step's record: a standard level name, the message, and the setters to call. */
export interface LogRecordSpec {
  level: string;
  message: string | null;
  loggerName?: string | null;
  sourceClassName?: string | null;
  sourceMethodName?: string | null;
}

export interface Step {
  new?: string;
  static?: string;
  call?: string;
  get?: string;
  set?: string;
  value?: unknown;
  vector?: unknown[];
  hashtable?: [string, unknown][];
  /** A new java.lang.StringBuffer holding the text (oracle/call-oracle.js header). */
  stringBuffer?: string;
  /** new OutputStreamWriter(new FileOutputStream(path), "UTF-16") (oracle/call-oracle.js header). */
  outputStreamWriter?: string;
  /** close() on the OutputStreamWriter a ref holds. */
  closeWriter?: string;
  /** Pins the host clock from this step on, decimal milliseconds (oracle/call-oracle.js header). */
  clock?: string;
  /** write(value) then flush() on the OutputStreamWriter a ref holds. */
  writeTo?: string;
  /** add(value) on the java.util.List a ref holds (oracle/call-oracle.js header). */
  addTo?: string;
  /** iterator() of the java.util.List a ref holds, kept undrained (oracle/call-oracle.js header). */
  iterate?: string;
  /** A new java.util.logging.LogRecord with the setters for the keys given (oracle/call-oracle.js header). */
  logRecord?: LogRecordSpec;
  /** logp(level, "C", "m", message) on the named logger, through its handlers (oracle/call-oracle.js header). */
  log?: LogStep;
  /** The named logger's handlers: [class, formatter class, level] (oracle/call-oracle.js header). */
  handlers?: string;
  /** A new SAX Attributes (AttributesImpl) holding the [qName, value] pairs (oracle/call-oracle.js header). */
  attributes?: [string | null, string | null][];
  /** The applet ref (or null) whose window JSObject.getWindow gives as the page ref (oracle/call-oracle.js header). */
  window?: string | null;
  page?: string;
  /** The current text of the StringBuffer the ref holds. */
  text?: string;
  /** Whether the two refs hold the same object (Java's ==). */
  same?: [string, string];
  /** Element `index` of the array the ref holds (oracle/call-oracle.js header). */
  element?: string;
  index?: number;
  /** A test double by name (oracle/call-oracle.js header; test/lib/doubles.ts). */
  double?: string;
  /** The jsobject double's answers: [method, args, value] (oracle/call-oracle.js header). */
  answers?: unknown;
  /** The jsobject double's answer for a call its answers do not list. */
  otherwise?: unknown;
  /** The xmlComponentManager double's answers (oracle/call-oracle.js header); one left out throws. */
  feature?: unknown;
  property?: unknown;
  /** The xmlComponentManager double's answers by name, "xce" throwing XMLConfigurationException. */
  features?: unknown;
  properties?: unknown;
  /** The xmlEntityResolver double's answer: a ref or null. */
  resolves?: unknown;
  /** The xmlEntityResolver double's answers by literal system id. */
  byId?: unknown;
  /** The saxErrorHandler and saxHandler doubles' exceptions by method, the saxEntityResolver double's exception (oracle/call-oracle.js header). */
  throws?: unknown;
  /** The saxHandler double's kind: content, document, dtd, lexical or decl. */
  kind?: unknown;
  /** The psvi double's kind, element or attribute, and its two answers. */
  item?: unknown;
  attempted?: unknown;
  normalized?: unknown;
  /** The saxEntityResolver double's answer: an InputSource ref or null. */
  source?: unknown;
  /** The classLoader double's resources and exceptions (oracle/call-oracle.js header). */
  resources?: unknown;
  loadThrows?: unknown;
  /** The thread's context class loader from this step on: "scenario", null or a classLoader double (oracle/call-oracle.js header). */
  contextLoader?: unknown;
  initial?: unknown;
  retrieves?: unknown;
  /** The xmlDTDScanner double's answers: lists of true, false and "eof". */
  internal?: unknown;
  external?: unknown;
  /** The inputStream double's close: "ioe" throws IOException "close". */
  closes?: unknown;
  /** The domListenerEntry and userDataRecord doubles' settings (oracle/call-oracle.js header). */
  document?: unknown;
  type?: unknown;
  capture?: unknown;
  does?: unknown;
  clears?: unknown;
  data?: unknown;
  handles?: unknown;
  /** The calls and member reads a jsobject double logged since the last calls step, as JSON text. */
  calls?: string;
  /** The whole DOM tree under the ref, as JSON text (oracle/call-oracle.js header; dom-tree.ts). */
  tree?: string;
  /** The message dialogs and exits since the last dialogCalls step, as JSON text (oracle/call-oracle.js header). */
  dialogCalls?: true;
  /** The answer to the next save dialog: [0, folder, name], [1] or [-1] (oracle/call-oracle.js header). */
  saveAnswer?: unknown[];
  /** The answer to the next confirm dialog: 0, 1 or -1 (oracle/call-oracle.js header). */
  confirmAnswer?: unknown;
  field?: string;
  canon?: "commaParts" | "bytes" | "chars" | "entries";
  /** The inputStream double's bytes, as hex, the most each bulk read gives, and what available() answers (oracle/call-oracle.js header). */
  bytes?: string;
  reads?: number[];
  avails?: (number | "ioe" | "rte")[];
  method?: string;
  desc?: string;
  args?: unknown[];
  as?: string;
  /** The ref a thrown exception is kept under; a step that returns leaves it unset (oracle/call-oracle.js header). */
  thrownAs?: string;
  locked?: string;
}
export interface Scenario {
  name: string;
  steps: Step[];
  /** Default zone for this scenario (oracle/call-oracle.js header); otherwise the pinned America/New_York. */
  zone?: string;
  /** user.timezone for this scenario when it is not the zone's id: only "", as Java 8 starts (call-oracle.js). */
  userTimezone?: "";
  /** os.name for this scenario (call-oracle.js header); otherwise unset. */
  osName?: string | null;
  /** Environment variables for this scenario's JVM (run-oracle.ts); the command runner answers from them. */
  env?: Record<string, string | null>;
  /** Its own folder, "${FILES}" in arguments, and each step's file deltas (oracle/call-oracle.js header). */
  files?: true;
  /** "lms": the LMS test applet's jars (oracle/call-oracle.js header); the replay ignores it. */
  archive?: "lms";
  /** Folders ("a/b/": null) and ASCII files ("a/b.txt": text) made in that folder before anything is recorded. */
  seed?: Record<string, string | { hex: string } | null>;
  /** Started threads run to the end after each step (the oracle's quiescence); otherwise none may start. */
  threads?: true;
  /** The host clock, decimal milliseconds (the oracle pins its JVM's clock there); otherwise new Date() refuses. */
  clock?: string;
  /** LogManager.readConfiguration reads the configured file; no log steps; reset after (oracle/call-oracle.js header). */
  readsLogConfig?: true;
  /** java.version and sun.os.patch.level for this scenario (null: unset); otherwise both unset (call-oracle.js header). */
  props?: Record<string, string | null>;
  /** System.err to a buffer of its own, recorded per step as "err" (oracle/call-oracle.js header). */
  err?: true;
  /** A Xerces object is recorded with the first ref that names it (oracle/call-oracle.js header). */
  nodes?: true;
  /** user.dir for this scenario, "${FILES}" standing for its folder (oracle/call-oracle.js header); otherwise "${CWD}" in a files scenario and unset in any other. */
  userDir?: string;
  /** java.home, "${FILES}" standing for the scenario's folder (oracle/call-oracle.js header). */
  javaHome?: string;
  /** What each web address answers; otherwise there is no network (oracle/call-oracle.js header). */
  web?: Record<string, number | [number, string] | "closed" | "refused">;
}
export interface StepRecord {
  ret?: unknown;
  thr?: string;
  /** What the step asked of the web (oracle/call-oracle.js header). */
  web?: string[];
  /** The step used a ref left unset by a step that threw, and was not run (oracle/call-oracle.js header). */
  noRef?: boolean;
  out?: string;
  err?: string;
  jul?: Record<string, unknown[]>;
  files?: Record<string, string>;
  /** The folders a step made under ${FILES}, relative with "/", in Files.walk's order. */
  dirs?: string[];
}
export interface Golden {
  scenarios: { name: string; results: StepRecord[] }[];
}

const ledger = loadLedger();

/** canon "bytes" (oracle/call-oracle.js header): a byte[] (an Int8Array in the port) as hex, two digits per byte. */
function bytesHex(v: unknown): { bytes: string | null } {
  if (v === null) return { bytes: null };
  if (!(v instanceof Int8Array)) throw new Error("replay: canon bytes: the result is not a byte[] (Int8Array)");
  let hex = "";
  for (const b of v) hex += (b & 0xff).toString(16).padStart(2, "0");
  return { bytes: hex };
}

/** canon "entries" (oracle/call-oracle.js header): a Hashtable's pairs of strings, in keys() order. */
function hashtableEntries(v: unknown): { entries: [string, string][] } {
  if (!(v instanceof JavaHashtable)) throw new Error("replay: canon entries: the result is not a Hashtable");
  const out: [string, string][] = [];
  for (const e = (v as JavaHashtable<unknown, unknown>).keys(); e.hasMoreElements(); ) {
    const key = e.nextElement();
    const value = (v as JavaHashtable<unknown, unknown>).get(key);
    if (typeof key !== "string" || typeof value !== "string") throw new Error("replay: canon entries: a key or value is not a String");
    out.push([key, value]);
  }
  return { entries: out };
}

/** What a step that threw records: Throwable.toString(), or when that throws, the class name and what it threw (call-oracle.js header). */
function thrownText(j: JavaException): string {
  try {
    return j.toString();
  } catch (e2) {
    const j2 = asJava(e2);
    if (j2 === null) throw e2;
    return j.className() + " (toString threw " + j2.toString() + ")";
  }
}

/** canon "chars" (oracle/call-oracle.js header): a char[] (a Uint16Array in the port) as hex, four digits per char. */
function charsHex(v: unknown): { chars: string | null } {
  if (v === null) return { chars: null };
  if (!(v instanceof Uint16Array)) throw new Error("replay: canon chars: the result is not a char[] (Uint16Array)");
  let hex = "";
  for (const c of v) hex += c.toString(16).padStart(4, "0");
  return { chars: hex };
}

function retDescriptor(desc: string): string {
  return desc.slice(desc.indexOf(")") + 1);
}

/** The parameter descriptors of a method descriptor, in order: "(I[JLjava/lang/String;)V" gives I, [J, Ljava/lang/String;. */
export function paramDescriptors(desc: string): string[] {
  const out: string[] = [];
  let i = 1;
  while (desc[i] !== ")") {
    const start = i;
    while (desc[i] === "[") i++;
    if (desc[i] === "L") i = desc.indexOf(";", i);
    i++;
    out.push(desc.slice(start, i));
  }
  return out;
}

/**
 * A scenario argument for a parameter of descriptor d, converted as the oracle converts it (call-oracle.js
 * put): a long is a bigint here, given either as a safe-integer number or as {"long": "<decimal>"}. The
 * oracle's harness errors are repeated, so that a scenario either runs on both sides or on neither.
 */
function convertArg(a: unknown, d: string | undefined): unknown {
  const isLongParam = d !== undefined && LONG_DESC.has(d);
  if (a !== null && typeof a === "object" && "long" in (a as object)) {
    const t = (a as { long: unknown }).long;
    if (!isLongParam) throw new Error(`replay: {long} argument for parameter type ${d}`);
    if (typeof t !== "string" || !/^-?[0-9]+$/.test(t)) throw new Error("replay: {long} argument must be decimal text");
    return toJavaLongExact(t);
  }
  // {"intern": "<text>"}: the oracle passes the interned String, so that two such arguments are one object to
  // Java's ==; a string has no identity here, so it is the text (call-oracle.js put).
  if (a !== null && typeof a === "object" && "intern" in (a as object)) {
    const t = (a as { intern: unknown }).intern;
    if (d !== "Ljava/lang/String;") throw new Error(`replay: {intern} argument for parameter type ${d}`);
    if (typeof t !== "string") throw new Error("replay: {intern} argument must be text");
    return t;
  }
  // As the oracle does: a number for a java.lang.Number or java.lang.Object parameter is an Integer, so it must
  // be an int.
  if ((d === "Ljava/lang/Number;" || d === "Ljava/lang/Object;") && typeof a === "number" && !(Number.isInteger(a) && a >= -2147483648 && a <= 2147483647)) {
    throw new Error(`replay: ${d === "Ljava/lang/Number;" ? "Number" : "Object"} argument ${a} is not an int`);
  }
  // A byte[] parameter (Xerces's) takes an Int8Array; the scenario gives the bytes, -128 to 127, as Java's.
  if (d === "[B" && Array.isArray(a)) {
    if (!a.every((b) => typeof b === "number" && Number.isInteger(b) && b >= -128 && b <= 127)) throw new Error("replay: byte[] argument must be bytes, -128 to 127");
    return Int8Array.from(a as number[]);
  }
  // A char[] parameter (Xerces's, src/java/chars.ts) takes a Uint16Array; the scenario gives the code units.
  if (d === "[C" && Array.isArray(a)) {
    if (!a.every((u) => typeof u === "number" && Number.isInteger(u) && u >= 0 && u <= 65535)) throw new Error("replay: char[] argument must be code units");
    return Uint16Array.from(a as number[]);
  }
  // An array of objects: each element converted for the component type, as the oracle's put recurses (so a
  // String[] may hold {"intern": ...} elements, the symbols the DTD scanner passes in an enumeration).
  if (d !== undefined && d.startsWith("[L") && Array.isArray(a)) return a.map((x) => convertArg(x, d.slice(1)));
  if (d === "C" && typeof a === "number" && !(Number.isInteger(a) && a >= 0 && a <= 65535)) throw new Error(`replay: char argument ${a} is not a code unit`);
  if (isLongParam && typeof a === "number") {
    if (!Number.isSafeInteger(a)) throw new Error(`replay: long argument ${a} is not a safe integer; use {"long": "..."}`);
    return BigInt(a);
  }
  return a;
}

/** The long a decimal text names, as Long.parseLong would read it; out of range is a harness error. */
function toJavaLongExact(t: string): bigint {
  const v = BigInt(t);
  if (BigInt.asIntN(64, v) !== v) throw new Error(`replay: {long} argument ${t} is outside the long range`);
  return v;
}

const DOUBLE_DESC = new Set(["D", "F", "Ljava/lang/Double;", "Ljava/lang/Float;"]);
const LONG_DESC = new Set(["J", "Ljava/lang/Long;"]);

/**
 * What the replay's System.exit throws once it has logged the call, as the oracle's stub throws its Exit
 * (oracle/stubs/portoracle/Dialogs.java): no Java handler catches it (asJava gives null), and a step records it
 * as thr "portoracle.Exit".
 */
class ReplayExit extends Error {
  constructor() {
    super("portoracle.Exit");
  }
}

/** The message dialogs and exits logged since the last dialogCalls step (or the scenario's start). */
let dialogLog: unknown[][] = [];

/** The properties a scenario's props may pin (call-oracle.js PINNABLE_PROPS). */
const PINNABLE_PROPS = ["java.version", "sun.os.patch.level", "swing.systemlaf", "org.apache.xerces.xni.parser.XMLParserConfiguration"];

/** The save answers saveAnswer steps queued, oldest first (oracle/stubs/portoracle/Dialogs.java). */
let saveAnswers: SaveDialogAnswer[] = [];

/** The confirm answers confirmAnswer steps queued, oldest first (oracle/stubs/portoracle/Dialogs.java). */
let confirmAnswers: number[] = [];

/** Every applet a new step made with "as", by that name (call-oracle.js MADE_COMPONENTS). */
const madeComponents = new WeakMap<object, string>();

/** A step's value as the oracle records it (call-oracle.js retTyped): chosen by the declared type. */
function record(v: unknown, retDesc: string): unknown {
  if (v === null || v === undefined) return null;
  if (LONG_DESC.has(retDesc)) return { long: String(v) };
  if (DOUBLE_DESC.has(retDesc)) {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, v as number);
    return { double: dv.getBigInt64(0).toString() };
  }
  // A char return is a Character to the oracle, recorded as its one-character string; a Xerces char is a
  // number in the port (src/java/chars.ts), one code unit. One outside 0 to 65535 is a translation that left
  // out Java's (char) narrowing, which String.fromCharCode would otherwise hide by narrowing it here.
  if (retDesc === "C" && typeof v === "number") {
    if (!Number.isInteger(v) || v < 0 || v > 65535) throw new Error(`replay: a char value ${v} outside 0 to 65535`);
    return String.fromCharCode(v);
  }
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  // As the oracle does: an array by its length; its elements are read with element steps. A byte[] or
  // char[] is a typed array in the port (src/java/chars.ts, XMLChar.CHARS).
  if (Array.isArray(v) || v instanceof Uint16Array || v instanceof Int8Array) return { array: v.length };
  const o = v as { hasMoreElements?: unknown; nextElement?: unknown; toString(): string };
  if (typeof o.hasMoreElements === "function" && typeof o.nextElement === "function") {
    const e = v as Enumeration<unknown>;
    const items: unknown[] = [];
    while (e.hasMoreElements()) items.push(record(e.nextElement(), "L"));
    return { enumeration: items };
  }
  // As the oracle does: an Iterator is drained and recorded by its items.
  const it = v as { hasNext?: unknown; next?: unknown };
  if (typeof it.hasNext === "function" && typeof it.next === "function") {
    const i = v as JavaIterator<unknown>;
    const items: unknown[] = [];
    while (i.hasNext()) items.push(record(i.next(), "L"));
    return { iterator: items };
  }
  // As the oracle does: a Hashtable by its size (its toString prints its entries' identity hashes); its values
  // are read with call steps (get).
  if (v instanceof JavaHashtable) return { hashtable: v.size() };
  // As the oracle does: a Vector holding a Xerces object by its elements.
  if (v instanceof JavaVector) {
    const items = v.toArray() as unknown[];
    if (items.some((x) => typeof x === "object" && x !== null && javaClassOf(x)?.startsWith("org.apache.xerces."))) return { vector: items.map((x) => record(x, "L")) };
  }
  // As the oracle does: a test double handed back is recorded by its name.
  const dbl = doubleNameOf(v as object);
  // As the oracle does: the scenario's class loader by that name (the port's one loader, APP).
  if (v === JavaClassLoader.APP) return { classLoader: "scenario" };
  if (dbl !== undefined) return { double: dbl };
  const name = javaClassOf(v as object);
  // As the oracle does: a JDK exception (a JavaException of no translated class) by its class and toString (#128).
  if (name === undefined && v instanceof JavaException) return { obj: v.className(), str: v.toString() };
  if (name === undefined) throw new Error("replay: returned object is not an instance of a translated class");
  // As the oracle does: a Joda object is recorded without running its code.
  if (name.startsWith("org.joda.")) return { obj: name, str: "<joda>" };
  if (name.startsWith("org.apache.xerces.")) return { obj: name, str: nodeName(v) };
  // As the oracle does: an AWT component (the port models only java.applet.Applet) is recorded as <component>.
  if (v instanceof JavaComponent) {
    const made = madeComponents.get(v);
    return { obj: name, str: made === undefined ? "<component>" : `<component ${made}>` };
  }
  // As the oracle does: a class that does not override toString() prints an identity hash.
  return { obj: name, str: o.toString === Object.prototype.toString ? "<identity>" : String(v) };
}

function julEntry(r: LogRecord): unknown[] {
  return [r.loggerName, r.level.getName(), r.sourceClassName, r.sourceMethodName, r.message, r.parameters === null ? null : [...r.parameters]];
}

/**
 * The class a name refers to, or a clear error naming what is missing. Like the oracle's
 * Class.forName(name, true, loader), naming a class in a step initializes it (a no-op for the classes
 * initialized at registration; see src/java/classes.ts).
 */
function cls(name: string): Record<string, unknown> {
  const c = classForName(name);
  if (c === undefined) throw new Error(`replay: class ${name} is not translated (or its module was not imported)`);
  initClass(c);
  return c as unknown as Record<string, unknown>;
}

/** The function for a method key on a Java class (resolving inherited members), bound to its receiver. */
function method(javaClass: string, key: string, receiver: Record<string, unknown>): (...a: unknown[]) => unknown {
  const unit = declaringUnit(ledger, javaClass, key);
  if (unit === null) {
    // A JDK shim class (no ledger unit) answers only the methods its $jdkMethods lists (descriptor key to
    // TypeScript name), as its $jdkFactories lists its constructors. So does a test double a call step calls
    // (test/lib/doubles.ts: the entity handler and resolver), under the name of the interface it implements.
    // A static call's receiver is the shim class itself, and $jdkStatics lists its static methods.
    const jdk = ((typeof receiver === "function" ? (receiver as Record<string, unknown>).$jdkStatics : (receiver.constructor as unknown as Record<string, unknown>).$jdkMethods) ?? {}) as Record<string, string>;
    const f = Object.prototype.hasOwnProperty.call(jdk, key) ? receiver[jdk[key]] : undefined;
    if (typeof f === "function") return (f as (...a: unknown[]) => unknown).bind(receiver);
    throw new Error(`replay: ${javaClass} has no ADL member ${key}`);
  }
  const name = tsName(unit.id, key);
  const f = receiver[name];
  if (typeof f !== "function") throw new Error(`replay: ${javaClass} member ${key} should be TypeScript ${name}, which is missing`);
  return (f as (...a: unknown[]) => unknown).bind(receiver);
}

export function replay(scenario: Scenario): StepRecord[] {
  setJavaProfile("8");
  let out = "";
  // System.err, captured only for a scenario that asks (the oracle's err flag); otherwise it goes nowhere.
  let err = "";
  if (scenario.err !== undefined && scenario.err !== true) throw new Error(`replay: ${scenario.name}: err must be true when given`);
  // The oracle captures it through a PrintStream encoding UTF-8, whose encoder writes "?" for a surrogate with no
  // partner (an unpaired one cannot be encoded), so the replay does the same to what it captures.
  // Each write is replaced alone. Java's encoder holds a high surrogate that ends a write for the next one, so the
  // two differ only for a pair split across two writes, and no write ends in a high surrogate: PrintWriter encodes for
  // itself, holding the surrogate as Java does; println, and the log handler's records (SimpleFormatter and
  // ADLSimpleFormatter end each with the line separator), end in the separator; the thread header ends in a space.
  setSystemErr(scenario.err === true ? (t) => { err += t.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "?"); } : () => {});
  // Records by thread name, in the order each thread first logs, as the oracle groups them.
  let jul: Record<string, unknown[]> = {};
  setSystemOut((t) => {
    out += t;
  });
  const prevSink = Logger.recordSink;
  Logger.recordSink = (r) => {
    (jul[currentJavaThreadName()] ??= []).push(julEntry(r));
  };
  // Started threads' work, run after each step until none is left: the oracle waits after each step until
  // the writer threads are parked in wait() with nothing queued.
  const tasks: (() => void)[] = [];
  setHostSchedule((t) => {
    if (scenario.threads !== true) throw new Error(`replay: ${scenario.name} starts a thread but is not threads: true`);
    tasks.push(t);
  });
  // Sleeping threads (SCORTETester's Timer): after a step's work is drained, each thread that sleeps then is
  // woken once and the work drained again, as the oracle lets the Timer make one pass of its loop after each
  // step (call-oracle.js header). A thread still asleep at the scenario's end is dropped with the scenario.
  let sleepers: (() => void)[] = [];
  setHostSleep((_millis, wake) => {
    sleepers.push(wake);
  });
  const drain = (): void => {
    while (tasks.length > 0) tasks.shift()!();
  };
  const settle = (): void => {
    drain();
    const woken = sleepers;
    sleepers = [];
    for (const wake of woken) wake();
    drain();
  };
  const fs = scenario.files === true ? new MemoryFileSystem([FILES_AT]) : null;
  setHostFileSystem(fs);
  filesAt = fs === null ? null : FILES_AT;
  // The working folder, for File.getAbsolutePath of a relative path and Xerces's expandSystemId: the scenario's
  // userDir when it gives one, as the oracle sets it (call-oracle.js header).
  // "${FILES}" in it needs files: true, as anywhere else (withFiles refuses it).
  if (scenario.userDir !== undefined && (typeof scenario.userDir !== "string" || scenario.userDir === "")) throw new Error(`replay: ${scenario.name}: userDir must be a path`);
  setSystemProperty("user.dir", scenario.userDir !== undefined ? withFiles(scenario.userDir) : fs === null ? null : CWD);
  // java.home: the scenario's, as the oracle sets it, or none (the oracle's own is its JDK's, which no record
  // shows: ObjectFactory only opens a file under it, and a missing file is swallowed).
  if (scenario.javaHome !== undefined && (typeof scenario.javaHome !== "string" || scenario.javaHome === "")) throw new Error(`replay: ${scenario.name}: javaHome must be a path`);
  setSystemProperty("java.home", scenario.javaHome !== undefined ? withFiles(scenario.javaHome) : null);
  // The context class loader is unpinned until a contextLoader step pins it (call-oracle.js header): the
  // oracle's own thread has its class path's loader, which is no loader the suite runs with.
  setContextClassLoader(undefined);
  let asked: string[] = [];
  const seen = new Map<string, string>();
  const seenDirs = new Set<string>();
  if (scenario.seed !== undefined) {
    if (fs === null) throw new Error(`replay: ${scenario.name}: a seed needs files: true`);
    seedFiles(fs, scenario.seed, scenario.name, seen);
  }
  // As the oracle's first capture, before any step: the seed is the starting state, not a step's output.
  if (fs !== null) {
    fileDeltas(fs, seen);
    dirDeltas(fs, seenDirs);
  }
  try {
    resetBundleCache();
    // The scenario's default zone, set before the classes are initialized again: Joda's DateTimeZone
    // initializer reads user.timezone, and falls back to TimeZone.getDefault(), as the oracle's fresh class
    // loader does. The oracle sets the property (the zone's id, or "") and TimeZone.setDefault(zone). Here
    // the zone is the host's and the kept default is dropped, so the first read derives it: the zone either
    // way. One difference, which nothing recorded reads: with the property "", that first read writes the
    // id into the port's property, where the oracle's stays "".
    const zone = scenario.zone ?? PINNED_ZONE;
    setSystemProperty("user.timezone", scenario.userTimezone ?? zone);
    setHostZone(zone);
    JavaTimeZone.setDefault(null);
    // The host's os.name and command runner, as the oracle's JVM had them (src/java/process.ts header).
    setSystemProperty("os.name", scenario.osName ?? null);
    setHostExec(cmdEchoRunner(scenario.env));
    // The oracle's java.version and sun.os.patch.level: the scenario's, or none (call-oracle.js header).
    const props = scenario.props ?? {};
    for (const k of Object.keys(props)) {
      if (!PINNABLE_PROPS.includes(k)) throw new Error(`replay: ${scenario.name}: props: ${k} is not one the harness pins`);
    }
    for (const k of PINNABLE_PROPS) setSystemProperty(k, props[k] ?? null);
    // As the oracle's dialog stub (oracle/stubs/portoracle/Dialogs.java): each message dialog and exit logged,
    // the dialog returning as after OK, exit throwing; nothing logged at the scenario's start.
    dialogLog = [];
    setHostMessageDialog((parent, message, title, messageType) => {
      dialogLog.push(["message", parent === null ? null : (javaClassOf(parent) ?? null), message, title, messageType]);
    });
    setHostExit((status) => {
      dialogLog.push(["exit", status]);
      throw new ReplayExit();
    });
    // As the oracle's StubChooser: each save dialog logged with its parent and the offered file, then answered
    // from the queue; a dialog with none queued is a harness error, as there.
    saveAnswers = [];
    setHostSaveDialog((parent, selectedFile) => {
      dialogLog.push(["save", parent === null ? null : (javaClassOf(parent) ?? null), selectedFile]);
      const answer = saveAnswers.shift();
      if (answer === undefined) throw new Error(`replay: ${scenario.name}: a save dialog with no answer queued (saveAnswer)`);
      return answer;
    });
    // As the oracle's Dialogs.showConfirmDialog: logged, then answered from the queue; none queued is a harness error.
    confirmAnswers = [];
    setHostConfirmDialog((parent, message, title, optionType) => {
      dialogLog.push(["confirm", parent === null ? null : (javaClassOf(parent) ?? null), message, title, optionType]);
      const answer = confirmAnswers.shift();
      if (answer === undefined) throw new Error(`replay: ${scenario.name}: a confirm dialog with no answer queued (confirmAnswer)`);
      return answer;
    });
    // The host clock, as the oracle pins its JVM's (oracle/agent/ClockAgent.java). The oracle refuses a scenario
    // that reads the clock unpinned, so here a read without one is a harness error too.
    setHostClock(scenario.clock === undefined ? null : pinnedClock(scenario.clock));
    asked = [];
    setHostNetwork(scenario.web === undefined ? null : scenarioNetwork(scenario.name, scenario.web, asked));
    // As the oracle's stub after its per-scenario reset: no windows, a null fallback.
    const windows = new Map<unknown, JSObject>();
    setHostWindows((applet) => windows.get(applet) ?? null);
    reinitializeClasses();
    // As the oracle's harness: java.util.logging.config.class is java.lang.Object, so readConfiguration reads
    // nothing (oracle/jjs/harness.js), and at each scenario's start captureLogging leaves the six ADL loggers
    // with no handler but its capture (here the record sink), at level ALL, without parent handlers. The
    // handlers it removes stay open with their locks held, on files in an earlier scenario's folder.
    setSystemProperty("java.util.logging.config.class", "java.lang.Object");
    if (scenario.readsLogConfig !== undefined) {
      // As the oracle: readConfiguration reads the file; the oracle's reset would remove its capture, so no log steps.
      if (scenario.readsLogConfig !== true) throw new Error(`replay: ${scenario.name}: readsLogConfig must be true when given`);
      if (scenario.steps.some((st) => st.log !== undefined)) throw new Error(`replay: ${scenario.name}: a readsLogConfig scenario has no log steps`);
      setSystemProperty("java.util.logging.config.class", null);
    }
    forgetFileHandlerLocks();
    for (const n of ADL_LOGGERS) {
      const l = Logger.getLogger(n);
      for (const h of l.getHandlers()) l.removeHandler(h);
      l.setLevel(Level.ALL);
      l.setUseParentHandlers(false);
    }
    const refs: Record<string, unknown> = {};
    if (scenario.nodes !== undefined && scenario.nodes !== true) throw new Error(`replay: ${scenario.name}: nodes must be true when given`);
    setNodeRefs(scenario.nodes === true ? refs : null);
    // Refs left unset because the step that would have set them threw (oracle/call-oracle.js header).
    const unset = new Set<string>();
    const usesUnset = (s: Step): boolean => {
      const names: (string | undefined)[] = [s.call, s.get, s.set, s.element, s.text, s.closeWriter, s.writeTo, s.calls, ...(s.same ?? [])];
      names.push(s.addTo, s.iterate, s.window ?? undefined, s.page, s.tree);
      // As the oracle's usesUnset: top-level arguments only. A ref inside an array argument is resolved by put,
      // which reports an unset one as unknown on both sides.
      for (const a of [...(s.args ?? []), ...(s.vector ?? []), ...(s.hashtable ?? []).map((kv) => kv[1]), ...(s.value !== undefined ? [s.value] : [])]) {
        if (a !== null && typeof a === "object" && "ref" in (a as object)) names.push((a as { ref: string }).ref);
      }
      return names.some((n) => n !== undefined && unset.has(n));
    };
    // As the oracle's put (step arguments, vector elements, set values): "${FILES}" in a string is the
    // scenario's folder. addTo and hashtable build their strings directly there, so they do not substitute.
    // An array argument's elements go through put too, as the oracle's put recurses into arrays: an Object[]
    // can hold refs (XMLMessageFormatter.formatMessage's arguments, a StringBuffer among them).
    const put = (a: unknown): unknown => (Array.isArray(a) ? a.map(put) : arg(typeof a === "string" ? withFiles(a) : a));
    const arg = (a: unknown): unknown => {
      if (a === null || typeof a !== "object" || !("ref" in (a as object))) return a;
      const name = (a as { ref: string }).ref;
      // As the oracle does (call-oracle.js put): a ref no earlier step named is a harness error.
      if (!Object.prototype.hasOwnProperty.call(refs, name)) throw new Error(`replay: unknown ref ${name}`);
      return refs[name];
    };
    const records = scenario.steps.map((s) => {
      out = "";
      err = "";
      jul = {};
      const rec: StepRecord = {};
      if (usesUnset(s) || (scenario.nodes === true && (refs[s.call ?? ""] === null || refs[s.get ?? ""] === null))) {
        if (s.as !== undefined) unset.add(s.as);
        return { noRef: true };
      }
      try {
        let v: unknown;
        let retDesc = "L";
        const pds = s.desc !== undefined ? paramDescriptors(s.desc) : [];
        const args = (s.args ?? []).map((a, i) => put(convertArg(a, pds[i])));
        // As the oracle does (call-oracle.js header): another program has the file to itself during this step.
        if (s.locked !== undefined) fs!.lockReads(withFiles(s.locked));
        if (s.new !== undefined) {
          const c = cls(s.new);
          // An ADL class's factory name comes from the table. A JDK shim class (no ledger unit) is
          // constructed without arguments by new$(), or with the constructors its $jdkFactories lists
          // (descriptor to factory name); anything else has to be ported on purpose first.
          const adl = ledger.units.some((u) => u.id === `java:${s.new}`);
          const jdkFactories = (c.$jdkFactories ?? {}) as Record<string, string>;
          const jdkFactory = s.desc === "()V" ? "new$" : jdkFactories[s.desc!];
          if (!adl && jdkFactory === undefined) throw new Error(`replay: JDK constructor ${s.new}${s.desc} is not supported`);
          const factory = c[adl ? tsFactory(`java:${s.new}`, `<init>${s.desc}`) : jdkFactory!];
          if (typeof factory !== "function") throw new Error(`replay: ${s.new} has no factory for <init>${s.desc}`);
          v = (factory as (...a: unknown[]) => unknown).apply(c, args);
          // As the oracle does: a component a new step made is recorded by the ref name it was made as.
          if (v instanceof JavaComponent && s.as !== undefined) madeComponents.set(v, s.as);
        } else if (s.saveAnswer !== undefined) {
          // As the oracle does: the answer queued for the next save dialog, its folder inside the scenario's own.
          const sa = s.saveAnswer;
          if (!Array.isArray(sa) || ![0, 1, -1].includes(sa[0] as number)) throw new Error("replay: saveAnswer step: [0, folder, name], [1] or [-1]");
          if (sa[0] !== 0) {
            if (sa.length !== 1) throw new Error("replay: saveAnswer step: a cancel or error answer has no folder or name");
            saveAnswers.push({ option: sa[0] as number });
          } else {
            if (sa.length !== 3 || typeof sa[1] !== "string" || typeof sa[2] !== "string") throw new Error("replay: saveAnswer step: an approve is [0, folder, name]");
            if (/[\\/:]/.test(sa[2]) || sa[2] === "" || sa[2] === "." || sa[2] === "..") throw new Error("replay: saveAnswer step: the name must be a plain file name");
            if (!sa[1].startsWith("${FILES}")) throw new Error("replay: saveAnswer step: the folder must be inside the scenario's own (${FILES})");
            const folder = withFiles(sa[1]);
            if (fs === null || fs.attributes(folder) !== "directory") throw new Error(`replay: saveAnswer step: folder ${sa[1]} does not exist (seed it)`);
            saveAnswers.push({ option: 0, directory: folder, name: sa[2] });
          }
          v = null;
          retDesc = "V";
        } else if (s.confirmAnswer !== undefined) {
          // As the oracle does: the answer queued for the next confirm dialog.
          if (![0, 1, -1].includes(s.confirmAnswer as number)) throw new Error("replay: confirmAnswer step: 0, 1 or -1");
          confirmAnswers.push(s.confirmAnswer as number);
          v = null;
          retDesc = "V";
        } else if (s.dialogCalls !== undefined) {
          // As the oracle does: the dialog stub's log as JSON text, emptied.
          if (s.dialogCalls !== true) throw new Error("replay: dialogCalls step: dialogCalls must be true");
          v = JSON.stringify(dialogLog);
          dialogLog = [];
          retDesc = "Ljava/lang/String;";
        } else if (s.tree !== undefined) {
          // As the oracle does: the whole tree as JSON text.
          v = domTree(refs[s.tree] as W3CNode | null);
          retDesc = "Ljava/lang/String;";
        } else if (s.calls !== undefined) {
          // As the oracle does: the double's log as JSON text, emptied.
          v = jsObjectLog(refs[s.calls], s.calls);
          retDesc = "Ljava/lang/String;";
        } else if (s.double !== undefined) {
          // As the oracle does: the double, recorded by its name, not as an object.
          const d = makeDouble(s.double, s, refs);
          if (s.as !== undefined) refs[s.as] = d;
          return { ret: { double: s.double } };
        } else if (s.vector !== undefined) {
          // A java.util.Vector holding the given values; recorded by its size, as the oracle does.
          const vec = JavaVector.new$();
          for (const x of s.vector) vec.add(put(x));
          if (s.as !== undefined) refs[s.as] = vec;
          return { ret: { vector: vec.size() } };
        } else if (s.stringBuffer !== undefined) {
          // A java.lang.StringBuffer holding the text; recorded by its text, as the oracle does. A text that
          // is not a string is a harness error, as in the oracle, not a recorded NullPointerException.
          if (typeof s.stringBuffer !== "string") throw new Error("replay: stringBuffer step: the initial text must be a string");
          const sb = JavaStringBuffer.new$S(s.stringBuffer);
          if (s.as !== undefined) refs[s.as] = sb;
          return { ret: { stringBuffer: sb.toString() } };
        } else if (s.outputStreamWriter !== undefined) {
          // As the oracle does: a UTF-16 writer on a new file; recorded as {"outputStreamWriter": true}.
          if (typeof s.outputStreamWriter !== "string") throw new Error("replay: outputStreamWriter step: the path must be a string");
          const w = JavaOutputStreamWriter.new$OS(JavaFileOutputStream.new$S(withFiles(s.outputStreamWriter)), "UTF-16");
          if (s.as !== undefined) refs[s.as] = w;
          v = undefined;
          rec.ret = { outputStreamWriter: true };
        } else if (s.window !== undefined) {
          // As the oracle does: the page (a jsobject double) is the window getWindow gives that applet (or a
          // null one); recorded as {"window": true}.
          if ((s.window !== null && typeof s.window !== "string") || typeof s.page !== "string") {
            throw new Error("replay: window step: window must be a ref name or null, and page a ref name");
          }
          const page = refs[s.page];
          if (typeof page !== "object" || page === null || doubleNameOf(page) !== "jsobject") throw new Error(`replay: window step: page ${s.page} is not a jsobject double`);
          if (s.window !== null && !Object.prototype.hasOwnProperty.call(refs, s.window)) throw new Error(`replay: window step: unknown ref ${s.window}`);
          windows.set(s.window === null ? null : refs[s.window], page as JSObject);
          v = undefined;
          rec.ret = { window: true };
        } else if (s.log !== undefined) {
          // As the oracle does: logp(level, "C", "m", message) on the named logger; recorded as {"log": true}.
          const lg = s.log;
          if (lg === null || typeof lg !== "object") throw new Error("replay: log step: the log must be an object");
          for (const k of Object.keys(lg)) if (!["logger", "level", "message"].includes(k)) throw new Error(`replay: log step: unknown key ${k}`);
          if (typeof lg.logger !== "string") throw new Error("replay: log step: the logger must be a name");
          if (!("message" in lg) || (lg.message !== null && typeof lg.message !== "string")) throw new Error("replay: log step: the message is required (a string or null)");
          const l = Logger.getLogger(lg.logger);
          const src = { cls: "C", method: "m" };
          // The port's Logger takes the message as a string; a null one is passed as Java passes it.
          const msg = lg.message as string;
          switch (lg.level) {
            case "SEVERE": l.severe(msg, src); break;
            case "WARNING": l.warning(msg, src); break;
            case "INFO": l.info(msg, src); break;
            case "CONFIG": l.config(msg, src); break;
            case "FINE": l.fine(msg, src); break;
            case "FINER": l.finer(msg, src); break;
            case "FINEST": l.finest(msg, src); break;
            default: throw new Error("replay: log step: the level must be SEVERE, WARNING, INFO, CONFIG, FINE, FINER or FINEST");
          }
          v = undefined;
          rec.ret = { log: true };
        } else if (s.handlers !== undefined) {
          // As the oracle does: each handler's Java class, its formatter's and its level's name, in order. The
          // replay's capture is the record sink, not a handler, so there is none to leave out.
          if (typeof s.handlers !== "string") throw new Error("replay: handlers step: the logger must be a name");
          const javaName = (o: object): string => (o.constructor as unknown as { $javaName: string }).$javaName;
          rec.ret = {
            handlers: Logger.getLogger(s.handlers).getHandlers().map((h) => {
              const f = h.getFormatter();
              return [javaName(h), f === null ? null : javaName(f), h.getLevel().getName()];
            }),
          };
          v = undefined;
        } else if (s.attributes !== undefined) {
          // As the oracle does: an AttributesImpl with the pairs in order; recorded as {"attributes": count}.
          if (!Array.isArray(s.attributes)) throw new Error("replay: attributes step: the attributes must be an array of pairs");
          for (const qv of s.attributes) {
            if (!Array.isArray(qv) || qv.length !== 2 || (qv[0] !== null && typeof qv[0] !== "string") || (qv[1] !== null && typeof qv[1] !== "string")) {
              throw new Error("replay: attributes step: each pair must be [qName or null, value or null]");
            }
          }
          const atts = new JavaAttributes(s.attributes.map(([q, x]) => [q, x] as const));
          if (s.as !== undefined) refs[s.as] = atts;
          v = undefined;
          rec.ret = { attributes: atts.getLength() };
        } else if (s.logRecord !== undefined) {
          // As the oracle does: new LogRecord(Level.parse(level), message), then a setter for each key given;
          // recorded as {"logRecord": true}.
          const lr = s.logRecord;
          if (lr === null || typeof lr !== "object") throw new Error("replay: logRecord step: the record must be an object");
          for (const [k, x] of Object.entries(lr)) {
            if (!["level", "message", "loggerName", "sourceClassName", "sourceMethodName"].includes(k)) throw new Error(`replay: logRecord step: unknown key ${k}`);
            if (k !== "level" && x !== null && typeof x !== "string") throw new Error(`replay: logRecord step: ${k} must be a string or null`);
          }
          if (!["OFF", "SEVERE", "WARNING", "INFO", "CONFIG", "FINE", "FINER", "FINEST", "ALL"].includes(lr.level)) throw new Error("replay: logRecord step: the level must be a standard level name");
          if (!("message" in lr)) throw new Error("replay: logRecord step: the message is required (a string or null)");
          const r = LogRecord.new$OS(Level.parse(lr.level), lr.message);
          if ("loggerName" in lr) r.setLoggerName(lr.loggerName ?? null);
          if ("sourceClassName" in lr) r.setSourceClassName(lr.sourceClassName ?? null);
          if ("sourceMethodName" in lr) r.setSourceMethodName(lr.sourceMethodName ?? null);
          if (s.as !== undefined) refs[s.as] = r;
          v = undefined;
          rec.ret = { logRecord: true };
        } else if (s.iterate !== undefined) {
          // As the oracle does: iterator() of a list ref (a list shim: one with iterator), kept undrained;
          // recorded as {"iterate": true}.
          const l = refs[s.iterate] as { iterator?: unknown } | null | undefined;
          if (l === null || typeof l !== "object" || typeof l.iterator !== "function") throw new Error(`replay: iterate step: ref ${s.iterate} is not a java.util.List`);
          const it = (l.iterator as () => unknown).call(l);
          if (s.as !== undefined) refs[s.as] = it;
          v = undefined;
          rec.ret = { iterate: true };
        } else if (s.writeTo !== undefined) {
          // As the oracle does: write then flush on a writer ref; recorded as ret null.
          const w = refs[s.writeTo];
          if (!(w instanceof JavaOutputStreamWriter)) throw new Error(`replay: writeTo step: ref ${s.writeTo} is not an OutputStreamWriter`);
          if (typeof s.value !== "string") throw new Error("replay: writeTo step: the value must be a string");
          w.write$S(s.value);
          w.flush();
          retDesc = "V";
          v = null;
        } else if (s.addTo !== undefined) {
          // As the oracle does: add(value) on a list ref (a list shim: one with add); recorded as its boolean.
          const l = refs[s.addTo] as { add?: unknown } | null | undefined;
          if (l === null || typeof l !== "object" || typeof l.add !== "function") throw new Error(`replay: addTo step: ref ${s.addTo} is not a java.util.List`);
          const isRef = s.value !== null && typeof s.value === "object" && "ref" in (s.value as object);
          if (typeof s.value !== "string" && !isRef) throw new Error("replay: addTo step: the value must be a string or a ref");
          v = (l.add as (x: unknown) => boolean).call(l, arg(s.value));
          retDesc = "Z";
        } else if (s.contextLoader !== undefined) {
          // As the oracle does: the context class loader from this step on; recorded as ret null.
          const want = s.contextLoader;
          if (want === "scenario") setContextClassLoader(JavaClassLoader.APP);
          else if (want === null) setContextClassLoader(null);
          else {
            const r = want !== null && typeof want === "object" && !Array.isArray(want) && Object.keys(want).join() === "ref" ? (want as { ref: unknown }).ref : undefined;
            const l = typeof r === "string" && Object.hasOwn(refs, r) ? refs[r] : undefined;
            if (l === undefined || l === null || doubleNameOf(l as object) !== "classLoader") throw new Error('replay: contextLoader step: give "scenario", null or a ref to a classLoader double');
            setContextClassLoader(l as JavaClassLoaderObject);
          }
          retDesc = "V";
          v = null;
        } else if (s.clock !== undefined) {
          // As the oracle does: the clock is pinned from this step on; recorded as ret null.
          setHostClock(pinnedClock(s.clock));
          retDesc = "V";
          v = null;
        } else if (s.closeWriter !== undefined) {
          const w = refs[s.closeWriter];
          if (!(w instanceof JavaOutputStreamWriter)) throw new Error(`replay: closeWriter step: ref ${s.closeWriter} is not an OutputStreamWriter`);
          w.close();
          retDesc = "V";
          v = null;
        } else if (s.text !== undefined) {
          // As the oracle does: the current text of a StringBuffer ref; any other ref is a harness error.
          const sb = refs[s.text];
          if (!(sb instanceof JavaStringBuffer)) throw new Error(`replay: text step: ref ${s.text} is not a StringBuffer`);
          v = sb.toString();
        } else if (s.same !== undefined) {
          // As the oracle does: Java's == on two refs that hold objects; anything else is a harness error.
          const [x, y] = [refs[s.same[0]], refs[s.same[1]]];
          if (x === undefined || y === undefined) throw new Error("replay: same step: unknown ref");
          if (x === null || y === null || typeof x !== "object" || typeof y !== "object") throw new Error("replay: same step: both refs must hold objects");
          v = x === y;
          retDesc = "Z";
        } else if (s.element !== undefined) {
          // As the oracle does: java.lang.reflect.Array.get on the ref; null is a NullPointerException.
          const arr = refs[s.element];
          if (arr === null) throwJava("NullPointerException");
          // A char[] (Uint16Array, src/java/chars.ts) element is a Character to the oracle, recorded as its
          // one-character string; a byte[] (Int8Array) element is a Byte, recorded as its number.
          const typed = arr instanceof Uint16Array || arr instanceof Int8Array;
          if (!Array.isArray(arr) && !typed) throw new Error(`replay: ref ${s.element} is not an array`);
          const list = arr as ArrayLike<unknown>;
          if (s.index! < 0 || s.index! >= list.length) throw new Error(`replay: element step: index ${s.index} outside an array of ${list.length}`);
          v = arr instanceof Uint16Array ? String.fromCharCode(arr[s.index!]) : list[s.index!];
        } else if (s.hashtable !== undefined) {
          // A java.util.Hashtable of default capacity, the pairs put in order; recorded by its size, as the
          // oracle does. The oracle refuses number and null values, so a scenario's values are strings or refs.
          const ht = new JavaHashtable<string | null, unknown>();
          for (const [k, x] of s.hashtable) ht.put(k, arg(x));
          if (s.as !== undefined) refs[s.as] = ht;
          return { ret: { hashtable: ht.size() } };
        } else if (s.get !== undefined || s.set !== undefined) {
          const name0 = (s.get ?? s.set)!;
          const holder = (refs[name0] ?? cls(name0)) as Record<string, unknown>;
          const javaClass = name0 in refs ? javaClassOf(holder)! : name0;
          // Java finds a field in the class or the nearest superclass declaring it.
          let owner: { id: string; key: string } | null = null;
          for (let name: string | null | undefined = javaClass; name && owner === null; ) {
            const unit = ledger.units.find((u) => u.id === `java:${name}`);
            const m = unit?.members.find((x) => x.kind === "field" && x.key.startsWith(s.field + ":"));
            if (unit && m) owner = { id: unit.id, key: m.key };
            name = unit?.superName;
          }
          // A JDK shim class has no ledger unit: a scenario reads only the fields its $jdkFields lists.
          const jdkField = (holder.constructor as unknown as { $jdkFields?: Record<string, string> } | undefined)?.$jdkFields?.[s.field!];
          if (owner === null && jdkField !== undefined && s.get !== undefined) {
            const value = holder[s.field!];
            if (s.as !== undefined) refs[s.as] = value;
            return { ret: record(value, jdkField) };
          }
          if (owner === null) throw new Error(`replay: no field ${s.field} on ${javaClass} or its superclasses`);
          if (s.set !== undefined) {
            // An assignment, as ADL code assigns public fields directly; recorded as ret null.
            // Converted by the field's type, as the oracle's put is (a char[] field takes a Uint16Array).
            holder[tsName(owner.id, owner.key)] = put(convertArg(s.value, owner.key.slice(owner.key.indexOf(":") + 1)));
            retDesc = "V";
            v = null;
          } else {
            retDesc = owner.key.slice(owner.key.indexOf(":") + 1);
            v = holder[tsName(owner.id, owner.key)];
          }
        } else if (s.call !== undefined) {
          const target = refs[s.call] as Record<string, unknown>;
          // As the oracle does (call-oracle.js step()): a call on null is a NullPointerException without a message.
          if (target === null) throwJava("NullPointerException");
          // A JDK exception a step kept (a JavaException of no translated class) answers by its Java class name (#128).
          const javaClass = javaClassOf(target) ?? (target instanceof JavaException ? target.className() : undefined);
          if (javaClass === undefined) throw new Error(`replay: ref ${s.call} is not a translated object`);
          retDesc = retDescriptor(s.desc!);
          v = method(javaClass, `${s.method}${s.desc}`, target)(...args);
        } else {
          retDesc = retDescriptor(s.desc!);
          v = method(s.static!, `${s.method}${s.desc}`, cls(s.static!))(...args);
        }
        if (s.outputStreamWriter === undefined && s.iterate === undefined && s.logRecord === undefined && s.attributes === undefined && s.window === undefined && s.log === undefined && s.handlers === undefined) {
          if (s.as !== undefined) refs[s.as] = v;
          rec.ret = s.canon === "bytes" || s.canon === "chars" || s.canon === "entries" ? null : record(v, retDesc);
        }
        // As the oracle does (call-oracle.js header): order-free comparison of an unseeded shuffle.
        if (s.canon === "commaParts" && typeof rec.ret === "string") rec.ret = { parts: rec.ret.split(",").sort() };
        // As the oracle does (call-oracle.js header): a byte[] whole, as hex.
        if (s.canon === "bytes") rec.ret = bytesHex(v);
        if (s.canon === "chars") rec.ret = charsHex(v);
        if (s.canon === "entries") rec.ret = hashtableEntries(v);
        if (s.thrownAs !== undefined) unset.add(s.thrownAs);
      } catch (e) {
        const j = asJava(e);
        if (e instanceof ReplayExit) rec.thr = "portoracle.Exit";
        else if (j === null) throw e;
        else rec.thr = thrownText(j);
        if (s.as !== undefined) unset.add(s.as);
        // As the oracle does (call-oracle.js header): the throwable kept for later steps.
        if (s.thrownAs !== undefined && j !== null) refs[s.thrownAs] = j;
      }
      fs?.lockReads(null);
      settle();
      // The threads in name order, as the oracle records them (call-oracle.js byThreadName).
      if (Object.keys(jul).length > 0) rec.jul = Object.fromEntries(Object.keys(jul).sort().map((t) => [t, jul[t]]));
      if (out !== "") rec.out = out;
      if (err !== "") rec.err = err;
      if (asked.length > 0) rec.web = asked.splice(0).filter((a, i, all) => a !== all[i - 1]);
      if (fs !== null) {
        const files = fileDeltas(fs, seen);
        if (Object.keys(files).length > 0) rec.files = files;
        const dirs = dirDeltas(fs, seenDirs);
        if (dirs.length > 0) rec.dirs = dirs;
        return unFiles(rec) as StepRecord;
      }
      return rec;
    });
    // As the oracle at a scenario's end: an answer queued that no dialog took is a harness error.
    const left = saveAnswers.length + confirmAnswers.length;
    if (left > 0) throw new Error(`replay: ${scenario.name}: ${left} save or confirm answer(s) queued that no dialog took`);
    return records;
  } finally {
    // As the oracle after a readsLogConfig scenario: the property set again, then LogManager.reset().
    if (scenario.readsLogConfig === true) {
      setSystemProperty("java.util.logging.config.class", "java.lang.Object");
      Logger.reset();
    }
    setSystemOut(() => {});
    setSystemErr(() => {});
    Logger.recordSink = prevSink;
    setHostSchedule(null);
    setHostSleep(null);
    setHostFileSystem(null);
    setHostClock(null);
    setHostNetwork(null);
    setContextClassLoader(JavaClassLoader.APP);
    setHostWindows(null);
    setJavaProfile("6");
  }
}

/**
 * The network of a scenario's "web", as the oracle's proxy and Java's HttpURLConnection together make it: each request is
 * kept in asked, a redirect is followed to another http: address (Java follows none to another protocol), and an address
 * the table does not give is a harness error.
 */
function scenarioNetwork(name: string, web: NonNullable<Scenario["web"]>, asked: string[]): HostNetwork {
  return {
    responseCode(address) {
      for (let url = address; ; ) {
        const tunnel = /^https:\/\/([^/]*?)(:\d+)?\//.exec(url);
        const key = tunnel === null ? url : `CONNECT ${tunnel[1]}${tunnel[2] ?? ":443"}`;
        asked.push(tunnel === null ? `GET ${url}` : key);
        const answer = Object.hasOwn(web, key) ? web[key] : undefined;
        if (answer === undefined) throw new Error(`replay: ${name}: web does not give ${key}`);
        if (answer === "closed") throwJava("IOException", "Unexpected end of file from server");
        if (answer === "refused") throwJava("IOException", 'Unable to tunnel through proxy. Proxy returns "HTTP/1.1 403 Answer"');
        if (typeof answer === "number") return answer;
        if (!answer[1].startsWith("http:")) return answer[0];
        url = answer[1];
      }
    },
  };
}

/** Paths relative to ${FILES} ("\\" between names) in Files.walk's order on NTFS: depth first, names upcased. */
function walkOrder(rels: string[]): string[] {
  const key = (r: string): string[] => r.toUpperCase().split("\\");
  return rels.sort((a, b) => {
    const x = key(a);
    const y = key(b);
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return x.length - y.length;
  });
}

/** The oracle's harness dirDeltas(): the folders under ${FILES} not seen before, relative with "/". */
function dirDeltas(fs: MemoryFileSystem, seen: Set<string>): string[] {
  const prefix = FILES_AT + "\\";
  const out: string[] = [];
  for (const r of walkOrder(fs.dirs.filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length)))) {
    const rel = r.replace(/\\/g, "/");
    if (!seen.has(rel)) {
      seen.add(rel);
      out.push(rel);
    }
  }
  return out;
}

/** The oracle's seedFiles() (call-oracle.js header), through the memory file system, with the same checks. */
export function seedFiles(fs: MemoryFileSystem, seed: Record<string, string | { hex: string } | null>, name: string, seen: Map<string, string>): void {
  for (const [rel, v] of Object.entries(seed)) {
    const folder = rel.endsWith("/");
    if (folder !== (v === null)) throw new Error(`replay: ${name}: seed ${rel}: a folder ends in / with null, a file is text or hex`);
    const hex = v !== null && typeof v === "object";
    if (hex && (Object.keys(v).join() !== "hex" || typeof v.hex !== "string" || !/^([0-9a-f]{2})*$/.test(v.hex))) throw new Error(`replay: ${name}: seed ${rel}: hex is lowercase, two digits a byte`);
    if (!folder && !hex && (typeof v !== "string" || /[^\x20-\x7e\r\n]/.test(v))) throw new Error(`replay: ${name}: seed ${rel}: a file's text must be printable ASCII or line breaks`);
    if (/(^|\/)\.\.?(\/|$)|\\|^\//.test(rel)) throw new Error(`replay: ${name}: seed ${rel}: a relative path with / between plain names`);
    const names = rel.replace(/\/$/, "").split("/");
    const dirs = folder ? names : names.slice(0, -1);
    for (let i = 1; i <= dirs.length; i++) fs.createDirectory([FILES_AT, ...dirs.slice(0, i)].join("\\"));
    if (!folder) {
      const opened = fs.openForWrite([FILES_AT, ...names].join("\\"));
      if (!("handle" in opened)) throw new Error(`replay: ${name}: seed ${rel}: ${opened.reason}`);
      fs.write(opened.handle, hex ? Uint8Array.from(v.hex.match(/../g) ?? [], (h) => parseInt(h, 16)) : Uint8Array.from(v as string, (c) => c.charCodeAt(0)));
      // A file of bytes is not decoded (fileDeltas): it is kept as its hex, for as long as no step changes it.
      if (hex) seen.set(rel, HEX_SEED + v.hex);
      fs.close(opened.handle);
    }
  }
}

/** A host clock that always answers ms (decimal text, as the oracle's System property holds it). */
function pinnedClock(ms: string): () => bigint {
  if (!/^-?\d+$/.test(ms)) throw new Error("replay: the clock must be decimal milliseconds as text");
  const t = BigInt(ms);
  return () => t;
}

/** The name scenarios and goldens give a "files": true scenario's folder (call-oracle.js header). */
const FILES = "${FILES}";

/**
 * That folder in the memory file system: an absolute path, as the oracle's own folder is (a temporary folder
 * on the recording machine), so File sees an absolute path where the oracle's JVM did (getAbsolutePath of it
 * is itself). Substituted for "${FILES}" where the oracle substitutes (withFiles) and written back where the
 * oracle writes its folder back (unFiles), in both spellings.
 */
export const FILES_AT = "C:\\ReplayFiles";

/** The memory file system's working folder (test/lib/memory-fs.ts), the replay's user.dir in a files scenario. */
const CWD = "${CWD}";

/** The current scenario's folder in the memory file system, or null when it has none. */
let filesAt: string | null = null;

/** As the oracle's withFiles: s with "${FILES}" replaced by the scenario's folder. */
function withFiles(s: string): string {
  if (!s.includes(FILES)) return s;
  if (filesAt === null) throw new Error("replay: ${FILES} in a scenario without files: true");
  return s.split(FILES).join(filesAt);
}

/** As the oracle's unFiles: a record with the scenario's folder written back as "${FILES}", also with "/". */
function unFiles(v: unknown): unknown {
  if (typeof v === "string") return v.split(FILES_AT).join(FILES).split(FILES_AT.replace(/\\/g, "/")).join(FILES);
  if (Array.isArray(v)) return v.map(unFiles);
  if (v !== null && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [unFiles(k), unFiles(x)]));
  return v;
}

/**
 * The oracle's harness fileDeltas() over the in-memory files: for each file under ${FILES} whose text changed
 * since the last step, the text it gained (or "<rewritten>" and the whole text when it no longer starts with
 * the old one); images, stylesheets and scripts as "<copied N bytes>" once; lock files (".lck") never. Paths are relative, with "/",
 * in the order Files.walk lists them on NTFS (each folder's entries by name, case ignored, depth first).
 */
/** The mark seedFiles() leaves in fileDeltas()'s seen map for a file seeded as bytes, before their hex. */
const HEX_SEED = "\u0000hex:";

export function fileDeltas(fs: MemoryFileSystem, seen: Map<string, string>): Record<string, string> {
  const prefix = FILES_AT + "\\";
  const rels = walkOrder([...fs.files.keys()].filter((p) => p.startsWith(prefix)).map((p) => p.slice(prefix.length)));
  const out: Record<string, string> = {};
  for (const r of rels) {
    const rel = r.replace(/\\/g, "/");
    const bytes = fs.files.get(prefix + r)!;
    // As the harness: a FileHandler's lock file is skipped (locked while open on Windows, always empty).
    if (/\.lck$/i.test(rel)) continue;
    if (/\.(gif|jpg|png|xsl|css|js)$/i.test(rel)) {
      if (!seen.has(rel)) {
        seen.set(rel, "copied");
        out[rel] = `<copied ${bytes.length} bytes>`;
      }
      continue;
    }
    const prev = seen.get(rel) ?? "";
    // A file seeded as bytes may hold what decodeFile refuses. The harness decodes it the same at every capture,
    // so while its bytes are the seed's it gains nothing; a step that changed them is not modeled.
    if (prev.startsWith(HEX_SEED)) {
      if (Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("") === prev.substring(HEX_SEED.length)) continue;
      throw new Error(`replay: ${rel}, seeded as bytes, was changed by a step; comparing its text is not modeled`);
    }
    const text = decodeFile(bytes);
    if (text !== prev) {
      out[rel] = text.startsWith(prev) ? text.substring(prev.length) : "<rewritten>" + text;
      seen.set(rel, text);
    }
  }
  return out;
}

/**
 * The harness's decode(): UTF-16 when the bytes start with a byte order mark (Java's UTF_16 decoder: the
 * mark gives the order and is dropped, an unpaired surrogate or a last odd byte becomes U+FFFD), else UTF-8.
 * Well-formed UTF-8 decodes to the same text in Java and here (a leading U+FEFF is kept, as Java keeps it);
 * malformed UTF-8 is refused, since where each decoder puts U+FFFD is not modeled. A FileHandler's file is
 * UTF-8 (src/java/logging.ts), well-formed: a lone surrogate is written as "?".
 */
function decodeFile(b: Uint8Array): string {
  const be = b.length >= 2 && b[0] === 0xfe && b[1] === 0xff;
  const le = b.length >= 2 && b[0] === 0xff && b[1] === 0xfe;
  if (!be && !le) {
    try {
      return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(b);
    } catch {
      throw new Error("replay: a file without a byte order mark holds malformed UTF-8; decoding it is not modeled");
    }
  }
  const units: number[] = [];
  for (let i = 2; i + 1 < b.length; i += 2) units.push(be ? (b[i] << 8) | b[i + 1] : (b[i + 1] << 8) | b[i]);
  let text = "";
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u >= 0xd800 && u <= 0xdbff && i + 1 < units.length && units[i + 1] >= 0xdc00 && units[i + 1] <= 0xdfff) {
      text += String.fromCharCode(u, units[i + 1]);
      i++;
    } else if (u >= 0xd800 && u <= 0xdfff) {
      text += "\ufffd";
    } else {
      text += String.fromCharCode(u);
    }
  }
  if ((b.length - 2) % 2 === 1) text += "\ufffd";
  return text;
}

export function loadJson<T>(url: URL): T {
  return JSON.parse(readFileSync(url, "utf8")) as T;
}

/** Compares a replayed scenario with its golden records; returns readable mismatches. */
export function diff(scenario: Scenario, want: StepRecord[], got: StepRecord[], limit = 10): string[] {
  const out: string[] = [];
  if (want.length !== got.length) out.push(`step count ${got.length}, golden ${want.length}`);
  for (let i = 0; i < Math.min(want.length, got.length) && out.length < limit; i++) {
    const w = JSON.stringify(want[i]);
    const g = JSON.stringify(got[i]);
    if (w !== g) out.push(`#${i} ${JSON.stringify(scenario.steps[i]).slice(0, 200)}\n   want ${w.slice(0, 400)}\n   got  ${g.slice(0, 400)}`);
  }
  return out;
}
