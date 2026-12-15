/**
 * Step 3 of docs/design/cp-xml.md, end to end: the translated DOMParser builds, for every manifest of the Content
 * Package corpus (215 inputs), the Document the original's built on Java 8, before ADL prunes it:
 *  - oracle/cp-content.golden.json "raw": the parser set up as ADLDOMParser's configureParser sets its own when not
 *    validating: the calls on its ErrorHandler, the exception out of the parse, and the digest of the whole tree. The
 *    original's nodes are deferred there, the parser's default, so the walk also makes every node of it;
 *  - oracle/cp-dom.golden.json: the same inputs under the parser's other settings (oracle/cp-dom.js), the nodes not
 *    deferred among them, each recorded on Java 8 too.
 *
 * ADLDOMParser and FileHandler are not translated yet: the parser's set-up and inputSource stand in for them.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JavaException } from "../src/java/runtime.ts";
import type { JavaErrorHandler, JavaSAXParseException } from "../src/java/sax.ts";
import type { W3CDocument, W3CDocumentType, W3CAttr, W3CNode } from "../src/java/dom.ts";
import { AttrNSImpl } from "../src/org/apache/xerces/dom/AttrNSImpl.ts";
import { ElementNSImpl } from "../src/org/apache/xerces/dom/ElementNSImpl.ts";
import { DOMParser } from "../src/org/apache/xerces/parsers/DOMParser.ts";
import { CP_CONTENT_GOLDEN_PATH, treeDigest, type CpContentGolden, type DomNode } from "../scripts/cp-content-golden.ts";
import { CP_DOM_GOLDEN_PATH, type CpDomGolden } from "../scripts/cp-dom-golden.ts";
import { createJvm } from "../web/host/jvm.ts";
import { corpusManifests } from "./lib/cp-corpus.ts";
import { inputSource } from "./lib/cp-source.ts";
import { treeFromSax } from "./lib/sax-tree.ts";

const content = JSON.parse(readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8")) as CpContentGolden;
const settings = JSON.parse(readFileSync(CP_DOM_GOLDEN_PATH, "utf8")) as CpDomGolden;

/**
 * getPrefix(), which nothing in the suite calls, so it is not translated: what AttrNSImpl and ElementNSImpl give, the
 * name's part before its first colon; NodeImpl gives null. The node's name has been read before, as it reads it.
 */
function prefix(n: W3CNode): string | null {
  if (!(n instanceof AttrNSImpl) && !(n instanceof ElementNSImpl)) return null;
  const name = n.getNodeName()!;
  const colon = name.indexOf(":");
  return colon < 0 ? null : name.slice(0, colon);
}
/** getInternalSubset(), not translated either: DocumentTypeImpl's field, filled in by the getters read before it. */
const internalSubset = (n: W3CDocumentType): string | null => (n as unknown as { internalSubset: string | null }).internalSubset;

/** A node as oracle/cp-content.js walks it. */
function walk(n: W3CNode): DomNode {
  const kids = (): DomNode[] => {
    const out: DomNode[] = [];
    for (let c = n.getFirstChild(); c !== null; c = c.getNextSibling()) out.push(walk(c));
    return out;
  };
  switch (n.getNodeType()) {
    case 1: {
      const m = n.getAttributes()!;
      const as: unknown[] = [];
      for (let i = 0; i < m.getLength(); i++) {
        const a = m.item(i) as W3CAttr;
        as.push([a.getNodeName(), a.getNamespaceURI(), prefix(a), a.getLocalName(), a.getNodeValue(), a.getSpecified()]);
      }
      return ["E", n.getNodeName(), n.getNamespaceURI(), prefix(n), n.getLocalName(), as, kids()];
    }
    case 3: return ["T", n.getNodeValue()];
    case 4: return ["C", n.getNodeValue()];
    case 5: return ["&", n.getNodeName(), kids()];
    case 7: return ["?", n.getNodeName(), n.getNodeValue()];
    case 8: return ["!", n.getNodeValue()];
    case 9: return ["#", kids()];
    case 10: {
      const d = n as W3CDocumentType;
      return ["D", d.getNodeName(), d.getPublicId(), d.getSystemId(), internalSubset(d)];
    }
    default: return ["?" + n.getNodeType(), n.getNodeName()];
  }
}

