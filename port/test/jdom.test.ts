/**
 * src/java/jdom.ts against JDOM 1.1 on Java 8 (oracle/cp-jdom.golden.json, scripts/cp-jdom-golden.ts): the whole tree
 * SAXBuilder.build makes, or the exception out of it with those it was made for,
 *  - for each document of scripts/cp-jdom-cases.ts;
 *  - for the manifest of every corpus input (the SHA-256 of the tree);
 * and the checks of Verifier that the shim leaves out cannot fail: JDOM accepts each character Xerces does.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CASES, FILES, caseBytes } from "../scripts/cp-jdom-cases.ts";
import { CP_JDOM_GOLDEN_PATH, WORKING, jdomDigest, type CpJdomGolden, type JdomNode, type JdomThrown } from "../scripts/cp-jdom-golden.ts";
import { FLAGS } from "../scripts/cp-parse-golden.ts";
import { setDefaultCharset } from "../src/java/defaultCharset.ts";
import { JavaFile, JavaFileInputStream, JavaFileOutputStream, setHostFileSystem } from "../src/java/io.ts";
import { JdomAttribute, JdomCDATA, JdomComment, JdomDocType, JdomDocument, JdomElement, JdomNamespace, JdomParseException, JdomProcessingInstruction, JdomSAXBuilder, JdomText, isXMLDigit, type JdomContent } from "../src/java/jdom.ts";
import { JavaException } from "../src/java/runtime.ts";
import { JavaSAXException } from "../src/java/sax.ts";
import { System, setSystemProperty } from "../src/java/system.ts";
import { XMLChar } from "../src/org/apache/xerces/util/XMLChar.ts";
import "../src/org/apache/xerces/jaxp/SAXParserFactoryImpl.ts";
import { corpusManifests } from "./lib/cp-corpus.ts";
import { CORPUS } from "./lib/cp-file.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const golden = JSON.parse(readFileSync(CP_JDOM_GOLDEN_PATH, "utf8")) as CpJdomGolden;
const FOLDER = `${CORPUS}\\${WORKING}`;
const userDir = System.getProperty("user.dir");

/** Puts a file in the working folder; its path. */
function write(name: string, bytes: Uint8Array): string {
  const path = `${FOLDER}\\${name}`;
  const w = JavaFileOutputStream.new$File(new JavaFile(path));
  w.write$BII(bytes, 0, bytes.length);
  w.close();
  return path;
}

before(() => {
  setDefaultCharset("Cp1252");
  setHostFileSystem(new MemoryFileSystem([CORPUS, FOLDER]));
  setSystemProperty("user.dir", FOLDER);
  for (const [name, text] of Object.entries(FILES)) write(name, Buffer.from(text, "latin1"));
});
after(() => {
  setDefaultCharset("UTF-8");
  setHostFileSystem(null);
  setSystemProperty("user.dir", userDir);
});

const ns = (n: JdomNamespace): [string, string] => [n.getPrefix(), n.getURI()];
/** A node as oracle/cp-jdom.js walks the original's; a child's parent is checked on the way. */
function walk(n: JdomDocument | JdomContent): JdomNode {
  const kids = (e: JdomDocument | JdomElement): JdomNode[] =>
    e.content.map((c) => {
      if (c instanceof JdomElement) assert.equal(c.parent, e);
      return walk(c);
    });
  if (n instanceof JdomDocument) return ["#", n.baseURI, kids(n)];
  if (n instanceof JdomElement) return ["E", n.getName(), ns(n.getNamespace()), n.additionalNamespaces.map(ns), n.attributes.map((a: JdomAttribute) => [a.name, ns(a.namespace), a.value, a.type]), kids(n)];
  if (n instanceof JdomCDATA) return ["C", n.text];
  if (n instanceof JdomText) return ["T", n.text];
  if (n instanceof JdomComment) return ["!", n.text];
  if (n instanceof JdomProcessingInstruction) return ["?", n.target, n.data];
  assert.ok(n instanceof JdomDocType);
  return ["D", n.elementName, n.publicID, n.systemID, n.internalSubset];
}
function chain(e: JavaException): JdomThrown {
  const out: JdomThrown = [];
  for (let t: JavaException | null = e; t !== null; t = t instanceof JdomParseException ? t.getCause() : t instanceof JavaSAXException ? t.getException() : null) out.push([t.className(), t.getMessage()]);
  return out;
}
const builder = JdomSAXBuilder.new$();
builder.setReuseParser(false);
/** The build of a file, as ADL makes it: from a FileInputStream. */
function build(bytes: Uint8Array): { tree: JdomNode } | { thrown: JdomThrown } {
  const path = write("given.xml", bytes);
  try {
    return { tree: walk(builder.build(JavaFileInputStream.new$S(path))) };
  } catch (e) {
    if (!(e instanceof JavaException)) throw e;
    return { thrown: chain(e) };
  }
}
/** The recording's folder is written "{corpus}", with either slash. */
const here = <T>(v: T): T => JSON.parse(JSON.stringify(v).split("{corpus}\\\\").join("C:\\\\corpus\\\\").split("{corpus}/").join("C:/corpus/")) as T;

