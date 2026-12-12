/**
 * Call scenarios for cp-xml.md section 6 entry 10 (#125): org.apache.xerces.impl.XMLDTDScannerImpl, the scanner of
 * a DTD's internal and external subsets. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-dtd-scanner.ts > oracle/scenarios/xerces-dtd-scanner.json
 *   npm run oracle -- call oracle/scenarios/xerces-dtd-scanner.json oracle/golden/xerces-dtd-scanner.json
 *
 * The parts are those of the document scanner's scenarios (xerces-scanners.ts): a real XMLEntityManager (reset by a
 * component manager double of its own, external entities on), a real XMLErrorReporter (XMLMessageFormatter for the
 * XML domain, the xmlErrorHandler double, the entity scanner as its locator, continue-after-fatal-error on unless a
 * scenario says otherwise) and a symbol table and validation manager. The DTD scanner is the real one, reset by a
 * component manager double of its own, with the xniSink double as its DTD handler, its content model handler,
 * both or neither, so every event is printed; with "err": true each report, each event and each entity resolved
 * are compared in order. External entities (the external subset and external parameter entities) come from the
 * xmlEntityResolver double, which answers by the literal system id, each over a StringReader of its own. System ids
 * are absolute (base http://h/a/), so XMLEntityManager.expandSystemId gives them back unchanged and no working folder
 * reaches the record.
 *
 * Three routes in:
 * - A document scanned whole by the real XMLDocumentScannerImpl, which hands the DTD scanner the internal subset and
 *   the external subset, as the parser does.
 * - A document scanned by the document scanner up to its internal subset (two scanDocument(false), which stop in
 *   the DTD state), then the internal subset scanned a declaration at a time by scanDTDInternalSubset(false, ...)
 *   called here. With continue-after-fatal-error on, the scanner reports some errors without reading on (markup it
 *   does not recognize, a declaration it cannot finish), so a complete scan of those repeats without end, in the
 *   original as here; a step at a time reaches each report once.
 * - The external subset alone: setInputSource over the DTD's text, then scanDTDExternalSubset, complete or a step
 *   at a time; with no document entity beneath it, the DTD's end is the input's.
 *
 * Where the branches part: each markup declaration with and without each handler; each content model (EMPTY, ANY,
 * mixed with and without names, children with every occurrence and separator, nested groups past the content stack's
 * five); each attribute type and default, enumerations past five; general, parameter, external and unparsed entity
 * declarations, entity values with character, general and parameter-entity references, surrogate pairs and invalid
 * characters; notations with each external id; comments and processing instructions; INCLUDE and IGNORE sections,
 * nested, unterminated; text declarations and their absence; parameter-entity references between declarations and
 * inside them, nested past the stack's five, undeclared, unbalanced, validating or not; each well-formedness error
 * reachable; setInputSource(null); the recognized lists.
 */
import type { Scenario, Step } from "./messages.ts";

const DT = "org.apache.xerces.impl.XMLDTDScannerImpl";
const DS = "org.apache.xerces.impl.XMLDocumentScannerImpl";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const MF = "org.apache.xerces.impl.msg.XMLMessageFormatter";
const EM = "org.apache.xerces.impl.XMLEntityManager";
const ST = "org.apache.xerces.util.SymbolTable";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const SR = "java.io.StringReader";
const IS = "org.apache.xerces.xni.parser.XMLInputSource";

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const MGRD = "(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V";
const ISD = `(${S}${S}${S}Ljava/io/Reader;${S})V`;
const ISS = `(${S}${S}${S}Ljava/io/InputStream;${S})V`;
const ISRC = "(Lorg/apache/xerces/xni/parser/XMLInputSource;)V";

const XML = "http://www.w3.org/TR/1998/REC-xml-19980210";
const PP = "http://apache.org/xml/properties/";
const FF = "http://apache.org/xml/features/";
const F_VALIDATION = "http://xml.org/sax/features/validation";
const F_NAMESPACES = "http://xml.org/sax/features/namespaces";
const F_CHARREFS = FF + "scanner/notify-char-refs";
const F_BUILTIN = FF + "scanner/notify-builtin-refs";
const F_LOADDTD = FF + "nonvalidating/load-external-dtd";
const F_CONTINUE = FF + "continue-after-fatal-error";
const F_EXT_GE = "http://xml.org/sax/features/external-general-entities";
const F_EXT_PE = "http://xml.org/sax/features/external-parameter-entities";
const P_ST = PP + "internal/symbol-table";
const P_ER = PP + "internal/error-reporter";
const P_EM = PP + "internal/entity-manager";
const P_DTD = PP + "internal/dtd-scanner";
const P_VM = PP + "internal/validation-manager";
const P_RES = PP + "internal/entity-resolver";
const P_HANDLER = PP + "internal/error-handler";
const BASE = "http://h/a/";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step =>
  as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as };
