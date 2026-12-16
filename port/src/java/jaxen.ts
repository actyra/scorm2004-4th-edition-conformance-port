/*
 $Id: LICENSE.txt,v 1.5 2006/02/05 21:49:04 elharo Exp $

 Copyright 2003-2006 The Werken Company. All Rights Reserved.
 
 Redistribution and use in source and binary forms, with or without
 modification, are permitted provided that the following conditions are
 met:

  * Redistributions of source code must retain the above copyright
    notice, this list of conditions and the following disclaimer.

  * Redistributions in binary form must reproduce the above copyright
    notice, this list of conditions and the following disclaimer in the
    documentation and/or other materials provided with the distribution.

  * Neither the name of the Jaxen Project nor the names of its
    contributors may be used to endorse or promote products derived 
    from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS
IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED
TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A
PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT OWNER
OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL,
EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO,
PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR
PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF
LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING
NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

 */
// Derived from Jaxen 1.1.1 (http://jaxen.org/), under the license above: rewritten in TypeScript as far as the port
// needs it, so changed from the original. License: third-party/jaxen-1.1.1/LICENSE.txt; see NOTICE.
// org.jdom.xpath.XPath of JDOM 1.1 (see jdom.ts), over Jaxen 1.1.1 (lib/jaxen-1.1.1.jar), for ADL's
// SchematronValidationDOMParser. A shim (docs/design/cp-xml.md section 4).
//
// ADL puts identifiers from the manifest into its expressions, between single quotes. An identifier with such a quote
// ends the literal early, and the rest of it is read as part of the expression. So the lexer and the parser are Jaxen's
// whole (XPathLexer, XPathReader): what they refuse, and with which message, is what ADL's code sees. Evaluation has
// what ADL's own expressions need and what else an identifier could plausibly bring in. The rest is refused by a plain
// error that names it (notInPort), never answered in another way.
//
// Kept as the original has them:
// - A literal that does not end is the end of the expression: "Unexpected ''".
// - "and", "or", "div" and "mod" are taken from the front of a longer name: "a' order" is "or" and "der".
// - A predicate on a string, number or boolean is read and has no effect.
// - Numbers are compared by Double.equals and compareTo: 0 is not -0, but greater.
// - What follows "|" is a whole expression: "a | b = c" is "a | (b = c)".
// - A prefix that is not declared is an error only when there is a node to look from; a function with such a prefix is
//   looked up without it.
import { JdomAttribute, JdomDocument, JdomElement, JdomException, JdomNamespace, JdomText, type JdomContent } from "./jdom.ts";
import { JavaException, javaTrim } from "./runtime.ts";
import { XMLChar } from "../org/apache/xerces/util/XMLChar.ts";

export type XPathNode = JdomDocument | JdomContent | JdomAttribute;
type Value = XPathNode[] | string | number | boolean;

const notInPort = (what: string): never => {
  throw new Error(`XPath: ${what} is not in the port (src/java/jaxen.ts)`);
};
const syntax = (message: string): JavaException => new JavaException("XPathSyntaxException", message);
const unresolvable = (message: string): never => {
  throw new JavaException("UnresolvableException", message);
};

// ---- org.jaxen.saxpath.base.XPathLexer. A token's type is the text TokenTypes has for it.
type TokenType =
  | "=" | "!=" | "<" | "<=" | ">" | ">=" | "+" | "-" | "*" | "mod" | "div" | "/" | "//" | "." | ".." | "(identifier)" | "@" | "|"
  | ":" | "::" | "[" | "]" | "(" | ")" | "$" | "(literal)" | "and" | "or" | "(double)" | "," | "(eof)" | "(error)";
