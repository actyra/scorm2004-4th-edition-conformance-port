/**
 * Call scenarios for XMLEntityManager with its nested entities and RewindableInputStream, and the constructors
 * of XMLEntityScanner and EntityScanner (#114, step 2 part (c) of docs/design/cp-xml.md). For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-entity-manager.ts > oracle/scenarios/xerces-entity-manager.json
 *   npm run oracle -- call oracle/scenarios/xerces-entity-manager.json oracle/golden/xerces-entity-manager.json
 *
 * Every scenario fixes user.dir (userDir): expandSystemId builds file URIs from it. The entity handler and
 * resolver doubles, the error handler and the stream doubles print each call, so every scenario records
 * System.err ("err": true). Where the branches part:
 * - the constructors (the declared entities shared with another manager), the scanner and its outer reference,
 *   the recognized names (a new array each call), setFeature and setProperty with each name, a value of the
 *   wrong class, and input-buffer-size given as an Integer (0, negative and null leave the size);
 * - reset: each feature and property answered, each answered "xce" (the catches and their defaults), the error
 *   reporter's "xce", which reset does not catch, a property of the wrong class, and the declared entities
 *   copied in;
 * - adding entities: new, duplicate with and without warn-on-duplicate-entitydef, the base id an external
 *   entity takes from the open entities (none, the current one, one on the stack, one with no expanded id,
 *   one with no location);
 * - expandSystemId and fixURI: an absolute id, a relative one against no base, an empty or equal base, a URI
 *   base, a Windows path base (the "x:" arm), a relative path base, a user.dir ending in "/", and ids the URI
 *   class refuses (the outer catch);
 * - getEncodingName's every arm, the n < 2, 3, 4 arms by direct calls, and the partial matches of each test;
 * - createReader for each encoding family, a byte order given and not, invalid and unmapped names with and
 *   without allow-java-encodings and continue-after-fatal-error, and no error reporter;
 * - startEntity(String, boolean): an undeclared entity, an external one skipped (unparsed, general and
 *   parameter entities switched off, a cached DTD), the recursion check at the current entity and down the
 *   stack, with and without a handler and with an external entity's location or none, and nothing current
 *   (the NullPointerException the original throws);
 * - startEntity(String, XMLInputSource, ...) from files on disk: a probe of four bytes for each encoding the
 *   probe names, a UTF-8 byte order mark skipped, a one-byte file (the probe reads past the end), an encoding
 *   given, a reader given, a missing file, no system id and no stream (new URL(null));
 * - RewindableInputStream directly: its buffer grown past 64 bytes, every arm of read, skip (over a stream that
 *   does not override InputStream.skip) and available, reset, and close twice and failing;
 * - endEntity, closeReaders (one close failing), and the entities' own constructors, clear, isExternal,
 *   isUnparsed and toString.
 * Entity names that Java must see as one object are passed as {"intern": "<text>"} (call-oracle.js put), as
 * the SAX parse passes interned symbols (ledger/xerces-identity.json): a name passed as a plain string is a new
 * String in the oracle, which Java's == tells apart and the port does not, so no scenario relies on that.
 */
import type { Scenario, Step } from "./messages.ts";

const EM = "org.apache.xerces.impl.XMLEntityManager";
const EMD = "Lorg/apache/xerces/impl/XMLEntityManager;";
const RIS = EM + "$RewindableInputStream";
const SE = EM + "$ScannedEntity";
const EE = EM + "$ExternalEntity";
const IE = EM + "$InternalEntity";
const ES = EM + "$EntityScanner";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const XIS = "org.apache.xerces.xni.parser.XMLInputSource";
const RID = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const SB = "org.apache.xerces.util.XMLStringBuffer";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const IN = "Ljava/io/InputStream;";
const RD = "Ljava/io/Reader;";
const XISD = "Lorg/apache/xerces/xni/parser/XMLInputSource;";
const RIDD = "Lorg/apache/xerces/xni/XMLResourceIdentifier;";
const MF = "Lorg/apache/xerces/util/MessageFormatter;";
const LOC = "Ljava/util/Locale;";
const P = "http://apache.org/xml/properties/";
const F = "http://apache.org/xml/features/";
const SYMBOL_TABLE = P + "internal/symbol-table";
const ERROR_REPORTER = P + "internal/error-reporter";
const ENTITY_RESOLVER = P + "internal/entity-resolver";
const VALIDATION_MANAGER = P + "internal/validation-manager";
const BUFFER_SIZE = P + "input-buffer-size";
const VALIDATION = "http://xml.org/sax/features/validation";
const EXT_GENERAL = "http://xml.org/sax/features/external-general-entities";
const EXT_PARAM = "http://xml.org/sax/features/external-parameter-entities";
const ALLOW_JAVA = F + "allow-java-encodings";
const WARN_DUP = F + "warn-on-duplicate-entitydef";
const CONTINUE = F + "continue-after-fatal-error";
const HANDLER = P + "internal/error-handler";
const RESET = "(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V";
const SET_PROPERTY = `(${S}${O})V`;
const START_SZ = `(${S}Z)V`;
const START_SOZZ = `(${S}${XISD}ZZ)V`;
const RESOLVE = `(${RIDD})${XISD}`;
const CREATE_READER = `(${IN}${S}Ljava/lang/Boolean;)${RD}`;
const WORK = "C:\\work\\dir";

const i = (text: string): { intern: string } => ({ intern: text });
const hex = (bytes: readonly number[]): string => bytes.map((b) => (b & 0xff).toString(16).padStart(2, "0")).join("");
const stream = (as: string, bytes: readonly number[], more: { reads?: number[]; avails?: (number | "ioe")[]; closes?: "ioe" } = {}): Step => ({ double: "inputStream", bytes: hex(bytes), ...more, as });
const call = (on: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: on, method, desc, args } : { call: on, method, desc, args, as });
const get = (on: string, field: string, as?: string): Step => (as === undefined ? { get: on, field } : { get: on, field, as });
const set = (on: string, field: string, value: unknown): Step => ({ set: on, field, value });

