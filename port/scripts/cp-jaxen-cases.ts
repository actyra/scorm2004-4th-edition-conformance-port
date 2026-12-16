/**
 * The cases of scripts/cp-jaxen-golden.ts: the expressions ADL's SchematronValidationDOMParser gives JDOM's XPath, each as
 * ADL writes it, with the values a manifest can put into them, and what it asks of JDOM's Element.
 *
 * ADL puts an identifier between single quotes. One with such a quote ends the literal early: what follows is then part of
 * the expression, and most often an error.
 */
export const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
export const IMSSS = "http://www.imsglobal.org/xsd/imsss";
const XML = "http://www.w3.org/XML/1998/namespace";
export const NAMESPACES = { imscp: IMSCP, imsss: IMSSS, xsl: "http://www.w3.org/1999/XSL/Transform" };

export interface JaxenCase {
  id: string;
  document: string;
  from?: string;
  expr?: string;
  attribute?: [string] | [string, string];
  remove?: [string, string];
  set?: string | null;
  parent?: true;
}

const root = (content: string): string => `<manifest xmlns="${IMSCP}" xmlns:s="${IMSSS}" xmlns:o="urn:o">${content}</manifest>`;
const NBSP = "\u00a0", ASTRAL = "\ud83d\ude00";
export const DOCUMENTS: Record<string, string> = {
  resources: root(
    `<resources xml:base="b/">` +
      `<resource identifier="a" href="a.htm"><file href="a.htm"/><file/><file href=""/><o:file href="o"/><dependency identifierref="b"/>t<dependency/></resource>` +
      `<resource identifier=" b "/><resource identifier="c&#9;&#10; d"/><resource identifier="a"/><resource/><resource identifier=""/>` +
      `<resource identifier="it's"/><resource identifier='q"q'/><resource identifier="${NBSP}n${NBSP}"/><resource identifier="${ASTRAL}"/><o:resource identifier="a"/><resource o:identifier="z"/>` +
      `<x><resource identifier="deep"/></x></resources><!--c--><resources><resource identifier="a" xml:base="c/"/><resource identifier="second"/></resources>`,
  ),
  sequencing: root(
    `<organizations><organization><item identifier="i1"><s:sequencing IDRef=" q1 "><s:objectives><s:objective objectiveID="o1"/><s:primaryObjective objectiveID="p"/><s:objective/><s:objective objectiveID="o2"/></s:objectives></s:sequencing>` +
      `<item><s:sequencing IDRef="q1"/></item></item><s:sequencing IDRef="q2"/></organization><s:sequencing IDRef="q1"/></organizations>` +
      `<s:sequencingCollection><s:sequencing ID="q1"><s:objectives><s:primaryObjective objectiveID="p1"/><s:objective objectiveID="c1"/></s:objectives></s:sequencing><s:sequencing ID=" q1"><s:objectives><s:objective objectiveID="c2"/><s:primaryObjective/></s:objectives></s:sequencing></s:sequencingCollection>`,
  ),
  submanifests: `<!--before--><?p?>${root(`<metadata/><manifest identifier="m1"><manifest identifier="m2"/></manifest>t<m:manifest xmlns:m="${IMSCP}"/><manifest xmlns="urn:other"/><manifest xmlns=""/>`)}`,
  other: "<manifest><manifest/><resources><resource identifier='a'/></resources></manifest>",
  // A prefix in scope must not be taken for a name that has none.
  declared: `<manifest xmlns="${IMSCP}" xmlns:Q="urn:q"><a/><Q:a/></manifest>`,
  stylesheet: `<t:stylesheet xmlns:t="${NAMESPACES.xsl}" version="2.0"><t:import href="a.xsl"/><t:import/><import/><t:template/></t:stylesheet>`,
};