interface Token {
  readonly type: TokenType;
  readonly text: string;
}
/** The longest first. */
const SYMBOLS: readonly TokenType[] = ["//", "..", "::", "!=", "<=", ">=", "/", ".", ":", "<", ">", "=", "+", "-", "*", "@", "|", "[", "]", "(", ")", "$", ","];
const OPERATOR_NAMES: readonly TokenType[] = ["and", "or", "mod", "div"];
/** After these a name is a name; after any other token it is an operator's, or an error. */
const BEFORE_A_NAME: readonly TokenType[] = ["=", "!=", "<", "<=", ">", ">=", "+", "-", "*", "mod", "div", "/", "//", "@", "|", ":", "::", "[", "(", "$", "and", "or", ","];
/** org.jaxen.saxpath.base.Verifier: the characters of a name without a colon. */
export const isNCNameStart = (c: number): boolean => c !== 0x3a && XMLChar.isNameStart(c);
export const isNCName = (c: number): boolean => c !== 0x3a && XMLChar.isName(c);

/** The tokens up to the end or the first error, which the lexer then gives again and again. */
function tokens(s: string): Token[] {
  const out: Token[] = [];
  let at = 0;
  const take = (type: TokenType, length: number): void => {
    out.push({ type, text: s.slice(at, at + length) });
    at += length;
  };
  for (;;) {
    while (at < s.length && " \t\r\n".includes(s[at])) at++;
    const quote = s[at];
    if (quote === "'" || quote === '"') {
      const end = s.indexOf(quote, at + 1);
      if (end !== -1) {
        out.push({ type: "(literal)", text: s.slice(at + 1, end) });
        at = end + 1;
        continue;
      }
      at = s.length;
    }
    if (at === s.length) {
      out.push({ type: "(eof)", text: "" });
      return out;
    }
    const number = /^(?:[0-9]+\.?[0-9]*|\.[0-9]+)/.exec(s.slice(at));
    const symbol = SYMBOLS.find((t) => s.startsWith(t, at));
    if (number !== null) take("(double)", number[0].length);
    else if (symbol !== undefined) take(symbol, symbol.length);
    else if (isNCNameStart(s.charCodeAt(at)) && (out.length === 0 || BEFORE_A_NAME.includes(out[out.length - 1].type))) {
      let end = at + 1;
      while (end < s.length && isNCName(s.charCodeAt(end))) end++;
      take("(identifier)", end - at);
    } else {
      const operator = OPERATOR_NAMES.find((t) => s.startsWith(t, at));
      if (operator === undefined) {
        out.push({ type: "(error)", text: s.slice(at) });
        return out;
      }
      take(operator, operator.length);
    }
  }
}

// ---- The expression, as Jaxen's expr package has it after simplify().
const AXES = ["child", "descendant", "parent", "ancestor", "following-sibling", "preceding-sibling", "following", "preceding", "attribute", "namespace", "self", "descendant-or-self", "ancestor-or-self"];
const NODE_TYPES = ["node", "comment", "text", "processing-instruction"];
/** The test is a name or "*", with its prefix, or a node type with "()". */
interface Step {
  readonly axis: string;
  readonly prefix: string;
  readonly test: string;
  readonly predicates: Expr[];
}
type Expr =
  | { readonly kind: "value"; readonly value: string | number }
  | { readonly kind: "variable"; readonly prefix: string; readonly name: string }
  | { readonly kind: "call"; readonly prefix: string; readonly name: string; readonly args: Expr[] }
  | { readonly kind: "filter"; readonly expr: Expr; readonly predicates: Expr[] }
  | { readonly kind: "path"; readonly from: Expr | null; readonly absolute: boolean; readonly steps: Step[] }
  | { readonly kind: "binary"; readonly op: TokenType; readonly lhs: Expr; readonly rhs: Expr }
  | { readonly kind: "negative"; readonly expr: Expr };

/** equalityExpr, relationalExpr, additiveExpr and multiplicativeExpr, each in the one before it. */
const LEVELS: readonly (readonly TokenType[])[] = [["=", "!="], ["<", ">", ">=", "<="], ["+", "-"], ["*", "div", "mod"]];
const STEP_STARTS: readonly TokenType[] = ["*", ".", "..", "(identifier)", "@"];
const EVERY_NODE: Step = { axis: "descendant-or-self", prefix: "", test: "node()", predicates: [] };

