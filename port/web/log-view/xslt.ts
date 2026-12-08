/**
 * The log view's XSLT (docs/design/page-host.md, "The log view"): XSLT 1.0 as the suite's two log stylesheets
 * (TestSuite/xsl/LogMessageTranslater{Detailed,Summary}.xsl) use it, and nothing more. Current Chrome has no
 * XSLT, so the port's service worker runs a log's stylesheet itself, as IE did when it opened the log.
 *
 * Supported: xsl:stylesheet (version 1.0) holding xsl:output (method, encoding) and xsl:template (match "/" or an
 * element name); in templates, literal result elements with literal attributes, text, xsl:apply-templates
 * (with or without select), xsl:if, xsl:value-of (disable-output-escaping), xsl:variable (select or content)
 * and xsl:attribute (a literal name). XPath: ".", "/", a child name, "//" and a name, "@" and a name, string
 * literals, variable references, "|", "=", "!=", and the functions not() and concat(). Anything else in a
 * stylesheet, or a dynamic error in one, throws Unsupported, and the worker serves the log as it is.
 */
import { type XAttr, type XChild, type XElement, type XNode, type XRoot, isNameChar, isNameStart, stringValue } from "./xml.ts";

export const XSLT_NS = "http://www.w3.org/1999/XSL/Transform";

export class Unsupported extends Error {}

// ---------------------------------------------------------------------------------------------------------
// XPath

export type Expr =
  | { readonly op: "root" }
  | { readonly op: "self" }
  | { readonly op: "child"; readonly name: string }
  | { readonly op: "descendant"; readonly name: string }
  | { readonly op: "attribute"; readonly name: string }
  | { readonly op: "literal"; readonly value: string }
  | { readonly op: "variable"; readonly name: string }
  | { readonly op: "union"; readonly parts: readonly Expr[] }
  | { readonly op: "=" | "!="; readonly left: Expr; readonly right: Expr }
  | { readonly op: "not"; readonly arg: Expr }
  | { readonly op: "concat"; readonly args: readonly Expr[] };

type Token = { readonly t: "punct"; readonly v: string } | { readonly t: "name"; readonly v: string } | { readonly t: "literal"; readonly v: string } | { readonly t: "var"; readonly v: string };

/** The NCName at the start of a string, as RegExp.exec would answer it, or null. */
const NCNAME = {
  exec(s: string): [string] | null {
    const first = s.codePointAt(0);
    if (first === undefined || first === 0x3a || !isNameStart(first)) return null;
    let i = first > 0xffff ? 2 : 1;
    for (;;) {
      const c = s.codePointAt(i);
      if (c === undefined || c === 0x3a || !isNameChar(c)) break;
      i += c > 0xffff ? 2 : 1;
    }
    return [s.slice(0, i)];
  },
};

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      i++;
      continue;
    }
    if (src.startsWith("//", i) || src.startsWith("!=", i)) {
      out.push({ t: "punct", v: src.slice(i, i + 2) });
      i += 2;
      continue;
    }
    if ("()|=/.@,".includes(ch)) {
      if (ch === "." && src[i + 1] === ".") throw new Unsupported(`XPath "${src}": ".." is not supported`);
      out.push({ t: "punct", v: ch });
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const end = src.indexOf(ch, i + 1);
      if (end < 0) throw new Unsupported(`XPath "${src}": a literal without its closing quote`);
      out.push({ t: "literal", v: src.slice(i + 1, end) });
      i = end + 1;
      continue;
    }
    if (ch === "$") {
      const m = NCNAME.exec(src.slice(i + 1));
      if (m === null) throw new Unsupported(`XPath "${src}": a variable reference without a name`);
      out.push({ t: "var", v: m[0] });
      i += 1 + m[0].length;
      continue;
    }
    const m = NCNAME.exec(src.slice(i));
    if (m === null) throw new Unsupported(`XPath "${src}": "${ch}" is not supported`);
    if (src[i + m[0].length] === ":") throw new Unsupported(`XPath "${src}": qualified names and axes are not supported`);
    out.push({ t: "name", v: m[0] });
    i += m[0].length;
  }
  return out;
}

