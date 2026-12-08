/**
 * The Content Package content golden (oracle/cp-content.golden.json, scripts/cp-content-golden.ts,
 * oracle/cp-content.js; docs/design/cp-xml.md section 5) holds together. With oracle/cp-parse.golden.json it
 * is what the port's Xerces (step 2 on) is compared with; these check the record, not the port:
 *  - it was made as documented, over the same inputs as the parse golden, and holds no machine path;
 *  - each SAX stream is a well-nested parse: a well-formed input runs to endDocument, a malformed one stops
 *    at its fatal error; the Locator never moves back (inside an internal entity it reports -1);
 *  - its errors, results and exceptions are the parse golden's, for the same parse;
 *  - the raw DOM (Xerces's DOMParser set up as ADLDOMParser's, kept as a digest) is, node for node, the tree
 *    the SAX stream describes (test/lib/sax-tree.ts), partial trees of malformed inputs included, and its
 *    ErrorHandler calls are the parse golden's ADLDOMParser events;
 *  - ADLDOMParser's own Document exists exactly for the well-formed inputs, and is the raw one pruned:
 *    no whitespace-only text, no comments, its elements a subsequence of the raw tree's.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CP_CONTENT_GOLDEN_PATH, treeDigest, type CpContentGolden, type CpContentInput, type DomNode } from "../scripts/cp-content-golden.ts";
import { CP_PARSE_GOLDEN_PATH, FLAGS, type CpParseGolden } from "../scripts/cp-parse-golden.ts";
import { MUTATIONS } from "../scripts/cp-parse-corpus.ts";
import { treeFromSax } from "./lib/sax-tree.ts";

const text = readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8");
const golden = JSON.parse(text) as CpContentGolden;
const parse = JSON.parse(readFileSync(CP_PARSE_GOLDEN_PATH, "utf8")) as CpParseGolden;
const parseById = new Map(parse.inputs.map((i) => [i.id, i]));
const ERRORS = /^(warning|error|fatalError)$/;

function kids(n: DomNode): DomNode[] {
  return (n[0] === "E" ? n[6] : n[0] === "&" ? n[2] : n[0] === "#" ? n[1] : []) as DomNode[];
}
function nodes(n: DomNode, out: DomNode[] = []): DomNode[] {
  out.push(n);
  for (const c of kids(n)) nodes(c, out);
  return out;
}

test("the golden was made as documented", () => {
  assert.equal(golden.format, 1);
  assert.deepEqual(golden.flags, FLAGS);
  assert.deepEqual(golden.requests, { xmlXsd: 0, refused: [] });
  assert.deepEqual(golden.mutations, MUTATIONS.map((m) => ({ id: m.id, about: m.about })));
  assert.deepEqual(golden.inputs.map((i) => i.id), parse.inputs.map((i) => i.id));
  assert.equal(golden.inputs.length, 215);
  assert.equal(/(^|[^A-Za-z])[A-Za-z]:(\\\\|\/)(?!\/)/.exec(text), null);
  assert.equal(/cp-parse-[A-Za-z0-9]{6}[\\/]/.exec(text), null);
});

test("each SAX stream is a well-nested parse that ends at endDocument or at its fatal error", () => {
  let elements = 0;
  for (const i of golden.inputs) {
    const ev = i.sax.events;
    if (i.sax.thrown !== null) {
      assert.deepEqual(ev, [], i.id);
      continue;
    }
    assert.deepEqual(ev.slice(0, 2).map((e) => e[0]), ["locator", "startDocument"], i.id);
    const open: string[] = [];
    let prefixes = 0;
    for (const e of ev) {
      if (e[0] === "startElement") open.push(e[5] as string);
      if (e[0] === "endElement") assert.equal(open.pop(), e[5], i.id);
      if (e[0] === "startPrefixMapping") prefixes++;
      if (e[0] === "endPrefixMapping") prefixes--;
    }
    elements += ev.filter((e) => e[0] === "startElement").length;
    const last = ev[ev.length - 1][0];
    if (i.sax.result === true) {
      assert.equal(last, "endDocument", i.id);
      assert.deepEqual([open, prefixes], [[], 0], i.id);
    } else {
      assert.equal(last, "fatalError", i.id);
      assert.ok(!ev.some((e) => e[0] === "endDocument"), i.id);
    }
  }
  assert.ok(elements > 16000, `${elements} elements`);
});

test("the Locator never moves back; it reports -1 only inside an internal entity", () => {
  for (const i of golden.inputs) {
    let at: [number, number] = [0, 0];
    let entity = 0;
    for (const e of i.sax.events) {
      if (e[0] === "startEntity") entity++;
      if (e[1] < 0) {
        assert.ok(entity > 0, `${i.id} ${e[0]}`);
      } else {
        assert.ok(e[1] > at[0] || (e[1] === at[0] && e[2] >= at[1]), `${i.id} ${e[0]} ${e[1]}:${e[2]} after ${at[0]}:${at[1]}`);
        at = [e[1], e[2]];
      }
      if (e[0] === "endEntity") entity--;
    }
  }
});

test("the SAX errors, results and exceptions are the parse golden's", () => {
  for (const i of golden.inputs) {
    const p = parseById.get(i.id)!;
    assert.deepEqual([i.sax.result, i.sax.thrown], [p.sax.result, p.sax.thrown], i.id);
    const errors = i.sax.events.filter((e) => ERRORS.test(e[0])).map((e) => [e[0], e[3], e[4], e[5]]);
    assert.deepEqual(errors, p.sax.events.map((e) => e.slice(0, 4)), i.id);
  }
});

test("the raw DOM is the tree the SAX stream describes, node for node", () => {
  let compared = 0;
  for (const i of golden.inputs) {
    if (i.raw.tree === null) continue;
    assert.equal(treeDigest(treeFromSax(i.sax.events)), i.raw.tree, i.id);
    compared++;
  }
  assert.equal(compared, 214); // all but WF-13, whose empty file gives no InputSource
  const all = golden.inputs.flatMap((i) => (i.raw.tree ? nodes(treeFromSax(i.sax.events)) : []));
  const count = (k: string) => all.filter((n) => n[0] === k).length;
  // Each kind of node the tree builder makes is present, so each is compared.
  for (const k of ["#", "E", "T", "!", "C", "D", "&"]) assert.ok(count(k) > 0, k);
});

test("the raw DOM's ErrorHandler calls are the parse golden's ADLDOMParser events", () => {
  for (const i of golden.inputs) {
    const p = parseById.get(i.id)!;
    assert.deepEqual(i.raw.events, p.dom.events.map((e) => e.slice(0, 4)), i.id);
    // DOMParser.parse throws the fatal error after its handler returns; ADLDOMParser catches it. An
    // exception ADLDOMParser does not catch (WF-13's) is the same on both.
    const fatal = i.raw.events.filter((e) => e[0] === "fatalError");
    assert.equal(i.raw.thrown, fatal.length ? `org.xml.sax.SAXParseException: ${fatal[fatal.length - 1][1]}` : p.dom.thrown, i.id);
  }
});

test("ADLDOMParser's Document exists for the well-formed inputs, and is the raw one pruned", () => {
  const isWs = (n: DomNode) => n[0] === "T" && /^\s*$/.test(n[1] as string);
  const names = (n: DomNode) => nodes(n).filter((x) => x[0] === "E").map((x) => `${x[2]} ${x[4]}`);
  const subsequence = (a: string[], b: string[]) => {
    let j = 0;
    for (const x of b) if (j < a.length && a[j] === x) j++;
    return j === a.length;
  };
  let pruned = 0;
  for (const i of golden.inputs) {
    const p = parseById.get(i.id)!;
    assert.equal(i.dom.tree !== null, p.dom.wellformed, i.id);
    if (i.dom.tree === null) continue;
    const dom = nodes(i.dom.tree);
    assert.ok(!dom.some((n) => isWs(n) || n[0] === "!"), i.id);
    // The raw tree, rebuilt from the SAX record (its digest is checked above).
    const raw = treeFromSax(i.sax.events);
    assert.ok(subsequence(names(i.dom.tree), names(raw)), i.id);
    // No manifest in this corpus has an extension element for ADL to remove: the elements are all kept.
    assert.deepEqual(names(i.dom.tree), names(raw), i.id);
    if (nodes(raw).some((n) => isWs(n) || n[0] === "!")) pruned++;
  }
  // Every package's raw tree has whitespace-only text (or comments) that ADL removed.
  assert.equal(pruned, 195);
});

test("the inputs the parse golden finds not well-formed are the ones without an ADL Document", () => {
  const notWellFormed = (i: CpContentInput) => parseById.get(i.id)!.dom.wellformed === false;
  assert.equal(golden.inputs.filter(notWellFormed).length, 20);
  assert.equal(golden.inputs.filter((i) => i.dom.tree === null).length, 20);
});
