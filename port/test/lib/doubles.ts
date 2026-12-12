/**
 * Test doubles a call scenario can hand the original and the translation alike (oracle/call-oracle.js
 * header, the double step; translation-conventions.md section 6, "Test doubles").
 *
 * The oracle makes each double with Nashorn's Java.extend over the Joda class (call-oracle.js DOUBLES),
 * implementing only the methods it lists. Java.extend's adapter throws UnsupportedOperationException from
 * every abstract method the script leaves out, and a script function overrides every overload of its name.
 * The doubles below do the same for every method the translated class declares: a listed name returns the
 * listed value from each of its overloads, and anything else throws UnsupportedOperationException, so
 * whatever the translated code calls on a double behaves as the adapter would.
 */
import { deref, JavaException, throwJava } from "../../src/java/runtime.ts";
import { System } from "../../src/java/system.ts";
import type { JavaAvailableInputStream } from "../../src/java/InputStreamReader.ts";
import { XNIException } from "../../src/org/apache/xerces/xni/XNIException.ts";
import type { XMLComponentManager } from "../../src/org/apache/xerces/xni/parser/XMLComponentManager.ts";
import { XMLConfigurationException } from "../../src/org/apache/xerces/xni/parser/XMLConfigurationException.ts";
import type { XMLEntityResolver } from "../../src/org/apache/xerces/xni/parser/XMLEntityResolver.ts";
import type { XMLInputSource } from "../../src/org/apache/xerces/xni/parser/XMLInputSource.ts";
import type { XMLResourceIdentifier } from "../../src/org/apache/xerces/xni/XMLResourceIdentifier.ts";
import type { XMLEntityHandler } from "../../src/org/apache/xerces/impl/XMLEntityHandler.ts";
import type { EntityState } from "../../src/org/apache/xerces/impl/validation/EntityState.ts";
import type { XMLErrorHandler } from "../../src/org/apache/xerces/xni/parser/XMLErrorHandler.ts";
import type { XMLParseException } from "../../src/org/apache/xerces/xni/parser/XMLParseException.ts";
import type { LmsLoggerInterface } from "../../src/org/adl/logging/LmsLoggerInterface.ts";
import type { LogMessage } from "../../src/org/adl/util/LogMessage.ts";
import { DateTimeField } from "../../src/org/joda/time/DateTimeField.ts";
import type { DateTimeFieldType } from "../../src/org/joda/time/DateTimeFieldType.ts";
import { DurationField } from "../../src/org/joda/time/DurationField.ts";
import type { DurationFieldType } from "../../src/org/joda/time/DurationFieldType.ts";
import type { W3CNode } from "../../src/java/dom.ts";
import { JSObject } from "../../src/java/JSObject.ts";
import { PackageChecker } from "../../src/org/adl/validator/packagechecker/PackageChecker.ts";
import type { Result } from "../../src/org/adl/validator/util/Result.ts";
import type { XMLLocator } from "../../src/org/apache/xerces/xni/XMLLocator.ts";

function adapterUnsupported(): never {
  throw new JavaException("UnsupportedOperationException");
}