/** org.jaxen.saxpath.base.XPathReader. */
class Reader {
  private readonly tokens: Token[];
  private at = 0;
  constructor(xpath: string) {
    this.tokens = tokens(xpath);
  }
  /** The token n places on; past the last one, which is the end or an error, that one. */
  private peek(n = 0): Token {
    return this.tokens[Math.min(this.at + n, this.tokens.length - 1)];
  }
  private is(...types: readonly TokenType[]): boolean {
    return types.includes(this.peek().type);
  }
  private match(type: TokenType): string {
    const t = this.peek();
    if (t.type !== type) throw syntax(`Expected: ${type}`);
    this.at++;
    return t.text;
  }
  private unexpected(): JavaException {
    return syntax(`Unexpected '${this.peek().text}'`);
  }
  parse(): Expr {
    const e = this.expr();
    if (!this.is("(eof)")) throw this.unexpected();
    return e;
  }
  /** orExpr and andExpr group to the right. */
  private expr(): Expr {
    const lhs = this.and();
    if (!this.is("or")) return lhs;
    this.match("or");
    return { kind: "binary", op: "or", lhs, rhs: this.expr() };
  }
  private and(): Expr {
    const lhs = this.level(0);
    if (!this.is("and")) return lhs;
    this.match("and");
    return { kind: "binary", op: "and", lhs, rhs: this.and() };
  }
  /** The operators of LEVELS group to the left. */
  private level(n: number): Expr {
    if (n === LEVELS.length) return this.unary();
    let lhs = this.level(n + 1);
    while (this.is(...LEVELS[n])) {
      const op = this.peek().type;
      this.match(op);
      lhs = { kind: "binary", op, lhs, rhs: this.level(n + 1) };
    }
    return lhs;
  }
  private unary(): Expr {
    if (!this.is("-")) return this.union();
    this.match("-");
    return { kind: "negative", expr: this.unary() };
  }
  private union(): Expr {
    const lhs = this.path();
    if (!this.is("|")) return lhs;
    this.match("|");
    return { kind: "binary", op: "|", lhs, rhs: this.expr() };
  }
  private path(): Expr {
    const call = this.is("(identifier)") && ((this.peek(1).type === "(" && !NODE_TYPES.includes(this.peek().text)) || (this.peek(1).type === ":" && this.peek(3).type === "("));
    const literal = this.is("(double)", "(literal)");
    if (call || literal || this.is("(", "$")) {
      const from = this.filter();
      if (!this.is("/", "//")) return from;
      if (literal) throw syntax("Node-set expected");
      return { kind: "path", from, absolute: false, steps: this.steps(false) };
    }
    const absolute = this.is("/", "//");
    if (!absolute && !this.is(...STEP_STARTS)) throw this.unexpected();
    return { kind: "path", from: null, absolute, steps: this.steps(absolute) };
  }
  private filter(): Expr {
    const expr = this.primary();
    const predicates = this.predicates();
    return predicates.length === 0 ? expr : { kind: "filter", expr, predicates };
  }
  private primary(): Expr {
    if (this.is("(double)")) return { kind: "value", value: Number(this.match("(double)")) };
    if (this.is("(literal)")) return { kind: "value", value: this.match("(literal)") };
    if (this.is("(")) {
      this.match("(");
      const expr = this.expr();
      this.match(")");
      return expr;
    }
    const variable = this.is("$");
    if (variable) this.match("$");
    let prefix = "";
    if (this.peek(1).type === ":") {
      prefix = this.match("(identifier)");
      this.match(":");
    }
    const name = this.match("(identifier)");
    return variable ? { kind: "variable", prefix, name } : { kind: "call", prefix, name, args: this.args() };
  }
  /** A comma may end the list. */
  private args(): Expr[] {
    const args: Expr[] = [];
    this.match("(");
    while (!this.is(")")) {
      args.push(this.expr());
      if (!this.is(",")) break;
      this.match(",");
    }
    this.match(")");
    return args;
  }
  /** absoluteLocationPath, or relativeLocationPath, which begins with a slash after an expression: "(a)/b". */
  private steps(absolute: boolean): Step[] {
    const steps: Step[] = [];
    const noStep = "Expected one of '.', '..', '@', '*', <QName>";
    if (this.is("/", "//")) {
      const every = this.is("//");
      this.slash(steps);
      if (!this.is(...STEP_STARTS)) {
        if (absolute && every) throw syntax("Location path cannot end with //");
        // "/" alone is a path, and so is "(a)/" at the end of the expression.
        if (absolute || this.is("(eof)")) return steps;
        throw syntax(noStep);
      }
    }
    steps.push(this.step());
    while (this.is("/", "//")) {
      this.slash(steps);
      if (!this.is(...STEP_STARTS)) throw syntax(noStep);
      steps.push(this.step());
    }
    return steps;
  }
  private slash(steps: Step[]): void {
    if (this.is("//")) steps.push(EVERY_NODE);
    this.match(this.peek().type);
  }
  private step(): Step {
    if (this.is(".", "..")) {
      const axis = this.is(".") ? "self" : "parent";
      this.match(this.peek().type);
      return { axis, prefix: "", test: "node()", predicates: this.predicates() };
    }
    let axis = "child";
    if (this.is("@")) {
      this.match("@");
      axis = "attribute";
    } else if (this.peek(1).type === "::" && this.is("(identifier)")) {
      axis = this.peek().text;
      if (!AXES.includes(axis)) throw syntax(`Expected valid axis name instead of [${axis}]`);
      this.match("(identifier)");
      this.match("::");
    }
    if (!this.is("(identifier)", "*")) throw syntax("Expected <QName> or *");
    if (this.is("(identifier)") && this.peek(1).type === "(") {
      const type = this.match("(identifier)");
      this.match("(");
      if (!NODE_TYPES.includes(type)) throw syntax("Expected node-type");
      if (type === "processing-instruction" && this.is("(literal)")) this.match("(literal)");
      this.match(")");
      return { axis, prefix: "", test: `${type}()`, predicates: this.predicates() };
    }
    let prefix = "";
    if (this.is("(identifier)") && this.peek(1).type === ":") {
      prefix = this.match("(identifier)");
      this.match(":");
    }
    // After "prefix:" Jaxen goes on without a name when there is none. What follows is then most often an error.
    const test = this.is("(identifier)", "*") ? this.match(this.peek().type) : "()";
    return { axis, prefix, test, predicates: this.predicates() };
  }
  private predicates(): Expr[] {
    const out: Expr[] = [];
    while (this.is("[")) {
      this.match("[");
      out.push(this.expr());
      this.match("]");
    }
    return out;
  }
}