/** An XMLErrorReporter "er" reporting to the error handler double "h", continuing after a fatal error or not. */
const reporter = (cont: boolean): Step[] => [
  { new: ER, desc: "()V", args: [], as: "er" },
  { double: "xmlErrorHandler", as: "h" },
  call("er", "setProperty", SET_PROPERTY, [HANDLER, { ref: "h" }]),
  call("er", "setFeature", `(${S}Z)V`, [CONTINUE, cont]),
];
/** A manager "m" reporting through "er". */
const manager = (as = "m"): Step[] => [{ new: EM, desc: "()V", args: [], as }, call(as, "setProperty", SET_PROPERTY, [ERROR_REPORTER, { ref: "er" }])];
const handler = (on = "m"): Step[] => [{ double: "xmlEntityHandler", as: "eh" }, call(on, "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }])];
/** The current entity's name, location ids, encoding and flags. */
const current = (on = "m", as = "cur"): Step[] => [
  get(on, "fCurrentEntity", as),
  call(as, "toString", `()${S}`),
  get(as, "name"),
  get(as, "encoding"),
  get(as, "literal"),
  get(as, "isExternal"),
  get(as, "mayReadChunks"),
  get(as, "lineNumber"),
  get(as, "columnNumber"),
  get(as, "entityLocation", as + "Loc"),
  call(as + "Loc", "getPublicId", `()${S}`),
  call(as + "Loc", "getLiteralSystemId", `()${S}`),
  call(as + "Loc", "getBaseSystemId", `()${S}`),
  call(as + "Loc", "getExpandedSystemId", `()${S}`),
];
const xisStream = (as: string, ids: (string | null)[], input: string, encoding: string | null): Step => ({ new: XIS, desc: `(${S}${S}${S}${IN}${S})V`, args: [...ids, { ref: input }, encoding], as });
const xisReader = (as: string, text: string): Step[] => [
  { new: "java.io.StringReader", desc: `(${S})V`, args: [text], as: as + "Text" },
  { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, null, null, { ref: as + "Text" }, null], as },
];
const xisIds = (as: string, ids: (string | null)[]): Step => ({ new: XIS, desc: `(${S}${S}${S})V`, args: ids, as });
/** A char[] of n, an XMLStringBuffer's, that a reader fills ("c"), read back with canon chars. */
const charBuffer = (n: number): Step[] => [{ new: SB, desc: "(I)V", args: [n], as: "b" }, get("b", "ch", "c")];
const readChars = (reader: string, off: number, len: number): Step[] => [call(reader, "read", "([CII)I", [{ ref: "c" }, off, len]), { get: "b", field: "ch", canon: "chars" }];
/** An entity's stored location ids, read from the manager's table. */
const stored = (name: string, as: string): Step[] => [
  get("m", "fEntities", "ents"),
  call("ents", "get", `(${O})${O}`, [name], as),
  get(as, "entityLocation", as + "Loc"),
  call(as + "Loc", "getPublicId", `()${S}`),
  call(as + "Loc", "getLiteralSystemId", `()${S}`),
  call(as + "Loc", "getBaseSystemId", `()${S}`),
  call(as + "Loc", "getExpandedSystemId", `()${S}`),
];

const scenarios: Scenario[] = [];

scenarios.push({
  name: "constructors, the entity scanner and the recognized names",
  userDir: WORK,
  err: true,
  steps: [
    { new: EM, desc: "()V", args: [], as: "m" },
    get("m", "fBufferSize"),
    get("m", "fEntityScanner", "sc"),
    call("m", "getEntityScanner", "()Lorg/apache/xerces/impl/XMLEntityScanner;", [], "sc2"),
    { same: ["sc", "sc2"] },
    get("sc", "this$0", "outer"),
    { same: ["outer", "m"] },
    get("m", "fEntities", "ents"),
    call("m", "getDeclaredEntities", "()Ljava/util/Hashtable;", [], "decl"),
    { same: ["ents", "decl"] },
    get("m", "fDeclaredEntities"),
    get("m", "fCurrentEntity"),
    get("m", "fStandalone"),
    call("m", "setStandalone", "(Z)V", [true]),
    get("m", "fStandalone"),
    { double: "xmlEntityHandler", as: "eh" },
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }]),
    get("m", "fEntityHandler"),
    { new: EM, desc: `(${EMD})V`, args: [{ ref: "m" }], as: "m2" },
    get("m2", "fDeclaredEntities", "d2"),
    { same: ["d2", "ents"] },
    get("m2", "fEntities", "e2"),
    { same: ["e2", "ents"] },
    { new: EM, desc: `(${EMD})V`, args: [null], as: "m3" },
    get("m3", "fDeclaredEntities"),
    call("m", "getRecognizedFeatures", "()[Ljava/lang/String;", [], "f1"),
    call("m", "getRecognizedFeatures", "()[Ljava/lang/String;", [], "f2"),
    { same: ["f1", "f2"] },
    ...[0, 1, 2, 3, 4].map((k): Step => ({ element: "f1", index: k })),
    call("m", "getRecognizedProperties", "()[Ljava/lang/String;", [], "p1"),
    call("m", "getRecognizedProperties", "()[Ljava/lang/String;", [], "p2"),
    { same: ["p1", "p2"] },
    ...[0, 1, 2, 3, 4].map((k): Step => ({ element: "p1", index: k })),
    { new: ES, desc: `(${EMD})V`, args: [null], as: "sc3" },
    get("sc3", "this$0"),
    { new: ES, desc: `(${EMD})V`, args: [{ ref: "m3" }], as: "sc4" },
    get("sc4", "this$0", "outer4"),
    { same: ["outer4", "m3"] },
  ],
});

scenarios.push({
  name: "setFeature and setProperty",
  userDir: WORK,
  err: true,
  steps: [
    { new: ER, desc: "()V", args: [], as: "er" },
    { new: EM, desc: "()V", args: [], as: "m" },
    { new: "org.apache.xerces.util.SymbolTable", desc: "()V", args: [], as: "st" },
    { new: "org.apache.xerces.impl.validation.ValidationManager", desc: "()V", args: [], as: "vm" },
    { double: "xmlEntityResolver", resolves: null, as: "res" },
    call("m", "setFeature", `(${S}Z)V`, [ALLOW_JAVA, true]),
    get("m", "fAllowJavaEncodings"),
    call("m", "setFeature", `(${S}Z)V`, [F + "validation", false]),
    get("m", "fAllowJavaEncodings"),
    call("m", "setFeature", `(${S}Z)V`, [VALIDATION, true]),
    get("m", "fValidation"),
    call("m", "setFeature", `(${S}Z)V`, [ALLOW_JAVA, false]),
    get("m", "fAllowJavaEncodings"),
    call("m", "setFeature", `(${S}Z)V`, [null, true]),
    call("m", "setProperty", SET_PROPERTY, [SYMBOL_TABLE, { ref: "st" }]),
    get("m", "fSymbolTable", "gotSt"),
    { same: ["gotSt", "st"] },
    call("m", "setProperty", SET_PROPERTY, [SYMBOL_TABLE, "text"]),
    call("m", "setProperty", SET_PROPERTY, [SYMBOL_TABLE, null]),
    get("m", "fSymbolTable"),
    call("m", "setProperty", SET_PROPERTY, [ERROR_REPORTER, { ref: "er" }]),
    get("m", "fErrorReporter", "gotEr"),
    { same: ["gotEr", "er"] },
    call("m", "setProperty", SET_PROPERTY, [ERROR_REPORTER, { ref: "st" }]),
    get("m", "fErrorReporter", "gotEr2"),
    { same: ["gotEr2", "er"] },
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, { ref: "res" }]),
    get("m", "fEntityResolver"),
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, { ref: "vm" }]),
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, null]),
    get("m", "fEntityResolver"),
    call("m", "setProperty", SET_PROPERTY, [VALIDATION_MANAGER, { ref: "vm" }]),
    get("m", "fValidationManager"),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, 4096]),
    get("m", "fBufferSize"),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, 0]),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, -1]),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, null]),
    get("m", "fBufferSize"),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, "4096"]),
    call("m", "setProperty", SET_PROPERTY, [BUFFER_SIZE, 1]),
    get("m", "fBufferSize"),
    call("m", "setProperty", SET_PROPERTY, [P + "other", "x"]),
    call("m", "setProperty", SET_PROPERTY, ["http://xml.org/sax/properties/lexical-handler", "x"]),
    call("m", "setProperty", SET_PROPERTY, [null, "x"]),
  ],
});