/** impreciseDurationField: { isPrecise: false }. */
class ImpreciseDurationFieldDouble extends DurationField {
  static override readonly $javaName: string = "org.joda.time.DurationField";
  override isPrecise(): boolean {
    return false;
  }
  override getType(): DurationFieldType | null {
    return adapterUnsupported();
  }
  override isSupported(): boolean {
    return adapterUnsupported();
  }
  override getUnitMillis(): bigint {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override add$JJ(_instant: bigint, _value: bigint): bigint {
    return adapterUnsupported();
  }
  override compareTo(_durationField: unknown): number {
    return adapterUnsupported();
  }
}

/** unitlessDateTimeField: { isSupported: true, getDurationField: null, getMinimumValue: 0, getMaximumValue: 99 }. */
class UnitlessDateTimeFieldDouble extends DateTimeField {
  static override readonly $javaName: string = "org.joda.time.DateTimeField";
  override isSupported(): boolean {
    return true;
  }
  override getDurationField(): DurationField | null {
    return null;
  }
  override getMinimumValue$(): number {
    return 0;
  }
  override getMaximumValue$(): number {
    return 99;
  }
  override getMaximumValue$J(_instant: bigint): number {
    return 99;
  }
  override getType(): DateTimeFieldType | null {
    return adapterUnsupported();
  }
  override get(_instant: bigint): number {
    return adapterUnsupported();
  }
  override add$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JI(_instant: bigint, _value: number): bigint {
    return adapterUnsupported();
  }
  override set$JSO(_instant: bigint, _text: string | null, _locale: unknown): bigint {
    return adapterUnsupported();
  }
  override getRangeDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override isLeap(_instant: bigint): boolean {
    return adapterUnsupported();
  }
  override getLeapDurationField(): DurationField | null {
    return adapterUnsupported();
  }
  override roundFloor(_instant: bigint): bigint {
    return adapterUnsupported();
  }
  override remainder(_instant: bigint): bigint {
    return adapterUnsupported();
  }
}

/** w3cNode: an org.w3c.dom.Node that implements nothing (MetadataData only stores it). */
class W3CNodeDouble implements W3CNode {
  readonly $w3cNode = true as const;
}

/** xmlLocator: a Xerces XMLLocator with a distinct value for each getter, as the oracle's (call-oracle.js DOUBLES). */
class XMLLocatorDouble implements XMLLocator {
  getPublicId(): string | null {
    return "-//ADL//PUBLIC";
  }
  getLiteralSystemId(): string | null {
    return "imsmanifest.xml";
  }
  getExpandedSystemId(): string | null {
    return "file:///C:/pkg/imsmanifest.xml";
  }
  getBaseSystemId(): string | null {
    return "file:///C:/pkg/";
  }
  getLineNumber(): number {
    return 7;
  }
  getColumnNumber(): number {
    return 13;
  }
}

/** xmlLocatorBare: an XMLLocator whose expanded id has no "/", its public and base ids null (call-oracle.js DOUBLES). */
class XMLLocatorBareDouble implements XMLLocator {
  getPublicId(): string | null {
    return null;
  }
  getLiteralSystemId(): string | null {
    return "bare.xml";
  }
  getExpandedSystemId(): string | null {
    return "bare.xml";
  }
  getBaseSystemId(): string | null {
    return null;
  }
  getLineNumber(): number {
    return 1;
  }
  getColumnNumber(): number {
    return 0;
  }
}

/** xmlErrorHandler: an XMLErrorHandler that prints each report to System.err and returns, as the oracle's (call-oracle.js DOUBLES). */
class XMLErrorHandlerDouble implements XMLErrorHandler {
  readonly $xmlErrorHandler = true as const;
  warning(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`warning ${domain} ${key} ${deref(e).toString()}`);
  }
  error(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`error ${domain} ${key} ${deref(e).toString()}`);
  }
  fatalError(domain: string | null, key: string | null, e: XMLParseException | null): void {
    System.err.println(`fatalError ${domain} ${key} ${deref(e).toString()}`);
  }
}

/**
 * xmlComponentManager: an XMLComponentManager with the step's answers, as the oracle's (call-oracle.js
 * componentManagerDouble): a name features or properties lists gets its own answer, "xce" throwing
 * XMLConfigurationException(NOT_RECOGNIZED, name); any other name gets feature or property, and one left out
 * throws an XNIException.
 */
