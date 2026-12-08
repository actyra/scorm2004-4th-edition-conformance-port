/**
 * The XML the log view reads (docs/design/page-host.md, "The log view"): a log file the suite's writers made and
 * the stylesheet its xml-stylesheet instruction names. A small non-validating parser of XML 1.0 into the XPath
 * data model (root, elements, attributes, text, comments, processing instructions), refusing what is not
 * well-formed as a browser's XML parser refuses it, so that a log the original's parser would reject (an
 * unescaped "&", markup after the root element, a log still being written) is not shown as a page either.
 *
 * Not supported, and refused as not well-formed would be: a document type declaration (the logs and the
 * stylesheets have none) and an encoding other than UTF-8 in the declaration (the text is decoded as UTF-8).
 */

export class XmlError extends Error {}

export interface XRoot {
  readonly kind: "root";
  readonly children: XChild[];
  readonly order: number;
}
export interface XElement {
  readonly kind: "element";
  /** The name as written, prefix included. */
  readonly name: string;
  /** The namespace URI of the name's prefix (or of the default namespace), "" for none. */
  readonly uri: string;
  readonly local: string;
  readonly attrs: XAttr[];
  readonly children: XChild[];
  readonly parent: XElement | XRoot;
  /** Prefixes in scope ("" for the default namespace), declarations included. */
  readonly namespaces: ReadonlyMap<string, string>;
  readonly order: number;
}
export interface XAttr {
  readonly kind: "attr";
  readonly name: string;
  readonly value: string;
  readonly parent: XElement;
  readonly order: number;
}
export interface XText {
  readonly kind: "text";
  value: string;
  readonly parent: XElement;
  readonly order: number;
}
export interface XComment {
  readonly kind: "comment";
  readonly value: string;
  readonly parent: XElement | XRoot;
  readonly order: number;
}
export interface XPI {
  readonly kind: "pi";
  readonly target: string;
  readonly data: string;
  readonly parent: XElement | XRoot;
  readonly order: number;
}
export type XChild = XElement | XText | XComment | XPI;
export type XNode = XRoot | XChild | XAttr;

const XML_NS = "http://www.w3.org/XML/1998/namespace";
/** NameStartChar of XML 1.0 (fifth edition), by code point. */
export function isNameStart(c: number): boolean {
  return (
    (c >= 0x41 && c <= 0x5a) || (c >= 0x61 && c <= 0x7a) || c === 0x5f || c === 0x3a || (c >= 0xc0 && c <= 0xd6) || (c >= 0xd8 && c <= 0xf6) ||
    (c >= 0xf8 && c <= 0x2ff) || (c >= 0x370 && c <= 0x37d) || (c >= 0x37f && c <= 0x1fff) || c === 0x200c || c === 0x200d ||
    (c >= 0x2070 && c <= 0x218f) || (c >= 0x2c00 && c <= 0x2fef) || (c >= 0x3001 && c <= 0xd7ff) || (c >= 0xf900 && c <= 0xfdcf) ||
    (c >= 0xfdf0 && c <= 0xfffd) || (c >= 0x10000 && c <= 0xeffff)
  );
}
/** NameChar of XML 1.0 (fifth edition), by code point. */
export function isNameChar(c: number): boolean {
  return isNameStart(c) || c === 0x2d || c === 0x2e || (c >= 0x30 && c <= 0x39) || c === 0xb7 || (c >= 0x300 && c <= 0x36f) || c === 0x203f || c === 0x2040;
}
const PREDEFINED: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Whether a code point is a Char of XML 1.0. */
function isXmlChar(c: number): boolean {
  return c === 0x9 || c === 0xa || c === 0xd || (c >= 0x20 && c <= 0xd7ff) || (c >= 0xe000 && c <= 0xfffd) || (c >= 0x10000 && c <= 0x10ffff);
}