/** The manager's configuration, field by field. */
const configuration: Step[] = [
  get("m", "fValidation"),
  get("m", "fExternalGeneralEntities"),
  get("m", "fExternalParameterEntities"),
  get("m", "fAllowJavaEncodings"),
  get("m", "fWarnDuplicateEntityDef"),
  get("m", "fSymbolTable"),
  get("m", "fErrorReporter"),
  get("m", "fEntityResolver"),
  get("m", "fValidationManager"),
  get("m", "fStandalone"),
];
scenarios.push({
  name: "reset: features and properties, their catches, and the declared entities",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    { new: "org.apache.xerces.util.SymbolTable", desc: "()V", args: [], as: "st" },
    { new: "org.apache.xerces.impl.validation.ValidationManager", desc: "()V", args: [], as: "vm" },
    { double: "xmlEntityResolver", resolves: null, as: "res" },
    ...manager(),
    call("m", "setStandalone", "(Z)V", [true]),
    {
      double: "xmlComponentManager",
      features: { [VALIDATION]: true, [EXT_GENERAL]: false, [EXT_PARAM]: false, [ALLOW_JAVA]: true, [WARN_DUP]: true },
      properties: { [SYMBOL_TABLE]: { ref: "st" }, [ERROR_REPORTER]: { ref: "er" }, [ENTITY_RESOLVER]: { ref: "res" }, [VALIDATION_MANAGER]: { ref: "vm" } },
      as: "all",
    },
    call("m", "reset", RESET, [{ ref: "all" }]),
    ...configuration,
    {
      double: "xmlComponentManager",
      features: { [VALIDATION]: "xce", [EXT_GENERAL]: "xce", [EXT_PARAM]: "xce", [ALLOW_JAVA]: "xce", [WARN_DUP]: "xce" },
      properties: { [SYMBOL_TABLE]: null, [ERROR_REPORTER]: { ref: "er" }, [ENTITY_RESOLVER]: "xce", [VALIDATION_MANAGER]: "xce" },
      as: "none",
    },
    call("m", "reset", RESET, [{ ref: "none" }]),
    ...configuration,
    // The error reporter's property is not caught; the symbol table's, read first, is null.
    { double: "xmlComponentManager", feature: true, property: null, properties: { [ERROR_REPORTER]: "xce" }, as: "noReporter" },
    call("m", "reset", RESET, [{ ref: "noReporter" }]),
    ...configuration,
    // A property of the wrong class: a ClassCastException.
    { double: "xmlComponentManager", feature: true, property: null, properties: { [SYMBOL_TABLE]: { ref: "er" } }, as: "wrongTable" },
    call("m", "reset", RESET, [{ ref: "wrongTable" }]),
    { double: "xmlComponentManager", feature: true, property: null, properties: { [ERROR_REPORTER]: { ref: "st" } }, as: "wrongReporter" },
    call("m", "reset", RESET, [{ ref: "wrongReporter" }]),
    { double: "xmlComponentManager", feature: true, property: null, properties: { [ERROR_REPORTER]: { ref: "er" }, [ENTITY_RESOLVER]: { ref: "st" } }, as: "wrongResolver" },
    call("m", "reset", RESET, [{ ref: "wrongResolver" }]),
    { double: "xmlComponentManager", feature: true, property: null, properties: { [ERROR_REPORTER]: { ref: "er" }, [VALIDATION_MANAGER]: { ref: "st" } }, as: "wrongVm" },
    call("m", "reset", RESET, [{ ref: "wrongVm" }]),
    call("m", "reset", RESET, [null]),
    // The declared entities of another manager are copied in at each reset.
    call("m", "reset", RESET, [{ ref: "none" }]),
    call("m", "addInternalEntity", `(${S}${S})V`, ["a", "A"]),
    { new: EM, desc: `(${EMD})V`, args: [{ ref: "m" }], as: "m2" },
    call("m2", "isDeclaredEntity", `(${S})Z`, ["a"]),
    call("m2", "reset", RESET, [{ ref: "none" }]),
    call("m2", "isDeclaredEntity", `(${S})Z`, ["a"]),
    call("m", "addInternalEntity", `(${S}${S})V`, ["b", "B"]),
    call("m2", "isDeclaredEntity", `(${S})Z`, ["b"]),
    call("m2", "reset", RESET, [{ ref: "none" }]),
    call("m2", "isDeclaredEntity", `(${S})Z`, ["b"]),
    call("m2", "isExternalEntity", `(${S})Z`, ["b"]),
    // Resetting the first manager clears its table, which the second declares.
    call("m", "reset", RESET, [{ ref: "none" }]),
    call("m2", "reset", RESET, [{ ref: "none" }]),
    call("m2", "isDeclaredEntity", `(${S})Z`, ["a"]),
  ],
});

scenarios.push({
  name: "entities added, looked up and declared twice",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    call("m", "addInternalEntity", `(${S}${S})V`, ["a", "text a"]),
    call("m", "isDeclaredEntity", `(${S})Z`, ["a"]),
    call("m", "isExternalEntity", `(${S})Z`, ["a"]),
    call("m", "isUnparsedEntity", `(${S})Z`, ["a"]),
    call("m", "isDeclaredEntity", `(${S})Z`, ["zz"]),
    call("m", "isExternalEntity", `(${S})Z`, ["zz"]),
    call("m", "isUnparsedEntity", `(${S})Z`, ["zz"]),
    call("m", "addInternalEntity", `(${S}${S})V`, ["a", "again"]),
    set("m", "fWarnDuplicateEntityDef", true),
    call("m", "addInternalEntity", `(${S}${S})V`, ["a", "again"]),
    get("m", "fEntities", "ents"),
    call("ents", "get", `(${O})${O}`, ["a"], "ea"),
    get("ea", "text"),
    get("ea", "name"),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["e", "-//E", "e.xml", "http://h/dir/doc.xml"]),
    ...stored("e", "ee"),
    call("m", "isExternalEntity", `(${S})Z`, ["e"]),
    call("m", "isUnparsedEntity", `(${S})Z`, ["e"]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["e", null, "other.xml", null]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, ["u", "-//U", "u.gif", "http://h/", "gif"]),
    ...stored("u", "eu"),
    get("eu", "notation"),
    call("m", "isUnparsedEntity", `(${S})Z`, ["u"]),
    call("m", "isExternalEntity", `(${S})Z`, ["u"]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, ["u", null, "v.gif", null, "png"]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, ["u2", null, null, null, null]),
    call("m", "isUnparsedEntity", `(${S})Z`, ["u2"]),
    set("m", "fWarnDuplicateEntityDef", false),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["e", null, "other.xml", null]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, ["u", null, "v.gif", null, "png"]),
    // No base, nothing open: the base stays null and the expanded id comes from user.dir.
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["n", null, "n.xml", null]),
    ...stored("n", "en"),
    call("m", "addInternalEntity", `(${S}${S})V`, [null, "x"]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [null, null, "x.xml", null]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, [null, null, null, null, "n"]),
    call("m", "isDeclaredEntity", `(${S})Z`, [null]),
    call("m", "isExternalEntity", `(${S})Z`, [null]),
    call("m", "isUnparsedEntity", `(${S})Z`, [null]),
    // With no error reporter, a duplicate under warn-on-duplicate-entitydef is a NullPointerException.
    { new: EM, desc: "()V", args: [], as: "bare" },
    set("bare", "fWarnDuplicateEntityDef", true),
    call("bare", "addInternalEntity", `(${S}${S})V`, ["a", "A"]),
    call("bare", "addInternalEntity", `(${S}${S})V`, ["a", "A"]),
  ],
});

