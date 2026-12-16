/**
 * Call scenarios for org.adl.util.Messages and org.adl.logging.LoggingMessages (oracle/call-oracle.js).
 *
 *   node --experimental-strip-types oracle/scenarios/messages.ts > oracle/scenarios/messages.json
 *   npm run oracle -- call oracle/scenarios/messages.json oracle/golden/messages.json
 *
 * Every key of each bundle through getString(key); every key whose text holds p1/p2/p3 through every
 * other overload with arguments chosen for the replacement-string edges ($, backslash, a placeholder
 * inside the argument, null, the 1000-character cut-off); missing and null keys; the private helpers.
 */
import { parseProperties } from "../../src/java/properties.ts";
import { carriedLatin1 } from "../../src/resources/carried.ts";
import messagesRes from "../../src/resources/org/adl/util/messages.properties.ts";
import loggingRes from "../../src/resources/org/adl/logging/loggingMessages.properties.ts";

/** A log step: a record through a named logger (oracle/call-oracle.js header). */
export interface LogStep {
  logger: string;
  level: "SEVERE" | "WARNING" | "INFO" | "CONFIG" | "FINE" | "FINER" | "FINEST";
  message: string | null;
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
  /** close() on the OutputStreamWriter the ref holds. */
  closeWriter?: string;
  /** write(value) then flush() on the OutputStreamWriter the ref holds. */
  writeTo?: string;
  /** add(value) on the java.util.List the ref holds: a string or a ref (oracle/call-oracle.js header). */
  addTo?: string;
  /** iterator() of the java.util.List the ref holds, kept undrained for a later step (oracle/call-oracle.js header). */
  iterate?: string;
  /** A new SAX Attributes holding the [qName, value] pairs (oracle/call-oracle.js header). */
  attributes?: [string | null, string | null][];
  /** The applet ref (or null) whose window JSObject.getWindow gives as the page ref (oracle/call-oracle.js header). */
  window?: string | null;
  page?: string;
  /** A new java.util.logging.LogRecord, the setters called for the keys given (oracle/call-oracle.js header). */
  logRecord?: { level: string; message: string | null; loggerName?: string | null; sourceClassName?: string | null; sourceMethodName?: string | null };
  /** logp(level, "C", "m", message) on the named logger, through its handlers (oracle/call-oracle.js header). */
  log?: LogStep;
  /** The named logger's handlers, the harness's capture left out: [class, formatter class, level] (oracle/call-oracle.js header). */
  handlers?: string;
  /** The current text of the StringBuffer the ref holds. */
  text?: string;
  /** Whether the two refs hold the same object (Java's ==). */
  same?: [string, string];
  /** Pins the clock from this step on, decimal milliseconds (oracle/call-oracle.js header). */
  clock?: string;
  element?: string;
  index?: number;
  /** The whole DOM tree under the ref, as JSON text (oracle/call-oracle.js header; test/lib/dom-tree.ts). */
  tree?: string;
  /** A test double by name (oracle/call-oracle.js header, DOUBLES; test/lib/doubles.ts). */
  double?: string;
  /** The jsobject double's answers: [method, args, value], args and value strings or null. */
  answers?: [string, (string | null)[], string | null][];
  /** The jsobject double's answer for a call its answers do not list. */
  otherwise?: string | null;
  /** The xmlComponentManager double's answers: a boolean, and a ref or null; one left out throws (oracle/call-oracle.js header). */
  feature?: boolean;
  property?: { ref: string } | null;
  /** The xmlComponentManager double's answers by name; "xce" throws XMLConfigurationException (oracle/call-oracle.js header). */
  features?: Record<string, boolean | "xce">;
  properties?: Record<string, { ref: string } | null | "xce">;
  /** The xmlEntityResolver double's answer: a ref, read at the call, or null (oracle/call-oracle.js header). */
  resolves?: { ref: string } | null;
  /** The xmlEntityResolver double's answers by literal system id, each a ref or null (oracle/call-oracle.js header). */
  byId?: Record<string, { ref: string } | null>;
  /** The saxErrorHandler double's exceptions to throw, by method; the saxEntityResolver double's, a ref (oracle/call-oracle.js header). */
  throws?: Record<string, { ref: string }> | { ref: string };
  /** The saxHandler double's kind: content, document, dtd, lexical or decl (oracle/call-oracle.js header). */
  kind?: "content" | "document" | "dtd" | "lexical" | "decl";
  /** The psvi double's kind and its two answers (oracle/call-oracle.js header). */
  item?: "element" | "attribute";
  attempted?: number;
  normalized?: string | null;
  /** The psvi double's other getters' answers, a value or a ref (oracle/call-oracle.js header). */
  returns?: Record<string, string | number | boolean | null | { ref: string }>;
  /** The xsItem double's interface and its answers (oracle/call-oracle.js header). */
  is?: string;
  id?: boolean;
  of?: { ref: string } | null;
  /** The domBuilderFilter double's answers (oracle/call-oracle.js header). */
  show?: number;
  starts?: Record<string, number>;
  accepts?: Record<string, number>;
  /** The saxEntityResolver double's answer: an InputSource ref, read at the call, or null (oracle/call-oracle.js header). */
  source?: { ref: string } | null;
  /** The classLoader double's resources by name, a ref or null (oracle/call-oracle.js header). */
  resources?: Record<string, { ref: string } | null>;
  /** The classLoader double's exceptions by class name (oracle/call-oracle.js header). */
  loadThrows?: Record<string, { ref: string }>;
  /** Sets the thread's context class loader from this step on (oracle/call-oracle.js header). */
  contextLoader?: "scenario" | null | { ref: string };
  /** The xmlDTDScanner double's answers, true, false or "eof" each (oracle/call-oracle.js header). */
  internal?: (boolean | "eof")[];
  external?: (boolean | "eof")[];
  /** The xmlGrammarPool double's answers (oracle/call-oracle.js header). */
  initial?: ({ ref: string } | null)[] | null;
  retrieves?: { ref: string } | null;
  /** The inputStream double's bytes, as hex, and the most each bulk read gives (oracle/call-oracle.js header). */
  bytes?: string;
  reads?: number[];
  avails?: (number | "ioe" | "rte")[];
  /** The inputStream double's close: "ioe" throws IOException "close" (oracle/call-oracle.js header). */
  closes?: "ioe";
  /** The domListenerEntry and userDataRecord doubles' settings (oracle/call-oracle.js header). */
  document?: { ref: string };
  type?: string;
  capture?: boolean;
  does?: "stop" | "prevent";
  clears?: { ref: string };
  data?: string;
  handles?: boolean;
  /** The calls and member reads a jsobject double logged since the last calls step, as JSON text. */
  calls?: string;
  /** The message dialogs and exits ADL's code made since the last dialogCalls step, as JSON text. */
  dialogCalls?: true;
  /** The answer to the next save dialog: [0, "${FILES}\\folder", "name"], [1] or [-1] (oracle/call-oracle.js header). */
  saveAnswer?: [0, string, string] | [1] | [-1];
  /** The answer to the next confirm dialog: YES_OPTION 0, NO_OPTION 1 or CLOSED_OPTION -1 (oracle/call-oracle.js header). */
  confirmAnswer?: 0 | 1 | -1;
  field?: string;
  canon?: "commaParts" | "bytes" | "chars" | "entries";
  method?: string;
  desc?: string;
  args?: unknown[];
  as?: string;
  /** The ref a thrown exception is kept under; a step that returns leaves it unset (oracle/call-oracle.js header). */
  thrownAs?: string;
  locked?: string;
}
/** A web address's answer in a scenario's "web": a status code, a redirect, or none (oracle/call-oracle.js header). */
export type WebAnswer = number | [number, string] | "closed" | "refused";
export interface Scenario {
  name: string;
  steps: Step[];
  /** Default zone (oracle/call-oracle.js header); a JDK zone id. */
  zone?: string;
  /** user.timezone when it is not the zone's id: only "", as Java 8 starts (oracle/call-oracle.js header). */
  userTimezone?: "";
  /** os.name for the scenario (oracle/call-oracle.js header). */
  osName?: string | null;
  /** java.version and sun.os.patch.level for the scenario, null for unset (oracle/call-oracle.js header). */
  props?: Record<string, string | null>;
  /** Environment variables of the scenario's JVM, null for absent (oracle/run-oracle.ts). */
  env?: Record<string, string | null>;
  /** A folder of its own, "${FILES}" in arguments, and each step's file deltas (oracle/call-oracle.js header). */
  files?: true;
  /** "lms": the LMS test applet's jars (oracle/call-oracle.js header); the replay ignores it. */
  archive?: "lms";
  /** Captured with the wait for ADL's writer threads (oracle/call-oracle.js header). */
  threads?: true;
  /** The pinned clock, decimal milliseconds (oracle/call-oracle.js header). */
  clock?: string;
  /** Folders ("a/" null) and ASCII files made in the scenario's folder before any step (oracle/call-oracle.js header). */
  seed?: Record<string, string | { hex: string } | null>;
  /** LogManager.readConfiguration reads the configured file; no log steps (oracle/call-oracle.js header). */
  readsLogConfig?: true;
  /** System.err to a buffer of its own, recorded per step as "err" (oracle/call-oracle.js header). */
  err?: true;
  /** A Xerces object is recorded with the first ref that names it (oracle/call-oracle.js header). */
  nodes?: true;
  /** user.dir for the scenario, "${FILES}" standing for its folder (oracle/call-oracle.js header). */
  userDir?: string;
  /** What each web address answers (oracle/call-oracle.js header). */
  web?: Record<string, WebAnswer>;
  /** java.home for the scenario, "${FILES}" standing for its folder (oracle/call-oracle.js header). */
  javaHome?: string;
}