const get = (ref: string, field: string): Step => ({ get: ref, field });

type Handlers = "both" | "dtd" | "cm" | "none";
interface Opts {
  /** Which of the DTD scanner's two handlers the sink is: both (the default), one, or neither. */
  handlers?: Handlers;
  /** Validation on, for the DTD scanner and the entity manager (the document scanner's stays off). */
  validation?: boolean;
  /** false: the first fatal report throws. */
  continueAfterFatal?: boolean;
  /** External entities by literal system id: the resolver answers an input source over each text. */
  files?: Record<string, string>;
  /**
   * External entities by literal system id as bytes (each char of the string a byte, 0 to 0xFF): the resolver
   * answers an input source over an inputStream double, with no encoding, so the entity manager reads the bytes
   * through the reader its encoding detection and the text declaration choose.
   */
  streams?: Record<string, string>;
}

/** The parts and the DTD scanner "t<x>", reset, its handlers set. */
function setup(x: string, o: Opts): Step[] {
  const steps: Step[] = [
    { new: ER, desc: "()V", args: [], as: "er" + x },
    { double: "xmlErrorHandler", as: "h" + x },
    { new: MF, desc: "()V", args: [], as: "mf" + x },
    call("er" + x, "putMessageFormatter", `(${S}Lorg/apache/xerces/util/MessageFormatter;)V`, [XML, r("mf" + x)]),
    call("er" + x, "setProperty", `(${S}${O})V`, [P_HANDLER, r("h" + x)]),
    call("er" + x, "setFeature", `(${S}Z)V`, [F_CONTINUE, o.continueAfterFatal !== false]),
    { new: EM, desc: "()V", args: [], as: "m" + x },
    { new: ST, desc: "()V", args: [], as: "st" + x },
    call("m" + x, "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "es" + x),
    call("er" + x, "setDocumentLocator", "(Lorg/apache/xerces/xni/XMLLocator;)V", [r("es" + x)]),
    { new: VM, desc: "()V", args: [], as: "vm" + x },
  ];
  const byId: Record<string, Ref> = {};
  Object.entries(o.files ?? {}).forEach(([id, text], i) => {
    steps.push(
      { new: SR, desc: `(${S})V`, args: [text], as: `fr${x}_${i}` },
      { new: IS, desc: ISD, args: [null, id, BASE, r(`fr${x}_${i}`), null], as: `fi${x}_${i}` },
    );
    byId[id] = r(`fi${x}_${i}`);
  });
  Object.entries(o.streams ?? {}).forEach(([id, bytes], i) => {
    const hex = [...bytes].map((c) => (c.charCodeAt(0) & 0xff).toString(16).padStart(2, "0")).join("");
    steps.push(
      { double: "inputStream", bytes: hex, as: `fb${x}_${i}` },
      { new: IS, desc: ISS, args: [null, id, BASE, r(`fb${x}_${i}`), null], as: `fs${x}_${i}` },
    );
    byId[id] = r(`fs${x}_${i}`);
  });
  steps.push(
    { double: "xmlEntityResolver", byId, as: "res" + x },
    {
      double: "xmlComponentManager",
      as: "cme" + x,
      features: { [F_VALIDATION]: o.validation === true, [F_EXT_GE]: true, [F_EXT_PE]: true, [FF + "allow-java-encodings"]: false, [FF + "warn-on-duplicate-entitydef"]: false },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_RES]: r("res" + x), [P_VM]: r("vm" + x) },
    },
    call("m" + x, "reset", MGRD, [r("cme" + x)]),
    {
      double: "xmlComponentManager",
      as: "cmt" + x,
      features: { [F_VALIDATION]: o.validation === true, [F_CHARREFS]: true },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_EM]: r("m" + x) },
    },
    { new: DT, desc: "()V", args: [], as: "t" + x },
    call("t" + x, "reset", MGRD, [r("cmt" + x)]),
    { double: "xniSink", as: "k" + x },
  );
  const h = o.handlers ?? "both";
  if (h === "both" || h === "dtd") steps.push(call("t" + x, "setDTDHandler", "(Lorg/apache/xerces/xni/XMLDTDHandler;)V", [r("k" + x)]));
  if (h === "both" || h === "cm") steps.push(call("t" + x, "setDTDContentModelHandler", "(Lorg/apache/xerces/xni/XMLDTDContentModelHandler;)V", [r("k" + x)]));
  return steps;
}

/** The DTD scanner's state: its depths, its scanner state and what it has seen. */
const state = (x: string): Step[] =>
  ["fScannerState", "fMarkUpDepth", "fPEDepth", "fExtEntityDepth", "fIncludeSectDepth", "fContentDepth", "fEnumerationCount", "fStartDTDCalled", "fSeenExternalDTD", "fSeenExternalPE", "fStandalone"].map((f) => get("t" + x, f));