// ---- ADL's expressions (decompiled/cfr/adlvalidator/.../SchematronValidationDOMParser.java), in the order it has them.
export const submanifest = "imscp:manifest/imscp:manifest";
export const imports = "xsl:stylesheet/xsl:import";
export const resource = (id: string): string => `imscp:manifest/imscp:resources/imscp:resource[normalize-space(@identifier)='${id}']`;
export const files = "imscp:file[@href]";
export const dependencies = "imscp:dependency";
export const referring = (ref: string): string => `imscp:manifest/imscp:organizations/imscp:organization//imsss:sequencing[normalize-space(@IDRef)=normalize-space('${ref}')]`;
export const ownObjectives = "imsss:objectives/imsss:primaryObjective[@objectiveID] | imsss:objectives/imsss:objective[@objectiveID]";
export const collected = (id: string): string =>
  `imscp:manifest/imsss:sequencingCollection/imsss:sequencing[normalize-space(@ID)=normalize-space('${id}')]/imsss:objectives/imsss:objective[@objectiveID] | ` +
  `imscp:manifest/imsss:sequencingCollection/imsss:sequencing[normalize-space(@ID)=normalize-space('${id}')]/imsss:objectives/imsss:primaryObjective[@objectiveID]`;

/** The values: a name, white space of each kind, nothing, and what a quote lets in. */
export const VALUES = [
  "a", "b", " b ", "c d", "c\t\n d", "deep", "second", "z", "none", "", " ", "q1", " q1 ", "q2", "A",
  'q"q', `${NBSP}n${NBSP}`, "n", ASTRAL, "&", "<", "]", "|", "a]", "\u0085a", "\u3000a",
  "it's", "'", "''", "a'", "'a", "a''b", "a'b'c",
  "a' or 'b'='b", "a' or '1'='2", "a' and 'b'='b", "a' and '1'='2", "a' or @href='a.htm", "none' or not(@identifier) or '1'='2", "a'] | imscp:manifest[@x='y",
  "a' or ", "a' or", "a' or 'b", "a')", "a') or ('b'='b", "a'='a", "a'!='a", "a' foo 'b", "a' + 'b", "a'][1][@identifier='a", "a'][2][@identifier='a", "a'][last()][@identifier='a",
  "a']]", "a'[", "a' @ 'b", "a' # 'b", "a' $x 'b", "a'/*", "a' or foo('b", "a' or foo:bar()='b", "a' or no:x='b", "a' or 1=1 or 'b'='c", "a' or count(*)>0 or 'b'='c", "a' | 'b",
];

