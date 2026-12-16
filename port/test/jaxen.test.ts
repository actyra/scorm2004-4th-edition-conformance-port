/**
 * src/java/jaxen.ts and the members of src/java/jdom.ts that ADL's SchematronValidationDOMParser calls, against JDOM 1.1
 * and Jaxen 1.1.1 on Java 8 (oracle/cp-jaxen.golden.json, scripts/cp-jaxen-golden.ts): for each case of
 * scripts/cp-jaxen-cases.ts the nodes, the value, or the exception with its cause. What the port does not evaluate is
 * listed here, each refused by name: nothing is answered in another way than the original answers it.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CASES, DOCUMENTS, NAMESPACES, type JaxenCase } from "../scripts/cp-jaxen-cases.ts";
import { CP_JAXEN_GOLDEN_PATH, type CpJaxenGolden, type JaxenResult } from "../scripts/cp-jaxen-golden.ts";
import { JavaByteInputStream, setHostFileSystem } from "../src/java/io.ts";
import { JdomXPath, isNCName, isNCNameStart, type XPathNode } from "../src/java/jaxen.ts";
import { JdomAttribute, JdomDocument, JdomElement, JdomException, JdomNamespace, JdomSAXBuilder } from "../src/java/jdom.ts";
import { JavaException } from "../src/java/runtime.ts";
import "../src/org/apache/xerces/jaxp/SAXParserFactoryImpl.ts";
import { MemoryFileSystem } from "./lib/memory-fs.ts";

const golden = JSON.parse(readFileSync(CP_JAXEN_GOLDEN_PATH, "utf8")) as CpJaxenGolden;

// Xerces looks for a properties file in the Java home when it makes a parser.
before(() => setHostFileSystem(new MemoryFileSystem([])));
after(() => setHostFileSystem(null));

function parse(xml: string): JdomDocument {
  const builder = JdomSAXBuilder.new$();
  builder.setReuseParser(false);
  return builder.build(new JavaByteInputStream(new Uint8Array(Buffer.from(xml, "utf8"))));
}
/** The node at a path of oracle/cp-jaxen.js, and each node's path. */
function at(doc: JdomDocument, path: string | undefined): JdomDocument | JdomElement {
  let n: JdomDocument | JdomElement = doc;
  for (const i of (path ?? "").split("/").slice(1)) n = n.content[Number(i)] as JdomElement;
  return n;
}
function paths(doc: JdomDocument): Map<XPathNode, string> {
  const out = new Map<XPathNode, string>();
  const qualified = (n: JdomAttribute): string => (n.getNamespace().getPrefix() === "" ? "" : n.getNamespace().getPrefix() + ":") + n.getName();
  const visit = (n: XPathNode, path: string): void => {
    out.set(n, path);
    if (n instanceof JdomElement) for (const a of n.attributes) out.set(a, `${path}@${qualified(a)}`);
    if (n instanceof JdomElement || n instanceof JdomDocument) n.content.forEach((c, i) => visit(c, `${path}/${i}`));
  };
  visit(doc, "");
  return out;
}
const chain = (e: JavaException): [string, string | null][] => [[e.className(), e.getMessage()], ...(e instanceof JdomException ? chain(e.getCause()) : [])];
/** A value as the oracle writes it. */
const valueText = (v: string | number | boolean): string => `${typeof v} ${Object.is(v, -0) ? "-0" : v}`;

function run(c: JaxenCase): Omit<JaxenResult, "id"> {
  const doc = parse(DOCUMENTS[c.document]);
  const from = at(doc, c.from);
  const where = paths(doc);
  let stage = "newInstance";
  try {
    if (c.expr !== undefined) {
      const x = JdomXPath.newInstance(c.expr);
      for (const [p, uri] of Object.entries(NAMESPACES)) x.addNamespace(p, uri);
      stage = "selectNodes";
      return { nodes: x.selectNodes(from).map((n) => (typeof n === "object" ? where.get(n)! : valueText(n))) };
    }
    const e = from as JdomElement;
    if (c.attribute !== undefined) {
      const [name, uri] = c.attribute;
      return { value: uri === undefined ? e.getAttributeValue(name) : e.getAttributeValue(name, JdomNamespace.getNamespace(uri.endsWith("/namespace") ? "xml" : "q", uri)) };
    }
    if (c.parent !== undefined) {
      const p = e.getParentElement();
      return { value: p === null ? null : where.get(p)! };
    }
    if (c.set !== undefined) {
      stage = "setValue";
      const a = e.getAttribute("identifier")!;
      assert.equal(a.setValue(c.set), a);
      return { value: a.getValue() };
    }
    const removed = e.removeChildren(c.remove![0], JdomNamespace.getNamespace$S(c.remove![1]));
    const now = paths(doc);
    const name = (n: XPathNode): string => (n instanceof JdomElement ? ` ${n.getNamespace().getPrefix() === "" ? "" : n.getNamespace().getPrefix() + ":"}${n.getName()}` : "");
    return { removed, left: e.content.map((n) => now.get(n)! + name(n)) };
  } catch (e) {
    if (!(e instanceof JavaException)) throw e;
    return { thrown: chain(e), at: stage as "newInstance" };
  }
}