class XMLComponentManagerDouble implements XMLComponentManager {
  private readonly feature: boolean | undefined;
  private readonly property: (() => unknown) | undefined;
  private readonly features: ReadonlyMap<string, boolean | "xce">;
  private readonly properties: ReadonlyMap<string, (() => unknown) | "xce">;
  constructor(feature: boolean | undefined, property: (() => unknown) | undefined, features: ReadonlyMap<string, boolean | "xce">, properties: ReadonlyMap<string, (() => unknown) | "xce">) {
    this.feature = feature;
    this.property = property;
    this.features = features;
    this.properties = properties;
  }
  getFeature(name: string | null): boolean {
    System.err.println("getFeature " + name);
    const own = name === null ? undefined : this.features.get(name);
    if (own === "xce") throw XMLConfigurationException.new$HS(0, name);
    if (own !== undefined) return own;
    if (this.feature === undefined) throw XNIException.new$S("unknown " + name);
    return this.feature;
  }
  getProperty(name: string | null): unknown {
    System.err.println("getProperty " + name);
    const own = name === null ? undefined : this.properties.get(name);
    if (own === "xce") throw XMLConfigurationException.new$HS(0, name);
    if (own !== undefined) return own();
    if (this.property === undefined) throw XNIException.new$S("unknown " + name);
    return this.property();
  }
}

/** packageChecker: a PackageChecker whose check() returns null (PackageChecker declares no other method). */
class PackageCheckerDouble extends PackageChecker {
  override check(): Result | null {
    return null;
  }
}

/**
 * lmsLogger: an org.adl.logging.LmsLoggerInterface whose addMessage prints the log name, the message's
 * type and its text to System.out, as the oracle's does (call-oracle.js DOUBLES), so the step's captured
 * output compares every message. viewCurrentLog and retry throw UnsupportedOperationException.
 */
class LmsLoggerDouble implements LmsLoggerInterface {
  addMessage$SO(log: string | null, message: LogMessage | null): void {
    System.out.println("addMessage " + log + " " + deref(message).getMessageType() + " " + deref(message).getMessageText());
  }
  viewCurrentLog(): string | null {
    return adapterUnsupported();
  }
  retry(): boolean {
    return adapterUnsupported();
  }
}

type Text = string | null;
const isText = (v: unknown): v is Text => v === null || typeof v === "string";

/**
 * jsobject: a netscape.javascript.JSObject that answers from the step's table, as the oracle's does
 * (call-oracle.js jsObjectDouble): call(method, args) copies args, logs ["call", method, args] and takes the
 * answer listed for the method and those args, or the step's otherwise; getMember(name) logs ["get", name]
 * and returns the last answer; eval(s) logs ["eval", s] and answers null. Every other method throws
 * UnsupportedOperationException, as the adapter's.
 */
class JSObjectDouble extends JSObject {
  readonly log: unknown[] = [];
  private last: Text;
  private readonly answers: ReadonlyMap<string, Text>;
  private readonly otherwise: Text;
  constructor(answers: ReadonlyMap<string, Text>, otherwise: Text) {
    super();
    this.answers = answers;
    this.otherwise = otherwise;
    this.last = otherwise;
  }
  override call(methodName: string | null, args: unknown[] | null): unknown {
    const copy = args === null ? null : args.map((a) => (a === null ? null : String(a)));
    this.log.push(["call", methodName, copy]);
    const key = JSON.stringify([methodName, ...(copy ?? [])]);
    this.last = this.answers.has(key) ? this.answers.get(key)! : this.otherwise;
    return null;
  }
  override getMember(name: string | null): unknown {
    this.log.push(["get", name]);
    return this.last;
  }
  // JSObject.eval, the abstract page method, not the global eval: it evaluates nothing, logs ["eval", s] and
  // answers null, as the oracle's double does (oracle/call-oracle.js jsObjectDouble); getMember's last answer
  // is left as it was.
  override eval(s: string | null): unknown {
    this.log.push(["eval", s]);
    return null;
  }
  override setMember(): void {
    adapterUnsupported();
  }
  override removeMember(): void {
    adapterUnsupported();
  }
  override getSlot(): unknown {
    return adapterUnsupported();
  }
  override setSlot(): void {
    adapterUnsupported();
  }
}

