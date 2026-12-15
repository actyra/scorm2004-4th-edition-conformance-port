/**
 * Step 2 of docs/design/cp-xml.md, end to end: the translated Xerces parses every manifest of the Content Package
 * corpus (the 188 LMS test packages and the mutations, 215 inputs) and gives what the original's did on Java 8:
 *  - oracle/cp-content.golden.json "sax": every call the parser made to its handler, in order, with its arguments and
 *    the locator's line and column at the call; the result; and an exception out of the parse;
 *  - oracle/cp-parse.golden.json "sax": the errors reported, with their ids, and what went to System.err.
 *
 * The parser is made and used as ADL's ValidatorSaxParser does (configureParser, performParse), through JAXP and on
 * the page's JVM (web/host/jvm.ts): SAXParserFactory.newInstance(), namespace-aware, newSAXParser(), and
 * parse(InputSource, DefaultHandler). ValidatorSaxParser, WellformednessSaxParser and FileHandler are not translated
 * yet, so performParse and inputSource below stand in for them, and the messages ADL makes from the errors are not
 * compared. As in oracle/cp-content.js, the handler is also the parser's LexicalHandler and DeclHandler.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JavaInputStreamReader } from "../src/java/InputStreamReader.ts";
import { JavaByteInputStream } from "../src/java/io.ts";
import { JavaSAXParserFactory } from "../src/java/jaxp.ts";
import { JavaException } from "../src/java/runtime.ts";
import { DefaultHandler, JavaInputSource } from "../src/java/sax.ts";
import type { JavaDeclHandler, JavaLexicalHandler, JavaSAXParseException, JavaSaxAttributes, JavaSaxLocator } from "../src/java/sax.ts";
import { JavaStringReader } from "../src/java/StringReader.ts";
import { setSystemErr, setSystemProperty } from "../src/java/system.ts";
import "../src/org/apache/xerces/jaxp/SAXParserFactoryImpl.ts";
import type { SAXParserImpl } from "../src/org/apache/xerces/jaxp/SAXParserImpl.ts";
import type { XMLLocator } from "../src/org/apache/xerces/xni/XMLLocator.ts";
import { CP_CONTENT_GOLDEN_PATH, type CpContentGolden } from "../scripts/cp-content-golden.ts";
import { CP_PARSE_GOLDEN_PATH, type CpParseGolden } from "../scripts/cp-parse-golden.ts";
import { createJvm } from "../web/host/jvm.ts";
import { corpusManifests } from "./lib/cp-corpus.ts";

const content = JSON.parse(readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8")) as CpContentGolden;
const parse = JSON.parse(readFileSync(CP_PARSE_GOLDEN_PATH, "utf8")) as CpParseGolden;

type Str = string | null;
const text = (ch: Uint16Array | null, start: number, length: number): string => {
  let s = "";
  for (let i = start; i < start + length; i++) s += String.fromCharCode(ch![i]);
  return s;
};

/** Records every call as oracle/cp-content.js does, and the errors as oracle/cp-parse.js does too. */
class Recorder extends DefaultHandler implements JavaLexicalHandler, JavaDeclHandler {
  readonly $lexicalHandler = true;
  readonly $declHandler = true;
  readonly events: unknown[][] = [];
  readonly errors: unknown[][] = [];
  private locator: XMLLocator | null = null;