scenarios.push({
  name: "the base id an external entity takes from the open entities",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    { double: "xmlComponentManager", feature: true, property: null, properties: { [ERROR_REPORTER]: { ref: "er" } }, as: "cm" },
    // A document with no ids, from a reader: its expanded id is null.
    ...xisReader("doc", "<doc/>"),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x1", null, "x1.xml", null]),
    ...stored("x1", "e1"),
    // The current entity with an expanded id, nothing on the stack.
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, "http://h/a/top.xml", null, { ref: "docText" }, null], as: "top" },
    call("m", "reset", RESET, [{ ref: "cm" }]),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "top" }]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x2", null, "x2.xml", null]),
    ...stored("x2", "e2"),
    // An internal entity opened over it: the stack holds the document, whose expanded id is taken.
    call("m", "addInternalEntity", `(${S}${S})V`, [i("a"), "A"]),
    call("m", "startEntity", START_SZ, [i("a"), false]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x3", null, "x3.xml", null]),
    ...stored("x3", "e3"),
    // An explicit base is kept.
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x4", null, "x4.xml", "http://h/b/"]),
    ...stored("x4", "e4"),
    // The current entity with no location, nothing on the stack.
    call("m", "reset", RESET, [{ ref: "cm" }]),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "top" }]),
    get("m", "fCurrentEntity", "c1"),
    set("c1", "entityLocation", null),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x5", null, "x5.xml", null]),
    ...stored("x5", "e5"),
    // An entity on the stack with no location, under one with no expanded id.
    call("m", "addInternalEntity", `(${S}${S})V`, [i("b"), "B"]),
    call("m", "startEntity", START_SZ, [i("b"), false]),
    call("m", "addInternalEntity", `(${S}${S})V`, [i("c"), "C"]),
    call("m", "startEntity", START_SZ, [i("c"), false]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x6", null, "x6.xml", null]),
    ...stored("x6", "e6"),
    // An entity with an expanded id over a document with none: with the stack not empty, the current entity's id
    // is not looked at, and the document's null is what the search finds.
    call("m", "reset", RESET, [{ ref: "cm" }]),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    { new: "java.io.StringReader", desc: `(${S})V`, args: ["<s/>"], as: "subText" },
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, "http://h/a/sub.xml", null, { ref: "subText" }, null], as: "sub" },
    call("m", "startEntity", START_SOZZ, [i("sub"), { ref: "sub" }, false, false]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, ["x7", null, "x7.xml", null]),
    ...stored("x7", "e7"),
  ],
});

/** expandSystemId with one and two arguments, and fixURI, as static calls. */
const expand = (id: string | null, base?: string | null): Step =>
  base === undefined ? { static: EM, method: "expandSystemId", desc: `(${S})${S}`, args: [id] } : { static: EM, method: "expandSystemId", desc: `(${S}${S})${S}`, args: [id, base] };
const fix = (s: string | null): Step => ({ static: EM, method: "fixURI", desc: `(${S})${S}`, args: [s] });
scenarios.push({
  name: "expandSystemId and fixURI",
  userDir: WORK,
  steps: [
    expand(null),
    expand(""),
    expand("http://h/a.xml"),
    expand("a.xml"),
    expand("C:\\docs\\a.xml"),
    expand(null, "http://h/"),
    expand("", "http://h/"),
    expand("http://h/a.xml", "http://other/"),
    expand("a.xml", null),
    expand("a.xml", ""),
    expand("a.xml", "a.xml"),
    expand("a.xml", "http://h/dir/doc.xml"),
    expand("../a.xml", "http://h/dir/sub/doc.xml"),
    expand("a.xml", "file:///C:/base/doc.xml"),
    expand("a.xml", "C:\\base\\doc.xml"),
    expand("a.xml", "c:/base/doc.xml"),
    expand("a.xml", "base\\doc.xml"),
    expand("a.xml", "base/doc.xml"),
    expand("a.xml", "//server/share/doc.xml"),
    expand("sub\\a.xml", null),
    expand("a b.xml", null),
    expand("a b.xml", "http://h/dir/"),
    expand("a.xml", "a b/doc.xml"),
    expand("a.xml", "x:y z"),
    expand("#frag", "http://h/dir/doc.xml"),
    expand("a%20b.xml", null),
    expand("a.xml", "http://h:99999/"),
    fix("C:\\x\\y"),
    fix("c:\\x"),
    fix("1:\\x"),
    fix("::"),
    fix("//host/share"),
    fix("/x"),
    fix("x"),
    fix("ab"),
    fix(""),
    fix("\\\\host\\share"),
    fix(null),
  ],
});
scenarios.push({
  name: "expandSystemId with user.dir ending in a slash",
  userDir: "C:\\",
  steps: [expand("a.xml", null), expand("a.xml", "base\\doc.xml"), expand("a.xml", "C:\\base\\doc.xml")],
});