/**
 * The document scanner "s<x>", with the DTD scanner as its dtd-scanner property and the sink as its document handler,
 * given doc.
 */
function document(x: string, doc: string): Step[] {
  return [
    {
      double: "xmlComponentManager",
      as: "cm" + x,
      features: { [F_VALIDATION]: false, [F_NAMESPACES]: true, [F_CHARREFS]: true, [F_BUILTIN]: true, [F_LOADDTD]: true },
      properties: { [P_ST]: r("st" + x), [P_ER]: r("er" + x), [P_EM]: r("m" + x), [P_DTD]: r("t" + x), [P_VM]: r("vm" + x) },
    },
    { new: DS, desc: "()V", args: [], as: "s" + x },
    call("s" + x, "reset", MGRD, [r("cm" + x)]),
    call("s" + x, "setDocumentHandler", "(Lorg/apache/xerces/xni/XMLDocumentHandler;)V", [r("k" + x)]),
    { new: SR, desc: `(${S})V`, args: [doc], as: "rd" + x },
    { new: IS, desc: ISD, args: [null, BASE + "doc.xml", BASE, r("rd" + x), null], as: "in" + x },
    call("s" + x, "setInputSource", ISRC, [r("in" + x)]),
  ];
}

let serial = 0;
const next = (): string => String(serial++);

/** A document scanned whole. */
const doc = (text: string, o: Opts = {}): Step[] => {
  const x = next();
  return [...setup(x, o), ...document(x, text), call("s" + x, "scanDocument", "(Z)Z", [true]), ...state(x)];
};
/** A document whose internal subset is decls, scanned whole. */
const int = (decls: string, o: Opts = {}): Step[] => doc(`<!DOCTYPE a [${decls}]><a/>`, o);
/** A document whose external subset (e.dtd) is dtd, scanned whole; decls, when given, its internal subset. */
const ext = (dtd: string, o: Opts = {}, decls?: string): Step[] =>
  doc(`<!DOCTYPE a SYSTEM 'e.dtd'${decls === undefined ? "" : ` [${decls}]`}><a/>`, { ...o, files: { "e.dtd": dtd, ...o.files } });

/**
 * A document's internal subset a declaration at a time: two scanDocument(false) reach the subset (the first ends
 * in the prolog's state, 5, the second in 17, the DTD's internal declarations), then n calls of
 * scanDTDInternalSubset(false, standalone, hasExternal).
 */
const intSteps = (decls: string, n: number, o: Opts & { standalone?: boolean; external?: boolean } = {}): Step[] => {
  const x = next();
  const out = [...setup(x, o), ...document(x, `<!DOCTYPE a [${decls}]><a/>`), call("s" + x, "scanDocument", "(Z)Z", [false]), get("s" + x, "fScannerState"), call("s" + x, "scanDocument", "(Z)Z", [false]), get("s" + x, "fScannerState")];
  for (let i = 0; i < n; i++) out.push(call("t" + x, "scanDTDInternalSubset", "(ZZZ)Z", [false, o.standalone === true, o.external === true]), get("t" + x, "fMarkUpDepth"));
  return [...out, ...state(x)];
};

/** The external subset alone: setInputSource over dtd (system id e.dtd), then n steps, or a complete scan for n 0. */
const extAlone = (dtd: string, n: number, o: Opts = {}): Step[] => {
  const x = next();
  const out = [
    ...setup(x, o),
    { new: SR, desc: `(${S})V`, args: [dtd], as: "rd" + x },
    { new: IS, desc: ISD, args: [null, "e.dtd", BASE, r("rd" + x), null], as: "in" + x },
    call("t" + x, "setInputSource", ISRC, [r("in" + x)]),
  ];
  if (n === 0) out.push(call("t" + x, "scanDTDExternalSubset", "(Z)Z", [true]));
  for (let i = 0; i < n; i++) out.push(call("t" + x, "scanDTDExternalSubset", "(Z)Z", [false]), get("t" + x, "fMarkUpDepth"));
  return [...out, ...state(x)];
};

/** Each document's internal subset, a declaration at a time (n steps each). */
const ints = (list: string[], n = 3, o: Opts = {}): Step[] => list.flatMap((d) => intSteps(d, n, o));
/** Each external subset alone, a declaration at a time (n steps each). */
const exts = (list: string[], n = 3, o: Opts = {}): Step[] => list.flatMap((d) => extAlone(d, n, o));

const scenarios: Scenario[] = [];
const add = (name: string, stepList: Step[]): void => {
  scenarios.push({ name, err: true, steps: stepList });
};

// ---- Well-formed subsets --------------------------------------------------------------------------------------