/** Whole expressions, for what a quote can let in: the lexer, the parser's errors, and each thing the port evaluates. */
export const EXPRESSIONS: readonly string[] = [
  // The lexer.
  "", " ", "'", "'a", '"a', "\"it's\"", "'a' ", "\t'a'\n\r", "!", "!=", "a!b", "#", "a#", "a b", "a order", "a or der", "a orb", "a android", "a divb", "a modb", "a div", "and", "or", "div or mod", "and and and",
  "1", "1.", ".5", "1.5", "1.2.3", "1 2", "..5", "1..2", "00012", "a1", "1a", "-1", "--1", "a-b", "a - b", "a.b", "_a", "-a", "a:b", "a::b", "a: b", "\u00e9", "\ud83d\ude00", "a\ud83d", "\u00a0", "a\u00a0", "\u00b7", "a\u00b7", "\u0300a", "a\u0300",
  // The parser.
  "(", ")", "()", "(1", "(1)", "((1))", "[", "]", "a[", "a[1", "a]", "a[]", "a[1]]", "a[1][2]", "/", "//", "/a", "//a", "/ a", "//]", "/]", "a/", "a//", "a/b/", "a///b", "a/]", "a//]", "/a/", "//a//",
  "(a)/", "(a)//", "(a)/]", "(a)//]", "(a)/b", "(a)//b", "(a)[1]", "(a)(b)", "'a'/b", "1/b", "1//b", "'a'[1]", "'a'['b']/c", "@", "@@a", "@a", "@*", "@a[1]", "@1", "@.", "@..", "@node()", "@x:a", ".", "..", "...", "./a", "../a", ".[1]", "..[1]", ".a",
  "child::a", "child::", "child::child::a", "child::1", "a::b::c", "nothing::a", "attribute::a", "attribute::*", "self::node()", "child:a", "x:", "x:*", "x:'a'", "x:]", "x:a:b", "*:a", "*", "**", "* * *", "*a",
  "node()", "node(1)", "node(", "nodes()", "child::nodes()", "a/nodes()", "a/count(b)", "x:nodes()", "x:count", "x:count(", "x:*(", "x:node()", "a/x:node()", "comment()", "text()", "processing-instruction()", "processing-instruction('a')", "processing-instruction(a)", "processing-instruction('a'", "text('a')",
  "true", "true(", "true()", "true(1)", "true(1,2)", "true(,)", "true(1,)", "true()()", "true()[1]", "true()/a", "true()//", "true ()", "$", "$a", "$x:a", "$x:", "$1", "$a[1]", "$a/b", "$a/", "$x:a(", "a,b", ",", "a=", "=a", "a=b=c", "a==b", "a<", "a<=b", "a=<b", "a>b>c", "a|", "|a", "a|b|c", "a||b", "a+", "+a", "a+-b", "a--b", "-", "- -", "a and", "a or or b", "a and and b",
  // What is evaluated: values.
  "true()", "false()", "not(1)", "not(0)", "not('')", "not('a')", "not(/)", "not(imscp:a)", "not(0 div 0)", "not()", "not(1,2)", "not(true())", "false(1)", "last()", "last(1)", "position()", "position(1)", "count(//*)", "count(//imscp:resource/@identifier)", "count()", "count(1)", "count('a')", "count(true())", "count(//*, //*)",
  "string()", "string(1)", "string(-0)", "string(0 div 0)", "string(1 div 0)", "string(-1 div 0)", "string(true())", "string(false())", "string(1,2)", "string(//imscp:resource)", "string(//imscp:resource/@identifier)", "string(//imscp:none)", "string(/)", "string(123456789012)",
  "number()", "number(1,2)", "number('1')", "number(' 1 ')", "number('\u00a01')", "number('1e2')", "number('1E-2')", "number('1f')", "number('1d')", "number('1D')", "number('1F')", "number('1g')", "number('+1')", "number('-1.5')", "number('.5')", "number('5.')", "number('.')", "number('')", "number('1 2')", "number('NaN')", "number('Infinity')", "number('-Infinity')", "number('+Infinity')", "number('Infinityx')", "number('xInfinity')", "number(true())", "number(false())", "number(//imscp:none)", "number('e2')", "number('1e')", "number('--1')",
  "normalize-space()", "normalize-space(' a  b ')", "normalize-space('\u00a0a\u00a0')", "normalize-space('\u0085a')", "normalize-space(1,2)", "normalize-space(1)", "normalize-space('\u000b')", "normalize-space('a\tb\nc\rd')", "normalize-space('   ')",
  "none()", "imscp:none()", "imscp:true()", "no:true()", "no:none()", "xml:true()", "$imscp:a", "$no:a",
  "number('100')", "number('010')", "number('1.05')", "number('.05')", "number('1e10')", "number('1e-10')",
  // Operators.
  "1='1.0'", "'1.0'=1", "1='01'", "'a'=true()", "''=false()", "1=true()", "''=true()", "'1'!=1", "//imscp:none=true()", "1<'2'", "'2'<1", "(0 div 0)>=(0 div 0)", "(0 div 0)<=(0 div 0)", "(0 div 0)<(0 div 0)",
  "1=1", "1=2", "1!=1", "1!=2", "0=-0", "0!=-0", "0>-0", "-0<0", "0<=-0", "-0>=0", "-0<=-0", "0>=0", "(0 div 0)=(0 div 0)", "(0 div 0)!=(0 div 0)", "1<2", "2<1", "1<1", "1<=1", "2<=1", "1>1", "2>1", "1>=1", "1>=2", "'a'='a'", "'a'='b'", "'a'!='a'", "'a'!='b'", "'a'<'b'", "'1'<'2'", "'2'>'1'", "1='1'", "1='a'", "1!='a'", "true()=1", "true()='a'", "true()=''", "false()=''", "true()!=''", "true()=//*", "false()=//imscp:none", "true()<2", "(0 div 0)<1", "1<(0 div 0)", "1>=(0 div 0)",
  "//imscp:resource/@identifier='a'", "'a'=//imscp:resource/@identifier", "//imscp:resource/@identifier!='a'", "//imscp:none='a'", "//imscp:none!='a'", "//imscp:resource/@identifier=//imscp:dependency/@identifierref", "//imscp:file/@href=//imscp:dependency/@identifierref", "//imscp:resource/@identifier<1",
  "1+2", "1-2", "2*3", "7 div 2 = 3.5", "7 mod 4", "-7 mod 4", "1+2*3", "(1+2)*3", "1-2-3", "8 div 2 div 2", "2*-3", "--1", "'a'+1", "1+'2'", "1<2<3", "3>2>1", "1=1=1", "1 or //no:a", "0 or 0", "0 or 'a'", "0 and //no:a", "1 and 0", "1 and 'a'", "1 or 0 and 0", "(1 or 0) and 0", "0 and 0 or 1",
  // Paths.
  "//imscp:resource", "imscp:manifest//imscp:resource", "//*", "//@*", "/imscp:manifest", "/imscp:manifest/*", "//imscp:*", "//o:*", "//@o:*", "//@xml:base", "//@xml:*", "//no:a", "//no:*", "//@no:a", "//@no:*", "/no:a", "/no:a/no:b", "imscp:none/no:a", "parent::no:a", "imscp:manifest/parent::no:a", "imscp:manifest/self::no:a", "self::no:a", "//self::imscp:resource", "//@identifier/self::identifier", "imscp:manifest/self::imscp:manifest", "imscp:manifest/self::*",
  "//imscp:resource/..", "//imscp:file/../..", "//@href/..", "..", "/..", "//imscp:resource/parent::node()", "//imscp:resource/parent::imscp:x", "//imscp:resource/parent::*", "descendant::imscp:file", "/descendant::imscp:resource[2]", "//imscp:resource[2]", "(//imscp:resource)[2]", "(//imscp:resource)[last()]", "//imscp:resource[last()]", "//imscp:resource[position()=2]", "//imscp:resource[position()>2][1]", "//imscp:resource[0]", "//imscp:resource[1.5]", "//imscp:resource[-1]", "//imscp:resource[0 div 0]", "//imscp:resource['']", "//imscp:resource['a'][1]", "descendant-or-self::imscp:manifest", "descendant-or-self::node()", "//node()", "/node()", "self::node()", "imscp:manifest/node()", "imscp:manifest/imscp:resources/node()[2]",
  "/", "/*", "//.", "imscp:manifest/.", "*", "*/*", "@identifier", "imscp:manifest/@*", "//imscp:resource[@identifier]", "//imscp:resource[not(@identifier)]", "//imscp:resource[/]", "//imscp:resource[/imscp:manifest]", "//imscp:resource[/no]", "//imscp:resource[//imscp:x]", "//imscp:resource[..//imscp:x]", "//imscp:resource[imscp:file/@href='']", "//imscp:resource[imscp:file[@href='']]", "//imscp:x[imscp:resource/@identifier='deep']",
  "(//*)/*", "(//imscp:resource | //imscp:x)/*", "(//imscp:file)/..", "(//*)/@*", "(//imscp:resource)/imscp:file/@href",
  // Unions.
  "//imscp:file | //imscp:resource", "//imscp:resource | //imscp:resource", "//imscp:dependency | //imscp:file | //imscp:x", "//imscp:x | 1", "1 | //imscp:x", "1 | no:a", "'a' | 'b'", "//imscp:x | //imscp:none", "//imscp:none | //imscp:none", "(//imscp:resource/@identifier | //imscp:resource/@href)[1]", "//@href | //@identifier", "//@identifier | //imscp:resource", "//imscp:x | //imscp:file = 'a'", "//imscp:x | //no:a", "//imscp:x | count()",
  // What the port refuses (test/jaxen.test.ts NOT_IN_PORT), where a node or an argument is needed to get there.
  "boolean(1)", "concat('a','b')", "contains('ab','b')", "string-length('a')", "substring('abc',2)", "lower-case('A')", "upper-case('a')", "ends-with('a','a')", "evaluate('1')", "document('')", "translate('a','a','b')", "sum(//no)", "substring-before('ab','b')", "substring-after('ab','a')", "starts-with('a','a')", "round(1)", "namespace-uri()", "name()", "local-name()", "lang('a')", "id('a')", "floor(1)", "ceiling(1)", "imscp:concat('a')", "string(1.5)", "string(123456789012345678)", "number('0x1p3')", "number('-0x1p3')",
  "imscp:manifest/ancestor::node()", "imscp:manifest/namespace::*", "following-sibling::a", "string(//imscp:manifest/node()[2])", "//@identifier[/imscp:manifest]", "//imscp:resource/text()", "//x/text()", "'a'[1]/a",
];