/** getEncodingName(bytes, n): the encoding and the byte order, read from the array it returns. */
let encCount = 0;
const enc = (bytes: number[] | null, n: number): Step[] => {
  const as = "enc" + encCount++;
  return [call("m", "getEncodingName", "([BI)[Ljava/lang/Object;", [bytes === null ? null : bytes.map((b) => (b << 24) >> 24), n], as), { element: as, index: 0 }, { element: as, index: 1 }];
};
scenarios.push({
  name: "getEncodingName: every arm, and each test's partial matches",
  userDir: WORK,
  steps: [
    { new: EM, desc: "()V", args: [], as: "m" },
    ...enc([], 0),
    ...enc([0xfe, 0xff], 1),
    ...enc([0xfe, 0xff], 2),
    ...enc([0xff, 0xfe], 2),
    ...enc([0xfe, 0x00], 2),
    ...enc([0xff, 0x00], 2),
    ...enc([0x3c, 0x3f], 2),
    ...enc([0xef, 0xbb, 0xbf], 3),
    ...enc([0xef, 0xbb, 0x00], 3),
    ...enc([0xef, 0x00, 0xbf], 3),
    ...enc([0x3c, 0x3f, 0x78], 3),
    ...enc([0xef, 0xbb, 0xbf, 0x3c], 4),
    ...enc([0x00, 0x00, 0x00, 0x3c], 4),
    ...enc([0x00, 0x00, 0x00, 0x00], 4),
    ...enc([0x00, 0x00, 0x01, 0x3c], 4),
    ...enc([0x3c, 0x00, 0x00, 0x00], 4),
    ...enc([0x3c, 0x00, 0x00, 0x01], 4),
    ...enc([0x3c, 0x00, 0x01, 0x00], 4),
    ...enc([0x3c, 0x01, 0x00, 0x00], 4),
    ...enc([0x00, 0x00, 0x3c, 0x00], 4),
    ...enc([0x00, 0x00, 0x3c, 0x01], 4),
    ...enc([0x00, 0x3c, 0x00, 0x00], 4),
    ...enc([0x00, 0x3c, 0x00, 0x3f], 4),
    ...enc([0x00, 0x3c, 0x00, 0x01], 4),
    ...enc([0x00, 0x3c, 0x01, 0x00], 4),
    ...enc([0x00, 0x01, 0x00, 0x00], 4),
    ...enc([0x3c, 0x00, 0x3f, 0x00], 4),
    ...enc([0x3c, 0x00, 0x3f, 0x01], 4),
    ...enc([0x4c, 0x6f, 0xa7, 0x94], 4),
    ...enc([0x4c, 0x6f, 0xa7, 0x00], 4),
    ...enc([0x4c, 0x6f, 0x00, 0x94], 4),
    ...enc([0x4c, 0x00, 0xa7, 0x94], 4),
    ...enc([0x3c, 0x3f, 0x78, 0x6d], 4),
    ...enc([0x3c, 0x3f, 0x78, 0x6d, 0x6c], 5),
    ...enc(null, 1),
    ...enc(null, 2),
    ...enc([0x41], 2),
    ...enc([0x41, 0x42], 3),
    ...enc([0x41, 0x42, 0x43], 4),
  ],
});

/** createReader(new stream, encoding, byte order): the reader it makes. */
let readerCount = 0;
const reader = (encoding: string | null, order: boolean | null, input: string | null = "fresh", fields: string[] = []): Step[] => {
  const n = readerCount++;
  const steps: Step[] = input === "fresh" ? [stream("in" + n, [0x41, 0x42])] : [];
  steps.push(call("m", "createReader", CREATE_READER, [input === null ? null : { ref: input === "fresh" ? "in" + n : input }, encoding, order], "rd" + n));
  for (const field of fields) steps.push(get("rd" + n, field));
  return steps;
};
scenarios.push({
  name: "createReader: each encoding family, byte orders, invalid and unmapped names",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    ...reader(null, null),
    ...reader("UTF-8", null),
    ...reader("utf-8", true),
    ...reader("US-ASCII", null),
    ...reader("us-ascii", null),
    ...reader("ISO-10646-UCS-4", true, "fresh", ["fEncoding"]),
    ...reader("ISO-10646-UCS-4", false, "fresh", ["fEncoding"]),
    ...reader("ISO-10646-UCS-4", null),
    ...reader("ISO-10646-UCS-2", true, "fresh", ["fEncoding"]),
    ...reader("iso-10646-ucs-2", false, "fresh", ["fEncoding"]),
    ...reader("ISO-10646-UCS-2", null),
    ...reader("UTF-16BE", true),
    ...reader("UTF-16LE", false),
    ...reader("ISO-8859-1", null),
    ...reader("windows-1252", null),
    ...reader("EBCDIC-CP-US", null),
    ...reader("bogus!", null),
    ...reader("x-unknown", null),
    ...reader("Cp1252", null),
    ...reader("", null),
    // allow-java-encodings: a name with no IANA mapping is passed to InputStreamReader as given.
    call("m", "setFeature", `(${S}Z)V`, [ALLOW_JAVA, true]),
    ...reader("Cp1252", null),
    ...reader("ISO-8859-1", null),
    call("m", "setFeature", `(${S}Z)V`, [ALLOW_JAVA, false]),
    // A null stream: the byte readers take it; InputStreamReader does not.
    ...reader("UTF-8", null, null),
    ...reader("ISO-8859-1", null, null),
    // Without continue-after-fatal-error, the first fatal report ends the call.
    call("er", "setFeature", `(${S}Z)V`, [CONTINUE, false]),
    ...reader("bogus!", null),
    ...reader("ISO-10646-UCS-4", null),
    // No error reporter: the byte readers ask it for a formatter.
    { new: EM, desc: "()V", args: [], as: "m" },
    ...reader("UTF-8", null),
    ...reader("US-ASCII", null),
    ...reader("ISO-10646-UCS-4", true),
    ...reader("ISO-8859-1", null),
  ],
});

scenarios.push({
  name: "startEntity(String, boolean): internal entities, the recursion check and the handler",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    ...handler(),
    call("m", "startEntity", START_SZ, [i("none"), false]),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [null]),
    call("m", "startEntity", START_SZ, [i("none"), false]),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }]),
    call("m", "addInternalEntity", `(${S}${S})V`, [i("a"), "A"]),
    call("m", "addInternalEntity", `(${S}${S})V`, [i("b"), "B"]),
    call("m", "addInternalEntity", `(${S}${S})V`, [i("c"), "C"]),
    // Nothing current: the recursion check reads a null entity's name.
    call("m", "startEntity", START_SZ, [i("a"), false]),
    ...xisReader("doc", "<doc>&a;</doc>"),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    ...current(),
    call("m", "startEntity", START_SZ, [i("a"), true]),
    ...current(),
    get("cur", "reader", "aReader"),
    ...charBuffer(4),
    ...readChars("aReader", 0, 4),
    call("m", "startEntity", START_SZ, [i("b"), false]),
    call("m", "startEntity", START_SZ, [i("c"), false]),
    // Down the stack: a -> b -> c -> a.
    call("m", "startEntity", START_SZ, [i("a"), false]),
    // At the current entity: c -> c -> c.
    call("m", "startEntity", START_SZ, [i("c"), false]),
    // One below the current entity: b -> c -> b.
    call("m", "startEntity", START_SZ, [i("b"), false]),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [null]),
    call("m", "startEntity", START_SZ, [i("b"), false]),
    // Without continue-after-fatal-error, the report ends the call.
    call("er", "setFeature", `(${S}Z)V`, [CONTINUE, false]),
    call("m", "startEntity", START_SZ, [i("a"), false]),
    ...current(),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }]),
    // endEntity back down to the document, and past it.
    call("m", "endEntity", "()V"),
    ...current(),
    call("m", "endEntity", "()V"),
    call("m", "endEntity", "()V"),
    call("m", "endEntity", "()V"),
    get("m", "fCurrentEntity"),
    call("m", "endEntity", "()V"),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [null]),
    call("m", "endEntity", "()V"),
    get("m", "fCurrentEntity"),
    // closeReaders closes every reader the manager made, then forgets them.
    call("m", "closeReaders", "()V"),
    ...readChars("aReader", 0, 4),
    call("m", "closeReaders", "()V"),
  ],
});