const ALL =
  "\n<!ELEMENT a (b, (c | d)*, e?, f+)>\n<!ELEMENT b EMPTY>\n<!ELEMENT c ANY>\n<!ELEMENT d (#PCDATA)>\n" +
  "<!ELEMENT e (#PCDATA | b | c)*>\n<!ELEMENT f ( b )?>\n<!ELEMENT g ((b,c)+|d)*>\n<!ELEMENT h (b|c)>\n<!ELEMENT i (b*,c?)+>\n" +
  "<!ATTLIST a x CDATA #REQUIRED y ID #IMPLIED z IDREF 'v' w IDREFS #FIXED 'q r' n NMTOKEN \"1\" ns NMTOKENS 'a b'\n" +
  "  en ENTITY #IMPLIED es ENTITIES #IMPLIED no NOTATION (n1|n2) #IMPLIED e2 ( p | q | r ) 'p' d CDATA 'x&#65;&lt;y'>\n" +
  "<!ATTLIST b>\n<!ATTLIST c >\n" +
  "<!ENTITY i 'int &#65;&#x42; &amp; &i2; \u00e9'>\n<!ENTITY i2 \"dq 'in' dq\">\n<!ENTITY u SYSTEM 'u.bin' NDATA n1>\n" +
  "<!ENTITY x SYSTEM 'x.xml'>\n<!ENTITY y PUBLIC 'pub' 'y.xml'>\n<!ENTITY % p '<!ELEMENT j EMPTY>'>\n<!ENTITY % q SYSTEM 'q.ent'>\n" +
  "<!ENTITY empty ''>\n<!NOTATION n1 SYSTEM 'n1.exe'>\n<!NOTATION n2 PUBLIC 'pub2'>\n<!NOTATION n3 PUBLIC 'pub3' 'n3.sys'>\n" +
  "<!-- a comment -->\n<?pi data?>\n<?pi2?>\n%p;\n %p; %p;\n";

add("an internal subset with each declaration, the sink both handlers", int(ALL));
add("the same subset, the sink the DTD handler only", int(ALL, { handlers: "dtd" }));
add("the same subset, the sink the content model handler only", int(ALL, { handlers: "cm" }));
add("the same subset, no handler", int(ALL, { handlers: "none" }));
add("the same subset, validating", int(ALL, { validation: true }));

const EXT =
  "<?xml version='1.0' encoding='UTF-8'?>\n<!ELEMENT a (#PCDATA)>\n<!ENTITY % pe 'b'>\n<!ELEMENT %pe; EMPTY>\n" +
  "<!ELEMENT c (%pe;|d)*>\n<!ATTLIST a %pe; CDATA #IMPLIED>\n<!ENTITY ev '%pe;x'>\n<!ENTITY % ex SYSTEM 'p.ent'>\n%ex;\n" +
  "<![INCLUDE[\n<!ELEMENT inc EMPTY>\n<![ INCLUDE [<!ELEMENT inc2 EMPTY>]]>\n]]>\n" +
  "<![IGNORE[ <!ELEMENT ign EMPTY> <![ nested [ x ]]> <!x > ] ]] ]]] ]x ]>\n]]>\n" +
  "<!ENTITY % inc 'INCLUDE'>\n<![ %inc; [<!ELEMENT inc3 EMPTY>]]>\n<![%inc;[<!ELEMENT inc4 EMPTY>]]>\n" +
  "<!ATTLIST a att CDATA '&ev;'>\n<!-- c -->\n<?pi x?>\n";
const PENT = "<?xml encoding='UTF-8'?><!ELEMENT fromp EMPTY>";

add("an external subset with parameter entities, conditional sections and a text declaration", ext(EXT, { files: { "p.ent": PENT } }));
add("the same external subset, the DTD handler only", ext(EXT, { handlers: "dtd", files: { "p.ent": PENT } }));
add("the same external subset, the content model handler only (no DTD handler: startExternalSubset's NullPointerException)", ext(EXT, { handlers: "cm", files: { "p.ent": PENT } }));
add("the same external subset, validating", ext(EXT, { validation: true, files: { "p.ent": PENT } }));
add("an internal and an external subset", ext("<!ELEMENT e EMPTY><!ATTLIST a x CDATA 'd'>", {}, "<!ELEMENT a ANY><!ENTITY % p '<!ELEMENT q EMPTY>'>%p;"));
add("a standalone document with both subsets", doc("<?xml version='1.0' standalone='yes'?><!DOCTYPE a SYSTEM 'e.dtd' [<!ATTLIST a x CDATA '&e;'>]><a/>", { files: { "e.dtd": "<!ENTITY e 'v'><!ATTLIST a y CDATA '&e;'>" } }));
add("a document not standalone, an attribute default referring to an entity of the external subset", doc("<!DOCTYPE a SYSTEM 'e.dtd' [<!ATTLIST a x CDATA '&e;'>]><a/>", { files: { "e.dtd": "<!ENTITY e 'v'><!ATTLIST a y CDATA '&e;'>" } }));