  private at(kind: string, ...rest: unknown[]): void {
    const l = this.locator;
    this.events.push([kind, l === null ? -1 : l.getLineNumber(), l === null ? -1 : l.getColumnNumber(), ...rest]);
  }
  private report(kind: string, e: JavaSAXParseException | null): void {
    this.at(kind, e!.getMessage(), e!.getLineNumber(), e!.getColumnNumber());
    this.errors.push([kind, e!.getMessage(), e!.getLineNumber(), e!.getColumnNumber(), e!.getSystemId(), e!.getPublicId()]);
  }
  override setDocumentLocator(l: JavaSaxLocator | null): void {
    // LocatorProxy's getLineNumber and getColumnNumber are outside the slice: each returns the same method's value
    // of the locator the proxy holds, which is read here.
    this.locator = (l as unknown as { fLocator: XMLLocator }).fLocator;
    this.at("locator");
  }
  override startDocument(): void { this.at("startDocument"); }
  override endDocument(): void { this.at("endDocument"); }
  override startPrefixMapping(p: Str, u: Str): void { this.at("startPrefixMapping", p, u); }
  override endPrefixMapping(p: Str): void { this.at("endPrefixMapping", p); }
  override startElement(u: Str, l: Str, q: Str, a: JavaSaxAttributes | null): void {
    const atts = [];
    for (let i = 0; i < a!.getLength(); i++) atts.push([a!.getQName(i), a!.getURI(i), a!.getLocalName(i), a!.getType(i), a!.getValue(i)]);
    this.at("startElement", u, l, q, atts);
  }
  override endElement(u: Str, l: Str, q: Str): void { this.at("endElement", u, l, q); }
  override characters(ch: Uint16Array | null, s: number, n: number): void { this.at("characters", text(ch, s, n)); }
  override ignorableWhitespace(ch: Uint16Array | null, s: number, n: number): void { this.at("ignorableWhitespace", text(ch, s, n)); }
  override processingInstruction(t: Str, d: Str): void { this.at("processingInstruction", t, d); }
  override notationDecl(n: Str, p: Str, s: Str): void { this.at("notationDecl", n, p, s); }
  override unparsedEntityDecl(n: Str, p: Str, s: Str, nn: Str): void { this.at("unparsedEntityDecl", n, p, s, nn); }
  override resolveEntity(p: Str, s: Str): JavaInputSource | null {
    this.at("resolveEntity", p, s);
    return super.resolveEntity(p, s);
  }
  // ADL's three record the error and return.
  override warning(e: JavaSAXParseException | null): void { this.report("warning", e); }
  override error(e: JavaSAXParseException | null): void { this.report("error", e); }
  override fatalError(e: JavaSAXParseException | null): void { this.report("fatalError", e); }
  startDTD(n: Str, p: Str, s: Str): void { this.at("startDTD", n, p, s); }
  endDTD(): void { this.at("endDTD"); }
  startEntity(n: Str): void { this.at("startEntity", n); }
  endEntity(n: Str): void { this.at("endEntity", n); }
  startCDATA(): void { this.at("startCDATA"); }
  endCDATA(): void { this.at("endCDATA"); }
  comment(ch: Uint16Array | null, s: number, n: number): void { this.at("comment", text(ch, s, n)); }
  elementDecl(n: Str, m: Str): void { this.at("elementDecl", n, m); }
  attributeDecl(e: Str, a: Str, t: Str, m: Str, v: Str): void { this.at("attributeDecl", e, a, t, m, v); }
  internalEntityDecl(n: Str, v: Str): void { this.at("internalEntityDecl", n, v); }
  externalEntityDecl(n: Str, p: Str, s: Str): void { this.at("externalEntityDecl", n, p, s); }
}

/** A FileInputStream over the file's bytes, with available() as Java's: the bytes left, which decide a Reader's chunks. */
class FileBytes extends JavaByteInputStream {
  private left: number;
  constructor(bytes: Uint8Array) {
    super(bytes);
    this.left = bytes.length;
  }
  override read$BII(b: Uint8Array | Int8Array, off: number, len: number): number {
    const n = super.read$BII(b, off, len);
    if (n > 0) this.left -= n;
    return n;
  }
  available(): number {
    return this.left;
  }
}

const BOMS: readonly [number[], string][] = [[[0xef, 0xbb, 0xbf], "UTF-8"], [[0xfe, 0xff], "UTF-16BE"], [[0xff, 0xfe], "UTF-16LE"]];
/**
 * ADL's FileHandler.setupFileSource: null for a file of one byte or none; with a byte order mark, the decoded text
 * with its lines run together (readLine, append); else a FileReader, in the recording JVM's charset (Cp1252).
 */
function inputSource(bytes: Buffer): JavaInputSource | null {
  if (bytes.length <= 1) return null;
  const source = JavaInputSource.new$();
  const bom = BOMS.find(([mark]) => mark.every((b, i) => bytes[i] === b));
  if (bom === undefined) {
    source.setCharacterStream(JavaInputStreamReader.new$OS(new FileBytes(bytes), "Cp1252"));
  } else {
    const decoded = new TextDecoder(bom[1].toLowerCase()).decode(bytes.subarray(bom[0].length));
    source.setCharacterStream(JavaStringReader.new$S(decoded.replace(/\r\n|\r|\n/g, "")));
    source.setEncoding(bom[1]);
  }
  return source;
}