export const CASES: JaxenCase[] = [];
const add = (id: string, document: string, rest: Omit<JaxenCase, "id" | "document">): void => void CASES.push({ id, document, ...rest });
for (const d of Object.keys(DOCUMENTS)) {
  add(`submanifests of ${d}`, d, { expr: submanifest });
  add(`imports of ${d}`, d, { expr: imports });
}
VALUES.forEach((v, i) => {
  add(`value ${i}: the resource`, "resources", { expr: resource(v) });
  add(`value ${i}: the items that refer to it`, "sequencing", { expr: referring(v) });
  add(`value ${i}: the collected objectives`, "sequencing", { expr: collected(v) });
});
for (const p of ["/0/0/0", "/0/0/1", "/0/2/0"]) {
  add(`files of ${p}`, "resources", { from: p, expr: files });
  add(`dependencies of ${p}`, "resources", { from: p, expr: dependencies });
}
for (const p of ["/0/0/0/0/0", "/0/0/0/0/1/0", "/0/0/0/1", "/0/1/0", "/0/1/1"]) add(`objectives of ${p}`, "sequencing", { from: p, expr: ownObjectives });
EXPRESSIONS.forEach((expr, i) => add(`expression ${i}`, "resources", { expr }));
// The prefixes that are not added are looked for where the context node is.
for (const expr of ["o:file", "m:manifest", "xml:a", "s:a", "q:a", "@o:identifier"]) {
  add(`prefixes at the document: ${expr}`, "resources", { expr });
  add(`prefixes at a resource: ${expr}`, "resources", { from: "/0/0/0", expr });
  add(`prefixes at another resource: ${expr}`, "resources", { from: "/0/0/11", expr });
  add(`prefixes at a manifest: ${expr}`, "submanifests", { from: "/2", expr });
  add(`prefixes at a manifest below: ${expr}`, "submanifests", { from: "/2/3", expr });
}
for (const expr of ["/", "/*", "..", "../..", "//imscp:x", "//imscp:file", ".//imscp:file", "imscp:file[..//imscp:x]", "../@xml:base"]) add(`from a resource: ${expr}`, "resources", { from: "/0/0/0", expr });
for (const expr of ["true()", "count(//*)", "$a", "Q:true()", "$Q:a", "//Q:a", "//a", "//*"]) add(`with a prefix in scope: ${expr}`, "declared", { expr });
for (const from of ["/0", "/0/0", "/0/0/0"]) add(`the parent of ${from}`, "resources", { from, parent: true });
for (const set of ["", "file:///C%3A%5Ca.xsl", " a ", null]) add(`set to ${JSON.stringify(set)}`, "resources", { from: "/0/0/0", set });
add("a resource of a manifest with no namespace", "other", { expr: resource("a") });
for (const [p, n] of [["/0/0/0", "identifier"], ["/0/0/0", "href"], ["/0/0/0/2", "href"], ["/0/0/0/1", "href"], ["/0/0/1", "identifier"], ["/0/0/2", "identifier"], ["/0/0/11", "identifier"], ["/0/0/0", "base"]]) add(`attribute ${n} of ${p}`, "resources", { from: p, attribute: [n] });
for (const p of ["/0/0", "/0/2/0", "/0/0/0", "/0/0/11"]) {
  add(`attribute xml:base of ${p}`, "resources", { from: p, attribute: ["base", XML] });
  add(`attribute of another namespace of ${p}`, "resources", { from: p, attribute: ["identifier", "urn:o"] });
}
add("remove the submanifests", "submanifests", { from: "/2", remove: ["manifest", IMSCP] });
add("remove the submanifests of one below", "submanifests", { from: "/2/1", remove: ["manifest", IMSCP] });
add("remove what is not there", "resources", { from: "/0", remove: ["manifest", IMSCP] });
add("remove children of no namespace", "submanifests", { from: "/2", remove: ["manifest", ""] });
add("remove two lists of resources", "resources", { from: "/0", remove: ["resources", IMSCP] });
