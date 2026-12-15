/**
 * Every member tag (`@port java:<class>#<key>`) must sit directly above a declaration that uses the name
 * ledger/ts-names.json assigns (scripts/ts-names.ts). Translators never choose names; this test is how
 * that is enforced. A tag may be followed by further tags and comments before its declaration. One form is
 * allowed besides the table's name: a field declared as `$` + that name when the file also declares the
 * static getter of that name (a lazy class's static read by other classes).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { tsName } from "../ledger/ts-names.ts";

const SRC = fileURLToPath(new URL("../src/org/", import.meta.url));

function files(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (n.endsWith(".ts")) out.push(p);
  }
  return out;
}

const TAG = /^\s*(?:\/\/|\*|\/\*\*?)\s*@port\s+(java:[^#\s]+)#(\S+)\s*(?:\*\/)?\s*$/;
const DECL = /^\s*(?:(?:export|public|private|protected|static|readonly|declare|abstract|override|async)\s+)*([A-Za-z_$][\w$]*)\s*[(:=<;!?]/;

test("translated members use the names from ledger/ts-names.json", () => {
  const problems: string[] = [];
  let checked = 0;
  for (const f of files(SRC)) {
    const text = readFileSync(f, "utf8");
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      const m = TAG.exec(line);
      if (!m) return;
      const [, unit, key] = m;
      let j = i + 1;
      while (j < lines.length && (TAG.test(lines[j]) || /^\s*(\/\/|\/\*|\*)/.test(lines[j]))) j++;
      const d = DECL.exec(lines[j] ?? "");
      const want = key === "<clinit>()V" ? "$clinit" : tsName(unit, key);
      const got = d?.[1] === "constructor" ? "constructor" : d?.[1];
      checked++;
      // A static field of a lazy class that other classes read (translation-conventions.md section 4): the
      // table's name is a static getter that initializes the class, over a private field named `$` + that
      // name. Accepted only with the getter present in the same file.
      const getter = key.includes(":") && got === `$${want}` && new RegExp(`^\\s*static get ${want.replace(/\$/g, "\\$")}\\(\\)`, "m").test(text);
      if (got !== want && !getter) problems.push(`${relative(SRC, f)}:${j + 1} ${unit}#${key}: declared ${JSON.stringify(got)}, table says ${want}`);
    });
  }
  assert.ok(checked > 0);
  assert.equal(problems.length, 0, problems.join("\n"));
});

/**
 * Xerces's families (#94) are the first with JDK-declared overloads implemented in translated code: a SAX
 * Attributes' getValue(int|String|String,String), a Reader's read(), read([C), read([CII), a DocumentBuilder's
 * parse(...). scripts/ts-names.ts gives every JDK-declared list the bare name, so these collide, and the JDK
 * shims already suffix such overloads (src/java/io.ts: read$B, read$BII). The naming of each is decided with
 * the shim it implements, in the pull request that translates the family; until then no Xerces member with
 * one of these names may carry a tag. Decided in scripts/ts-names.ts JDK_OVERLOADS: read (#109), and getType,
 * getValue and the SAX parser's parse (#130). parse stays here for DocumentBuilderImpl's fifteen lists.
 */
const XERCES_CONFLICT_NAMES = ["endElement", "getIndex", "parse", "setCols", "setRows", "setSize", "setValue", "setWidth", "startElement"];
/**
 * Members with one of those names in a family with no conflict (no JDK supertype declares the name), with the
 * name the table gives them (null: the bare name). XMLConfigurationException.getType() (#113), in the family
 * of XNIException, whose JDK supertypes (RuntimeException up to Object) declare no getType. XMLAttributesImpl's
 * getIndex and setValue (#118): its family is the XNI XMLAttributes interface, XMLAttributesImpl and
 * DOMNormalizer$XMLAttributesProxy (every class in xercesImpl.jar that implements or extends either, by javap),
 * none with a JDK supertype; the SAX Attributes overloads are AbstractSAXParser$AttributesProxy's, which holds
 * an XMLAttributes by composition, and setValue's conflict is the HTML DOM's. Its own overloads take the
 * family's suffixes. XMLDTDValidator's startElement and endElement (#122): its family is the XNI document
 * handlers (XMLDocumentHandler, its filters, the DTD, schema and namespace components, and the
 * AbstractXMLDocumentParser line), whose JDK supertypes (SAX's Parser and XMLReader) declare neither name;
 * the conflicts are SAX1's and SAX2's handlers in org.apache.xml.serialize. XMLNamespaceBinder's startElement
 * and endElement (#126): the same family (javap: it implements XMLComponent and XMLDocumentFilter, and no class
 * extends it), so the bare name. DTDConfiguration's two parse methods (#129): their family is the parser
 * configurations (the XMLParserConfiguration and XMLPullParserConfiguration interfaces, and the seven classes in
 * xercesImpl.jar that implement them or extend one that does, by javap), under ParserConfigurationSettings and
 * Object, with no JDK supertype that declares parse; the conflict is DocumentBuilderImpl's. Its own two overloads
 * take the family's suffixes. AbstractSAXParser's startElement and endElement (#130): the same family of XNI
 * document handlers, and its JDK supertypes, SAX's Parser and XMLReader, declare neither name. XMLParser's
 * parse(XMLInputSource) and AbstractSAXParser's parse(InputSource) (#130): the family of the parsers, where the JDK
 * (Parser and XMLReader) declares two lists, decided as the bare name and $S; DocumentBuilderImpl is in another.
 * AttrImpl's setValue (step 3): org.w3c.dom.Attr declares the one list, (String), and neither AttrImpl's superclass
 * NodeImpl nor its four subclasses declare another (every class under NodeImpl in xercesImpl.jar, by
 * scripts/xerces-slice.ts); the conflict is the (int) of HTMLLIElementImpl, which is an element.
 * AbstractDOMParser's startElement and endElement and DOMParser's parse(InputSource) (step 3): the families of
 * AbstractSAXParser's above, which they share.
 */
