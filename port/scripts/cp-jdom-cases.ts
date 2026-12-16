/**
 * Documents for JDOM's SAXBuilder that the corpus does not have: what JDOM itself refuses though Xerces accepts it
 * (namespace prefixes and addresses, names, processing instruction targets), and every event SAXHandler makes a node
 * of. Each is parsed by the original (oracle/cp-jdom.js) and by the port (test/jdom.test.ts). FILES are in the working
 * folder of the parse, where the relative system IDs of these documents lead.
 */
export interface JdomCase {
  id: string;
  xml: string;
  /** How the characters become bytes; UTF-8 unless said. */
  encoding?: "latin1" | "utf16le";
}

export const FILES: Readonly<Record<string, string>> = {
  "x.dtd": '<!ELEMENT m ANY><!ATTLIST m d CDATA "dv"><!ENTITY e "ent"><!NOTATION n PUBLIC "pn"><!ENTITY u SYSTEM "u.gif" NDATA n><!-- dtd --><?pd in dtd?>',
  "part.xml": "<in>x</in>tail<?pe y?><!--ce-->",
  "bad.xml": "<in>",
};

const doc = (id: string, xml: string, encoding?: JdomCase["encoding"]): JdomCase => (encoding === undefined ? { id, xml } : { id, xml, encoding });
const U = "urn:u";
/** One document for each address, declared for the root with no prefix, for the root's prefix, and only declared. */
const addresses = ["1a", "0", "9", "\u0661a", "\u0967", "\uff11x", "\u00b2", "\u2460", "$a", "-a", " a", " 1", "a1", ".", "#", "+1", "", " ", "\t", "http://www.w3.org/XML/1998/namespace", "http://www.w3.org/2000/xmlns/", "a\"&amp;b"];
const quote = (s: string): string => (s.includes('"') ? `'${s}'` : `"${s}"`);
/** Prefixes an XML name may start with or hold, and those JDOM refuses. */
const prefixes = ["xmla", "XMLa", "xMl", "xm", "Xm", "axml", "xml", "_x", "a.b", "a-b", "a1", "1a", "-a", ".a", "\u0661a", "\u00b7a", "\u0300a", "\u00e9", "\u0130ml", "$a"];
const names = ["1b", "-b", ".b", "\u0661b", "\u00b7b", "\u0300b", "b1", "b.c", "_b", "xml", "xmlb", "\u00e9", "$b", ""];
const targets = ["t", "a:b", ":t", "t:", "xmlb", "XML-x", "xml:a", "Xml", "_t", "t.1"];