// ---- Values: org.jaxen.function.
const isNodes = (v: Value): v is XPathNode[] => Array.isArray(v);
function textOfNode(n: XPathNode): string {
  if (n instanceof JdomAttribute) return n.getValue();
  if (n instanceof JdomText) return n.text;
  if (n instanceof JdomElement) return n.content.map((c) => (c instanceof JdomElement || c instanceof JdomText ? textOfNode(c) : "")).join("");
  if (n instanceof JdomDocument) return textOfNode(n.getRootElement());
  return notInPort("the text of a comment or a processing instruction");
}
/** StringFunction.evaluate. */
function toText(v: Value): string {
  if (isNodes(v)) return v.length === 0 ? "" : textOfNode(v[0]);
  if (typeof v !== "number") return String(v);
  if (Number.isFinite(v) && !Number.isSafeInteger(v)) notInPort(`the number ${v} as text`);
  return String(v);
}
/** BooleanFunction.evaluate. */
function toBoolean(v: Value): boolean {
  if (isNodes(v)) return v.length > 0;
  return typeof v === "number" ? v !== 0 && !Number.isNaN(v) : v !== "" && v !== false;
}
/** NumberFunction.evaluate, by new Double(String): white space around it, an exponent and a type letter are accepted. */
function toNumber(v: Value): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const s = javaTrim(toText(v));
  if (/^[+-]?0[xX]/.test(s)) notInPort("a hexadecimal number");
  if (/^[+-]?Infinity$/.test(s)) return s[0] === "-" ? -Infinity : Infinity;
  const m = /^([+-]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)[fFdD]?$/.exec(s);
  return m === null ? NaN : Number(m[1]);
}
/** NormalizeSpaceFunction.normalize. */
const normalizeSpace = (s: string): string => s.replace(/[ \t\r\n]+/g, " ").replace(/^ | $/g, "");