// A standalone document's attribute default that refers to an undeclared entity after an external parameter entity
// or in the external subset: a fatal error when standalone, otherwise a validity error, reported only when
// validating.
const UNDECL_INT = "<!ENTITY % e SYSTEM 'pe.ent'>%e;<!ATTLIST a x CDATA '&u;'>";
const SD = (yes: boolean): string => `<?xml version='1.0' standalone='${yes ? "yes" : "no"}'?>`;
add("an attribute default's undeclared entity, standalone or not, validating or not", [
  ...doc(`${SD(true)}<!DOCTYPE a [${UNDECL_INT}]><a/>`, { files: { "pe.ent": "<!ELEMENT b EMPTY>" } }),
  ...doc(`${SD(false)}<!DOCTYPE a [${UNDECL_INT}]><a/>`, { files: { "pe.ent": "<!ELEMENT b EMPTY>" } }),
  ...doc(`${SD(false)}<!DOCTYPE a [${UNDECL_INT}]><a/>`, { validation: true, files: { "pe.ent": "<!ELEMENT b EMPTY>" } }),
  ...doc(`${SD(true)}<!DOCTYPE a SYSTEM 'e.dtd'><a/>`, { files: { "e.dtd": "<!ATTLIST a y CDATA '&u;'>" } }),
  ...doc(`${SD(false)}<!DOCTYPE a SYSTEM 'e.dtd'><a/>`, { files: { "e.dtd": "<!ATTLIST a y CDATA '&u;'>" } }),
  ...doc(`<!DOCTYPE a [<!ATTLIST a x CDATA '&u;'>]><a/>`),
]);

// The scanner reset between a standalone document and an external subset scanned alone: reset's init clears the
// standalone flag, so the second subset's undeclared entity is not a fatal error.
add("a standalone document, then the scanner reset and an external subset alone", (() => {
  const x = next();
  return [
    ...setup(x, {}),
    ...document(x, `${SD(true)}<!DOCTYPE a [<!ATTLIST a x CDATA '&u;'>]><a/>`),
    call("s" + x, "scanDocument", "(Z)Z", [true]),
    ...state(x),
    call("t" + x, "reset", MGRD, [r("cmt" + x)]),
    ...state(x),
    { new: SR, desc: `(${S})V`, args: ["<!ATTLIST a y CDATA '&u;'>"], as: "rd2" + x },
    { new: IS, desc: ISD, args: [null, "e.dtd", BASE, r("rd2" + x), null], as: "in2" + x },
    call("t" + x, "setInputSource", ISRC, [r("in2" + x)]),
    call("t" + x, "scanDTDExternalSubset", "(Z)Z", [true]),
    ...state(x),
  ];
})());

// Text declarations of entities read as bytes: the encoding the declaration names is the one the rest is read in.
const LATIN = "<?xml version='1.0' encoding='ISO-8859-1'?><!ENTITY a 'caf\u00e9'><!ENTITY % p SYSTEM 'p.ent'>%p;";
add("entities read as bytes, their text declarations naming the encoding", [
  ...ext(LATIN, { streams: { "e.dtd": LATIN, "p.ent": "<?xml encoding='ISO-8859-1'?><!ENTITY b '\u00e9t\u00e9'>" } }),
  ...ext("", { streams: { "e.dtd": "<?xml version='1.0' encoding='UTF-8'?><!ENTITY a 'caf\u00c3\u00a9'>" } }),
  ...ext("", { streams: { "e.dtd": "<?xml version='1.0' encoding='US-ASCII'?><!ENTITY a 'x'>" } }),
  ...ext("", { streams: { "e.dtd": "<?xml version='1.0'?><!ENTITY a 'caf\u00c3\u00a9'>" } }),
]);

// A quote inside an external parameter entity referred to in an entity value is part of the value: the entity
// scanner gives -1 at it (the entity is literal), and scanEntityValue takes it because the entity is not the
// value's own.
add("quotes inside an external parameter entity in an entity value", exts([
  "<!ENTITY % e SYSTEM 'q.ent'><!ENTITY a '%e;'>",
  "<!ENTITY % e SYSTEM 'q.ent'><!ENTITY a \"%e;\">",
  "<!ENTITY % e SYSTEM 'q.ent'><!ENTITY a 'x%e;y'><!ENTITY b 'z'>",
], 4, { files: { "q.ent": "x'y\"z" } }));