const S = "Ljava/lang/String;";
const D = {
  S: `(${S})${S}`,
  SS: `(${S}${S})${S}`,
  SSS: `(${S}${S}${S})${S}`,
  SSSS: `(${S}${S}${S}${S})${S}`,
  SSI: `(${S}${S}I)${S}`,
};

const ARGS: (string | null)[] = ["x", "", "$1", "$", "\\", "a\\b$c", "p1", "p2p3", "${x}", "$9", null, "a".repeat(999), "a".repeat(1000)];
const INTS = [0, -1, 7, 2147483647, -2147483648];

function bundle(cls: string, text: string, extra: Step[]): Scenario {
  const props = parseProperties(text);
  const steps: Step[] = [];
  const st = (method: string, desc: string, args: unknown[]): Step => ({ static: cls, method, desc, args });
  for (const key of props.keys()) steps.push(st("getString", D.S, [key]));
  for (const [key, value] of props) {
    if (!/p[123]/.test(value)) continue;
    for (const a of ARGS) steps.push(st("getString", D.SS, [key, a]));
    for (const a of ARGS) steps.push(st("getString", D.SSS, [key, a, "y$2"]), st("getString", D.SSS, [key, "z", a]));
    for (const a of ARGS) {
      steps.push(st("getString", D.SSSS, [key, a, "\\", "q"]), st("getString", D.SSSS, [key, "w", a, "q"]), st("getString", D.SSSS, [key, "w", "v", a]));
    }
    for (const n of INTS) steps.push(st("getString", D.SSI, [key, "k$", n]));
    steps.push(st("getString", D.SSI, [key, null, 3]));
  }
  // A key the bundle lacks, through every overload.
  steps.push(
    st("getString", D.S, ["no.such.key"]),
    st("getString", D.SS, ["no.such.key", "a"]),
    st("getString", D.SSS, ["no.such.key", "a", "b"]),
    st("getString", D.SSSS, ["no.such.key", "a", "b", "c"]),
    st("getString", D.SSI, ["no.such.key", "a", 1]),
  );
  // A null key through every overload: the bundle throws NullPointerException, which no catch handles.
  steps.push(
    st("getString", D.S, [null]),
    st("getString", D.SS, [null, "a"]),
    st("getString", D.SSS, [null, "a", "b"]),
    st("getString", D.SSSS, [null, "a", "b", "c"]),
    st("getString", D.SSI, [null, "a", 1]),
  );
  // The private constructor (reached through reflection on the Java side) and the class's other members.
  steps.push({ new: cls, desc: "()V", args: [], as: "instance" });
  steps.push(...extra);
  return { name: cls, steps };
}