/** What an expression is evaluated for. Outside a predicate the position is 0 and the size 1. */
interface Context {
  readonly nodes: XPathNode[];
  readonly position: number;
  readonly size: number;
}
interface XPathFunction {
  readonly least: number;
  readonly most: number;
  /** FunctionCallException's message for another number of arguments. */
  readonly refused: string;
  call(args: Value[], c: Context): Value;
}
const FUNCTIONS: ReadonlyMap<string, XPathFunction> = new Map<string, XPathFunction>([
  ["true", { least: 0, most: 0, refused: "true() requires no arguments.", call: () => true }],
  ["false", { least: 0, most: 0, refused: "false() requires no arguments.", call: () => false }],
  ["not", { least: 1, most: 1, refused: "not() requires one argument.", call: ([v]) => !toBoolean(v) }],
  ["last", { least: 0, most: 0, refused: "last() requires no arguments.", call: (_args, c) => c.size }],
  ["position", { least: 0, most: 0, refused: "position() does not take any arguments.", call: (_args, c) => c.position }],
  ["string", { least: 0, most: 1, refused: "string() takes at most argument.", call: ([v], c) => toText(v ?? c.nodes) }],
  ["number", { least: 0, most: 1, refused: "number() takes at most one argument.", call: ([v], c) => toNumber(v ?? c.nodes) }],
  ["normalize-space", { least: 0, most: 1, refused: "normalize-space() cannot have more than one argument", call: ([v], c) => normalizeSpace(toText(v ?? c.nodes)) }],
  [
    "count",
    {
      least: 1,
      most: 1,
      refused: "count() requires one argument.",
      call: ([v]) => {
        if (!isNodes(v)) throw new JavaException("FunctionCallException", "count() function can only be used for node-sets");
        return v.length;
      },
    },
  ],
]);
/** The other functions of XPathFunctionContext. */
const OTHER_FUNCTIONS = ["boolean", "ceiling", "concat", "contains", "floor", "id", "lang", "local-name", "name", "namespace-uri", "round", "starts-with", "string-length", "substring-after", "substring-before", "substring", "sum", "translate", "document", "evaluate", "lower-case", "upper-case", "ends-with"];

/** DefaultEqualityExpr and DefaultRelationalExpr, for one value of each side. */
function holds(op: TokenType, x: Value, y: Value): boolean {
  if (op === "=" || op === "!=") {
    let equal: boolean;
    if (typeof x === "boolean" || typeof y === "boolean") equal = toBoolean(x) === toBoolean(y);
    else if (typeof x === "number" || typeof y === "number") equal = !Number.isNaN(toNumber(x)) && Object.is(toNumber(x), toNumber(y));
    else equal = toText(x) === toText(y);
    return equal === (op === "=");
  }
  const m = toNumber(x);
  const n = toNumber(y);
  // Double.compareTo; with NaN the order is NaN, and nothing holds, as Jaxen has it.
  const order = m !== n ? Math.sign(m - n) : Number(Object.is(n, -0)) - Number(Object.is(m, -0));
  if (op === "<") return order < 0;
  if (op === "<=") return order <= 0;
  return op === ">" ? order > 0 : order >= 0;
}