add("external subsets without a text declaration, with a processing instruction whose target starts with xml", [
  ...ext("<!ELEMENT a EMPTY>"),
  ...ext("<?xmlfoo data?><!ELEMENT a EMPTY>"),
  ...ext("<?xml-stylesheet x?><!ELEMENT a EMPTY>"),
  ...ext(""),
  ...ext("   "),
]);

add("an external parameter entity with a text declaration, without, and with a processing instruction first", [
  ...ext("<!ENTITY % a SYSTEM 'a.ent'>%a;<!ENTITY % b SYSTEM 'b.ent'>%b;<!ENTITY % c SYSTEM 'c.ent'>%c;", { files: { "a.ent": "<?xml encoding='UTF-8'?><!ELEMENT x EMPTY>", "b.ent": "<!ELEMENT y EMPTY>", "c.ent": "<?xmlpi d?><!ELEMENT z EMPTY>" } }),
]);

add("nesting past the stacks: content groups, parameter entities, enumerations and notations", [
  ...int("<!ELEMENT a ((((((((b))))))))><!ELEMENT c (((((((d|e)*,f)+)?)))*)>"),
  ...int("<!ATTLIST a x (a|b|c|d|e|f|g|h|i|j|k) 'a' y NOTATION (n1|n2|n3|n4|n5|n6|n7) #IMPLIED z (a|b|c|d|e) 'e' w (q) 'q'>"),
  // A parameter-entity reference in an entity value is expanded where it is declared, so each value holds its
  // reference as a character reference: &#37; is the percent sign.
  // Twelve deep: past the parameter-entity stack's first growth (5) and its second (10).
  ...ext("<!ENTITY % p1 '&#37;p2;'><!ENTITY % p2 '&#37;p3;'><!ENTITY % p3 '&#37;p4;'><!ENTITY % p4 '&#37;p5;'><!ENTITY % p5 '&#37;p6;'><!ENTITY % p6 '&#37;p7;'><!ENTITY % p7 '&#37;p8;'><!ENTITY % p8 '&#37;p9;'><!ENTITY % p9 '&#37;p10;'><!ENTITY % p10 '&#37;p11;'><!ENTITY % p11 '&#37;p12;'><!ENTITY % p12 '<!ELEMENT deep EMPTY>'>%p1;"),
]);

// ---- Parameter entities -------------------------------------------------------------------------------------

add("parameter entities: undeclared, unbalanced, inside declarations, validating or not", [
  ...ext("%undeclared;<!ELEMENT a EMPTY>"),
  ...ext("%undeclared;<!ELEMENT a EMPTY>", { validation: true }),
  ...ext("<!ENTITY % open '<!ELEMENT x'>%open; EMPTY>"),
  ...ext("<!ENTITY % open '<!ELEMENT x'>%open; EMPTY>", { validation: true }),
  ...ext("<!ENTITY % part 'EMPTY>'><!ELEMENT y %part;"),
  ...ext("<!ENTITY % part 'EMPTY>'><!ELEMENT y %part;", { validation: true }),
  ...ext("<!ENTITY % n 'nm'><!ENTITY %n; 'v'><!NOTATION %n; SYSTEM 's'><!ATTLIST %n; a CDATA #IMPLIED>"),
  ...ext("<!ENTITY % p 'q'><!ENTITY % q 'r'><!ENTITY % pp '%p;'><!ELEMENT a (%pp;)>"),
  ...int("<!ENTITY % e SYSTEM 'pe.ent'>%e;<!ELEMENT a EMPTY>", { files: { "pe.ent": "<!ELEMENT b EMPTY>" } }),
  // An attribute-list declaration with no attribute leaves fReportEntity false, so the reference after it is not
  // reported as a parameter entity; one with an attribute sets it back.
  ...int("<!ENTITY % p '<!ELEMENT z EMPTY>'><!ATTLIST b>%p;<!ATTLIST c x CDATA #IMPLIED>%p;"),
  ...ext("<!ENTITY % p '<!ELEMENT z EMPTY>'><!ATTLIST b>%p;<!ATTLIST c x CDATA #IMPLIED>%p;"),
]);