/** Parses the XPath subset the log stylesheets use. Throws Unsupported for anything else. */
export function parseXPath(src: string): Expr {
  const tokens = tokenize(src);
  let k = 0;
  const peek = (): Token | undefined => tokens[k];
  const isPunct = (v: string): boolean => peek()?.t === "punct" && peek()!.v === v;
  const expect = (v: string): void => {
    if (!isPunct(v)) throw new Unsupported(`XPath "${src}": "${v}" was expected`);
    k++;
  };
  const name = (): string => {
    const t = peek();
    if (t?.t !== "name") throw new Unsupported(`XPath "${src}": a name was expected`);
    k++;
    return t.v;
  };
  const primary = (): Expr => {
    const t = peek();
    if (t === undefined) throw new Unsupported(`XPath "${src}": an expression was expected`);
    if (t.t === "literal") {
      k++;
      return { op: "literal", value: t.v };
    }
    if (t.t === "var") {
      k++;
      return { op: "variable", name: t.v };
    }
    if (t.t === "punct") {
      if (t.v === ".") {
        k++;
        return { op: "self" };
      }
      if (t.v === "@") {
        k++;
        return { op: "attribute", name: name() };
      }
      if (t.v === "//") {
        k++;
        return { op: "descendant", name: name() };
      }
      if (t.v === "/") {
        k++;
        if (peek() !== undefined && peek()!.t === "name") throw new Unsupported(`XPath "${src}": absolute location paths with steps are not supported`);
        return { op: "root" };
      }
      throw new Unsupported(`XPath "${src}": "${t.v}" is not supported here`);
    }
    k++;
    if (isPunct("(")) {
      k++;
      const args: Expr[] = [];
      if (!isPunct(")")) {
        args.push(expr());
        while (isPunct(",")) {
          k++;
          args.push(expr());
        }
      }
      expect(")");
      if (t.v === "not" && args.length === 1) return { op: "not", arg: args[0] };
      if (t.v === "concat" && args.length >= 2) return { op: "concat", args };
      throw new Unsupported(`XPath "${src}": the function ${t.v}() with ${args.length} arguments is not supported`);
    }
    if (["and", "or", "div", "mod"].includes(t.v) && k > 1) throw new Unsupported(`XPath "${src}": the operator "${t.v}" is not supported`);
    return { op: "child", name: t.v };
  };
  const path = (): Expr => {
    const e = primary();
    if (isPunct("/") || isPunct("//") || isPunct("(") || isPunct("@")) throw new Unsupported(`XPath "${src}": location paths of more than one step are not supported`);
    return e;
  };
  const union = (): Expr => {
    const parts = [path()];
    while (isPunct("|")) {
      k++;
      parts.push(path());
    }
    return parts.length === 1 ? parts[0] : { op: "union", parts };
  };
  const expr = (): Expr => {
    let left = union();
    while (isPunct("=") || isPunct("!=")) {
      const op = peek()!.v as "=" | "!=";
      k++;
      left = { op, left, right: union() };
    }
    return left;
  };
  const e = expr();
  if (k !== tokens.length) throw new Unsupported(`XPath "${src}": "${tokens[k].v}" is not supported here`);
  return e;
}

/** A pattern: "/" or an element name, with XPath white space around it allowed ("message  "). */
export type Pattern = { readonly kind: "root" } | { readonly kind: "name"; readonly name: string };

export function parsePattern(src: string): Pattern {
  const p = src.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, "");
  if (p === "/") return { kind: "root" };
  const m = NCNAME.exec(p);
  if (m !== null && m[0] === p) return { kind: "name", name: p };
  throw new Unsupported(`pattern "${src}" is not supported`);
}

// ---------------------------------------------------------------------------------------------------------
// The stylesheet