/** The expressions the port refuses, and why; in the original each gives what the recording has. */
const NOT_IN_PORT: Record<string, string> = {
  "concat('a','b')": "the function concat()",
  "contains('ab','b')": "the function contains()",
  "document('')": "the function document()",
  "ends-with('a','a')": "the function ends-with()",
  "evaluate('1')": "the function evaluate()",
  "id('a')": "the function id()",
  "lang('a')": "the function lang()",
  "lower-case('A')": "the function lower-case()",
  "number('-0x1p3')": "a hexadecimal number",
  "number('0x1p3')": "a hexadecimal number",
  "processing-instruction('a')": "the node test processing-instruction()",
  "starts-with('a','a')": "the function starts-with()",
  "string-length('a')": "the function string-length()",
  "substring('abc',2)": "the function substring()",
  "substring-after('ab','a')": "the function substring-after()",
  "substring-before('ab','b')": "the function substring-before()",
  "translate('a','a','b')": "the function translate()",
  "upper-case('a')": "the function upper-case()",
  "//@identifier[/imscp:manifest]": "a path from the document for a node that is no element",
  "//imscp:resource/text()": "the node test text()",
  "//x/text()": "the node test text()",
  "boolean(1)": "the function boolean()",
  "ceiling(1)": "the function ceiling()",
  "comment()": "the node test comment()",
  "floor(1)": "the function floor()",
  "following-sibling::a": "the axis following-sibling",
  "imscp:manifest/ancestor::node()": "the axis ancestor",
  "imscp:manifest/namespace::*": "the axis namespace",
  "local-name()": "the function local-name()",
  "name()": "the function name()",
  "namespace-uri()": "the function namespace-uri()",
  "processing-instruction()": "the node test processing-instruction()",
  "round(1)": "the function round()",
  "string(//imscp:manifest/node()[2])": "the text of a comment or a processing instruction",
  "string(1.5)": "the number 1.5 as text",
  "string(123456789012345678)": "the number 123456789012345680 as text",
  "sum(//no)": "the function sum()",
  "text()": "the node test text()",
  "true()//": "a path from a value that is no node",
  "true()/a": "a path from a value that is no node",
  "x:": "the node test ()",
};

test("each case gives what JDOM and Jaxen give", () => {
  assert.equal(golden.cases.length, CASES.length);
  const refused: Record<string, string> = {};
  const wrong: string[] = [];
  CASES.forEach((c, i) => {
    const { id, ...expected } = golden.cases[i];
    assert.equal(id, c.id);
    let actual: unknown;
    try {
      actual = run(c);
    } catch (e) {
      const m = /^XPath: (.*) is not in the port/.exec((e as Error).message);
      if (m === null) throw new Error(`${id}: ${c.expr}`, { cause: e });
      refused[c.expr!] = m[1];
      return;
    }
    if (JSON.stringify(actual) !== JSON.stringify(expected)) wrong.push(`${id} ${JSON.stringify(c.expr)}\n  original ${JSON.stringify(expected)}\n  port     ${JSON.stringify(actual)}`);
  });
  assert.deepEqual(wrong, []);
  assert.deepEqual(refused, NOT_IN_PORT);
});

test("a name has the characters Jaxen takes for one, of all 65,536", () => {
  const ranges = (is: (c: number) => boolean): number[] => {
    const out: number[] = [];
    for (let c = 0, was = false; c <= 65536; c++) {
      const now = c < 65536 && is(c);
      if (now !== was) out.push(now ? c : c - 1);
      was = now;
    }
    return out;
  };
  assert.deepEqual({ start: ranges(isNCNameStart), name: ranges(isNCName) }, golden.chars);
});