function makeJSObject(step: { answers?: unknown; otherwise?: unknown }): JSObjectDouble {
  const { answers, otherwise } = step;
  if (!Array.isArray(answers) || !isText(otherwise)) throw new Error("replay: jsobject double: answers must be a list and otherwise a string or null");
  const table = new Map<string, Text>();
  for (const a of answers as unknown[]) {
    if (!Array.isArray(a) || a.length !== 3 || typeof a[0] !== "string" || !Array.isArray(a[1]) || !(a[1] as unknown[]).every(isText) || !isText(a[2])) {
      throw new Error("replay: jsobject double: each answer is [method, [args: strings or null], value: string or null]");
    }
    table.set(JSON.stringify([a[0], ...(a[1] as Text[])]), a[2]);
  }
  return new JSObjectDouble(table, otherwise);
}

/** The calls step: the log of the jsobject double a ref holds, as JSON text, emptied. */
export function jsObjectLog(d: unknown, ref: string): string {
  if (!(d instanceof JSObjectDouble)) throw new Error(`replay: calls step: ref ${ref} is not a jsobject double`);
  const text = JSON.stringify(d.log);
  d.log.length = 0;
  return text;
}

/**
 * inputStream: a java.io.InputStream over the step's bytes, as the oracle's (call-oracle.js inputStreamDouble):
 * read() gives the next byte or -1; read(byte[], int, int) gives -1 once the bytes are all read, otherwise at
 * most the next number in reads, or len once reads is used up. close() throws IOException "close" when the step
 * gives closes "ioe". Every call prints to System.err.
 */
class InputStreamDouble implements JavaAvailableInputStream {
  private pos = 0;
  private k = 0;
  private a = 0;
  private readonly data: Uint8Array;
  private readonly reads: readonly number[];
  private readonly avails: readonly (number | "ioe" | "rte")[];
  private readonly closesIoe: boolean;
  constructor(data: Uint8Array, reads: readonly number[], avails: readonly (number | "ioe" | "rte")[], closesIoe = false) {
    this.data = data;
    this.reads = reads;
    this.avails = avails;
    this.closesIoe = closesIoe;
  }
  available(): number {
    System.err.println("available");
    const v = this.a < this.avails.length ? this.avails[this.a++] : 0;
    if (v === "ioe") throwJava("IOException", "available");
    if (v === "rte") throwJava("RuntimeException", "available");
    return v;
  }
  read(): number {
    System.err.println("read");
    return this.pos < this.data.length ? this.data[this.pos++] : -1;
  }
  read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    System.err.println("read " + off + " " + len);
    if (this.pos >= this.data.length) return -1;
    const most = this.k < this.reads.length ? this.reads[this.k++] : len;
    if (most < 0) return -1;
    const n = Math.min(most, len, this.data.length - this.pos);
    for (let j = 0; j < n; j++) b[off + j] = this.data[this.pos + j];
    this.pos += n;
    return n;
  }
  close(): void {
    System.err.println("close");
    if (this.closesIoe) throwJava("IOException", "close");
  }
}

/** A Xerces XMLResourceIdentifier's four ids, as the entity doubles print them (call-oracle.js resourceIds); null is refused. */
function resourceIds(id: XMLResourceIdentifier | null): string {
  if (id === null) throw new Error("replay: entity double: a null resource identifier");
  return `${id.getPublicId()} ${id.getLiteralSystemId()} ${id.getBaseSystemId()} ${id.getExpandedSystemId()}`;
}

/** xmlEntityHandler: an XMLEntityHandler printing each call to System.err, as the oracle's (call-oracle.js DOUBLES). */
class XMLEntityHandlerDouble implements XMLEntityHandler {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its methods by descriptor.
  static readonly $javaName: string = "org.apache.xerces.impl.XMLEntityHandler";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "startEntity(Ljava/lang/String;Lorg/apache/xerces/xni/XMLResourceIdentifier;Ljava/lang/String;)V": "startEntity",
    "endEntity(Ljava/lang/String;)V": "endEntity",
  };
  startEntity(name: string | null, id: XMLResourceIdentifier | null, encoding: string | null): void {
    System.err.println(`startEntity ${name} ${resourceIds(id)} ${encoding}`);
  }
  endEntity(name: string | null): void {
    System.err.println(`endEntity ${name}`);
  }
}