export type Instr =
  | { readonly kind: "literal"; readonly name: string; readonly attrs: readonly (readonly [string, string])[]; readonly body: readonly Instr[] }
  | { readonly kind: "text"; readonly value: string }
  | { readonly kind: "apply-templates"; readonly select: Expr | null }
  | { readonly kind: "if"; readonly test: Expr; readonly body: readonly Instr[] }
  | { readonly kind: "value-of"; readonly select: Expr; readonly doe: boolean }
  | { readonly kind: "variable"; readonly name: string; readonly select: Expr | null; readonly body: readonly Instr[] }
  | { readonly kind: "attribute"; readonly name: string; readonly body: readonly Instr[] };

export interface Template {
  readonly match: Pattern;
  readonly body: readonly Instr[];
}

export interface Stylesheet {
  readonly method: "html" | "xml";
  readonly templates: readonly Template[];
}

const isWhite = (s: string): boolean => /^[ \t\r\n]*$/.test(s);

function attrsOf(el: XElement, allowed: readonly string[], required: readonly string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const a of el.attrs) {
    if (!allowed.includes(a.name)) throw new Unsupported(`xsl:${el.local}: the attribute ${a.name} is not supported`);
    out.set(a.name, a.value);
  }
  for (const r of required) if (!out.has(r)) throw new Unsupported(`xsl:${el.local}: the attribute ${r} is required`);
  return out;
}

function compileBody(children: readonly XChild[]): Instr[] {
  const out: Instr[] = [];
  for (const c of children) {
    if (c.kind === "comment" || c.kind === "pi") continue;
    if (c.kind === "text") {
      // White space only text in a stylesheet is stripped (XSLT 1.0 section 3.4); other text is kept as written.
      if (!isWhite(c.value)) out.push({ kind: "text", value: c.value });
      continue;
    }
    out.push(compileElement(c));
  }
  return out;
}

function compileElement(el: XElement): Instr {
  if (el.uri !== XSLT_NS) {
    if (el.name.includes(":")) throw new Unsupported(`the literal result element ${el.name} has a prefix`);
    for (const [p, uri] of el.namespaces) {
      if (uri !== XSLT_NS) throw new Unsupported(`the namespace ${p === "" ? "(default)" : p} on a literal result element is not supported`);
    }
    const attrs: [string, string][] = [];
    for (const a of el.attrs) {
      if (a.name.includes(":")) throw new Unsupported(`the attribute ${a.name} on a literal result element is not supported`);
      if (a.value.includes("{") || a.value.includes("}")) throw new Unsupported(`attribute value templates are not supported (${a.name}="${a.value}")`);
      attrs.push([a.name, a.value]);
    }
    return { kind: "literal", name: el.name, attrs, body: compileBody(el.children) };
  }
  switch (el.local) {
    case "apply-templates": {
      const a = attrsOf(el, ["select"], []);
      if (compileBody(el.children).length > 0) throw new Unsupported("xsl:apply-templates with content is not supported");
      return { kind: "apply-templates", select: a.has("select") ? parseXPath(a.get("select")!) : null };
    }
    case "if": {
      const a = attrsOf(el, ["test"], ["test"]);
      return { kind: "if", test: parseXPath(a.get("test")!), body: compileBody(el.children) };
    }
    case "value-of": {
      const a = attrsOf(el, ["select", "disable-output-escaping"], ["select"]);
      const doe = a.get("disable-output-escaping") ?? "no";
      if (doe !== "yes" && doe !== "no") throw new Unsupported(`xsl:value-of disable-output-escaping="${doe}"`);
      if (compileBody(el.children).length > 0) throw new Unsupported("xsl:value-of with content");
      return { kind: "value-of", select: parseXPath(a.get("select")!), doe: doe === "yes" };
    }
    case "variable": {
      const a = attrsOf(el, ["name", "select"], ["name"]);
      const body = compileBody(el.children);
      if (a.has("select") && body.length > 0) throw new Unsupported("xsl:variable with both select and content");
      const n = a.get("name")!;
      if (NCNAME.exec(n)?.[0] !== n) throw new Unsupported(`xsl:variable name="${n}"`);
      return { kind: "variable", name: n, select: a.has("select") ? parseXPath(a.get("select")!) : null, body };
    }
    case "attribute": {
      const a = attrsOf(el, ["name"], ["name"]);
      const n = a.get("name")!;
      if (NCNAME.exec(n)?.[0] !== n) throw new Unsupported(`xsl:attribute name="${n}"`);
      return { kind: "attribute", name: n, body: compileBody(el.children) };
    }
    default:
      throw new Unsupported(`xsl:${el.local} is not supported`);
  }
}