/** One evaluation, for a context node and the document it is in. */
class Evaluation {
  private readonly prefixes: ReadonlyMap<string, string>;
  private readonly scope: JdomElement;
  private readonly top: JdomDocument | JdomElement;
  private readonly places = new Map<XPathNode, { readonly parent: XPathNode | null; readonly order: number }>();
  constructor(prefixes: ReadonlyMap<string, string>, context: JdomDocument | JdomElement) {
    this.prefixes = prefixes;
    this.scope = context instanceof JdomDocument ? context.getRootElement() : context;
    let top = context;
    while (top instanceof JdomElement && top.parent !== null) top = top.parent;
    this.top = top;
    // NodeComparator finds no order between the attributes of one element, so a sort leaves them as they are.
    const visit = (n: JdomDocument | JdomContent, parent: XPathNode | null): void => {
      const order = this.places.size;
      this.places.set(n, { parent, order });
      if (n instanceof JdomElement) for (const a of n.attributes) this.places.set(a, { parent: n, order: order + 0.5 });
      if (n instanceof JdomElement || n instanceof JdomDocument) for (const c of n.content) visit(c, n);
    };
    visit(top, null);
  }
  /** ContextSupport, then JaxenXPath.NSContext: the prefixes added, then those in scope at the context node. */
  private address(prefix: string): string | null {
    if (prefix === "") return null;
    if (prefix === "xml") return "http://www.w3.org/XML/1998/namespace";
    return this.prefixes.get(prefix) ?? this.scope.getNamespace$S(prefix)?.getURI() ?? null;
  }
  /** QualifiedName.getClarkForm. */
  private qualified(prefix: string, name: string): string {
    const uri = this.address(prefix);
    return uri === null ? name : `{${uri}}:${name}`;
  }
  evaluate(e: Expr, c: Context): Value {
    switch (e.kind) {
      case "value":
        return e.value;
      case "variable":
        return unresolvable(`Variable ${this.qualified(e.prefix, e.name)}`);
      case "call":
        return this.call(this.qualified(e.prefix, e.name), e.args, c);
      case "filter": {
        const v = this.evaluate(e.expr, c);
        return isNodes(v) ? this.filter(v, e.predicates) : v;
      }
      case "path":
        return this.path(e.from, e.absolute, e.steps, c);
      case "negative":
        return toNumber(this.evaluate(e.expr, c)) * -1;
      case "binary":
        return this.binary(e.op, e.lhs, e.rhs, c);
    }
  }
  private call(name: string, args: Expr[], c: Context): Value {
    if (OTHER_FUNCTIONS.includes(name)) notInPort(`the function ${name}()`);
    const f = FUNCTIONS.get(name) ?? unresolvable(`No Such Function ${name}`);
    const values = args.map((a) => this.evaluate(a, c));
    if (values.length < f.least || values.length > f.most) throw new JavaException("FunctionCallException", f.refused);
    return f.call(values, c);
  }
  private binary(op: TokenType, lhs: Expr, rhs: Expr, c: Context): Value {
    if (op === "or") return toBoolean(this.evaluate(lhs, c)) || toBoolean(this.evaluate(rhs, c));
    if (op === "and") return toBoolean(this.evaluate(lhs, c)) && toBoolean(this.evaluate(rhs, c));
    const x = this.evaluate(lhs, c);
    if (op === "|") {
      const noNodes = "Unions are only allowed over node-sets";
      if (!isNodes(x)) throw syntax(noNodes);
      const y = this.evaluate(rhs, c);
      if (!isNodes(y)) throw syntax(noNodes);
      return this.sort([...new Set([...x, ...y])]);
    }
    const y = this.evaluate(rhs, c);
    if (op === "+") return toNumber(x) + toNumber(y);
    if (op === "-") return toNumber(x) - toNumber(y);
    if (op === "*") return toNumber(x) * toNumber(y);
    if (op === "div") return toNumber(x) / toNumber(y);
    if (op === "mod") return toNumber(x) % toNumber(y);
    const each = (v: Value): Value[] => (isNodes(v) ? v.map((n) => [n]) : [v]);
    return each(x).some((a) => each(y).some((b) => holds(op, a, b)));
  }
  /** DefaultLocationPath: sorted when there is more than one step. */
  private path(from: Expr | null, absolute: boolean, steps: Step[], c: Context): XPathNode[] {
    let nodes = c.nodes;
    if (from !== null) {
      const v = this.evaluate(from, c);
      nodes = isNodes(v) ? v : notInPort("a path from a value that is no node");
    }
    if (absolute) {
      if (!(nodes[0] instanceof JdomElement || nodes[0] instanceof JdomDocument)) notInPort("a path from the document for a node that is no element");
      nodes = [this.top];
    }
    for (const s of steps) nodes = this.step(s, nodes);
    return steps.length > 1 ? this.sort(nodes) : nodes;
  }
  private step(s: Step, from: XPathNode[]): XPathNode[] {
    const { axis, prefix, test } = s;
    if (test.endsWith("()") && test !== "node()") return notInPort(`the node test ${test}`);
    // DefaultNameStep asks for a name on these axes without going through the nodes.
    const byName = (axis === "child" || axis === "attribute") && test !== "*";
    if (byName && from.length > 0 && prefix !== "" && this.address(prefix) === null) unresolvable(`XPath expression uses unbound namespace prefix ${prefix}`);
    const out = new Set<XPathNode>();
    for (const n of from) for (const found of this.filter(this.along(axis, n).filter((x) => this.matches(s, x)), s.predicates)) out.add(found);
    return [...out];
  }
  private along(axis: string, n: XPathNode): readonly XPathNode[] {
    const content = n instanceof JdomElement || n instanceof JdomDocument ? n.content : [];
    switch (axis) {
      case "child":
        return content;
      case "attribute":
        return n instanceof JdomElement ? n.attributes : [];
      case "self":
        return [n];
      case "parent": {
        const { parent } = this.places.get(n)!;
        return parent === null ? [] : [parent];
      }
      case "descendant":
        return content.flatMap((x) => this.along("descendant-or-self", x));
      case "descendant-or-self":
        return [n, ...this.along("descendant", n)];
      default:
        return notInPort(`the axis ${axis}`);
    }
  }
  private matches({ axis, prefix, test }: Step, n: XPathNode): boolean {
    if (test === "node()") return true;
    if (!(n instanceof JdomElement || (n instanceof JdomAttribute && axis === "attribute"))) return false;
    const uri = this.address(prefix);
    if (prefix !== "" && uri === null) unresolvable(`Cannot resolve namespace prefix '${prefix}'`);
    if (prefix === "" && test === "*") return true;
    return (test === "*" || n.getName() === test) && n.getNamespace().getURI() === (uri ?? "");
  }
  /** PredicateSet.evaluatePredicates: a number is a position. */
  private filter(nodes: readonly XPathNode[], predicates: Expr[]): XPathNode[] {
    let left = [...nodes];
    for (const p of predicates) {
      const size = left.length;
      left = left.filter((n, i) => {
        const v = this.evaluate(p, { nodes: [n], position: i + 1, size });
        return typeof v === "number" ? Math.trunc(v) === i + 1 : toBoolean(v);
      });
    }
    return left;
  }
  private sort(nodes: XPathNode[]): XPathNode[] {
    return nodes.sort((a, b) => this.places.get(a)!.order - this.places.get(b)!.order);
  }
}

