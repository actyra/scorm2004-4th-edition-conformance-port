/**
 * The log view (web/log-view, docs/design/page-host.md D11): the suite's two log stylesheets run by the port's
 * own XSLT, against what MSXML 3.0, which IE's XML viewer ran, makes of the same logs, and against the JDK's
 * XSLTC as a second processor (oracle/golden/log-view.json: the 180 finished logs the recorded runs of the
 * original wrote, and oracle/log-view-cases.ts). Each log is given as the bytes the suite's writers put on the
 * disk (OutputStreamWriter "UTF-16").
 *
 * Compared after normalizing what a browser renders the same: character and entity references decoded, white
 * space between tags dropped, runs of white space as one space. Against XSLTC one known difference is undone
 * on its side only: it %-escapes control characters in href and src, which MSXML and the port do not.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { javaGetBytes } from "../src/java/charset.ts";
import { decodeXml, renderLog, resolveOnDisk } from "../web/log-view/index.ts";
import { type XElement, XmlError, parseXml } from "../web/log-view/xml.ts";
import { Unsupported, XSLT_NS, compileStylesheet, parseXPath, serializeHtml, transform } from "../web/log-view/xslt.ts";

const XSL_DIR = new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/xsl/", import.meta.url);
const NAMES = ["LogMessageTranslaterDetailed.xsl", "LogMessageTranslaterSummary.xsl"] as const;
const xslText = (n: string): string => readFileSync(new URL(n, XSL_DIR), "utf8");

type Output = { html: string; error?: undefined } | { error: string; html?: undefined };
interface GoldenCase {
  from: string;
  xml: string;
  msxml: Output;
  msxml6Same: boolean;
  xsltc: Output;
}
const golden = JSON.parse(readFileSync(new URL("../oracle/golden/log-view.json", import.meta.url), "utf8")) as { msxml: string; factory: string; cases: GoldenCase[] };

/** A log's text as the suite's writers encode it: OutputStreamWriter "UTF-16", FE FF and big-endian units. */
const writerBytes = (xml: string): Uint8Array => Uint8Array.from(javaGetBytes(xml, "UTF-16"), (b) => b & 0xff);