/** Compiles a parsed stylesheet. Throws Unsupported for any construct outside the supported set. */
export function compileStylesheet(doc: XRoot): Stylesheet {
  const top = doc.children.find((c): c is XElement => c.kind === "element");
  if (top === undefined || top.uri !== XSLT_NS || (top.local !== "stylesheet" && top.local !== "transform")) {
    throw new Unsupported("not an XSLT stylesheet (literal result element stylesheets are not supported)");
  }
  const a = attrsOf(top, ["version"], ["version"]);
  if (a.get("version") !== "1.0") throw new Unsupported(`version="${a.get("version")}"`);
  let method: "html" | "xml" | null = null;
  const templates: Template[] = [];
  for (const c of top.children) {
    if (c.kind === "comment" || c.kind === "pi") continue;
    if (c.kind === "text") {
      if (!isWhite(c.value)) throw new Unsupported("text at the top level of a stylesheet");
      continue;
    }
    if (c.uri !== XSLT_NS) throw new Unsupported(`top-level element ${c.name} is not supported`);
    if (c.local === "output") {
      const o = attrsOf(c, ["method", "encoding"], []);
      const m = o.get("method") ?? "html";
      if (m !== "html" && m !== "xml") throw new Unsupported(`xsl:output method="${m}"`);
      method = m;
      continue;
    }
    if (c.local === "template") {
      const t = attrsOf(c, ["match"], ["match"]);
      templates.push({ match: parsePattern(t.get("match")!), body: compileBody(c.children) });
      continue;
    }
    throw new Unsupported(`xsl:${c.local} is not supported`);
  }
  // With no xsl:output method, the output is html only when the result's first element is html; the log
  // stylesheets name it, and the default is not needed.
  if (method === null) throw new Unsupported("a stylesheet without xsl:output method");
  return { method, templates };
}

// ---------------------------------------------------------------------------------------------------------
// The transformation

export interface RElement {
  readonly kind: "element";
  readonly name: string;
  readonly attrs: [string, string][];
  readonly children: RNode[];
}
export interface RText {
  readonly kind: "text";
  readonly value: string;
  /** disable-output-escaping="yes" */
  readonly raw: boolean;
}
export type RNode = RElement | RText;

type Value = { readonly t: "nodes"; readonly nodes: readonly XNode[] } | { readonly t: "string"; readonly v: string } | { readonly t: "boolean"; readonly v: boolean } | { readonly t: "rtf"; readonly v: string };

type Env = ReadonlyMap<string, Value>;

function toStringValue(v: Value): string {
  switch (v.t) {
    case "nodes":
      return v.nodes.length === 0 ? "" : stringValue(v.nodes[0]);
    case "boolean":
      return v.v ? "true" : "false";
    default:
      return v.v;
  }
}

function toBoolean(v: Value): boolean {
  switch (v.t) {
    case "nodes":
      return v.nodes.length > 0;
    case "string":
      return v.v.length > 0;
    case "boolean":
      return v.v;
    case "rtf":
      // A result tree fragment is a node-set of one root node (XSLT 1.0 section 11.1): always true.
      return true;
  }
}

/** The string-values of a node-set, or of a result tree fragment taken as one; null for other values. */
function strings(v: Value): string[] | null {
  if (v.t === "nodes") return v.nodes.map(stringValue);
  if (v.t === "rtf") return [v.v];
  return null;
}