/** ValidatorSaxParser's configureParser and performParse, with the recorder as ADL's handler. */
function performParse(bytes: Buffer): { result: boolean | null; thrown: string | null; recorder: Recorder } {
  const recorder = new Recorder();
  const factory = JavaSAXParserFactory.newInstance();
  factory.setNamespaceAware(true);
  const parser = factory.newSAXParser() as SAXParserImpl;
  parser.setProperty("http://xml.org/sax/properties/lexical-handler", recorder);
  parser.setProperty("http://xml.org/sax/properties/declaration-handler", recorder);
  try {
    parser.parse(inputSource(bytes), recorder);
  } catch (e) {
    if (!(e instanceof JavaException)) throw e;
    if (!e.isA("SAXException") && !e.isA("IOException")) return { result: null, thrown: e.toString(), recorder };
    return { result: false, thrown: null, recorder };
  }
  return { result: recorder.errors.length === 0, thrown: null, recorder };
}

createJvm({ store: null });
const manifests = corpusManifests();

test("the corpus is the goldens' 215 inputs", () => {
  const ids = content.inputs.map((i) => i.id);
  assert.equal(ids.length, 215);
  assert.deepEqual([...manifests.keys()].sort(), [...ids].sort());
  assert.deepEqual(parse.inputs.map((i) => i.id), ids);
});

test("every input parses to the original's SAX events, errors, result and exception", () => {
  let err = "";
  setSystemErr((t) => void (err += t));
  const different: string[] = [];
  let events = 0;
  content.inputs.forEach((want, k) => {
    err = "";
    const got = performParse(manifests.get(want.id)!);
    events += got.recorder.events.length;
    const errors = parse.inputs[k].sax;
    // The first event that differs, for the message.
    const g = got.recorder.events.map((e) => JSON.stringify(e));
    const w = want.sax.events.map((e) => JSON.stringify(e));
    const n = g.findIndex((e, i) => e !== w[i]);
    if (n !== -1 || g.length !== w.length) {
      const i = n === -1 ? g.length : n;
      different.push(`${want.id}: event ${i} of ${w.length}: want ${w[i]?.slice(0, 200)}, got ${g[i]?.slice(0, 200)}`);
    }
    if (got.result !== want.sax.result || got.thrown !== want.sax.thrown) different.push(`${want.id}: ends with ${got.result} ${got.thrown}, not ${want.sax.result} ${want.sax.thrown}`);
    if (got.result !== errors.result || got.thrown !== errors.thrown) different.push(`${want.id}: the parse golden ends with ${errors.result} ${errors.thrown}`);
    if (JSON.stringify(got.recorder.errors) !== JSON.stringify(errors.events)) different.push(`${want.id}: errors ${JSON.stringify(got.recorder.errors)}, not ${JSON.stringify(errors.events)}`);
    if (JSON.stringify(err === "" ? [] : err.split("\r\n")) !== JSON.stringify(errors.stderr)) different.push(`${want.id}: System.err ${JSON.stringify(err)}, not ${JSON.stringify(errors.stderr)}`);
  });
  assert.deepEqual(different.slice(0, 5), [], `${different.length} differences`);
  assert.equal(events, content.inputs.reduce((n, i) => n + i.sax.events.length, 0));
});

test("newInstance refuses a factory named by the system property, which the suite never sets", () => {
  const name = "javax.xml.parsers.SAXParserFactory";
  setSystemProperty(name, "org.apache.xerces.jaxp.SAXParserFactoryImpl");
  try {
    assert.throws(() => JavaSAXParserFactory.newInstance(), (e: unknown) => !(e instanceof JavaException) && /system property .* is not supported by the port/.test(String(e)));
  } finally {
    setSystemProperty(name, null);
  }
  assert.equal(JavaSAXParserFactory.newInstance().isNamespaceAware(), false);
});