// replace(s, "", x) is left out on purpose: indexOf("", n) finds n forever, so the original never returns.
const REPLACE_CASES = [["abcabc", "b", "XbX"], ["aaa", "a", ""], ["\\\\", "\\", "\\\\"], ["a$b$", "$", "\\$"]];
const replaceDesc = `(${S}${S}${S})${S}`;
const scenarios: Scenario[] = [
  bundle("org.adl.util.Messages", carriedLatin1(messagesRes), [
    { static: "org.adl.util.Messages", method: "unNull", desc: D.S, args: [null] },
    { static: "org.adl.util.Messages", method: "unNull", desc: D.S, args: ["a"] },
    ...["", "plain", "\\", "$", "a\\$b\\", "$$\\\\", null].map((a) => ({ static: "org.adl.util.Messages", method: "mkRegxReady", desc: D.S, args: [a] })),
    ...REPLACE_CASES.map((a) => ({ static: "org.adl.util.Messages", method: "replace", desc: replaceDesc, args: a })),
  ]),
  bundle("org.adl.logging.LoggingMessages", carriedLatin1(loggingRes), [
    ...["", "plain", "\\", "$", "a\\$b\\", "$$\\\\", null].map((a) => ({ static: "org.adl.logging.LoggingMessages", method: "mkRegxReady", desc: D.S, args: [a] })),
    ...REPLACE_CASES.map((a) => ({ static: "org.adl.logging.LoggingMessages", method: "replace", desc: replaceDesc, args: a })),
    { static: "org.adl.logging.LoggingMessages", method: "printKeys", desc: "()V", args: [] },
    { static: "org.adl.logging.LoggingMessages", method: "getKeys", desc: "()Ljava/util/Enumeration;", args: [] },
  ]),
];

process.stdout.write(JSON.stringify(scenarios) + "\n");
