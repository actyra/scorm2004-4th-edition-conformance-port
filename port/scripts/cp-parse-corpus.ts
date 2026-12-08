/**
 * The corpus of the Content Package parse oracle (oracle/cp-parse.js, scripts/cp-parse-golden.ts;
 * docs/design/cp-xml.md section 5): the 188 LMS test packages as shipped, and mutations of one of them.
 *
 * Each mutation is a copy of package CM-01 whose imsmanifest.xml is changed in one way, deterministically.
 * This first set is aimed at the scanner (cp-xml.md section 6, step 2): well-formedness faults, encodings and
 * the XML declaration, each a case Xerces 2.1.0 reports or decodes in its own way. Schema mutations (step 7)
 * are added in the same form.
 */
import { cpSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MUTATION_BASE = "CM-01";

const DECL = '<?xml version = "1.0" standalone = "no"?>';
const ROOT_ATTRS = 'version = "1.0"\r\n    xmlns =';
const SCHEMA = "<schema>ADL SCORM</schema>";
const METADATA = "   <metadata>";
/** U+00D6, written as a code point so the source stays ASCII. */
const O_UML = String.fromCharCode(0xd6);

/** One replacement; the anchor must occur exactly once. */
const swap = (anchor: string, by: string) => (t: string): string => {
  if (t.split(anchor).length !== 2) throw new Error(`anchor not once: ${anchor}`);
  return t.replace(anchor, () => by);
};
const ascii = (f: (t: string) => string) => (t: string): Buffer => Buffer.from(f(t), "latin1");
const utf16le = (s: string): Buffer => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(s, "utf16le")]);

export interface Mutation {
  id: string;
  about: string;
  apply(manifest: string): Buffer;
}

/** The well-formedness and encoding mutations, in order; ids are folder names. */
export const MUTATIONS: readonly Mutation[] = [
  { id: "WF-01", about: "the root element never closed", apply: ascii(swap("</manifest>", "")) },
  { id: "WF-02", about: "an end tag that does not match its start tag", apply: ascii(swap(SCHEMA, "<schema>ADL SCORM</schemax>")) },
  { id: "WF-03", about: "a duplicate attribute", apply: ascii(swap(ROOT_ATTRS, 'version = "1.0" version = "1.1"\r\n    xmlns =')) },
  { id: "WF-04", about: "a reference to an undeclared entity", apply: ascii(swap(SCHEMA, "<schema>ADL &scorm;</schema>")) },
  { id: "WF-05", about: "a character reference to U+0000", apply: ascii(swap(SCHEMA, "<schema>ADL &#0;</schema>")) },
  { id: "WF-06", about: "'<' in an attribute value", apply: ascii(swap('identifier = "LMSTestPackage_CM-01"', 'identifier = "LMSTest<Package_CM-01"')) },
  { id: "WF-07", about: "an element name starting with a digit", apply: ascii(swap(SCHEMA, "<1schema>ADL SCORM</1schema>")) },
  { id: "WF-08", about: "a comment never closed", apply: ascii(swap(METADATA, "   <!-- open comment\r\n   <metadata>")) },
  { id: "WF-09", about: "'--' inside a comment", apply: ascii(swap(METADATA, "   <!-- a -- b -->\r\n   <metadata>")) },
  { id: "WF-10", about: "a CDATA section never closed", apply: ascii(swap(SCHEMA, "<schema><![CDATA[ADL SCORM</schema>")) },
  { id: "WF-11", about: "an XML declaration inside the document", apply: ascii(swap(METADATA, '   <?xml version="1.0"?>\r\n   <metadata>')) },
  { id: "WF-12", about: "an element after the root element", apply: ascii((t) => t + "\r\n<extra/>") },
  { id: "WF-13", about: "an empty file", apply: () => Buffer.alloc(0) },
  { id: "WF-14", about: "UTF-16 declared, single-byte content", apply: ascii(swap(DECL, '<?xml version = "1.0" encoding = "UTF-16" standalone = "no"?>')) },
  { id: "WF-15", about: "UTF-16LE with its byte order mark, UTF-8 declared", apply: (t) => utf16le(swap(DECL, '<?xml version = "1.0" encoding = "UTF-8" standalone = "no"?>')(t)) },
  { id: "WF-16", about: "a byte sequence that is not UTF-8", apply: (t) => Buffer.concat([Buffer.from(t.slice(0, t.indexOf(SCHEMA) + 12), "latin1"), Buffer.from([0xc3, 0x28]), Buffer.from(t.slice(t.indexOf(SCHEMA) + 12), "latin1")]) },
  { id: "WF-17", about: "an undeclared namespace prefix", apply: ascii(swap(SCHEMA, "<foo:schema>ADL SCORM</foo:schema>")) },
  { id: "WF-18", about: "an attribute without a value", apply: ascii(swap(ROOT_ATTRS, 'version = "1.0" checked\r\n    xmlns =')) },
  { id: "WF-19", about: "an unquoted attribute value", apply: ascii(swap(ROOT_ATTRS, "version = 1.0\r\n    xmlns =")) },
  { id: "WF-20", about: "XML version 2.0 declared", apply: ascii(swap(DECL, '<?xml version = "2.0" standalone = "no"?>')) },
  { id: "WF-21", about: "white space before the XML declaration", apply: ascii((t) => "\r\n" + t) },
  { id: "WF-22", about: "an internal DTD subset declaring the entity used (well-formed)", apply: ascii((t) => swap(SCHEMA, "<schema>ADL &scorm;</schema>")(swap(DECL, DECL + '\r\n<!DOCTYPE manifest [<!ENTITY scorm "SCORM">]>')(t))) },
  { id: "WF-23", about: "ISO-8859-1 declared, a non-ASCII byte (well-formed)", apply: (t) => Buffer.from(swap(SCHEMA, `<schema>ADL SC${O_UML}RM</schema>`)(swap(DECL, '<?xml version = "1.0" encoding = "ISO-8859-1" standalone = "no"?>')(t)), "latin1") },
  { id: "WF-24", about: "a non-ASCII character in UTF-8 (well-formed)", apply: (t) => Buffer.from(swap(SCHEMA, `<schema>ADL SC${O_UML}RM</schema>`)(t), "utf8") },
  { id: "WF-25", about: "the file cut off inside a start tag", apply: (t) => Buffer.from(t.slice(0, t.indexOf(SCHEMA) + 5), "latin1") },
  { id: "WF-26", about: "a non-ASCII letter in an attribute name, UTF-8 with no byte order mark", apply: (t) => Buffer.from(swap(ROOT_ATTRS, `version = "1.0" t${O_UML}st = "1"\r\n    xmlns =`)(t), "utf8") },
  // PackageProcessor escapes the folder ("#" as "%23", "%" as "%25"); the SAX parsers decode the path again,
  // ADLDOMParser does not. With "%41", decoding the unescaped path would name another folder.
  { id: "WF-27#%41", about: "the manifest unchanged, in a folder whose name has # and %", apply: ascii((t) => t) },
];

/** Writes the mutations' package folders into dir, from the extracted package CM-01 in packagesDir. */
export function writeMutations(packagesDir: string, dir: string): void {
  const base = join(packagesDir, MUTATION_BASE);
  const manifest = readFileSync(join(base, "imsmanifest.xml"), "latin1");
  for (const m of MUTATIONS) {
    const to = join(dir, m.id);
    cpSync(base, to, { recursive: true });
    writeFileSync(join(to, "imsmanifest.xml"), m.apply(manifest));
  }
}
