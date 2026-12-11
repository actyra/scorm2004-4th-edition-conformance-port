/**
 * Call scenarios for the classes XMLEntityManager needs before it can be translated (step 2 part (c) of
 * docs/design/cp-xml.md, #113), and for the harness it will be recorded with. For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-entity-leaves.ts > oracle/scenarios/xerces-entity-leaves.json
 *   npm run oracle -- call oracle/scenarios/xerces-entity-leaves.json oracle/golden/xerces-entity-leaves.json
 *
 * Where the branches part:
 * - XMLConfigurationException: its type across the short range, an identifier and none; its text read where
 *   the original prints it (a thrown record, and XMLParseException.toString with no message of its own);
 * - the component manager's per-name answers, through XMLErrorReporter.reset: "xce" for the feature, which
 *   reset's catch of XNIException takes (so XMLConfigurationException must be one), and for the property, which
 *   it does not catch; a name's own answer over the default, the default for a name not listed, a null
 *   answer, and no answer at all;
 * - ValidationManager: each flag set and cleared, and reset clearing both;
 * - XMLErrorReporter.getLocale: none, one set, and none again;
 * - the entity handler and resolver doubles called directly, the resolver's ref read when it is called;
 * - the stream double's failing close, through UCSReader.close;
 * - userDir: a relative File resolved against a fixed folder, and against the scenario's own.
 */
import type { Scenario, Step } from "./messages.ts";

const XCE = "org.apache.xerces.xni.parser.XMLConfigurationException";
const XPE = "org.apache.xerces.xni.parser.XMLParseException";
const ER = "org.apache.xerces.impl.XMLErrorReporter";
const VM = "org.apache.xerces.impl.validation.ValidationManager";
const RID = "org.apache.xerces.util.XMLResourceIdentifierImpl";
const XIS = "org.apache.xerces.xni.parser.XMLInputSource";
const UCS = "org.apache.xerces.impl.io.UCSReader";
const S = "Ljava/lang/String;";
const E = "Ljava/lang/Exception;";
const XCE_INIT = `(S${S})V`;
const PE_INIT3 = `(Lorg/apache/xerces/xni/XMLLocator;${S}${E})V`;
const CONTINUE = "http://apache.org/xml/features/continue-after-fatal-error";
const HANDLER = "http://apache.org/xml/properties/internal/error-handler";
const RESET = "(Lorg/apache/xerces/xni/parser/XMLComponentManager;)V";

const xce = (type: number, id: string | null, as: string): Step[] => [
  { new: XCE, desc: XCE_INIT, args: [type, id], as },
  { call: as, method: "getType", desc: "()S", args: [] },
  { get: as, field: "fType" },
  { get: as, field: "fIdentifier" },
  // Its message, as the original can print it: an XMLParseException with no message of its own ends with it.
  { new: XPE, desc: PE_INIT3, args: [{ ref: "loc" }, null, { ref: as }], as: "w" + as },
  { call: "w" + as, method: "toString", desc: `()${S}`, args: [] },
];
const reset = (m: string): Step[] => [
  { call: "r", method: "reset", desc: RESET, args: [{ ref: m }] },
  { get: "r", field: "fContinueAfterFatalError" },
  { get: "r", field: "fErrorHandler", as: "got" + m },
];
const flags: Step[] = [
  { call: "v", method: "isGrammarFound", desc: "()Z", args: [] },
  { call: "v", method: "isCachedDTD", desc: "()Z", args: [] },
  { get: "v", field: "fGrammarFound" },
  { get: "v", field: "fCachedDTD" },
];
const rid = (as: string, ids: (string | null)[]): Step => ({ new: RID, desc: `(${S}${S}${S}${S})V`, args: ids, as });