/** org.jdom.xpath.XPath, by its class JaxenXPath. */
export class JdomXPath {
  private readonly text: string;
  private readonly expr: Expr;
  private readonly prefixes = new Map<string, string>();
  private constructor(text: string, expr: Expr) {
    this.text = text;
    this.expr = expr;
  }
  static newInstance(path: string): JdomXPath {
    try {
      return new JdomXPath(path, new Reader(path).parse());
    } catch (e) {
      if (e instanceof JavaException && e.isA("JaxenException")) throw new JdomException(`Invalid XPath expression: "${path}"`, e);
      throw e;
    }
  }
  addNamespace(prefix: string, uri: string): void {
    const ns = JdomNamespace.getNamespace(prefix, uri);
    this.prefixes.set(ns.getPrefix(), ns.getURI());
  }
  /** The nodes; or the value of an expression that gives none, alone in a list. */
  selectNodes(context: JdomDocument | JdomElement): (XPathNode | string | number | boolean)[] {
    try {
      const v = new Evaluation(this.prefixes, context).evaluate(this.expr, { nodes: [context], position: 0, size: 1 });
      return isNodes(v) ? v : [v];
    } catch (e) {
      if (e instanceof JavaException && e.isA("JaxenException")) throw new JdomException(`XPath error while evaluating "${this.text}": ${e.getMessage()}`, e);
      throw e;
    }
  }
}