function compare(op: "=" | "!=", a: Value, b: Value): boolean {
  const eq = (x: string, y: string): boolean => (op === "=" ? x === y : x !== y);
  const sa = strings(a);
  const sb = strings(b);
  // XPath 1.0 section 3.4.
  if (sa !== null && sb !== null) return sa.some((x) => sb.some((y) => eq(x, y)));
  if (sa !== null || sb !== null) {
    const set = (sa ?? sb)!;
    const other = sa !== null ? b : a;
    if (other.t === "boolean") return op === "=" ? toBoolean(sa !== null ? a : b) === other.v : toBoolean(sa !== null ? a : b) !== other.v;
    return set.some((x) => eq(x, toStringValue(other)));
  }
  if (a.t === "boolean" || b.t === "boolean") return op === "=" ? toBoolean(a) === toBoolean(b) : toBoolean(a) !== toBoolean(b);
  return eq(toStringValue(a), toStringValue(b));
}

function rootOf(n: XNode): XRoot {
  let p: XNode = n;
  while (p.kind !== "root") p = p.parent;
  return p;
}

function evaluate(e: Expr, node: XNode, env: Env): Value {
  switch (e.op) {
    case "root":
      return { t: "nodes", nodes: [rootOf(node)] };
    case "self":
      return { t: "nodes", nodes: [node] };
    case "child":
      return { t: "nodes", nodes: node.kind === "root" || node.kind === "element" ? node.children.filter((c) => c.kind === "element" && c.name === e.name) : [] };
    case "descendant": {
      const out: XNode[] = [];
      const walk = (p: XRoot | XElement): void => {
        for (const c of p.children) {
          if (c.kind !== "element") continue;
          if (c.name === e.name) out.push(c);
          walk(c);
        }
      };
      walk(rootOf(node));
      return { t: "nodes", nodes: out };
    }
    case "attribute":
      return { t: "nodes", nodes: node.kind === "element" ? node.attrs.filter((a: XAttr) => a.name === e.name) : [] };
    case "literal":
      return { t: "string", v: e.value };
    case "variable": {
      const v = env.get(e.name);
      if (v === undefined) throw new Unsupported(`the variable $${e.name} is not in scope`);
      return v;
    }
    case "union": {
      const all = new Set<XNode>();
      for (const p of e.parts) {
        const v = evaluate(p, node, env);
        if (v.t !== "nodes") throw new Unsupported("a union of values that are not node-sets");
        for (const n of v.nodes) all.add(n);
      }
      return { t: "nodes", nodes: [...all].sort((x, y) => x.order - y.order) };
    }
    case "=":
    case "!=":
      return { t: "boolean", v: compare(e.op, evaluate(e.left, node, env), evaluate(e.right, node, env)) };
    case "not":
      return { t: "boolean", v: !toBoolean(evaluate(e.arg, node, env)) };
    case "concat":
      return { t: "string", v: e.args.map((a) => toStringValue(evaluate(a, node, env))).join("") };
  }
}

function matches(p: Pattern, n: XNode): boolean {
  return p.kind === "root" ? n.kind === "root" : n.kind === "element" && n.name === p.name;
}