add("entity declarations: the percent sign and its spaces in the internal subset", ints(["<!ENTITY %p 'v'>", "<!ENTITY% p 'v'>", "<!ENTITYp 'v'>", "<!ENTITY p 'v'>"]));
add("entity declarations: the percent sign and its spaces in the external subset", exts([
  "<!ENTITY %p 'v'>",
  "<!ENTITY% p 'v'>",
  "<!ENTITY % n 'm'><!ENTITY%n; 'v'>",
  "<!ENTITY % n 'm'><!ENTITY %n; 'v'>",
  "<!ENTITY % n 'm'><!ENTITY% %n; 'v'>",
  "<!ENTITY % n 'm'><!ENTITY%n;%n; 'v'>",
  "<!ENTITY % n 'm'><!ENTITY %n;% p 'v'>",
  "<!ENTITY % n 'm'><!ENTITY %n;%%n; 'v'>",
  "<!ENTITY % n 'm'><!ENTITY%n;% %n; 'v'>",
  "<!ENTITY % n ' '><!ENTITY%n;%p 'v'>",
  "<!ENTITY % n ''><!ENTITY%n;% p 'v'>",
  "<!ENTITY % n ''><!ENTITY%n;%%n; p 'v'>",
  "<!ENTITY % pct '&#37;'><!ENTITY %pct; p 'v'>",
  "<!ENTITY % pct '&#37;'><!ENTITY%pct;p 'v'>",
  "<!ENTITY % pct '&#37;'><!ENTITY%pct; p 'v'>",
  "<!ENTITY % pct '&#37;'><!ENTITY%pct;%pct; p 'v'>",
  "<!ENTITY%;x 'v'>",
  "<!ENTITY%n 'v'>",
], 4));

// ---- Errors, one document each ----------------------------------------------------------------------------------

add("element declarations: each error", ints([
  "<!ELEMENTa EMPTY>",
  "<!ELEMENT >",
  "<!ELEMENT a(b)>",
  "<!ELEMENT a EMPTY",
  "<!ELEMENT a x>",
  "<!ELEMENT b (#PCDATA|c)>",
  "<!ELEMENT c (#PCDATA|)*>",
  "<!ELEMENT d (#PCDATA x>",
  "<!ELEMENT e (#PCDATA|c|d)>",
  "<!ELEMENT a (b c)>",
  "<!ELEMENT a (b,c|d)>",
  "<!ELEMENT a (b|c,d)>",
  "<!ELEMENT a ()>",
  "<!ELEMENT a (b",
  "<!ELEMENT a (b)x>",
]));

add("attribute-list declarations: each error", ints([
  "<!ATTLISTa x CDATA #IMPLIED>",
  "<!ATTLIST >",
  "<!ATTLIST a(x CDATA #IMPLIED>",
  "<!ATTLIST a x>",
  "<!ATTLIST a xCDATA #IMPLIED>",
  "<!ATTLIST a x CDATA#IMPLIED>",
  "<!ATTLIST a x FOO #IMPLIED>",
  "<!ATTLIST a x (a b) 'a'>",
  "<!ATTLIST a x (a|) 'a'>",
  "<!ATTLIST a x (a|b 'a'>",
  "<!ATTLIST a x NOTATION(n) #IMPLIED>",
  "<!ATTLIST a x NOTATION n>",
  "<!ATTLIST a x NOTATION (|n) #IMPLIED>",
  "<!ATTLIST a x NOTATION (n x>",
  "<!ATTLIST a x CDATA #FIXED'v'>",
  "<!ATTLIST a x CDATA v>",
  "<!ATTLIST a x CDATA 'v' y>",
  "<!ATTLIST a x CDATA 'v<'>",
]));

add("entity declarations: each error", ints([
  "<!ENTITY >",
  "<!ENTITY a'v'>",
  "<!ENTITY a SYSTEM'u'>",
  "<!ENTITY a 'v' x>",
  "<!ENTITY a v'>",
  "<!ENTITY a 'v",
  "<!ENTITY a SYSTEM 'u'NDATA n>",
  "<!ENTITY a SYSTEM 'u' NDATAn>",
  "<!ENTITY a SYSTEM 'u' NDATA >",
  "<!ENTITY % a SYSTEM 'u' NDATA n>",
  "<!ENTITY a PUBLIC 'p'>",
  "<!ENTITY a PUBLIC>",
  "<!ENTITY a SYSTEM>",
]));

add("entity values in the internal subset: references and characters", ints([
  "<!ENTITY a '&#65;&#x1F600;'>",
  "<!ENTITY a '&#;'>",
  "<!ENTITY a '&#x110000;'>",
  "<!ENTITY b '&;'>",
  "<!ENTITY b '&x y'>",
  "<!ENTITY b '&y;'>",
  "<!ENTITY % p 'v'><!ENTITY c '%p;'>",
  "<!ENTITY d '%;'>",
  "<!ENTITY d '%q'>",
  "<!ENTITY a 'x\u0001y'>",
  "<!ENTITY b 'x\ud83d\ude00y'>",
  "<!ENTITY c 'x\ud800y'>",
  "<!ENTITY d \"q'\">",
  "<!ENTITY e 'a\nb\r\nc\td'>",
], 4));

add("entity values in the external subset: parameter-entity references", exts([
  "<!ENTITY % p 'pv'><!ENTITY a '%p;%p;'>",
  "<!ENTITY % q \"'\"><!ENTITY b '%q;x'>",
  "<!ENTITY % p 'pv'><!ENTITY c '% p;'>",
  "<!ENTITY % p 'pv'><!ENTITY d '%p'>",
  "<!ENTITY % p 'pv'><!ENTITY d '%p; %p;'>",
  "<!ENTITY % e SYSTEM 'e.ent'><!ENTITY a '%e;'>",
], 4, { files: { "e.ent": "ext" } }));