export const CASES: readonly JdomCase[] = [
  ...addresses.flatMap((a, i) => [
    doc(`address ${i}: the root's`, `<m xmlns=${quote(a)}/>`),
    doc(`address ${i}: the root's, with a prefix`, `<p:m xmlns:p=${quote(a)}/>`),
    doc(`address ${i}: declared, not used`, `<m xmlns:p=${quote(a)}/>`),
    doc(`address ${i}: an attribute's`, `<m xmlns:p=${quote(a)} p:a="v"/>`),
    doc(`address ${i}: a child's`, `<m xmlns="${U}"><c xmlns=${quote(a)}/></m>`),
  ]),
  ...prefixes.flatMap((p, i) => [
    doc(`prefix ${i}: the root's`, `<${p}:m xmlns:${p}="${U}"/>`),
    doc(`prefix ${i}: declared, not used`, `<m xmlns:${p}="${U}"/>`),
    doc(`prefix ${i}: declared with the XML address`, `<m xmlns:${p}="http://www.w3.org/XML/1998/namespace"/>`),
  ]),
  ...names.flatMap((n, i) => [
    doc(`name ${i}: an element's, after a prefix`, `<p:${n} xmlns:p="${U}"/>`),
    doc(`name ${i}: an attribute's, after a prefix`, `<m xmlns:p="${U}" p:${n}="v"/>`),
    doc(`name ${i}: an element's`, `<${n}/>`),
    doc(`name ${i}: an attribute's`, `<m ${n}="v"/>`),
  ]),
  ...targets.flatMap((t, i) => [doc(`target ${i}`, `<?${t} d?><m/>`), doc(`target ${i}: in the root`, `<m><?${t}?></m>`), doc(`target ${i}: in the DTD`, `<!DOCTYPE m [<?${t} d?>]><m/>`)]),
  doc("an element with two colons", `<a:b:c xmlns:a="${U}"/>`),
  doc("an attribute with two colons", `<m xmlns:a="${U}" a:b:c="v"/>`),
  doc("an attribute named xmlns after a prefix", `<m xmlns:a="${U}" a:xmlns="v"/>`),
  doc("an element named xmlns", "<xmlns/>"),
  doc("an element with the prefix xmlns", "<xmlns:m/>"),
  doc("an element with the prefix xml", "<xml:m/>"),
  doc("an unbound prefix", "<m><p:a/></m>"),
  doc("an unbound prefix of an attribute", '<m p:a="v"/>'),
  doc("two attributes that are one", `<m xmlns:a="${U}" xmlns:b="${U}" a:x="1" b:x="2"/>`),
  doc("an attribute in the root's namespace and one in none", `<a:m xmlns:a="${U}" a:x="1" x="2"/>`),
  doc("xml:lang, xml:space and xml:base", '<m xml:lang="en" xml:space="preserve" xml:base="b/"/>'),
  doc("the prefix xml declared", '<m xmlns:xml="http://www.w3.org/XML/1998/namespace" xml:lang="en"/>'),
  doc("namespaces declared again below", `<m xmlns="${U}" xmlns:a="urn:a"><a:c xmlns:a="urn:b" a:x="1"><a:d/></a:c><c xmlns=""><d/></c><a:e/></m>`),
  doc("namespaces declared and used, in order", `<b:m xmlns:c="urn:c" xmlns="urn:d" xmlns:b="urn:b" xmlns:a="urn:a" a:x="1" c:y="2" z="3"/>`),
  doc("the same address under two prefixes", `<a:m xmlns:a="${U}" xmlns:b="${U}" xmlns="${U}"><b:c/><c/></a:m>`),
  doc("more than five attributes and namespaces", `<m ${Array.from({ length: 12 }, (_, i) => `xmlns:n${i}="urn:${i}" n${i}:a="${i}" a${i}="${i}"`).join(" ")}/>`),
  doc("more than five children", `<m>${"<a/>t".repeat(9)}</m>`),
  doc("text, its white space and line ends", "<m> a\r\n\tb\rc <b/>\n\n<b> </b> </m>"),
  doc("text in pieces", "<m>a&amp;b&lt;c&#65;&#x10000;&quot;&apos;&gt;d</m>"),
  doc("text beyond the buffer", `<m>${"0123456789".repeat(1500)}&amp;${"abcdefghij".repeat(1500)}</m>`),
  doc("characters outside the BMP", "<m a=\"\ud83d\ude00\">\ud83d\ude00<!--\ud83d\ude00--><?t \ud83d\ude00?><![CDATA[\ud83d\ude00]]></m>"),
  doc("CDATA alone", "<m><![CDATA[a<b]]></m>"),
  doc("CDATA between text", "<m>a<![CDATA[b]]>c</m>"),
  doc("CDATA after CDATA", "<m><![CDATA[a]]><![CDATA[b]]></m>"),
  doc("CDATA, empty", "<m><![CDATA[]]></m>"),
  doc("CDATA, empty, between text", "<m>a<![CDATA[]]>b</m>"),
  doc("CDATA, empty, before an element and text", "<m><![CDATA[]]><b/>t</m>"),
  doc("CDATA before an element and text", "<m><![CDATA[a]]><b/>t<b/>u</m>"),
  doc("CDATA after an element", "<m>t<b/><![CDATA[a]]></m>"),
  doc("CDATA with brackets", "<m><![CDATA[a]]]]><![CDATA[>b]]></m>"),
  doc("CDATA of white space, in an element and after it", "<m><b><![CDATA[ ]]></b> <![CDATA[\n]]></m>"),
  doc("CDATA, empty, at an element's end", "<m><b><![CDATA[]]></b>t</m>"),
  doc("comments everywhere", "<!--a--><!----><m><!--b-->t<!----><!-- c --></m><!--d-->"),
  doc("comments that split text", "<m>a<!--b-->c<!---->d</m>"),
  doc("processing instructions everywhere", "<?a b?><m><?c?>t<?d  e f=\"g\" ?></m><?h i?>"),
  doc("processing instructions with odd data", "<m><?a =?><?b c=?><?b c='d?><?b c='d\"?><?b c=\"d\" e?><?b 'c'=\"d\"?><?b =\"d\"?></m>"),
  doc("white space around the root", "\n<!--a-->\n<m/>\n\n"),
  doc("nothing but a declaration", '<?xml version="1.0"?>'),
  doc("no bytes", ""),
  doc("one byte", "<"),
  doc("only text", "abc"),
  doc("only a comment", "<!--a-->"),
  doc("a comment, then an end of file in the root", "<!--a--><m>"),
  doc("a second root", "<m/><n/>"),
  doc("text after the root", "<m/>t"),
  doc("an end tag too many", "<m/></m>"),
  doc("a DOCTYPE with no IDs", "<!DOCTYPE m><m/>"),
  doc("a DOCTYPE with an empty subset", "<!DOCTYPE m []><m/>"),
  doc("a DOCTYPE, its name with a colon", `<!DOCTYPE p:m><p:m xmlns:p="${U}"/>`),
  doc("a DOCTYPE after a comment", "<!--a--><!DOCTYPE m><!--b--><m/>"),
  doc("a DOCTYPE with a system ID", '<!DOCTYPE m SYSTEM "x.dtd"><m>&e;</m>'),
  doc("a DOCTYPE with a public ID", "<!DOCTYPE m PUBLIC \"-//A B//x ,.:;=?!*#@$_%()+/'//EN\" 'x.dtd'><m/>"),
  doc("a DOCTYPE with both subsets", '<!DOCTYPE m SYSTEM "x.dtd" [<!NOTATION i SYSTEM "si"><!ENTITY e "mine">]><m>&e;</m>'),
  doc("a DOCTYPE whose file is missing", '<!DOCTYPE m SYSTEM "none.dtd"><m/>'),
  doc("a DOCTYPE with a double quote in its system ID", "<!DOCTYPE m SYSTEM 'a\"b.dtd'><m/>"),
  doc("a DOCTYPE with a single quote in its system ID", '<!DOCTYPE m SYSTEM "a\'b.dtd"><m/>'),
  // Not here: a control character in a DOCTYPE's system ID. Xerces 2.1.0's scanExternalID never gets past it.
  doc("a subset of every declaration", '<!DOCTYPE m [<!ELEMENT m (#PCDATA|b)*><!ELEMENT b EMPTY><!ATTLIST m a CDATA #IMPLIED b (x|y) "x" c ID #IMPLIED><!ENTITY e "v"><!ENTITY x SYSTEM "part.xml"><!ENTITY % p "q"><!NOTATION n1 SYSTEM "s"><!NOTATION n2 PUBLIC "p"><!NOTATION n3 PUBLIC "p" "s"><!ENTITY u1 SYSTEM "s" NDATA n1><!ENTITY u2 PUBLIC "p" "s" NDATA n2><!-- c --><?t d?>]><m/>'),
  doc("attribute types", '<!DOCTYPE m [<!NOTATION n SYSTEM "s"><!ENTITY u SYSTEM "s" NDATA n><!ATTLIST m a CDATA #IMPLIED b ID #IMPLIED c IDREF #IMPLIED d IDREFS #IMPLIED e ENTITY #IMPLIED f ENTITIES #IMPLIED g NMTOKEN #IMPLIED h NMTOKENS #IMPLIED i NOTATION (n) #IMPLIED j (x|y) #IMPLIED k CDATA "dv" l CDATA #FIXED "fx">]><m a=" 1 " b=" i " c="i" d="i i" e="u" f="u u" g=" t " h=" t  t " i="n" j="x" z="0"/>'),
  doc("a default that declares a namespace", `<!DOCTYPE m [<!ATTLIST m xmlns CDATA "${U}" xmlns:p CDATA "urn:p" p:a CDATA "v">]><m/>`),
  doc("a default that declares a namespace JDOM refuses", '<!DOCTYPE m [<!ATTLIST m xmlns CDATA "1a">]><m/>'),
  doc("an entity of text", '<!DOCTYPE m [<!ENTITY e "v&#38;#38;w">]><m a="&e;">a&e;b&e;&e;</m>'),
  doc("an entity of elements and CDATA", '<!DOCTYPE m [<!ENTITY e "<b>x</b><![CDATA[y]]><!--c--><?t d?>">]><m>a&e;b</m>'),
  doc("an entity in an entity", '<!DOCTYPE m [<!ENTITY e "1&f;2"><!ENTITY f "<b/>">]><m>&e;</m>'),
  doc("an entity from a file", '<!DOCTYPE m [<!ENTITY x SYSTEM "part.xml">]><m>a&x;b</m>'),
  doc("an entity from a file that is missing", '<!DOCTYPE m [<!ENTITY x SYSTEM "none.xml">]><m>a&x;b</m>'),
  doc("an entity from a file that is broken", '<!DOCTYPE m [<!ENTITY x SYSTEM "bad.xml">]><m>a&x;b</m>'),
  doc("an entity never declared", "<m>&e;</m>"),
  doc("an entity never declared, with a DTD", "<!DOCTYPE m []><m>&e;</m>"),
  doc("an entity never declared, with an external DTD", '<!DOCTYPE m SYSTEM "x.dtd"><m>a&none;b</m>'),
  doc("an entity never declared, with an external DTD, alone and twice", '<!DOCTYPE m SYSTEM "x.dtd"><m>&none;&none;</m>'),
  doc("an entity never declared, with an external DTD and standalone", '<?xml version="1.0" standalone="yes"?><!DOCTYPE m SYSTEM "x.dtd"><m>&none;</m>'),
  doc("an entity never declared, with an external DTD, in an attribute", '<!DOCTYPE m SYSTEM "x.dtd"><m a="1&none;2"/>'),
  doc("an entity never declared, with a parameter entity", '<!DOCTYPE m [<!ENTITY % p SYSTEM "x.dtd">%p;]><m>&none;</m>'),
  doc("a document that breaks its DTD", "<!DOCTYPE m [<!ELEMENT m EMPTY>]><m><b/>t</m>"),
  doc("white space a DTD makes ignorable", "<!DOCTYPE m [<!ELEMENT m (b)><!ELEMENT b EMPTY>]><m> <b/>\n</m>"),
  doc("another encoding", '<?xml version="1.0" encoding="ISO-8859-1"?><m a="\u00e9">\u00fc</m>', "latin1"),
  doc("UTF-16 with its mark", '\ufeff<?xml version="1.0" encoding="UTF-16"?><m>\u00fc</m>', "utf16le"),
  doc("bytes that are not UTF-8", "<m>\u00fc</m>", "latin1"),
  doc("an encoding that is none", '<?xml version="1.0" encoding="none-such"?><m/>'),
  doc("a standalone document", '<?xml version="1.0" standalone="yes"?><m/>'),
];

export const caseBytes = (c: JdomCase): Buffer => Buffer.from(c.xml, c.encoding ?? "utf8");