scenarios.push({
  name: "startEntity(String, boolean): external entities skipped, opened and recursive",
  files: true,
  userDir: "${FILES}",
  err: true,
  seed: { "doc.xml": "<doc/>", "ext.xml": "<e/>", "sub/": null },
  steps: [
    ...reporter(true),
    ...manager(),
    ...handler(),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [i("e"), "-//E", "ext.xml", null]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [i("%p"), null, "ext.xml", null]),
    call("m", "addUnparsedEntity", `(${S}${S}${S}${S}${S})V`, [i("u"), "-//U", "u.gif", null, "gif"]),
    // A new manager has external general and parameter entities switched off (its fields start false).
    call("m", "startEntity", START_SZ, [i("e"), false]),
    call("m", "startEntity", START_SZ, [i("%p"), false]),
    call("m", "startEntity", START_SZ, [i("u"), false]),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [null]),
    call("m", "startEntity", START_SZ, [i("e"), false]),
    call("m", "setEntityHandler", "(Lorg/apache/xerces/impl/XMLEntityHandler;)V", [{ ref: "eh" }]),
    // A validation manager with no cached DTD changes nothing; with one, the switches are not asked.
    { new: "org.apache.xerces.impl.validation.ValidationManager", desc: "()V", args: [], as: "vm" },
    set("m", "fValidationManager", { ref: "vm" }),
    call("m", "startEntity", START_SZ, [i("e"), false]),
    xisIds("doc", [null, "doc.xml", null]),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    ...current(),
    call("vm", "setCachedDTD", "(Z)V", [true]),
    call("m", "startEntity", START_SZ, [i("e"), false]),
    ...current(),
    call("vm", "setCachedDTD", "(Z)V", [false]),
    // Switched on, a general entity opens; a parameter entity stays off.
    set("m", "fExternalGeneralEntities", true),
    call("m", "startEntity", START_SZ, [i("%p"), true]),
    set("m", "fExternalParameterEntities", true),
    call("m", "startEntity", START_SZ, [i("%p"), true]),
    ...current(),
    // Unparsed entities are skipped whatever the switches say.
    call("m", "startEntity", START_SZ, [i("u"), false]),
    // The recursion check with an external entity's ids.
    call("m", "startEntity", START_SZ, [i("e"), false]),
    // A resolver: it is asked first, its answer used, and its null answered by the manager's own source.
    stream("bytes", [0x3c, 0x72, 0x2f, 0x3e]),
    xisStream("resolved", ["-//R", "r.xml", null], "bytes", "UTF-8"),
    { double: "xmlEntityResolver", resolves: { ref: "resolved" }, as: "res" },
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, { ref: "res" }]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [i("r"), "-//R", "r.xml", "http://h/dir/"]),
    call("m", "startEntity", START_SZ, [i("r"), false]),
    ...current(),
    { double: "xmlEntityResolver", resolves: null, as: "nores" },
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, { ref: "nores" }]),
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [i("e2"), null, "sub/../ext.xml", null]),
    call("m", "startEntity", START_SZ, [i("e2"), false]),
    ...current(),
    // A missing file.
    call("m", "addExternalEntity", `(${S}${S}${S}${S})V`, [i("gone"), null, "gone.xml", null]),
    call("m", "startEntity", START_SZ, [i("gone"), false]),
    // An external entity with no location, from a table of the scenario's own: skipped as unparsed, then
    // met by the recursion check.
    { new: EE, desc: "()V", args: [], as: "loose" },
    set("loose", "name", i("n")),
    set("loose", "notation", "gif"),
    { hashtable: [["n", { ref: "loose" }]], as: "table" },
    set("m", "fEntities", { ref: "table" }),
    call("m", "startEntity", START_SZ, [i("n"), false]),
    set("loose", "notation", null),
    ...xisReader("nSource", "n"),
    call("m", "startEntity", START_SOZZ, [i("n"), { ref: "nSource" }, false, false]),
    call("m", "startEntity", START_SZ, [i("n"), false]),
  ],
});