const NAMED: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', reg: String.fromCharCode(0xae), eacute: String.fromCharCode(0xe9), copy: String.fromCharCode(0xa9) };
function normalize(html: string): string {
  return html
    .replace(/&#x([0-9a-f]+);/gi, (_, x: string) => String.fromCodePoint(parseInt(x, 16)))
    .replace(/&#([0-9]+);/g, (_, x: string) => String.fromCodePoint(parseInt(x, 10)))
    .replace(/&([A-Za-z]+);/g, (m, n: string) => {
      const v = NAMED[n];
      if (v === undefined) throw new Error(`the output has &${n}; which this test does not decode`);
      return v;
    })
    .replace(/\s+/g, " ")
    .replace(/> </g, "><")
    .trim();
}
/** XSLTC's %HH for control characters in href and src, put back as the characters. */
const unescapeControls = (html: string): string => html.replace(/ (href|src)="([^"]*)"/g, (_, n: string, v: string) => ` ${n}="${v.replace(/%([01][0-9A-F])/g, (_m, h: string) => String.fromCharCode(parseInt(h, 16)))}"`);

/** A disk of site paths for renderLog: the log's folder with util/ holding the suite's stylesheets. */
function disk(files: Record<string, string | Uint8Array>): (p: string) => Promise<Uint8Array | null> {
  return async (p) => {
    const f = files[p];
    if (f === undefined) return null;
    return typeof f === "string" ? new TextEncoder().encode(f) : f;
  };
}
const FOLDER = "disk/C/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/Logs/SCO/2009-02-13_18.31.30123-sco01/";
const withSheets = (extra: Record<string, string | Uint8Array> = {}): ((p: string) => Promise<Uint8Array | null>) =>
  disk({ [FOLDER + "util/" + NAMES[0]]: xslText(NAMES[0]), [FOLDER + "util/" + NAMES[1]]: xslText(NAMES[1]), ...extra });

test("the golden file was made with MSXML 3.0 and with the JDK's XSLTC, not a processor found through services", () => {
  assert.equal(golden.msxml, "Msxml2.DOMDocument.3.0 transformNode");
  assert.equal(golden.factory, "com.sun.org.apache.xalan.internal.xsltc.trax.TransformerFactoryImpl");
  assert.ok(golden.cases.length >= 180, `${golden.cases.length} cases`);
});

test("each log MSXML renders from the writer's bytes, the log view renders the same; each it refuses, the log view refuses", async () => {
  const read = withSheets();
  let refused = 0;
  for (const c of golden.cases) {
    const html = await renderLog(writerBytes(c.xml), FOLDER + "log.xml", read);
    if (c.msxml.error !== undefined) {
      assert.equal(html, null, `${c.from}: MSXML refused it (${c.msxml.error}), the log view rendered it`);
      refused++;
      continue;
    }
    assert.notEqual(html, null, `${c.from}: the log view refused it`);
    assert.equal(normalize(html!), normalize(c.msxml.html), c.from);
  }
  // The four the original wrote that are not well-formed: three with an unescaped "&", one with markup after
  // the root element.
  assert.equal(refused, 4);
});

test("XSLTC, a second processor, agrees with the log view but for its %-escaped control characters", async () => {
  const read = withSheets();
  for (const c of golden.cases) {
    const html = await renderLog(writerBytes(c.xml), FOLDER + "log.xml", read);
    if (c.xsltc.error !== undefined) {
      assert.equal(html, null, c.from);
      continue;
    }
    assert.equal(normalize(html!), normalize(unescapeControls(c.xsltc.html)), c.from);
  }
  // Undoing the control escapes is needed: without it the summary logs' links differ.
  assert.ok(golden.cases.some((c) => c.xsltc.html !== undefined && /href="%0A/.test(c.xsltc.html)));
});

test("a link's href keeps its newline, not %0A, non-ASCII as UTF-8 %HH, and the name resolves next to the log", async () => {
  const xml = `<?xml version="1.0"?>\n<?xml-stylesheet type="text/xsl" href="util/${NAMES[1]}"?>\n<logmessages>\n<link type="SCO" name="sco01">2009-02-13_18.31.30123-sco01_DetailedLog.xml</link>\n<link type="SCO" name="x">caf${String.fromCharCode(0xe9)} x.xml</link>\n</logmessages>\n`;
  const html = (await renderLog(writerBytes(xml), FOLDER + "s.xml", withSheets()))!;
  const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
  assert.match(hrefs[1], /^\n +\.\/caf%C3%A9 x\.xml$/);
  const href = hrefs[0];
  assert.match(href, /^\n +\.\/2009-02-13_18\.31\.30123-sco01_DetailedLog\.xml$/);
  // As a browser reads it: leading white space stripped, then resolved against the log's URL.
  assert.equal(new URL(href.trim(), "https://h/" + FOLDER + "s.xml").pathname, "/" + FOLDER + "2009-02-13_18.31.30123-sco01_DetailedLog.xml");
});

test("the log view answers null, and the worker serves the file as it is, for what IE could not show", async () => {
  const log = (body: string, href = `util/${NAMES[0]}`): string => `<?xml version="1.0"?>\n<?xml-stylesheet type="text/xsl" href="${href}"?>\n<logmessages>\n${body}`;
  const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
  const at = FOLDER + "a.xml";
  const ok = await renderLog(enc(log("</logmessages>\n")), at, withSheets());
  assert.notEqual(ok, null);
  const nulls: [string, Uint8Array, (p: string) => Promise<Uint8Array | null>][] = [
    ["a log still being written (no end tag)", enc(log("<message type=\"info\">x</message>\n")), withSheets()],
    ["an unescaped &", enc(log("<message type=\"info\">a & b</message>\n</logmessages>\n")), withSheets()],
    ["markup after the root element", enc(log("</logmessages>\n<message/>")), withSheets()],
    ["bytes that are not UTF-8", new Uint8Array([...enc(log("<message type=\"info\">")), 0xe9, ...enc("</message></logmessages>")]), withSheets()],
    ["no xml-stylesheet instruction", enc("<?xml version=\"1.0\"?>\n<logmessages></logmessages>"), withSheets()],
    ["a stylesheet of another type", enc(log("</logmessages>").replace("text/xsl", "text/css")), withSheets()],
    ["no stylesheet on the disk (util/ not copied)", enc(log("</logmessages>\n")), disk({})],
    ["a stylesheet outside the disk", enc(log("</logmessages>\n", "../../../../../../../../TestSuite/xsl/" + NAMES[0])), withSheets()],
    // A path that would name the disk's own copy if the host were ignored.
    ["a stylesheet on another host", enc(log("</logmessages>\n", `http://example.invalid/${FOLDER}util/${NAMES[0]}`)), withSheets()],
    ["a stylesheet that is not well-formed", enc(log("</logmessages>\n")), withSheets({ [FOLDER + "util/" + NAMES[0]]: xslText(NAMES[0]).replace("</xsl:stylesheet>", "") })],
    ["a stylesheet using xsl:for-each", enc(log("</logmessages>\n")), withSheets({ [FOLDER + "util/" + NAMES[0]]: xslText(NAMES[0]).replace("<xsl:apply-templates/>", "<xsl:for-each select=\"logmessages\"/>") })],
    ["a stylesheet with xml output", enc(log("</logmessages>\n")), withSheets({ [FOLDER + "util/" + NAMES[0]]: xslText(NAMES[0]).replace('method="html"', 'method="xml"') })],
    ["a document type declaration", enc(log("</logmessages>\n").replace("<logmessages>", "<!DOCTYPE logmessages>\n<logmessages>")), withSheets()],
    ["an encoding other than UTF-8 declared", enc(log("</logmessages>\n").replace('version="1.0"', 'version="1.0" encoding="ISO-8859-1"')), withSheets()],
    ["UTF-16 bytes that declare UTF-8", writerBytes(log("</logmessages>\n").replace('version="1.0"', 'version="1.0" encoding="UTF-8"')), withSheets()],
    ["UTF-16 with an unpaired surrogate", Uint8Array.of(0xfe, 0xff, 0xd8, 0x00, 0x00, 0x3c), withSheets()],
  ];
  for (const [what, bytes, read] of nulls) assert.equal(await renderLog(bytes, at, read), null, what);
  // What the writers write, and the other forms an XML parser reads: each renders the same page.
  const text = log("<message type=\"pass\">caf" + String.fromCharCode(0xe9) + "</message>\n</logmessages>\n");
  const le = writerBytes(text);
  for (let k = 0; k < le.length; k += 2) [le[k], le[k + 1]] = [le[k + 1], le[k]];
  const forms: [string, Uint8Array][] = [
    ["the writers' UTF-16 (FE FF, big-endian)", writerBytes(text)],
    ["UTF-16 little-endian (FF FE)", le],
    ["UTF-8 with no byte order mark", enc(text)],
    ["UTF-8 with a byte order mark", Uint8Array.of(0xef, 0xbb, 0xbf, ...enc(text))],
    ["UTF-16 declaring UTF-16", writerBytes(text.replace('version="1.0"', 'version="1.0" encoding="UTF-16"'))],
  ];
  const pages = await Promise.all(forms.map(([, b]) => renderLog(b, at, withSheets())));
  for (let k = 0; k < forms.length; k++) {
    assert.notEqual(pages[k], null, forms[k][0]);
    assert.equal(pages[k], pages[0], forms[k][0]);
  }
  assert.match(pages[0]!, new RegExp("caf" + String.fromCharCode(0xe9)));
  assert.equal(decodeXml(writerBytes("<a/>"))!.encoding, "UTF-16");
});

test("the stylesheet is the one in the log's own folder, as IE read it", async () => {
  const xml = `<?xml version="1.0"?>\n<?xml-stylesheet type="text/xsl" href="util/${NAMES[0]}"?>\n<logmessages>\n<message type="pass">p</message>\n</logmessages>\n`;
  // Two log folders, each with its own util/ copy: a log reads the one beside it.
  const other = FOLDER.replace("sco01/", "sco02/");
  const marked = xslText(NAMES[0]).replace("Self Test Log", "Self Test Log (this folder's copy)");
  const read = withSheets({ [other + "util/" + NAMES[0]]: marked });
  const html = (await renderLog(new TextEncoder().encode(xml), other + "a.xml", read))!;
  assert.match(html, /this folder's copy/);
  assert.doesNotMatch((await renderLog(new TextEncoder().encode(xml), FOLDER + "a.xml", read))!, /this folder's copy/);
  assert.equal(resolveOnDisk(FOLDER + "a.xml", "util/x.xsl"), FOLDER + "util/x.xsl");
  assert.equal(resolveOnDisk("disk/C/a.xml", "../../x.xsl"), null);
  assert.equal(resolveOnDisk(FOLDER + "a.xml", "../../../../../../../../TestSuite/xsl/x.xsl"), null);
  assert.equal(resolveOnDisk(FOLDER + "a.xml", "http://example.invalid/x.xsl"), null);
});

/** Every XSLT element, and each attribute with its value, the two stylesheets hold, as their parse gives them. */
function inventory(): string[] {
  const out = new Set<string>();
  for (const n of NAMES) {
    const walk = (el: XElement): void => {
      if (el.uri === XSLT_NS) {
        out.add(`xsl:${el.local}`);
        for (const a of el.attrs) out.add(`xsl:${el.local} ${a.name}=${JSON.stringify(a.value)}`);
      }
      for (const c of el.children) if (c.kind === "element") walk(c);
    };
    walk(parseXml(xslText(n)).children.find((c): c is XElement => c.kind === "element")!);
  }
  return [...out].sort();
}

test("the stylesheets use exactly the constructs the engine was written and checked for", () => {
  assert.deepEqual(inventory(), [
    "xsl:apply-templates",
    'xsl:apply-templates select="header"',
    'xsl:apply-templates select="message | other | link"',
    "xsl:attribute",
    'xsl:attribute name="href"',
    'xsl:attribute name="src"',
    "xsl:if",
    'xsl:if test="$conf"',
    'xsl:if test="$test=\\"LMS\\""',
    'xsl:if test="$test=\\"MD\\""',
    'xsl:if test="$test=\\"SCO\\""',
    'xsl:if test="@type=\\"CP\\""',
    'xsl:if test="@type=\\"HR\\""',
    'xsl:if test="@type=\\"LMS\\""',
    'xsl:if test="@type=\\"MD\\""',
    'xsl:if test="@type=\\"SCO\\""',
    'xsl:if test="@type=\\"TH\\""',
    'xsl:if test="@type=\\"conf\\""',
    'xsl:if test="@type=\\"fail\\""',
    'xsl:if test="@type=\\"head\\""',
    'xsl:if test="@type=\\"info\\""',
    'xsl:if test="@type=\\"logTitle\\""',
    'xsl:if test="@type=\\"other\\""',
    'xsl:if test="@type=\\"pass\\""',
    'xsl:if test="@type=\\"retry\\""',
    'xsl:if test="@type=\\"stop\\""',
    'xsl:if test="@type=\\"term\\""',
    'xsl:if test="@type=\\"title\\""',
    'xsl:if test="@type=\\"warn\\""',
    'xsl:if test="not($conf)"',
    "xsl:output",
    'xsl:output encoding="UTF-16"',
    'xsl:output method="html"',
    "xsl:stylesheet",
    'xsl:stylesheet version="1.0"',
    "xsl:template",
    'xsl:template match="/"',
    'xsl:template match="header"',
    'xsl:template match="link"',
    'xsl:template match="logmessages"',
    'xsl:template match="message  "',
    'xsl:template match="other"',
    'xsl:template match="title"',
    "xsl:value-of",
    'xsl:value-of disable-output-escaping="yes"',
    'xsl:value-of select="."',
    'xsl:value-of select="@name"',
    "xsl:variable",
    'xsl:variable name="conf"',
    'xsl:variable name="test"',
    'xsl:variable name="var"',
    'xsl:variable select="$test=\\"prop_SCORM Compliance Category:\\""',
    "xsl:variable select=\"concat ('file:///', //envVar)\"",
  ]);
  for (const n of NAMES) compileStylesheet(parseXml(xslText(n)));
});

test("what the stylesheets do not use is refused, not run some other way", () => {
  const sheet = (body: string, top = ""): string =>
    `<xsl:stylesheet version="1.0" xmlns:xsl="${XSLT_NS}"><xsl:output method="html"/>${top}<xsl:template match="/">${body}</xsl:template></xsl:stylesheet>`;
  const refused: [string, string][] = [
    ["xsl:for-each", sheet(`<xsl:for-each select="a"/>`)],
    ["xsl:choose", sheet(`<xsl:choose><xsl:when test="a"/></xsl:choose>`)],
    ["xsl:text", sheet(`<xsl:text>t</xsl:text>`)],
    ["xsl:call-template", sheet(`<xsl:call-template name="n"/>`)],
    ["xsl:copy-of", sheet(`<xsl:copy-of select="."/>`)],
    ["xsl:element", sheet(`<xsl:element name="p"/>`)],
    ["a template mode", sheet("", `<xsl:template match="a" mode="m"/>`)],
    ["a named template", sheet("", `<xsl:template name="n"/>`)],
    ["xsl:param", sheet("", `<xsl:param name="p"/>`)],
    ["xsl:strip-space", sheet("", `<xsl:strip-space elements="*"/>`)],
    ["xsl:import", sheet("", `<xsl:import href="x.xsl"/>`)],
    ["apply-templates with sort", sheet(`<xsl:apply-templates><xsl:sort/></xsl:apply-templates>`)],
    ["an attribute value template", sheet(`<p class="{@type}"/>`)],
    ["a computed attribute name", sheet(`<p><xsl:attribute name="{@n}">v</xsl:attribute></p>`)],
    ["a pattern with a path", sheet("", `<xsl:template match="a/b"/>`)],
    ["a pattern with a predicate", sheet("", `<xsl:template match="a[1]"/>`)],
    ["a pattern union", sheet("", `<xsl:template match="a|b"/>`)],
    ["a number", sheet(`<xsl:if test="1"/>`)],
    ["a path of two steps", sheet(`<xsl:value-of select="a/b"/>`)],
    ["a predicate", sheet(`<xsl:value-of select="a[1]"/>`)],
    ["an axis", sheet(`<xsl:value-of select="child::a"/>`)],
    ["a parent step", sheet(`<xsl:value-of select=".."/>`)],
    ["a wildcard", sheet(`<xsl:value-of select="*"/>`)],
    ["position()", sheet(`<xsl:value-of select="position()"/>`)],
    ["string()", sheet(`<xsl:value-of select="string(.)"/>`)],
    ["and", sheet(`<xsl:if test="@a and @b"/>`)],
    ["<", sheet(`<xsl:if test="@a &lt; @b"/>`)],
    ["version 2.0", sheet("").replace('version="1.0"', 'version="2.0"')],
    ["a literal result element in a namespace", sheet(`<h:p xmlns:h="http://www.w3.org/1999/xhtml"/>`)],
    ["a default namespace on a literal result element", sheet(`<p xmlns="http://www.w3.org/1999/xhtml"/>`)],
    ["a variable not in scope", sheet(`<xsl:value-of select="$v"/>`)],
  ];
  const doc = parseXml("<a b='1'><b/></a>");
  for (const [what, text] of refused) {
    assert.throws(() => transform(compileStylesheet(parseXml(text)), doc), Unsupported, what);
  }
  assert.throws(() => parseXPath("a or b"), Unsupported);
});

test("XPath 1.0 equality, as the stylesheets' tests need it", () => {
  const doc = parseXml(`<r><m type="x">t</m><m type="y">u</m><e/><f>v</f></r>`);
  const run = (body: string): string => {
    const text = `<xsl:stylesheet version="1.0" xmlns:xsl="${XSLT_NS}"><xsl:output method="html"/><xsl:template match="/">${body}</xsl:template></xsl:stylesheet>`;
    return serializeHtml(transform(compileStylesheet(parseXml(text)), doc));
  };
  const yes = (test: string): string => run(`<xsl:if test='${test}'>y</xsl:if>`);
  // A node-set equals a string when any of its nodes does; != likewise is "any differs".
  assert.equal(yes(`//m="u"`), "y");
  assert.equal(yes(`//m!="t"`), "y");
  assert.equal(yes(`//f!="v"`), "");
  assert.equal(yes(`//e="t"`), "");
  assert.equal(yes(`//none="t"`), "");
  assert.equal(yes(`//none!="t"`), "");
  // A result tree fragment is true even when its text is empty; its string is its text.
  assert.equal(run(`<xsl:variable name="f"><xsl:value-of select="//none"/></xsl:variable><xsl:if test="$f">y</xsl:if>`), "y");
  assert.equal(run(`<xsl:variable name="f"><xsl:value-of select="//m"/></xsl:variable><xsl:if test='$f="t"'>y</xsl:if>`), "y");
  // A boolean against a node-set compares the node-set's boolean.
  assert.equal(run(`<xsl:variable name="b" select='"a"="a"'/><xsl:if test="$b=//m">y</xsl:if><xsl:if test="$b=//none">n</xsl:if>`), "y");
  assert.equal(run(`<xsl:value-of select="concat('a', //m, //none)"/>`), "at");
  // A union is in document order whatever order it is written in; a variable is in scope after it only.
  assert.equal(run(`<xsl:apply-templates select="//f | //m"/>`), "tuv");
  assert.equal(run(`<xsl:value-of select="."/>`), "tuv");
});

test("templates: the last that matches is used, built-in rules otherwise, and // reads from the root", () => {
  const doc = parseXml(`<r><env>E</env><m>one</m><n>two</n></r>`);
  const text = `<xsl:stylesheet version="1.0" xmlns:xsl="${XSLT_NS}"><xsl:output method="html"/>
    <xsl:template match="m">first</xsl:template>
    <xsl:template match="m"><i><xsl:value-of select="concat(//env, ':', .)"/></i></xsl:template>
    <xsl:template match="env"/>
  </xsl:stylesheet>`;
  // r and n by the built-in rules (n's text copied), env by its empty template, m by the second template.
  assert.equal(serializeHtml(transform(compileStylesheet(parseXml(text)), doc)), "<i>E:one</i>two");
});

test("output escaping: text escaped, disable-output-escaping text as it is, attributes quoted", () => {
  // A non-ASCII character in an attribute that is not a URI is written as it is.
  const doc = parseXml(`<r a='x "q" &amp; y'>&lt;b&gt;&amp;</r>`);
  const titled = parseXml(`<r a='&#233;'/>`);
  const keep = `<xsl:stylesheet version="1.0" xmlns:xsl="${XSLT_NS}"><xsl:output method="html"/><xsl:template match="r"><p><xsl:attribute name="title"><xsl:value-of select="@a"/></xsl:attribute></p><a><xsl:attribute name="href"><xsl:value-of select="@a"/></xsl:attribute></a></xsl:template></xsl:stylesheet>`;
  assert.equal(serializeHtml(transform(compileStylesheet(parseXml(keep)), titled)), `<p title="${String.fromCharCode(0xe9)}"></p><a href="%C3%A9"></a>`);
  const text = `<xsl:stylesheet version="1.0" xmlns:xsl="${XSLT_NS}"><xsl:output method="html"/><xsl:template match="r"><p title="t"><xsl:attribute name="title"><xsl:value-of select="@a"/></xsl:attribute><xsl:value-of select="."/>|<xsl:value-of disable-output-escaping="yes" select="."/></p><br/><img src="a"/></xsl:template></xsl:stylesheet>`;
  assert.equal(serializeHtml(transform(compileStylesheet(parseXml(text)), doc)), `<p title="x &quot;q&quot; &amp; y">&lt;b&gt;&amp;|<b>&</p><br><img src="a">`);
});

test("the XML parser refuses what is not well-formed and reads what is", () => {
  const bad = [
    "<a>", "<a></b>", "<a b='1' b='2'/>", "<a b=1/>", "<a b='<'/>", "<a>&x;</a>", "<a>&#0;</a>", "<a>]]></a>", "<a/><b/>", "text<a/>",
    "<a><!-- -- --></a>", "<?xml version='1.0'?><?xml version='1.0'?><a/>", "<p:a/>", "<a>\u0001</a>", "", "<a><![CDATA[x</a>",
  ];
  for (const b of bad) assert.throws(() => parseXml(b), XmlError, JSON.stringify(b));
  const doc = parseXml(`${String.fromCharCode(0xfeff)}<?xml version="1.0"?>\r\n<!-- c --><a x='1&#10;2\t3' y="&apos;&quot;">t<![CDATA[<c>]]>&#x41;&#66;&lt;<b/>\r\nz</a>\n<?p d?>`);
  const a = doc.children.find((c): c is XElement => c.kind === "element")!;
  assert.equal(a.attrs[0].value, "1\n2 3");
  assert.equal(a.attrs[1].value, `'"`);
  assert.deepEqual(a.children.map((c) => (c.kind === "text" ? c.value : c.kind)), ["t<c>AB<", "element", "\nz"]);
  assert.deepEqual(doc.children.map((c) => c.kind), ["comment", "element", "pi"]);
});