/** Parses a whole document. Throws XmlError where the text is not a well-formed XML 1.0 document. */
export function parseXml(source: string, detected: "UTF-8" | "UTF-16" = "UTF-8"): XRoot {
  // Line ends are normalized before parsing (XML 1.0 section 2.11); a byte order mark is not part of the text.
  const s = (source.charCodeAt(0) === 0xfeff ? source.slice(1) : source).replace(/\r\n?/g, "\n");
  for (let i = 0; i < s.length; i++) {
    const c = s.codePointAt(i)!;
    if (!isXmlChar(c)) throw new XmlError(`character U+${c.toString(16).toUpperCase().padStart(4, "0")} is not allowed in XML`);
    if (c > 0xffff) i++;
  }
  let pos = 0;
  let order = 0;
  const root: XRoot = { kind: "root", children: [], order: order++ };

  const fail = (what: string): never => {
    throw new XmlError(`${what} at offset ${pos}`);
  };
  const isSpace = (ch: string | undefined): boolean => ch === " " || ch === "\t" || ch === "\n";
  const skipSpace = (): boolean => {
    const at = pos;
    while (isSpace(s[pos])) pos++;
    return pos > at;
  };
  const name = (): string => {
    if (pos >= s.length || !isNameStart(s.codePointAt(pos)!)) fail("a name was expected");
    const at = pos;
    pos += s.codePointAt(pos)! > 0xffff ? 2 : 1;
    while (pos < s.length && isNameChar(s.codePointAt(pos)!)) pos += s.codePointAt(pos)! > 0xffff ? 2 : 1;
    return s.slice(at, pos);
  };
  /** A reference after its "&": the text it stands for. */
  const reference = (): string => {
    const end = s.indexOf(";", pos);
    if (end < 0) fail("a reference without its ';'");
    const body = s.slice(pos, end);
    let out: string;
    if (body.startsWith("#x")) {
      if (!/^#x[0-9A-Fa-f]+$/.test(body)) fail("a malformed character reference");
      const c = parseInt(body.slice(2), 16);
      if (!isXmlChar(c)) fail("a character reference to a character XML does not allow");
      out = String.fromCodePoint(c);
    } else if (body.startsWith("#")) {
      if (!/^#[0-9]+$/.test(body)) fail("a malformed character reference");
      const c = parseInt(body.slice(1), 10);
      if (!isXmlChar(c)) fail("a character reference to a character XML does not allow");
      out = String.fromCodePoint(c);
    } else {
      if (!/^[A-Za-z_:][-.\w:]*$/.test(body)) fail("the entity name must immediately follow the '&'");
      const v = PREDEFINED[body];
      if (v === undefined) fail(`the entity "${body}" was referenced but not declared`);
      out = v!;
    }
    pos = end + 1;
    return out;
  };
  const comment = (parent: XElement | XRoot): XComment => {
    pos += 4;
    const end = s.indexOf("--", pos);
    if (end < 0) fail("a comment without its end");
    if (s[end + 2] !== ">") fail("'--' inside a comment");
    const c: XComment = { kind: "comment", value: s.slice(pos, end), parent, order: order++ };
    pos = end + 3;
    return c;
  };
  const pi = (parent: XElement | XRoot): XPI => {
    pos += 2;
    const target = name();
    if (target.toLowerCase() === "xml") fail("an XML declaration not at the start of the document");
    let data = "";
    if (s.startsWith("?>", pos)) {
      pos += 2;
    } else {
      if (!skipSpace()) fail("a space after a processing instruction's target");
      const end = s.indexOf("?>", pos);
      if (end < 0) fail("a processing instruction without its end");
      data = s.slice(pos, end);
      pos = end + 2;
    }
    return { kind: "pi", target, data, parent, order: order++ };
  };
  /** Whitespace, comments and processing instructions, before or after the document element. */
  const misc = (): void => {
    for (;;) {
      skipSpace();
      if (s.startsWith("<!--", pos)) root.children.push(comment(root));
      else if (s.startsWith("<?", pos)) root.children.push(pi(root));
      else return;
    }
  };
  const resolve = (qname: string, namespaces: ReadonlyMap<string, string>, isAttr: boolean): { uri: string; local: string } => {
    const colon = qname.indexOf(":");
    if (colon < 0) return { uri: isAttr ? "" : namespaces.get("") ?? "", local: qname };
    const prefix = qname.slice(0, colon);
    const local = qname.slice(colon + 1);
    if (prefix === "" || local === "" || local.includes(":")) fail(`the name "${qname}" is not a qualified name`);
    if (prefix === "xml") return { uri: XML_NS, local };
    const uri = namespaces.get(prefix);
    if (uri === undefined) fail(`the prefix "${prefix}" is not bound`);
    return { uri: uri!, local };
  };
  const element = (parent: XElement | XRoot): XElement => {
    pos++;
    const qname = name();
    const raw: [string, string][] = [];
    for (;;) {
      const spaced = skipSpace();
      if (s.startsWith("/>", pos) || s[pos] === ">") break;
      if (!spaced) fail("a space before an attribute");
      const an = name();
      skipSpace();
      if (s[pos] !== "=") fail("'=' after an attribute's name");
      pos++;
      skipSpace();
      const q = s[pos];
      if (q !== '"' && q !== "'") fail("a quoted attribute value");
      pos++;
      let v = "";
      for (;;) {
        if (pos >= s.length) fail("an attribute value without its closing quote");
        const ch = s[pos];
        if (ch === q) break;
        if (ch === "<") fail("'<' in an attribute value");
        if (ch === "&") {
          pos++;
          v += reference();
        } else {
          // Attribute-value normalization (section 3.3.3): each literal white space character is a space.
          v += ch === "\t" || ch === "\n" ? " " : ch;
          pos++;
        }
      }
      pos++;
      if (raw.some(([n]) => n === an)) fail(`the attribute "${an}" twice`);
      raw.push([an, v]);
    }
    const parentNs = parent.kind === "element" ? parent.namespaces : new Map<string, string>();
    const namespaces = new Map(parentNs);
    for (const [n, v] of raw) {
      if (n === "xmlns") namespaces.set("", v);
      else if (n.startsWith("xmlns:")) {
        if (v === "") fail(`the prefix "${n.slice(6)}" bound to no namespace`);
        namespaces.set(n.slice(6), v);
      }
    }
    const { uri, local } = resolve(qname, namespaces, false);
    const el: XElement = { kind: "element", name: qname, uri, local, attrs: [], children: [], parent, namespaces, order: order++ };
    for (const [n, v] of raw) {
      if (n === "xmlns" || n.startsWith("xmlns:")) continue;
      resolve(n, namespaces, true);
      el.attrs.push({ kind: "attr", name: n, value: v, parent: el, order: order++ });
    }
    if (s.startsWith("/>", pos)) {
      pos += 2;
      return el;
    }
    pos++;
    let text = "";
    const flush = (): void => {
      if (text === "") return;
      el.children.push({ kind: "text", value: text, parent: el, order: order++ });
      text = "";
    };
    for (;;) {
      if (pos >= s.length) fail(`the element "${qname}" is not closed`);
      const ch = s[pos];
      if (ch === "<") {
        if (s.startsWith("</", pos)) {
          pos += 2;
          const end = name();
          if (end !== qname) fail(`the end tag "${end}" does not match "${qname}"`);
          skipSpace();
          if (s[pos] !== ">") fail("'>' at the end of an end tag");
          pos++;
          flush();
          return el;
        }
        if (s.startsWith("<![CDATA[", pos)) {
          const end = s.indexOf("]]>", pos + 9);
          if (end < 0) fail("a CDATA section without its end");
          text += s.slice(pos + 9, end);
          pos = end + 3;
          continue;
        }
        flush();
        if (s.startsWith("<!--", pos)) el.children.push(comment(el));
        else if (s.startsWith("<?", pos)) el.children.push(pi(el));
        else if (s.startsWith("<!", pos)) fail("markup declarations are not supported");
        else el.children.push(element(el));
        continue;
      }
      if (ch === "&") {
        pos++;
        text += reference();
        continue;
      }
      if (s.startsWith("]]>", pos)) fail("']]>' in text");
      text += ch;
      pos++;
    }
  };

  if (s.startsWith("<?xml", pos) && isSpace(s[pos + 5])) {
    const end = s.indexOf("?>", pos);
    if (end < 0) fail("an XML declaration without its end");
    const decl = s.slice(pos + 5, end);
    if (!/^\s+version\s*=\s*(["'])1\.[0-9]+\1/.test(decl)) fail("an XML declaration without its version");
    const enc = /\sencoding\s*=\s*(["'])([^"']*)\1/.exec(decl);
    // A declared encoding must be the one the bytes were read in (decodeXml in ./index.ts).
    if (enc !== null && !(detected === "UTF-8" ? /^utf-?8$/i : /^utf-?16(be|le)?$/i).test(enc[2])) fail(`the encoding "${enc[2]}" (the text was read as ${detected})`);
    pos = end + 2;
  }
  misc();
  if (s.startsWith("<!DOCTYPE", pos)) fail("a document type declaration (not supported)");
  if (s[pos] !== "<" || pos + 1 >= s.length || !isNameStart(s.codePointAt(pos + 1)!)) fail("the document element was expected");
  root.children.push(element(root));
  misc();
  if (pos < s.length) fail("the markup in the document following the root element must be well-formed");
  return root;
}

/** The XPath string-value of a node. */
export function stringValue(n: XNode): string {
  switch (n.kind) {
    case "attr":
    case "text":
    case "comment":
      return n.value;
    case "pi":
      return n.data;
    default: {
      let out = "";
      const walk = (p: XRoot | XElement): void => {
        for (const c of p.children) {
          if (c.kind === "text") out += c.value;
          else if (c.kind === "element") walk(c);
        }
      };
      walk(n);
      return out;
    }
  }
}