/** Reads the current entity's reader into a char[] of 8 until it reports the end. */
const drain = (calls: number): Step[] => [get("cur", "reader", "rdr"), ...charBuffer(8), ...Array.from({ length: calls }, () => readChars("rdr", 0, 8)).flat()];
scenarios.push({
  name: "startEntity(String, XMLInputSource, ...) from files: the encoding probe and the readers",
  files: true,
  userDir: "${FILES}",
  err: true,
  seed: {
    "doc.xml": "<?xml version='1.0'?><doc/>",
    "bom.xml": { hex: "efbbbf3c612f3e" },
    "u16be.xml": { hex: "feff003c0061002f003e" },
    "u16le.xml": { hex: "fffe3c0061002f003e00" },
    "ucs4.xml": { hex: "0000003c00000061" },
    "ucs4le.xml": { hex: "3c00000061000000" },
    "ucs4odd.xml": { hex: "00003c0000006100" },
    "ebcdic.xml": { hex: "4c6fa794" },
    "one.xml": { hex: "3c" },
    "empty.xml": "",
  },
  steps: [
    ...reporter(true),
    ...manager(),
    ...handler(),
    xisIds("doc", [null, "doc.xml", null]),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    ...current(),
    get("cur", "stream", "st"),
    call("st", "available", "()I"),
    ...drain(1),
    // The probe's four bytes are used; the next read takes one byte at a time until chunks are allowed.
    ...readChars("rdr", 0, 8),
    call("st", "available", "()I"),
    set("cur", "mayReadChunks", true),
    call("st", "available", "()I"),
    ...readChars("rdr", 0, 8),
    ...readChars("rdr", 0, 8),
    ...readChars("rdr", 0, 8),
    call("st", "available", "()I"),
    xisIds("bom", [null, "bom.xml", "doc.xml"]),
    call("m", "startDTDEntity", `(${XISD})V`, [{ ref: "bom" }]),
    ...current(),
    ...drain(2),
    xisIds("u16be", [null, "u16be.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("u16be"), { ref: "u16be" }, true, true]),
    ...current(),
    ...drain(3),
    xisIds("u16le", [null, "u16le.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("u16le"), { ref: "u16le" }, false, true]),
    ...current(),
    set("cur", "mayReadChunks", true),
    ...drain(3),
    xisIds("ucs4", [null, "ucs4.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("ucs4"), { ref: "ucs4" }, false, true]),
    ...current(),
    ...drain(2),
    xisIds("ucs4le", [null, "ucs4le.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("ucs4le"), { ref: "ucs4le" }, false, true]),
    ...current(),
    xisIds("ucs4odd", [null, "ucs4odd.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("ucs4odd"), { ref: "ucs4odd" }, false, false]),
    ...current(),
    ...drain(2),
    xisIds("ebcdic", [null, "ebcdic.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("ebcdic"), { ref: "ebcdic" }, false, true]),
    ...current(),
    xisIds("one", [null, "one.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("one"), { ref: "one" }, false, true]),
    ...current(),
    get("cur", "stream", "oneSt"),
    ...drain(2),
    call("oneSt", "available", "()I"),
    xisIds("empty", [null, "empty.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("empty"), { ref: "empty" }, false, true]),
    ...current(),
    ...drain(1),
    // An encoding given: no probe.
    stream("given", [0x3c, 0x61, 0x3e]),
    xisStream("asc", ["-//A", "a.xml", "http://h/"], "given", "US-ASCII"),
    call("m", "startEntity", START_SOZZ, [i("asc"), { ref: "asc" }, false, false]),
    ...current(),
    ...drain(2),
    // A missing file, no ids and no stream (new URL(null)), and no source at all.
    xisIds("gone", [null, "gone.xml", null]),
    call("m", "startEntity", START_SOZZ, [i("gone"), { ref: "gone" }, false, true]),
    xisIds("nothing", [null, null, null]),
    call("m", "startEntity", START_SOZZ, [i("nothing"), { ref: "nothing" }, false, true]),
    call("m", "startEntity", START_SOZZ, [i("null"), null, false, true]),
    get("m", "fCurrentEntity", "last"),
    call("last", "toString", `()${S}`),
    call("m", "closeReaders", "()V"),
  ],
});

/** The ids of the input source a resolveEntity step returned. */
const sourceIds = (as: string): Step[] => [call(as, "getPublicId", `()${S}`), call(as, "getSystemId", `()${S}`), call(as, "getBaseSystemId", `()${S}`), call(as, "getEncoding", `()${S}`)];
scenarios.push({
  name: "resolveEntity directly, and closeReaders past a failing close",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    call("m", "resolveEntity", RESOLVE, [null]),
    { new: RID, desc: `(${S}${S}${S}${S})V`, args: ["-//P", "lit.xml", "http://h/b/", "http://h/b/lit.xml"], as: "full" },
    call("m", "resolveEntity", RESOLVE, [{ ref: "full" }], "src1"),
    ...sourceIds("src1"),
    { new: RID, desc: `(${S}${S}${S}${S})V`, args: [null, "lit.xml", null, null], as: "bare" },
    call("m", "resolveEntity", RESOLVE, [{ ref: "bare" }], "src2"),
    ...sourceIds("src2"),
    call("bare", "getExpandedSystemId", `()${S}`),
    // A resolver is asked with the ids filled in: the identifier given, when it is the Impl class.
    { double: "xmlEntityResolver", resolves: null, as: "res" },
    call("m", "setProperty", SET_PROPERTY, [ENTITY_RESOLVER, { ref: "res" }]),
    call("m", "resolveEntity", RESOLVE, [{ ref: "full" }], "src3"),
    ...sourceIds("src3"),
    call("m", "resolveEntity", RESOLVE, [{ ref: "bare" }], "src4"),
    call("bare", "getExpandedSystemId", `()${S}`),
    // Any other identifier: the manager's own, cleared and filled.
    { double: "xmlLocator", as: "loc" },
    call("m", "resolveEntity", RESOLVE, [{ ref: "loc" }], "src5"),
    ...sourceIds("src5"),
    { double: "xmlLocatorBare", as: "locBare" },
    call("m", "resolveEntity", RESOLVE, [{ ref: "locBare" }], "src6"),
    ...sourceIds("src6"),
    // No base: the current entity's expanded id is taken, and the expanded id worked out again.
    ...xisReader("top", "<t/>"),
    { new: XIS, desc: `(${S}${S}${S}${RD}${S})V`, args: [null, "http://h/a/top.xml", null, { ref: "topText" }, null], as: "top2" },
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "top2" }]),
    call("m", "resolveEntity", RESOLVE, [{ ref: "locBare" }], "src7"),
    ...sourceIds("src7"),
    { new: RID, desc: `(${S}${S}${S}${S})V`, args: [null, "lit.xml", null, "kept.xml"], as: "keep" },
    call("m", "resolveEntity", RESOLVE, [{ ref: "keep" }]),
    // A current entity with no expanded id, then with no location.
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "top" }]),
    call("m", "resolveEntity", RESOLVE, [{ ref: "locBare" }]),
    get("m", "fCurrentEntity", "cur"),
    set("cur", "entityLocation", null),
    call("m", "resolveEntity", RESOLVE, [{ ref: "locBare" }]),
    // closeReaders: a reader whose stream fails to close does not stop the others.
    stream("failing", [0x61], { closes: "ioe" }),
    xisStream("bad", [null, null, null], "failing", "UTF-8"),
    call("m", "startEntity", START_SOZZ, [i("bad"), { ref: "bad" }, false, false]),
    stream("fine", [0x62]),
    xisStream("good", [null, null, null], "fine", "US-ASCII"),
    call("m", "startEntity", START_SOZZ, [i("good"), { ref: "good" }, false, false]),
    call("m", "closeReaders", "()V"),
    call("m", "closeReaders", "()V"),
  ],
});

/** A byte[] of 8 to read into: a UTF8Reader's own buffer ("buf"), read back with canon bytes. */
const byteBuffer: Step[] = [
  stream("unused", []),
  { new: "org.apache.xerces.impl.io.UTF8Reader", desc: `(${IN}I${MF}${LOC})V`, args: [{ ref: "unused" }, 8, null, null], as: "u8" },
  get("u8", "fBuffer", "buf"),
];
const bufBytes: Step = { get: "u8", field: "fBuffer", canon: "bytes" };
const ris = (as: string, input: string, outer: string | null = "m"): Step => ({ new: RIS, desc: `(${EMD}${IN})V`, args: [outer === null ? null : { ref: outer }, { ref: input }], as });
const readBytes = (r: string, off: number, len: number, into: string | null = "buf"): Step[] => [call(r, "read", "([BII)I", [into === null ? null : { ref: into }, off, len]), bufBytes];
const offsets = (r: string): Step[] => [get(r, "fOffset"), get(r, "fLength"), get(r, "fEndOffset"), get(r, "fMark"), get(r, "fStartOffset")];
const seventy = Array.from({ length: 70 }, (_, k) => k + 0x30);
scenarios.push({
  name: "RewindableInputStream: read, skip, available, reset and close",
  userDir: WORK,
  err: true,
  steps: [
    ...reporter(true),
    ...manager(),
    ...xisReader("doc", "d"),
    call("m", "startDocumentEntity", `(${XISD})V`, [{ ref: "doc" }]),
    get("m", "fCurrentEntity", "cur"),
    ...byteBuffer,
    // 66 bytes read one at a time: the 64-byte buffer doubles.
    stream("in", seventy.slice(0, 66), { avails: [7, "ioe"] }),
    ris("r", "in"),
    ...offsets("r"),
    { get: "r", field: "fData", canon: "bytes" },
    ...Array.from({ length: 65 }, (): Step => call("r", "read", "()I")),
    ...offsets("r"),
    { get: "r", field: "fData", canon: "bytes" },
    call("r", "available", "()I"),
    call("r", "reset", "()V"),
    ...offsets("r"),
    call("r", "available", "()I"),
    ...readBytes("r", 0, 8),
    ...readBytes("r", 2, 0),
    ...readBytes("r", 2, -1),
    ...readBytes("r", 4, 3),
    ...readBytes("r", 0, 4, null),
    ...readBytes("r", 6, 8),
    ...readBytes("r", 9, 1),
    ...readBytes("r", -1, 1),
    call("r", "skip", "(J)J", [0]),
    call("r", "skip", "(J)J", [-5]),
    call("r", "skip", "(J)J", [3]),
    ...offsets("r"),
    // Past what it holds: the rest from the stream, through InputStream.skip's reads.
    call("r", "skip", "(J)J", [100]),
    ...offsets("r"),
    call("r", "available", "()I"),
    set("cur", "mayReadChunks", true),
    call("r", "available", "()I"),
    call("r", "available", "()I"),
    ...readBytes("r", 0, 8),
    set("cur", "mayReadChunks", false),
    ...readBytes("r", 0, 8),
    ...offsets("r"),
    ...readBytes("r", 0, 8),
    call("r", "read", "()I"),
    call("r", "available", "()I"),
    call("r", "skip", "(J)J", [5]),
    // Reset to the start of what it holds, then skip past the end it has seen.
    call("r", "reset", "()V"),
    call("r", "skip", "(J)J", [{ long: "9999999999" }]),
    ...offsets("r"),
    call("r", "close", "()V"),
    call("r", "close", "()V"),
    get("r", "fInputStream"),
    // A stream skipped from the start, by more than InputStream.skip's 2048-byte buffer.
    stream("in2", seventy.slice(0, 10)),
    ris("r2", "in2"),
    call("r2", "skip", "(J)J", [5]),
    ...offsets("r2"),
    call("r2", "skip", "(J)J", [5000]),
    call("r2", "read", "()I"),
    // Read past what it holds a byte at a time: stored at the offset given, or outside the array.
    stream("in3", [0x61, 0x62, 0x63]),
    ris("r3", "in3"),
    ...readBytes("r3", 7, 5),
    ...readBytes("r3", 8, 1),
    ...readBytes("r3", 0, 1, null),
    ...offsets("r3"),
    call("r3", "reset", "()V"),
    call("r3", "read", "()I"),
    ...readBytes("r3", 0, 8),
    ...readBytes("r3", 0, 8),
    ...offsets("r3"),
    // Read after close: the stream is gone.
    call("r3", "close", "()V"),
    call("r3", "read", "()I"),
    // A failing close.
    stream("in4", [0x61], { closes: "ioe" }),
    ris("r4", "in4"),
    call("r4", "close", "()V"),
    get("r4", "fInputStream"),
    // No current entity, and no manager: reading on asks the manager's current entity.
    { new: EM, desc: "()V", args: [], as: "m0" },
    stream("in5", [0x61]),
    ris("r5", "in5", "m0"),
    ...readBytes("r5", 0, 1),
    call("r5", "available", "()I"),
    stream("in6", [0x61]),
    ris("r6", "in6", null),
    ...readBytes("r6", 0, 1),
    call("r6", "available", "()I"),
    call("r6", "read", "()I"),
    call("r6", "reset", "()V"),
    call("r6", "available", "()I"),
  ],
});

const SE_INIT = `(${EMD}${S}${RIDD}${IN}${RD}${S}ZZZ)V`;
scenarios.push({
  name: "the entities' own constructors, clear, isExternal, isUnparsed and toString",
  userDir: WORK,
  steps: [
    { new: EM, desc: "()V", args: [], as: "m" },
    { new: RID, desc: `(${S}${S}${S}${S})V`, args: ["p", "l", "b", "e"], as: "id" },
    { new: SE, desc: SE_INIT, args: [{ ref: "m" }, "s", { ref: "id" }, null, null, "UTF-8", true, true, true], as: "s1" },
    get("s1", "ch"),
    get("s1", "this$0", "o1"),
    { same: ["o1", "m"] },
    call("s1", "isExternal", "()Z"),
    call("s1", "isUnparsed", "()Z"),
    call("s1", "toString", `()${S}`),
    get("s1", "literal"),
    get("s1", "mayReadChunks"),
    get("s1", "encoding"),
    get("s1", "position"),
    get("s1", "count"),
    { new: SE, desc: SE_INIT, args: [null, null, null, null, null, null, false, false, false], as: "s2" },
    get("s2", "ch"),
    call("s2", "isExternal", "()Z"),
    call("s2", "toString", `()${S}`),
    set("s2", "position", 3),
    set("s2", "count", 9),
    set("s2", "ch", null),
    call("s2", "toString", `()${S}`),
    { new: SE, desc: SE_INIT, args: [null, "s", null, null, null, null, false, false, true] },
    set("m", "fBufferSize", -1),
    { new: SE, desc: SE_INIT, args: [{ ref: "m" }, "s", null, null, null, null, false, false, true] },
    { new: SE, desc: SE_INIT, args: [{ ref: "m" }, "s", null, null, null, null, false, false, false], as: "s3" },
    get("s3", "ch"),
    { new: EE, desc: "()V", args: [], as: "x1" },
    get("x1", "name"),
    get("x1", "entityLocation"),
    get("x1", "notation"),
    call("x1", "isExternal", "()Z"),
    call("x1", "isUnparsed", "()Z"),
    set("x1", "notation", "gif"),
    call("x1", "isUnparsed", "()Z"),
    { new: EE, desc: `(${S}${RIDD}${S})V`, args: ["x", { ref: "id" }, "png"], as: "x2" },
    get("x2", "name"),
    get("x2", "notation"),
    get("x2", "entityLocation", "loc2"),
    { same: ["loc2", "id"] },
    call("x2", "isUnparsed", "()Z"),
    call("x2", "clear", "()V"),
    get("x2", "name"),
    get("x2", "entityLocation"),
    get("x2", "notation"),
    { new: IE, desc: `(${S}${S})V`, args: ["i", "text"], as: "i1" },
    get("i1", "name"),
    get("i1", "text"),
    call("i1", "isExternal", "()Z"),
    call("i1", "isUnparsed", "()Z"),
    call("i1", "clear", "()V"),
    get("i1", "name"),
    get("i1", "text"),
    { new: IE, desc: `(${S}${S})V`, args: [null, null], as: "i2" },
    get("i2", "text"),
  ],
});

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