/**
 * entityState: an EntityState printing each name isEntityUnparsed is asked about to System.err and answering
 * true for "logo" and "chart", false otherwise, as the oracle's (call-oracle.js DOUBLES).
 */
class EntityStateDouble implements EntityState {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its method by descriptor.
  static readonly $javaName: string = "org.apache.xerces.impl.validation.EntityState";
  static readonly $jdkMethods: Readonly<Record<string, string>> = { "isEntityUnparsed(Ljava/lang/String;)Z": "isEntityUnparsed" };
  isEntityUnparsed(name: string | null): boolean {
    System.err.println(`isEntityUnparsed ${name}`);
    return name === "logo" || name === "chart";
  }
}

/** xmlEntityResolver: prints its four ids, then answers the step's ref, read at the call, or null (call-oracle.js entityResolverDouble). */
class XMLEntityResolverDouble implements XMLEntityResolver {
  // A call step may call it as the oracle calls the adapter: the interface's name, and its method by descriptor.
  static readonly $javaName: string = "org.apache.xerces.xni.parser.XMLEntityResolver";
  static readonly $jdkMethods: Readonly<Record<string, string>> = {
    "resolveEntity(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;": "resolveEntity",
  };
  readonly $xmlEntityResolver = true as const;
  private readonly answer: () => unknown;
  constructor(answer: () => unknown) {
    this.answer = answer;
  }
  resolveEntity(id: XMLResourceIdentifier | null): XMLInputSource | null {
    System.err.println(`resolveEntity ${resourceIds(id)}`);
    return this.answer() as XMLInputSource | null;
  }
}

/** Every double makeDouble made, with its name, so a step that returns one records it by name. */
const madeDoubles = new WeakMap<object, string>();

/** The name of the double o is, or undefined when o is not one. */
export function doubleNameOf(o: object): string | undefined {
  return madeDoubles.get(o);
}

