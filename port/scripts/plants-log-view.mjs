// Writes oracle/plants/log-view.json, run against test/log-view.test.ts: plants for the log view's XML parser,
// XSLT engine and HTML output (web/log-view). Checks that every "from" occurs exactly once in its file.
// Run from port/: node scripts/plants-log-view.mjs
import { readFileSync, writeFileSync } from "node:fs";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const x = p("web/log-view/xml.ts");
const t = p("web/log-view/xslt.ts");
const i = p("web/log-view/index.ts");

const plants = [
  // The XML parser.
  x("line ends not normalized", `.replace(/\\r\\n?/g, "\\n");`, `;`),
  x("attribute white space not normalized", `v += ch === "\\t" || ch === "\\n" ? " " : ch;`, `v += ch;`),
  x("&apos; read as a quote", `quot: '"', apos: "'" };`, `quot: '"', apos: '"' };`),
  x("an undeclared entity read as empty", `if (v === undefined) fail(\`the entity "\${body}" was referenced but not declared\`);
      out = v!;`, `out = v ?? "";`),
  x("a bare & taken as text", `if (!/^[A-Za-z_:][-.\\w:]*$/.test(body)) fail("the entity name must immediately follow the '&'");`, `if (!/^[A-Za-z_:][-.\\w:]*$/.test(body)) { pos--; return "&"; }`),
  x("markup after the root element allowed", `if (pos < s.length) fail("the markup in the document following the root element must be well-formed");`, ``),
  x("an unclosed element taken as closed", `if (pos >= s.length) fail(\`the element "\${qname}" is not closed\`);`, `if (pos >= s.length) { flush(); return el; }`),
  x("end tags not matched", `if (end !== qname) fail(\`the end tag "\${end}" does not match "\${qname}"\`);`, ``),
  x("CDATA content dropped", `text += s.slice(pos + 9, end);`, ``),
  x("character references in decimal read as hexadecimal", `const c = parseInt(body.slice(1), 10);`, `const c = parseInt(body.slice(1), 16);`),
  x("a duplicate attribute allowed", `if (raw.some(([n]) => n === an)) fail(\`the attribute "\${an}" twice\`);`, ``),
  x("the declared encoding not checked", `if (enc !== null && !(detected === "UTF-8" ? /^utf-?8$/i : /^utf-?16(be|le)?$/i).test(enc[2]))`, `if (false)`),
  x("a document type declaration allowed", `if (s.startsWith("<!DOCTYPE", pos)) fail("a document type declaration (not supported)");`, `if (s.startsWith("<!DOCTYPE", pos)) pos = s.indexOf(">", pos) + 1, misc();`),
  x("text after a child element dropped", `  const flush = (): void => {
      if (text === "") return;`, `  const flush = (): void => {
      if (text === "" || el.children.length > 0) { text = ""; return; }`),
  x("an element's string-value only its own text", `else if (c.kind === "element") walk(c);`, ``),
  x("namespaces not resolved: xsl elements in no namespace", `const uri = namespaces.get(prefix);`, `const uri = namespaces.get(prefix) === undefined ? undefined : "";`),
  x("a control character allowed", `if (!isXmlChar(c)) throw new XmlError(\`character U+\${c.toString(16).toUpperCase().padStart(4, "0")} is not allowed in XML\`);`, ``),

  // XPath.
  t("// from the context node, not the root", `walk(rootOf(node));
      return { t: "nodes", nodes: out };`, `walk(node.kind === "element" ? node : rootOf(node));
      return { t: "nodes", nodes: out };`),
  t("a child step of any name", `node.children.filter((c) => c.kind === "element" && c.name === e.name)`, `node.children.filter((c) => c.kind === "element")`),
  t("an attribute step of any name", `node.attrs.filter((a: XAttr) => a.name === e.name)`, `node.attrs`),
  t("a union not in document order", `return { t: "nodes", nodes: [...all].sort((x, y) => x.order - y.order) };`, `return { t: "nodes", nodes: [...all] };`),
  t("node-set = string needs every node equal", `return set.some((x) => eq(x, toStringValue(other)));`, `return set.length > 0 && set.every((x) => eq(x, toStringValue(other)));`),
  t("!= taken as not =", `const eq = (x: string, y: string): boolean => (op === "=" ? x === y : x !== y);`, `const eq = (x: string, y: string): boolean => x === y;`),
  t("node-set against boolean compared as strings", `if (other.t === "boolean") return op === "=" ? toBoolean(sa !== null ? a : b) === other.v : toBoolean(sa !== null ? a : b) !== other.v;`, ``),
  t("a result tree fragment false when its text is empty", `      // A result tree fragment is a node-set of one root node (XSLT 1.0 section 11.1): always true.
      return true;`, `      return v.v.length > 0;`),
  t("not() not negated", `return { t: "boolean", v: !toBoolean(evaluate(e.arg, node, env)) };`, `return { t: "boolean", v: toBoolean(evaluate(e.arg, node, env)) };`),
  t("concat() with a separator", `v: e.args.map((a) => toStringValue(evaluate(a, node, env))).join("") };`, `v: e.args.map((a) => toStringValue(evaluate(a, node, env))).join(" ") };`),
  t("a node-set's string its last node's", `return v.nodes.length === 0 ? "" : stringValue(v.nodes[0]);`, `return v.nodes.length === 0 ? "" : stringValue(v.nodes[v.nodes.length - 1]);`),
  t("literals with their quotes", `out.push({ t: "literal", v: src.slice(i + 1, end) });`, `out.push({ t: "literal", v: src.slice(i, end + 1) });`),
  t("patterns not trimmed", `const p = src.replace(/^[ \\t\\r\\n]+|[ \\t\\r\\n]+$/g, "");`, `const p = src;`),

  // The stylesheet and the transformation.
  t("white space text in the stylesheet kept", `if (!isWhite(c.value)) out.push({ kind: "text", value: c.value });`, `out.push({ kind: "text", value: c.value });`),
  t("literal result attributes dropped", `attrs.push([a.name, a.value]);`, ``),
  t("the first matching template, not the last", `for (const c of sheet.templates) if (matches(c.match, n)) t = c;`, `for (const c of sheet.templates) if (t === undefined && matches(c.match, n)) t = c;`),
  t("built-in rule: text not copied", `else if (n.kind === "text" || n.kind === "attr") into.push({ kind: "text", value: n.value, raw: false });`, ``),
  t("built-in rule: elements not descended", `if (n.kind === "root" || n.kind === "element") applyTo(n.children, into);`, ``),
  t("disable-output-escaping ignored", `if (s !== "") into.push({ kind: "text", value: s, raw: ins.doe });`, `if (s !== "") into.push({ kind: "text", value: s, raw: false });`),
  t("xsl:if always true", `if (toBoolean(evaluate(ins.test, node, scope))) run(ins.body, node, scope, into, owner);`, `run(ins.body, node, scope, into, owner);`),
  t("a variable's content from its select only", `v = { t: "rtf", v: textOf(frag) };`, `v = { t: "rtf", v: "" };`),
  t("xsl:attribute appended twice, not replaced", `if (at >= 0) owner.attrs[at] = [ins.name, value];`, `if (false) owner.attrs[at] = [ins.name, value];`),
  t("xsl:attribute dropped", `else owner.attrs.push([ins.name, value]);`, ``),
  t("apply-templates with no select applies nothing", `if (ins.select === null) nodes = node.kind === "root" || node.kind === "element" ? node.children : [];`, `if (ins.select === null) nodes = [];`),

  // HTML output.
  t("text: < not escaped", `.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}`, `.replace(/>/g, "&gt;");
}`),
  t("text: > not escaped", `return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");`, `return s.replace(/&/g, "&amp;").replace(/</g, "&lt;");`),
  t("attributes: quotes not escaped", `const v = s.replace(/&(?!\\{)/g, "&amp;").replace(/"/g, "&quot;");`, `const v = s.replace(/&(?!\\{)/g, "&amp;");`),
  t("URI attributes: control characters %-escaped as XSLTC does", `if (ch.codePointAt(0)! < 0x80) out += ch;`, `if (ch.codePointAt(0)! < 0x80 && ch.codePointAt(0)! >= 0x20) out += ch;`),
  t("URI attributes: non-ASCII not %-escaped", `if (!URI_ATTRS.has(name.toLowerCase())) return v;`, `return v;`),
  t("every attribute treated as a URI attribute", `if (!URI_ATTRS.has(name.toLowerCase())) return v;`.replace("return v;", "return v;"), `if (false) return v;`),
  t("%-escapes in lower case", `out += "%" + b.toString(16).toUpperCase().padStart(2, "0");`, `out += "%" + b.toString(16).padStart(2, "0");`),
  t("empty elements given end tags", `if (VOID.has(n.name.toLowerCase())) continue;`, ``),

  // Reading the log and its stylesheet.
  i("bytes not valid in their encoding read anyway", `const text = new TextDecoder(label, { fatal: true, ignoreBOM: true }).decode(bytes.subarray(start));`, `const text = new TextDecoder(label, { fatal: false, ignoreBOM: true }).decode(bytes.subarray(start));`),
  i("a UTF-16 byte order mark not read", `if (bytes[0] === 0xfe && bytes[1] === 0xff) {`, `if (false) {`),
  i("UTF-16 little-endian read as big-endian", `label = "utf-16le";`, `label = "utf-16be";`),
  i("UTF-16 text checked as declared UTF-8", `return { text, encoding: label === "utf-8" ? "UTF-8" : "UTF-16" };`, `return { text, encoding: "UTF-8" };`),
  i("any xml-stylesheet type", `if ((type === "text/xsl" || type === "text/xml") && attrs.has("href")) return attrs.get("href")!;`, `if (attrs.has("href")) return attrs.get("href")!;`),
  i("a stylesheet outside the disk read", `return path.startsWith("disk/") ? path : null;`, `return path;`),
  i("a stylesheet on another host read", `if (url.origin !== "http://disk.invalid") return null;`, ``),
  i("xml output shown as HTML", `if (sheet.method !== "html") return null;`, ``),
  i("the stylesheet's folder ignored (the site's copy)", `const at = resolveOnDisk(sitePath, href);`, `const at = resolveOnDisk("disk/C/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/Logs/SCO/2009-02-13_18.31.30123-sco01/x.xml", href);`),
];

const equivalent = [
  {
    name: "a byte order mark kept by decodeXml (start = 0 for EF BB BF, or for FE FF)",
    reason: "parseXml drops a leading U+FEFF itself (it is also called on text that never went through decodeXml), so the mark kept by the decoder is dropped there: the page is the same.",
  },
  {
    name: "value-of pushes an empty text node",
    reason: "An empty text node serializes to nothing and adds nothing to a variable's or an attribute's text, so `if (s !== \"\")` only keeps the result tree smaller.",
  },
];

for (const pl of plants) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) throw new Error(`plant "${pl.name}": "from" occurs ${n} times in ${pl.file}`);
}
writeFileSync("oracle/plants/log-view.json", JSON.stringify({ plants, equivalent }, null, 2) + "\n");
console.log(`${plants.length} plants, ${equivalent.length} equivalent`);