add("notation declarations: each error", ints([
  "<!NOTATIONn SYSTEM 's'>",
  "<!NOTATION >",
  "<!NOTATION nSYSTEM 's'>",
  "<!NOTATION n>",
  "<!NOTATION n SYSTEM 's' x>",
  "<!NOTATION n SYSTEM 's'",
]));

add("markup the scanner does not recognize, and the end of the internal subset", [
  ...ints(["<!-x>", "<x>", "<!FOO>", "<![INCLUDE[]]>", "x", "  ", ""]),
  ...intSteps("<!ELEMENT a EMPTY>", 3, { standalone: true, external: true }),
]);

add("parameter-entity references between declarations: each error", exts(["%p <!ELEMENT a EMPTY>", "% <!ELEMENT a EMPTY>", "<!ENTITY % p ''>%p;%p <!ELEMENT a EMPTY>"]));

add("conditional sections: each error", exts([
  "<![FOO[ ]]>",
  "<![INCLUDE <!ELEMENT a EMPTY>]]>",
  "<![IGNORE x]]>",
  "<![INCLUDE[ ]>",
  "<![INCLUDE[ ]] >",
  "<![ INCLUDE [<!ELEMENT a EMPTY>]]>",
]));

add("conditional sections: the end of input inside one", [
  ...extAlone("<![INCLUDE[<!ELEMENT a EMPTY>", 0),
  ...extAlone("<![IGNORE[ never closed", 0),
  ...ext("<![IGNORE[ never closed"),
  ...ext("<![IGNORE[ <![IGNORE[ x ]]> never closed"),
]);

// With no DTD handler, the external subset's start ends in NullPointerException before the scanner counts it as
// external, so these sections are reached through an external parameter entity of the internal subset.
const IGN = "<![IGNORE[ <a <!x <![ y ]]> ] ]]x ]]] z ]]>";
add("ignored sections with no DTD handler, in an external parameter entity", [
  ...int("<!ENTITY % e SYSTEM 'c.ent'>%e;", { handlers: "none", files: { "c.ent": IGN } }),
  ...int("<!ENTITY % e SYSTEM 'c.ent'>%e;", { handlers: "cm", files: { "c.ent": IGN } }),
  ...int("<!ENTITY % e SYSTEM 'c.ent'>%e;", { files: { "c.ent": IGN } }),
  ...exts(["<![IGNORE[ never closed", "<![IGNORE[ <![IGNORE[ x ]]> ]] y ]]>"], 4, { handlers: "none" }),
]);

add("the external subset a declaration at a time, and complete", [
  ...extAlone("<?xml version='1.0' encoding='UTF-8'?><!ELEMENT a EMPTY><!ELEMENT b EMPTY>", 4),
  ...extAlone("<!ELEMENT a EMPTY><!ELEMENT b EMPTY>", 4),
  ...extAlone("<?xml version='1.0' encoding='UTF-8'?><!ELEMENT a EMPTY>", 0),
  ...extAlone("<?xml version='1.0' encoding='UTF-8'?>", 2),
  ...extAlone("<?xml encoding='UTF-8'?>", 0),
]);

add("continue-after-fatal-error off: the first fatal report throws", [
  ...int("<!ELEMENT a FOO>", { continueAfterFatal: false }),
  ...ext("<!ELEMENT a FOO>", { continueAfterFatal: false }),
]);

// ---- The component's methods ----------------------------------------------------------------------------------

add("setInputSource(null), with and without a DTD handler; the recognized lists", [
  ...setup("z", {}),
  call("tz", "setInputSource", ISRC, [null]),
  ...state("z"),
  ...setup("y", { handlers: "cm" }),
  call("ty", "setInputSource", ISRC, [null]),
  call("tz", "getRecognizedFeatures", `()[${S}`, [], "rf"),
  ...[0, 1].map((n) => ({ element: "rf", index: n }) as Step),
  call("tz", "getRecognizedProperties", `()[${S}`, [], "rp"),
  ...[0, 1, 2].map((n) => ({ element: "rp", index: n }) as Step),
  call("tz", "getRecognizedFeatures", `()[${S}`, [], "rf2"),
  { element: "rf2", index: 0 } as Step,
  { same: ["rf", "rf2"] } as Step,
  call("tz", "getRecognizedProperties", `()[${S}`, [], "rp2"),
  { same: ["rp", "rp2"] } as Step,
  call("tz", "setFeature", `(${S}Z)V`, [F_VALIDATION, true]),
  get("tz", "fValidation"),
]);

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