/** The double a double step names; an unknown name is a harness error, as in the oracle. */
export function makeDouble(name: string, step: { answers?: unknown; otherwise?: unknown; feature?: unknown; property?: unknown; features?: unknown; properties?: unknown; resolves?: unknown; bytes?: unknown; reads?: unknown; avails?: unknown; closes?: unknown } = {}, refs: Readonly<Record<string, unknown>> = {}): object {
  // A {ref} naming a ref the scenario has made, as the oracle's isRef.
  const refOf = (v: unknown): string | undefined => {
    if (v === null || typeof v !== "object" || Array.isArray(v) || Object.keys(v).join() !== "ref") return undefined;
    const r = (v as { ref: unknown }).ref;
    return typeof r === "string" && Object.hasOwn(refs, r) ? r : undefined;
  };
  const isMap = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
  if (name === "inputStream") {
    const { bytes, reads = [], avails = [], closes } = step;
    if (typeof bytes !== "string" || !/^([0-9a-f]{2})*$/.test(bytes)) throw new Error("replay: inputStream double: bytes must be lowercase hex, two digits a byte");
    if (!Array.isArray(reads) || !reads.every((n) => Number.isInteger(n) && n >= -1)) throw new Error("replay: inputStream double: reads must be a list of counts, or -1");
    if (closes !== undefined && closes !== "ioe") throw new Error('replay: inputStream double: closes must be "ioe" when given');
    if (!Array.isArray(avails) || !avails.every((n) => n === "ioe" || n === "rte" || Number.isInteger(n))) throw new Error('replay: inputStream double: avails must be a list of ints, "ioe" or "rte"');
    const d = new InputStreamDouble(Uint8Array.from(bytes.match(/../g) ?? [], (h) => parseInt(h, 16)), reads as number[], avails as (number | "ioe" | "rte")[], closes === "ioe");
    madeDoubles.set(d, name);
    return d;
  }
  if (name === "xmlEntityResolver") {
    const { resolves } = step;
    const r = refOf(resolves);
    if (resolves !== null && r === undefined) throw new Error("replay: xmlEntityResolver double: resolves must be a ref or null");
    const er = new XMLEntityResolverDouble(() => (r === undefined ? null : refs[r]));
    madeDoubles.set(er, name);
    return er;
  }
  if (step.resolves !== undefined) throw new Error("replay: double step: resolves belongs to the xmlEntityResolver double only");
  if (step.bytes !== undefined || step.reads !== undefined || step.avails !== undefined || step.closes !== undefined) throw new Error("replay: double step: bytes, reads, avails and closes belong to the inputStream double only");
  if (name === "jsobject") {
    const j = makeJSObject(step);
    madeDoubles.set(j, name);
    return j;
  }
  if (name === "xmlComponentManager") {
    const { feature, property, features = {}, properties = {} } = step;
    if (feature !== undefined && typeof feature !== "boolean") throw new Error("replay: xmlComponentManager double: feature must be a boolean");
    const ref = refOf(property);
    if (property !== undefined && property !== null && ref === undefined) throw new Error("replay: xmlComponentManager double: property must be a ref or null");
    if (!isMap(features) || !Object.values(features).every((v) => typeof v === "boolean" || v === "xce")) throw new Error('replay: xmlComponentManager double: features must map names to a boolean or "xce"');
    if (!isMap(properties) || !Object.values(properties).every((v) => v === null || v === "xce" || refOf(v) !== undefined)) throw new Error('replay: xmlComponentManager double: properties must map names to a ref, null or "xce"');
    const fm = new Map(Object.entries(features as Record<string, boolean | "xce">));
    const pm = new Map<string, (() => unknown) | "xce">(Object.entries(properties).map(([k, v]) => {
      if (v === "xce") return [k, "xce"];
      const pr = refOf(v);
      return [k, () => (pr === undefined ? null : refs[pr])];
    }));
    const m = new XMLComponentManagerDouble(feature, property === undefined ? undefined : () => (ref === undefined ? null : refs[ref]), fm, pm);
    madeDoubles.set(m, name);
    return m;
  }
  if (step.feature !== undefined || step.property !== undefined || step.features !== undefined || step.properties !== undefined) throw new Error("replay: double step: feature, property, features and properties belong to the xmlComponentManager double only");
  if (step.answers !== undefined || step.otherwise !== undefined) throw new Error("replay: double step: answers and otherwise belong to the jsobject double only");
  if (name === "lmsLogger") {
    const l = new LmsLoggerDouble();
    madeDoubles.set(l, name);
    return l;
  }
  if (name === "xmlLocator") {
    const x = new XMLLocatorDouble();
    madeDoubles.set(x, name);
    return x;
  }
  if (name === "xmlLocatorBare") {
    const x = new XMLLocatorBareDouble();
    madeDoubles.set(x, name);
    return x;
  }
  if (name === "xmlErrorHandler") {
    const h = new XMLErrorHandlerDouble();
    madeDoubles.set(h, name);
    return h;
  }
  if (name === "entityState") {
    const es = new EntityStateDouble();
    madeDoubles.set(es, name);
    return es;
  }
  if (name === "xmlEntityHandler") {
    const eh = new XMLEntityHandlerDouble();
    madeDoubles.set(eh, name);
    return eh;
  }
  if (name === "w3cNode") {
    const n = new W3CNodeDouble();
    madeDoubles.set(n, name);
    return n;
  }
  let d: { init$(): void };
  if (name === "impreciseDurationField") d = new ImpreciseDurationFieldDouble() as unknown as { init$(): void };
  else if (name === "unitlessDateTimeField") d = new UnitlessDateTimeFieldDouble() as unknown as { init$(): void };
  else if (name === "packageChecker") d = new PackageCheckerDouble() as unknown as { init$(): void };
  else throw new Error(`replay: double step: unknown double ${name}`);
  // The superclass's constructor, as the adapter's super() runs it.
  d.init$();
  madeDoubles.set(d, name);
  return d;
}