const scenarios: Scenario[] = [
  {
    name: "XMLConfigurationException: the type and the identifier",
    steps: [
      { double: "xmlLocator", as: "loc" },
      ...xce(0, "http://apache.org/xml/features/validation", "e0"),
      ...xce(1, null, "e1"),
      ...xce(-1, "", "e2"),
      ...xce(32767, "x", "e3"),
      ...xce(-32768, "y", "e4"),
    ],
  },
  {
    name: "XMLComponentManager double: answers by name, through XMLErrorReporter.reset",
    err: true,
    steps: [
      { new: ER, desc: "()V", args: [], as: "r" },
      { double: "xmlErrorHandler", as: "h" },
      { double: "xmlErrorHandler", as: "h2" },
      // "xce" for the feature: reset's catch of XNIException takes it, and the flag is false after being true.
      { call: "r", method: "setFeature", desc: `(${S}Z)V`, args: [CONTINUE, true] },
      { get: "r", field: "fContinueAfterFatalError" },
      { double: "xmlComponentManager", features: { [CONTINUE]: "xce" }, property: { ref: "h" }, as: "xceFeature" },
      ...reset("xceFeature"),
      { same: ["gotxceFeature", "h"] },
      // A name's own answers over the defaults.
      { double: "xmlComponentManager", feature: false, property: { ref: "h" }, features: { [CONTINUE]: true }, properties: { [HANDLER]: { ref: "h2" } }, as: "own" },
      ...reset("own"),
      { same: ["gotown", "h2"] },
      // The defaults for a name not listed.
      { double: "xmlComponentManager", feature: true, property: { ref: "h" }, features: { "http://example.org/other": false }, properties: { "http://example.org/other": null }, as: "dflt" },
      ...reset("dflt"),
      { same: ["gotdflt", "h"] },
      // A null answer by name, over a default ref.
      { double: "xmlComponentManager", feature: false, property: { ref: "h" }, properties: { [HANDLER]: null }, as: "nullOwn" },
      ...reset("nullOwn"),
      // "xce" for the property: not caught, so reset throws it, after setting the flag.
      { double: "xmlComponentManager", feature: true, properties: { [HANDLER]: "xce" }, as: "xceProperty" },
      ...reset("xceProperty"),
      // No answer at all: the XNIException naming it.
      { double: "xmlComponentManager", features: { [CONTINUE]: false }, as: "none" },
      ...reset("none"),
    ],
  },
  {
    name: "ValidationManager: the two flags and reset",
    steps: [
      { new: VM, desc: "()V", args: [], as: "v" },
      ...flags,
      { get: "v", field: "fVSs" },
      { call: "v", method: "setGrammarFound", desc: "(Z)V", args: [true] },
      ...flags,
      { call: "v", method: "setCachedDTD", desc: "(Z)V", args: [true] },
      ...flags,
      { call: "v", method: "setGrammarFound", desc: "(Z)V", args: [false] },
      ...flags,
      { call: "v", method: "setGrammarFound", desc: "(Z)V", args: [true] },
      { call: "v", method: "reset", desc: "()V", args: [] },
      ...flags,
      { get: "v", field: "fVSs" },
      { call: "v", method: "setCachedDTD", desc: "(Z)V", args: [true] },
      { call: "v", method: "setCachedDTD", desc: "(Z)V", args: [false] },
      ...flags,
    ],
  },
  {
    name: "XMLErrorReporter.getLocale: none, one set, none again",
    steps: [
      { new: ER, desc: "()V", args: [], as: "r" },
      { call: "r", method: "getLocale", desc: "()Ljava/util/Locale;", args: [] },
      { new: "java.util.Locale", desc: `(${S}${S})V`, args: ["fr", "FR"], as: "l" },
      { call: "r", method: "setLocale", desc: "(Ljava/util/Locale;)V", args: [{ ref: "l" }] },
      { call: "r", method: "getLocale", desc: "()Ljava/util/Locale;", args: [], as: "got" },
      { same: ["got", "l"] },
      { call: "r", method: "setLocale", desc: "(Ljava/util/Locale;)V", args: [null] },
      { call: "r", method: "getLocale", desc: "()Ljava/util/Locale;", args: [] },
    ],
  },
  {
    name: "Entity doubles: the handler prints, the resolver prints and answers",
    err: true,
    steps: [
      rid("id", ["-//P//EN", "a.dtd", "file:///C:/base/doc.xml", "file:///C:/base/a.dtd"]),
      rid("nulls", [null, null, null, null]),
      { double: "xmlEntityHandler", as: "h" },
      { call: "h", method: "startEntity", desc: `(${S}Lorg/apache/xerces/xni/XMLResourceIdentifier;${S})V`, args: ["[xml]", { ref: "id" }, "UTF-8"] },
      { call: "h", method: "startEntity", desc: `(${S}Lorg/apache/xerces/xni/XMLResourceIdentifier;${S})V`, args: [null, { ref: "nulls" }, null] },
      { call: "h", method: "endEntity", desc: `(${S})V`, args: ["[xml]"] },
      { call: "h", method: "endEntity", desc: `(${S})V`, args: [null] },
      { new: XIS, desc: `(${S}${S}${S})V`, args: ["-//P//EN", "a.dtd", "file:///C:/base/doc.xml"], as: "src" },
      { double: "xmlEntityResolver", resolves: { ref: "src" }, as: "res" },
      { call: "res", method: "resolveEntity", desc: "(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;", args: [{ ref: "id" }], as: "got1" },
      { same: ["got1", "src"] },
      // The ref is read when resolveEntity is called: a later step that rebinds it changes the answer.
      { new: XIS, desc: `(${S}${S}${S})V`, args: [null, "b.dtd", null], as: "src" },
      { call: "res", method: "resolveEntity", desc: "(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;", args: [{ ref: "nulls" }], as: "got2" },
      { same: ["got2", "src"] },
      { same: ["got2", "got1"] },
      { double: "xmlEntityResolver", resolves: null, as: "none" },
      { call: "none", method: "resolveEntity", desc: "(Lorg/apache/xerces/xni/XMLResourceIdentifier;)Lorg/apache/xerces/xni/parser/XMLInputSource;", args: [{ ref: "id" }] },
    ],
  },
  {
    name: "inputStream double: close throws when asked, through UCSReader.close",
    err: true,
    steps: [
      { double: "inputStream", bytes: "0041", closes: "ioe", as: "in" },
      { new: UCS, desc: "(Ljava/io/InputStream;S)V", args: [{ ref: "in" }, 2], as: "u" },
      { call: "u", method: "close", desc: "()V", args: [] },
      { double: "inputStream", bytes: "0041", as: "quiet" },
      { new: UCS, desc: "(Ljava/io/InputStream;S)V", args: [{ ref: "quiet" }, 2], as: "q" },
      { call: "q", method: "close", desc: "()V", args: [] },
    ],
  },
  {
    name: "userDir: a fixed folder",
    userDir: "C:\\work\\dir",
    steps: [
      { new: "java.io.File", desc: `(${S})V`, args: ["a\\b.xml"], as: "f" },
      { call: "f", method: "getAbsolutePath", desc: `()${S}`, args: [] },
      { new: "java.io.File", desc: `(${S})V`, args: ["\\top.xml"], as: "g" },
      { call: "g", method: "getAbsolutePath", desc: `()${S}`, args: [] },
    ],
  },
  {
    name: "userDir: the scenario's own folder",
    files: true,
    userDir: "${FILES}\\sub",
    steps: [
      { new: "java.io.File", desc: `(${S})V`, args: ["c.xml"], as: "f" },
      { call: "f", method: "getAbsolutePath", desc: `()${S}`, args: [] },
    ],
  },
];

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