const OUTSIDE_CONFLICTS: Record<string, string | null> = {
  "java:org.apache.xerces.dom.AttrImpl#setValue(Ljava/lang/String;)V": null,
  "java:org.apache.xerces.util.XMLAttributesImpl#setValue(ILjava/lang/String;)V": null,
  "java:org.apache.xerces.util.XMLAttributesImpl#getIndex(Ljava/lang/String;)I": "getIndex$S",
  "java:org.apache.xerces.util.XMLAttributesImpl#getIndex(Ljava/lang/String;Ljava/lang/String;)I": "getIndex$SS",
  "java:org.apache.xerces.impl.dtd.XMLDTDValidator#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.impl.dtd.XMLDTDValidator#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.impl.XMLNamespaceBinder#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.impl.XMLNamespaceBinder#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.parsers.DTDConfiguration#parse(Z)Z": "parse$Z",
  "java:org.apache.xerces.parsers.DTDConfiguration#parse(Lorg/apache/xerces/xni/parser/XMLInputSource;)V": "parse$O",
  "java:org.apache.xerces.parsers.AbstractSAXParser#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.parsers.AbstractSAXParser#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.parsers.XMLParser#parse(Lorg/apache/xerces/xni/parser/XMLInputSource;)V": "parse$XMLInputSource",
  "java:org.apache.xerces.parsers.AbstractSAXParser#parse(Lorg/xml/sax/InputSource;)V": null,
  "java:org.apache.xerces.parsers.AbstractDOMParser#startElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/XMLAttributes;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.parsers.AbstractDOMParser#endElement(Lorg/apache/xerces/xni/QName;Lorg/apache/xerces/xni/Augmentations;)V": null,
  "java:org.apache.xerces.parsers.DOMParser#parse(Lorg/xml/sax/InputSource;)V": null,
};

test("the JDK-overload conflicts are the 9 Xerces ones left, and none is translated yet", () => {
  const table = JSON.parse(readFileSync(new URL("../ledger/ts-names.json", import.meta.url), "utf8")) as { conflicts: string[]; names: Record<string, string> };
  for (const [k, name] of Object.entries(OUTSIDE_CONFLICTS)) assert.equal(table.names[k], name ?? undefined, `${k} takes ${name ?? "the bare name"}`);
  assert.equal(table.conflicts.length, 9);
  assert.deepEqual([...new Set(table.conflicts.map((c) => c.slice(0, c.indexOf(":"))))].sort(), XERCES_CONFLICT_NAMES);
  for (const c of table.conflicts) assert.match(c, / in the family of org\.apache\.(xerces|html|xml)\./);
  const tagged: string[] = [];
  const apache = join(SRC, "apache");
  for (const f of existsSync(apache) ? files(apache) : []) {
    for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = TAG.exec(line);
      if (m && XERCES_CONFLICT_NAMES.includes(m[2].slice(0, m[2].search(/[(:]/))) && !(`${m[1]}#${m[2]}` in OUTSIDE_CONFLICTS)) tagged.push(`${m[1]}#${m[2]}`);
    }
  }
  assert.deepEqual(tagged, []);
});

test("read's overloads take the shims' names, as scripts/ts-names.ts JDK_OVERLOADS decides them (#109)", () => {
  const names = (JSON.parse(readFileSync(new URL("../ledger/ts-names.json", import.meta.url), "utf8")) as { names: Record<string, string> }).names;
  const io = "java:org.apache.xerces.impl.io.";
  for (const r of ["UTF8Reader", "ASCIIReader", "UCSReader"]) {
    assert.equal(names[`${io}${r}#read([CII)I`], "read$CII", r);
    assert.equal(names[`${io}${r}#read()I`], undefined, r);
  }
  const ris = "java:org.apache.xerces.impl.XMLEntityManager$RewindableInputStream";
  assert.equal(names[`${ris}#read([BII)I`], "read$BII");
  assert.equal(names[`${ris}#read()I`], undefined);
});

test("the SAX parser's parse, getType and getValue take the names JDK_OVERLOADS decides (#130)", () => {
  const names = (JSON.parse(readFileSync(new URL("../ledger/ts-names.json", import.meta.url), "utf8")) as { names: Record<string, string> }).names;
  const S = "Ljava/lang/String;";
  const proxy = "java:org.apache.xerces.parsers.AbstractSAXParser$AttributesProxy";
  for (const m of ["getType", "getValue"]) {
    assert.equal(names[`${proxy}#${m}(I)${S}`], undefined, m);
    assert.equal(names[`${proxy}#${m}(${S})${S}`], `${m}$S`);
    assert.equal(names[`${proxy}#${m}(${S}${S})${S}`], `${m}$SS`);
  }
  const sax = "java:org.apache.xerces.parsers.AbstractSAXParser";
  assert.equal(names[`${sax}#parse(Lorg/xml/sax/InputSource;)V`], undefined);
  assert.equal(names[`${sax}#parse(${S})V`], "parse$S");
});