/** Runs a stylesheet on a document: the result tree's top-level nodes. */
export function transform(sheet: Stylesheet, doc: XRoot): RNode[] {
  const out: RNode[] = [];
  const applyTo = (nodes: readonly XNode[], into: RNode[]): void => {
    for (const n of nodes) {
      // Of the templates that match, the last one in the stylesheet (they all have the same priority here).
      let t: Template | undefined;
      for (const c of sheet.templates) if (matches(c.match, n)) t = c;
      if (t !== undefined) {
        run(t.body, n, new Map(), into, null);
        continue;
      }
      // The built-in template rules (section 5.8).
      if (n.kind === "root" || n.kind === "element") applyTo(n.children, into);
      else if (n.kind === "text" || n.kind === "attr") into.push({ kind: "text", value: n.value, raw: false });
    }
  };
  const run = (body: readonly Instr[], node: XNode, env: Env, into: RNode[], owner: RElement | null): void => {
    let scope = env;
    for (const ins of body) {
      switch (ins.kind) {
        case "literal": {
          const el: RElement = { kind: "element", name: ins.name, attrs: ins.attrs.map(([n, v]) => [n, v] as [string, string]), children: [] };
          into.push(el);
          run(ins.body, node, scope, el.children, el);
          break;
        }
        case "text":
          into.push({ kind: "text", value: ins.value, raw: false });
          break;
        case "apply-templates": {
          let nodes: readonly XNode[];
          if (ins.select === null) nodes = node.kind === "root" || node.kind === "element" ? node.children : [];
          else {
            const v = evaluate(ins.select, node, scope);
            if (v.t !== "nodes") throw new Unsupported("xsl:apply-templates select is not a node-set");
            nodes = v.nodes;
          }
          applyTo(nodes, into);
          break;
        }
        case "if":
          if (toBoolean(evaluate(ins.test, node, scope))) run(ins.body, node, scope, into, owner);
          break;
        case "value-of": {
          const s = toStringValue(evaluate(ins.select, node, scope));
          if (s !== "") into.push({ kind: "text", value: s, raw: ins.doe });
          break;
        }
        case "variable": {
          let v: Value;
          if (ins.select !== null) v = evaluate(ins.select, node, scope);
          else {
            const frag: RNode[] = [];
            run(ins.body, node, scope, frag, null);
            v = { t: "rtf", v: textOf(frag) };
          }
          scope = new Map(scope).set(ins.name, v);
          break;
        }
        case "attribute": {
          if (owner === null || into !== owner.children || owner.children.length > 0) throw new Unsupported("xsl:attribute not at the start of an element's content");
          const frag: RNode[] = [];
          run(ins.body, node, scope, frag, null);
          if (frag.some((f) => f.kind !== "text")) throw new Unsupported("xsl:attribute content that is not text");
          const value = textOf(frag);
          const at = owner.attrs.findIndex(([n]) => n === ins.name);
          if (at >= 0) owner.attrs[at] = [ins.name, value];
          else owner.attrs.push([ins.name, value]);
          break;
        }
      }
    }
  };
  applyTo([doc], out);
  return out;
}

function textOf(nodes: readonly RNode[]): string {
  return nodes.map((n) => (n.kind === "text" ? n.value : textOf(n.children))).join("");
}

// ---------------------------------------------------------------------------------------------------------
// HTML output (XSLT 1.0 section 16.2)

const VOID = new Set(["area", "base", "basefont", "br", "col", "frame", "hr", "img", "input", "isindex", "link", "meta", "param"]);

function escapeText(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** The attributes whose values are URIs in HTML 4.0, %-escaped by the html output method (section 16.2). */
const URI_ATTRS = new Set(["href", "src", "action", "background", "cite", "classid", "codebase", "data", "longdesc", "profile", "usemap"]);

/**
 * An attribute value. In a URI attribute each non-ASCII character is written as its UTF-8 bytes in %HH, and
 * nothing else is escaped: MSXML 3.0 and 6.0, run through COM on 2026-12-08 (docs/design/page-host.md D11),
 * wrote "caf%C3%A9" and kept the newline that starts the log stylesheets' link href ("\n    ./" and the file)
 * as it is. The JDK's XSLTC also escapes control characters, which makes that newline "%0A" and the link one
 * that names no file.
 */
function escapeAttr(name: string, s: string): string {
  const v = s.replace(/&(?!\{)/g, "&amp;").replace(/"/g, "&quot;");
  if (!URI_ATTRS.has(name.toLowerCase())) return v;
  let out = "";
  for (const ch of v) {
    if (ch.codePointAt(0)! < 0x80) out += ch;
    else for (const b of new TextEncoder().encode(ch)) out += "%" + b.toString(16).toUpperCase().padStart(2, "0");
  }
  return out;
}

/** Serializes a result tree with the html output method (no document type, no indentation). */
export function serializeHtml(nodes: readonly RNode[]): string {
  let out = "";
  const walk = (ns: readonly RNode[]): void => {
    for (const n of ns) {
      if (n.kind === "text") {
        out += n.raw ? n.value : escapeText(n.value);
        continue;
      }
      out += "<" + n.name;
      for (const [k, v] of n.attrs) out += ` ${k}="${escapeAttr(k, v)}"`;
      out += ">";
      if (VOID.has(n.name.toLowerCase())) continue;
      walk(n.children);
      out += `</${n.name}>`;
    }
  };
  walk(nodes);
  return out;
}