type Report = [string, string | null, number, number];
/** The parse of oracle/cp-content.js's "raw", with the features given set after ADL's three. */
function parse(bytes: Buffer, features: Readonly<Record<string, boolean>> = {}): { thrown: string | null; events: Report[]; tree: DomNode | null } {
  const parser = DOMParser.new$();
  parser.setFeature("http://xml.org/sax/features/validation", false);
  parser.setFeature("http://xml.org/sax/features/namespaces", true);
  parser.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
  for (const [f, on] of Object.entries(features)) parser.setFeature(f, on);
  const events: Report[] = [];
  const record = (kind: string) => (e: JavaSAXParseException | null): void => void events.push([kind, e!.getMessage(), e!.getLineNumber(), e!.getColumnNumber()]);
  const handler: JavaErrorHandler = { warning: record("warning"), error: record("error"), fatalError: record("fatalError") };
  parser.setErrorHandler(handler);
  let thrown: string | null = null;
  try {
    parser.parse(inputSource(bytes));
  } catch (e) {
    if (!(e instanceof JavaException)) throw e;
    // As the oracle writes it: the class and the message, which SAXParseException's toString puts the place between.
    thrown = `${e.className()}: ${e.getMessage()}`;
  }
  const doc: W3CDocument | null = parser.getDocument();
  return { thrown, events, tree: doc === null ? null : walk(doc) };
}

/** Where two trees first part, for the message. */
function parting(got: unknown, want: unknown, path = ""): string | null {
  if (Array.isArray(got) && Array.isArray(want)) {
    for (let i = 0; i < Math.max(got.length, want.length); i++) {
      const d = parting(got[i], want[i], `${path}/${i}`);
      if (d !== null) return d;
    }
    return null;
  }
  return got === want ? null : `${path}: got ${JSON.stringify(got)?.slice(0, 160)}, want ${JSON.stringify(want)?.slice(0, 160)}`;
}

createJvm({ store: null });
const manifests = corpusManifests();

test("every input, the parser set up as ADL's: the original's errors, exception and tree", () => {
  const different: string[] = [];
  let trees = 0;
  for (const want of content.inputs) {
    const got = parse(manifests.get(want.id)!);
    if (got.thrown !== want.raw.thrown) different.push(`${want.id}: ends with ${got.thrown}, not ${want.raw.thrown}`);
    if (JSON.stringify(got.events) !== JSON.stringify(want.raw.events)) different.push(`${want.id}: errors ${JSON.stringify(got.events)}, not ${JSON.stringify(want.raw.events)}`);
    const digest = got.tree === null ? null : treeDigest(got.tree);
    if (digest !== want.raw.tree) different.push(`${want.id}: the tree differs: ${got.tree === null ? "none" : parting(got.tree, treeFromSax(want.sax.events))}`);
    if (got.tree !== null) trees++;
  }
  assert.deepEqual(different.slice(0, 5), [], `${different.length} differences`);
  assert.equal(trees, content.inputs.filter((i) => i.raw.tree !== null).length);
});

for (const s of settings.settings) {
  test(`every input, ${s.about}: the original's errors, exception and tree`, () => {
    const different: string[] = [];
    settings.inputs.forEach((i) => {
      const want = i.parses[s.id];
      const got = parse(manifests.get(i.id)!, s.features);
      if (got.thrown !== want.thrown) different.push(`${i.id}: ends with ${got.thrown}, not ${want.thrown}`);
      if (JSON.stringify(got.events) !== JSON.stringify(want.events)) different.push(`${i.id}: errors ${JSON.stringify(got.events)}, not ${JSON.stringify(want.events)}`);
      if ((got.tree === null ? null : treeDigest(got.tree)) !== want.tree) different.push(`${i.id}: the tree differs (npm run cp-dom-golden -- --tree ${i.id} ${s.id} prints the original's)`);
    });
    assert.deepEqual(different.slice(0, 5), [], `${different.length} differences`);
  });
}

test("the settings' golden covers the corpus", () => {
  assert.deepEqual(settings.inputs.map((i) => i.id), content.inputs.map((i) => i.id));
  assert.ok(settings.settings.length >= 4);
});
