/**
 * Steps 2 and 4 of docs/design/cp-xml.md, end to end: ADL's WellformednessSaxParser.performParse, over the translated
 * Xerces, parses every manifest of the Content Package
 * corpus (the 188 LMS test packages and the mutations, 215 inputs) and gives what the original's did on Java 8:
 *  - oracle/cp-content.golden.json "sax": every call the parser made to its handler, in order, with its arguments and
 *    the locator's line and column at the call; the result; and an exception out of the parse;
 *  - oracle/cp-parse.golden.json "sax": the errors reported, with their ids, the messages ADL made of them, and what
 *    went to System.err.
 *
 * As in oracle/cp-content.js, the recorder extends ADL's class, so that each call is recorded before ADL's own code runs,
 * and is also the parser's LexicalHandler and DeclHandler. It runs on the page's JVM (web/host/jvm.ts), with the
 * recordings' default charset Cp1252 (defaultCharset.ts), and is given the path PackageProcessor (step 8) made, with the
 * folder's name escaped, as recorded.
 */
import { afterEach, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import { setHostFileSystem } from "../src/java/io.ts";
import { JavaSAXParserFactory } from "../src/java/jaxp.ts";
import { JavaException } from "../src/java/runtime.ts";
import type { JavaDeclHandler, JavaLexicalHandler, JavaSAXParseException, JavaSaxAttributes, JavaSaxLocator, JavaInputSource } from "../src/java/sax.ts";
import { setSystemErr, setSystemProperty } from "../src/java/system.ts";
import { WellformednessSaxParser } from "../src/org/adl/validator/packagechecker/parsers/WellformednessSaxParser.ts";
import type { SAXParserImpl } from "../src/org/apache/xerces/jaxp/SAXParserImpl.ts";
import type { XMLLocator } from "../src/org/apache/xerces/xni/XMLLocator.ts";
import { CP_CONTENT_GOLDEN_PATH, type CpContentGolden } from "../scripts/cp-content-golden.ts";
import { CP_PARSE_GOLDEN_PATH, type CpParseGolden } from "../scripts/cp-parse-golden.ts";
import { createJvm } from "../web/host/jvm.ts";
import { corpusManifests } from "./lib/cp-corpus.ts";
import { corpusPath, seedManifest } from "./lib/cp-file.ts";

const content = JSON.parse(readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8")) as CpContentGolden;
const parse = JSON.parse(readFileSync(CP_PARSE_GOLDEN_PATH, "utf8")) as CpParseGolden;

type Str = string | null;
const text = (ch: Uint16Array | null, start: number, length: number): string => {
  let s = "";
  for (let i = start; i < start + length; i++) s += String.fromCharCode(ch![i]);
  return s;
};

/** Records every call as oracle/cp-content.js does, and the errors as oracle/cp-parse.js does too. */
class Recorder extends WellformednessSaxParser implements JavaLexicalHandler, JavaDeclHandler {
  static make(): Recorder {
    const o = new Recorder();
    o.init$();
    const parser = o.mParser as SAXParserImpl;
    parser.setProperty("http://xml.org/sax/properties/lexical-handler", o);
    parser.setProperty("http://xml.org/sax/properties/declaration-handler", o);
    return o;
  }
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
  override warning(e: JavaSAXParseException | null): void { this.report("warning", e); super.warning(e); }
  override error(e: JavaSAXParseException | null): void { this.report("error", e); super.error(e); }
  override fatalError(e: JavaSAXParseException | null): void { this.report("fatalError", e); super.fatalError(e); }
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

function performParse(id: string): { result: boolean | null; thrown: string | null; recorder: Recorder } {
  seedManifest(id, manifests.get(id)!);
  const { rootDirectory, xmlFileName } = parse.inputs.find((i) => i.id === id)!.paths;
  const recorder = Recorder.make();
  try {
    return { result: recorder.performParse(corpusPath(rootDirectory + xmlFileName)), thrown: null, recorder };
  } catch (e) {
    if (!(e instanceof JavaException)) throw e;
    return { result: null, thrown: e.toString(), recorder };
  }
}
const messages = (p: Recorder): unknown[][] => {
  const list = p.getParseMessages()!;
  return Array.from({ length: list.size() }, (_, i) => [list.get(i)!.getMessageType(), list.get(i)!.getMessageText()]);
};

createJvm({ store: null });
const manifests = corpusManifests();
beforeEach(() => setDefaultCharset("Cp1252"));
afterEach(() => {
  setDefaultCharset("UTF-8");
  setHostFileSystem(null);
});

test("the corpus is the goldens' 215 inputs", () => {
  const ids = content.inputs.map((i) => i.id);
  assert.equal(ids.length, 215);
  assert.deepEqual([...manifests.keys()].sort(), [...ids].sort());
  assert.deepEqual(parse.inputs.map((i) => i.id), ids);
});

test("every input parses to the original's SAX events, errors, messages, result and exception", () => {
  let err = "";
  setSystemErr((t) => void (err += t));
  const different: string[] = [];
  let events = 0;
  content.inputs.forEach((want, k) => {
    err = "";
    const got = performParse(want.id);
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
    const told = messages(got.recorder);
    if (JSON.stringify(told) !== JSON.stringify(errors.messages)) different.push(`${want.id}: messages ${JSON.stringify(told)}, not ${JSON.stringify(errors.messages)}`);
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