test("the golden was made as documented", () => {
  assert.deepEqual(golden.flags, FLAGS);
  assert.deepEqual(golden.cases.map((c) => c.id), CASES.map((c) => c.id));
  assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length);
  assert.equal(golden.inputs.length, 215);
});

for (const [i, c] of CASES.entries()) {
  test(`JDOM: ${c.id}`, () => {
    const { id: _, ...want } = golden.cases[i];
    assert.deepEqual(build(caseBytes(c)), here(want));
  });
}

test("every corpus manifest gives the original's tree or exception", () => {
  const manifests = corpusManifests();
  const different: string[] = [];
  let trees = 0;
  for (const { id, ...want } of golden.inputs) {
    const r = build(manifests.get(id)!);
    const got = "tree" in r ? { tree: jdomDigest(r.tree) } : r;
    if (JSON.stringify(got) !== JSON.stringify(here(want))) different.push(`${id}: ${JSON.stringify(got)}, not ${JSON.stringify(want)}`);
    if ("tree" in want) trees++;
  }
  assert.deepEqual(different.slice(0, 5), [], `${different.length} differences`);
  assert.equal(trees, 193);
});

const accepted = (test: (c: number) => boolean): number[] => {
  const out: number[] = [];
  let open = false;
  for (let c = 0; c < 65536; c++) {
    const yes = test(c);
    if (yes !== open) out.push(yes ? c : c - 1);
    open = yes;
  }
  if (open) out.push(65535);
  return out;
};
test("the characters of names, text and public IDs are Xerces's, so JDOM's checks of them cannot fail", () => {
  const t = golden.chars;
  assert.deepEqual(t["Verifier.isXMLNameStartCharacter"], t["XMLChar.isNameStart"]);
  assert.deepEqual(t["Verifier.isXMLNameCharacter"], t["XMLChar.isName"]);
  assert.deepEqual(t["Verifier.isXMLCharacter"], t["XMLChar.isValid"]);
  const jdom = t["Verifier.isXMLPublicIDCharacter"], xerces = t["XMLChar.isPubid"];
  const has = (r: number[], c: number): boolean => r.some((first, i) => i % 2 === 0 && c >= first && c <= r[i + 1]);
  for (let c = 0; c < 128; c++) if (has(xerces, c)) assert.ok(has(jdom, c), String(c));
  assert.ok(xerces.at(-1)! < 128);
  assert.deepEqual(accepted((c) => XMLChar.isNameStart(c)), t["XMLChar.isNameStart"]);
});
test("the digits a prefix may not start with", () => {
  assert.deepEqual(accepted(isXMLDigit), golden.chars["Verifier.isXMLDigit"]);
});
test("the characters a namespace address may not start with", () => {
  const refused = (c: number): boolean => {
    try {
      JdomNamespace.getNamespace("p", String.fromCharCode(c) + "x");
      return false;
    } catch {
      return true;
    }
  };
  assert.deepEqual(accepted(refused), golden.chars["Verifier.checkNamespaceURI refuses"]);
});
test("a document with no root is refused, as no parse gives one", () => {
  assert.throws(() => new JdomDocument().getRootElement(), (e: unknown) => !(e instanceof JavaException) && (e as Error).message === "Document.getRootElement: no root element, which no parse gives");
});
test("a builder that reuses its parser is refused, as ADL has none", () => {
  assert.throws(() => JdomSAXBuilder.new$().build(null), (e: unknown) => !(e instanceof JavaException) && (e as Error).message === "SAXBuilder.build: reusing the parser is not in the port (ADL turns it off)");
});
