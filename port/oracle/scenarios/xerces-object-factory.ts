/**
 * Call scenarios for cp-xml.md section 6 entry 12b (#128): org.apache.xerces.util.ObjectFactory (with
 * ObjectFactory$ConfigurationError), SecuritySupport, and SecuritySupport12 with its four actions. For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-object-factory.ts > oracle/scenarios/xerces-object-factory.json
 *   npm run oracle -- call oracle/scenarios/xerces-object-factory.json oracle/golden/xerces-object-factory.json
 *
 * ObjectFactory asks the host four things, each pinned here (call-oracle.js header): the factory id's system
 * property ("props"), the file <java.home>\lib\propertiesFilename ("javaHome", the scenario's folder, with the
 * file seeded), the context class loader (the contextLoader step: the scenario's loader, as the Java plug-in
 * gives an applet's threads, or null, or a classLoader double), and a loader's META-INF/services entry (the
 * classLoader double's resources, an inputStream double each). Every scenario has "files": true, so that the
 * properties file is looked for on a file system in the port as in the oracle, and "err": true, so that the
 * doubles' prints (each loadClass and getResourceAsStream, and each read and close of a services entry) are
 * compared. The classes made are translated ones with a no-argument constructor in the slice
 * (org.apache.xerces.util.SymbolTable, DTDDVFactoryImpl); a name nothing defines starts with "absent.".
 *
 * Where the branches part:
 * - createObject: the system property names a class, or a class nothing defines (the ConfigurationError escapes,
 *   the fallback is not tried); the properties file has the id, or not; the services entry names a class; the
 *   fallback is made, or there is none ("cannot be found"); a null id and an empty one.
 * - The properties file: the literal "propertiesFilename" is read and jaxp.properties beside it is not; the
 *   second argument, "jaxp.properties", changes nothing.
 * - findClassLoader: the context loader, or ObjectFactory's own when it is null.
 * - newInstance: a null loader (Class.forName); the loader finds the class; it throws ClassNotFoundException
 *   and the fallback loader is asked (doFallback true) or not (false); it throws something else ("could not be
 *   instantiated"); a name nothing defines through both loaders ("not found").
 * - findJarServiceProvider: the context loader has the entry, has none (ObjectFactory's own is asked), or is
 *   null; the entry's first line names a class, is empty, or the entry is empty; "\r\n" and a second line; a
 *   multi-byte and a malformed UTF-8 name; a close that throws IOException, and a stream that reads 0 bytes
 *   (InputStreamReader's IOException), each null, then the fallback; a name read in pieces, its multi-byte
 *   chars cut at the reads, with the stream saying more is there or not.
 * - SecuritySupport and SecuritySupport12 directly: getInstance, each method of each, a missing file
 *   (FileNotFoundException, out of PrivilegedActionException in SecuritySupport12) and a null one
 *   (NullPointerException), a null and an empty property name.
 */
import type { Scenario, Step } from "./messages.ts";

const OF = "org.apache.xerces.util.ObjectFactory";
const CE = "org.apache.xerces.util.ObjectFactory$ConfigurationError";
const SS = "org.apache.xerces.util.SecuritySupport";
const XNI = "org.apache.xerces.xni.XNIException";
const SYM = "org.apache.xerces.util.SymbolTable";
const DVF = "org.apache.xerces.impl.dv.dtd.DTDDVFactoryImpl";
const FILE = "java.io.File";

/** The one factory id the suite's callers pass, and the system property ObjectFactory reads first. */
const ID = "org.apache.xerces.xni.parser.XMLParserConfiguration";
const ENTRY = "META-INF/services/" + ID;

const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const CL = "Ljava/lang/ClassLoader;";
const EX = "Ljava/lang/Exception;";

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], extra: Partial<Step> = {}): Step => ({ call: ref, method, desc, args, ...extra });
const get = (ref: string, field: string): Step => ({ get: ref, field });
const same = (a: string, b: string): Step => ({ same: [a, b] });
const hex = (text: string): string => [...Buffer.from(text, "utf8")].map((b) => b.toString(16).padStart(2, "0")).join("");

const create2 = (id: string | null, fallback: string | null, extra: Partial<Step> = {}): Step => ({ static: OF, method: "createObject", desc: `(${S}${S})${O}`, args: [id, fallback], ...extra });
const create3 = (id: string | null, props: string | null, fallback: string | null, extra: Partial<Step> = {}): Step => ({ static: OF, method: "createObject", desc: `(${S}${S}${S})${O}`, args: [id, props, fallback], ...extra });
const newInstance = (name: string, loader: Ref | null, fallback: boolean, extra: Partial<Step> = {}): Step => ({ static: OF, method: "newInstance", desc: `(${S}${CL}Z)${O}`, args: [name, loader, fallback], ...extra });
const findClassLoader = (): Step => ({ static: OF, method: "findClassLoader", desc: `()${CL}`, args: [] });
const ctx = (to: "scenario" | null | string): Step => ({ contextLoader: to === "scenario" || to === null ? to : r(to) });
/** A ConfigurationError's state: message, toString, and the exception it holds (a field: getException is not in the slice). */
const ceLook = (e: string, as?: string): Step[] => [call(e, "getMessage", `()${S}`), call(e, "toString", `()${S}`), { get: e, field: "exception", ...(as === undefined ? {} : { as }) }];
/** A services entry: an inputStream double over the text's UTF-8 bytes (or the bytes given), each read and close printed. */
const entry = (as: string, bytes: string, extra: Partial<Step> = {}): Step => ({ double: "inputStream", bytes, as, ...extra });
const loaderWith = (as: string, resources: Record<string, Ref | null>, loadThrows: Record<string, Ref> = {}): Step => ({ double: "classLoader", resources, loadThrows, as });

const scenarios: Scenario[] = [];
const add = (name: string, steps: Step[], extra: Partial<Scenario> = {}): void => {
  scenarios.push({ name, files: true, err: true, props: { [ID]: null }, ...extra, steps });
};

// ---- ConfigurationError ---------------------------------------------------------------------------------------

add("ConfigurationError: its message, toString and exception", [
  { new: XNI, desc: `(${S})V`, args: ["inner"], as: "x" },
  { new: CE, desc: `(${S}${EX})V`, args: ["with", r("x")], as: "c1" },
  ...ceLook("c1", "c1x"),
  same("c1x", "x"),
  { new: CE, desc: `(${S}${EX})V`, args: [null, null], as: "c2" },
  ...ceLook("c2"),
  { new: CE, desc: `(${S}${EX})V`, args: ["", null], as: "c3" },
  ...ceLook("c3"),
]);

// ---- createObject: where the class name comes from -------------------------------------------------------------

add("createObject: the fallback, with the context loader the scenario's", [
  ctx("scenario"),
  { new: OF, desc: "()V", args: [] },
  create2(ID, SYM),
  create3(ID, "jaxp.properties", DVF),
  create3(ID, null, SYM),
  create2(ID, null, { thrownAs: "e1" }),
  ...ceLook("e1"),
  create2("other.factory.Id", null, { thrownAs: "e2" }),
  ...ceLook("e2"),
  create2(ID, "absent.Fallback", { thrownAs: "e3" }),
  ...ceLook("e3", "e3x"),
  call("e3x", "getMessage", `()${S}`),
  findClassLoader(),
]);

add("createObject: a null id and an empty one", [
  ctx("scenario"),
  create2(null, SYM),
  create2("", SYM),
  create3(null, null, null),
]);

add("createObject: the system property names the class", [
  ctx("scenario"),
  create2(ID, null),
  create2(ID, "absent.Fallback"),
], { props: { [ID]: SYM } });

add("createObject: the system property names a class nothing defines, and the fallback is not tried", [
  ctx("scenario"),
  create2(ID, SYM, { thrownAs: "e" }),
  ...ceLook("e", "ex"),
  call("ex", "toString", `()${S}`),
], { props: { [ID]: "absent.FromProperty" } });

add("createObject: the properties file, propertiesFilename and not jaxp.properties", [
  ctx("scenario"),
  create3(ID, "jaxp.properties", "absent.Fallback"),
  create2(ID, null),
  // An id the file has with a class nothing defines: the ConfigurationError escapes the catch, no fallback.
  create2("second.Id", SYM, { thrownAs: "e" }),
  ...ceLook("e"),
  // An id the file does not have: on to the services entries and the fallback.
  create2("third.Id", DVF),
], {
  javaHome: "${FILES}",
  seed: {
    "lib/propertiesFilename": `${ID}=${SYM}\nsecond.Id=absent.FromFile\n`,
    "lib/jaxp.properties": `${ID}=absent.FromJaxp\nthird.Id=absent.FromJaxp\n`,
  },
});

add("createObject: a java.home with no lib folder", [
  ctx("scenario"),
  create2(ID, SYM),
], { javaHome: "${FILES}" });

// ---- The context class loader ----------------------------------------------------------------------------------

add("createObject: no context loader, so ObjectFactory's own", [
  ctx(null),
  findClassLoader(),
  create2(ID, SYM),
  create2(ID, "absent.Fallback", { thrownAs: "e" }),
  ...ceLook("e"),
]);

add("createObject: a context loader with no services entry; the fallback through it", [
  loaderWith("cl", {}),
  ctx("cl"),
  findClassLoader(),
  create2(ID, SYM),
  create2(ID, "absent.Fallback", { thrownAs: "e1" }),
  ...ceLook("e1"),
  // Back to the scenario's loader, then the double again: the step sets it each time.
  ctx("scenario"),
  findClassLoader(),
  ctx("cl"),
  findClassLoader(),
]);

add("newInstance: the loader throws ClassNotFoundException, and the fallback loader is asked or not", [
  ctx("scenario"),
  // A ClassNotFoundException to throw: the one newInstance wraps for a name nothing defines.
  newInstance("absent.Any", null, true, { thrownAs: "w" }),
  get("w", "exception"),
  { get: "w", field: "exception", as: "cnfe" },
  loaderWith("cl", {}, { [SYM]: r("cnfe") }),
  newInstance(SYM, r("cl"), true),
  newInstance(SYM, r("cl"), false, { thrownAs: "e1" }),
  ...ceLook("e1", "e1x"),
  same("e1x", "cnfe"),
  newInstance(DVF, r("cl"), false),
  newInstance(SYM, null, true),
  newInstance(DVF, null, false),
  newInstance("absent.Other", r("cl"), true, { thrownAs: "e2" }),
  ...ceLook("e2"),
]);

add("newInstance: the loader throws something else, which could not be instantiated", [
  ctx("scenario"),
  { new: XNI, desc: `(${S})V`, args: ["refused"], as: "x" },
  loaderWith("cl", {}, { [SYM]: r("x") }),
  ctx("cl"),
  create2(ID, SYM, { thrownAs: "e1" }),
  ...ceLook("e1", "e1x"),
  same("e1x", "x"),
  newInstance(SYM, r("cl"), true, { thrownAs: "e2" }),
  ...ceLook("e2"),
]);

/** A ClassNotFoundException to throw: the one newInstance wraps for a name nothing defines, kept as "cnfe". */
const cnfeSteps = (): Step[] => [newInstance("absent.Any", null, true, { thrownAs: "w" }), { get: "w", field: "exception", as: "cnfe" }];

add("createObject: the system property's class, the context loader throwing ClassNotFoundException, so ObjectFactory's own", [
  ctx("scenario"),
  ...cnfeSteps(),
  loaderWith("cl", {}, { [SYM]: r("cnfe") }),
  ctx("cl"),
  create2(ID, null),
], { props: { [ID]: SYM } });

add("createObject: the properties file's class and the fallback, the context loader throwing ClassNotFoundException, so ObjectFactory's own", [
  ctx("scenario"),
  ...cnfeSteps(),
  loaderWith("cl", {}, { [DVF]: r("cnfe"), [SYM]: r("cnfe") }),
  ctx("cl"),
  create2(ID, null),
  create2("third.Id", SYM),
], { javaHome: "${FILES}", seed: { "lib/propertiesFilename": `${ID}=${DVF}\n` } });

// ---- The services entry ----------------------------------------------------------------------------------------

add("findJarServiceProvider: the context loader's entry names the class", [
  entry("in", hex(SYM + "\n")),
  loaderWith("cl", { [ENTRY]: r("in") }),
  ctx("cl"),
  create2(ID, "absent.Fallback"),
  // Read once: a second lookup gets the same, now drained, stream, so the entry reads as empty.
  create2(ID, DVF),
]);

add("findJarServiceProvider: the entry's class is loaded without the fallback loader", [
  ctx("scenario"),
  newInstance("absent.Any", null, true, { thrownAs: "w" }),
  { get: "w", field: "exception", as: "cnfe" },
  entry("in", hex(SYM + "\r\nabsent.Second\n")),
  loaderWith("cl", { [ENTRY]: r("in") }, { [SYM]: r("cnfe") }),
  ctx("cl"),
  create2(ID, DVF, { thrownAs: "e" }),
  ...ceLook("e", "ex"),
  same("ex", "cnfe"),
]);

add("findJarServiceProvider: an empty entry, an empty first line, a CR LF first line", [
  entry("in1", ""),
  loaderWith("cl1", { [ENTRY]: r("in1") }),
  ctx("cl1"),
  create2(ID, SYM),
  entry("in2", hex("\n" + DVF + "\n")),
  loaderWith("cl2", { [ENTRY]: r("in2") }),
  ctx("cl2"),
  create2(ID, SYM),
  entry("in3", hex("\r\n" + DVF)),
  loaderWith("cl3", { [ENTRY]: r("in3") }),
  ctx("cl3"),
  create2(ID, SYM),
  entry("in4", hex(DVF)),
  loaderWith("cl4", { [ENTRY]: r("in4") }),
  ctx("cl4"),
  create2(ID, SYM),
]);

add("findJarServiceProvider: a multi-byte name and a malformed one", [
  entry("in1", hex("absent.Caf\u00e9\u4e2d\n")),
  loaderWith("cl1", { [ENTRY]: r("in1") }),
  ctx("cl1"),
  create2(ID, SYM, { thrownAs: "e1" }),
  ...ceLook("e1"),
  entry("in2", hex("absent.Bad") + "ff" + hex("x") + "e282" + hex("\n")),
  loaderWith("cl2", { [ENTRY]: r("in2") }),
  ctx("cl2"),
  create2(ID, SYM, { thrownAs: "e2" }),
  ...ceLook("e2"),
  entry("in3", hex("absent.Cut") + "f09f98"),
  loaderWith("cl3", { [ENTRY]: r("in3") }),
  ctx("cl3"),
  create2(ID, SYM, { thrownAs: "e3" }),
  ...ceLook("e3"),
]);

add("findJarServiceProvider: an entry whose close throws IOException gives null, then the fallback", [
  entry("in", hex(DVF + "\n"), { closes: "ioe" }),
  loaderWith("cl", { [ENTRY]: r("in") }),
  ctx("cl"),
  create2(ID, SYM),
]);

add("findJarServiceProvider: an entry whose stream reads 0 bytes, an IOException, so null and then the fallback", [
  entry("in", hex(SYM + "\nmore"), { reads: [3, 0, 5, 1] }),
  loaderWith("cl", { [ENTRY]: r("in") }),
  ctx("cl"),
  create2(ID, "absent.Fallback"),
]);

// A name of 18 bytes, its 2-byte and 4-byte chars cut at read boundaries: "abs" | "ent.Caf" and the first byte
// of the e acute | its second | the first 2 bytes of the emoji | its last 2 and "X" | "\n". The stream says
// nothing more is there (available 0) in the first, so each read ends a fill; in the second it always says more is.
const SPLIT = "absent.Caf\u00e9\ud83d\ude00X\n";
add("findJarServiceProvider: an entry read in pieces, multi-byte chars cut at each read, the stream ready or not", [
  entry("in1", hex(SPLIT), { reads: [3, 8, 1, 2, 3, 9] }),
  loaderWith("cl1", { [ENTRY]: r("in1") }),
  ctx("cl1"),
  create2(ID, SYM, { thrownAs: "e1" }),
  ...ceLook("e1"),
  entry("in2", hex(SPLIT), { reads: [3, 8, 1, 2, 3, 9], avails: [9, 9, 9, 9, 9, 9, 9, 9] }),
  loaderWith("cl2", { [ENTRY]: r("in2") }),
  ctx("cl2"),
  create2(ID, SYM, { thrownAs: "e2" }),
  ...ceLook("e2"),
]);

// ---- SecuritySupport and SecuritySupport12 directly --------------------------------------------------------------

add("SecuritySupport12, as getInstance gives it", [
  { static: SS, method: "getInstance", desc: `()L${SS.replace(/\./g, "/")};`, args: [], as: "s" },
  ctx("scenario"),
  call("s", "getContextClassLoader", `()${CL}`),
  ctx(null),
  call("s", "getContextClassLoader", `()${CL}`),
  loaderWith("cl", { "some/resource": null }),
  ctx("cl"),
  call("s", "getContextClassLoader", `()${CL}`),
  call("s", "getSystemProperty", `(${S})${S}`, [ID]),
  call("s", "getSystemProperty", `(${S})${S}`, [null]),
  call("s", "getSystemProperty", `(${S})${S}`, [""]),
  { new: FILE, desc: `(${S})V`, args: ["${FILES}\\missing.txt"], as: "f" },
  call("s", "getFileInputStream", "(Ljava/io/File;)Ljava/io/FileInputStream;", [r("f")], { thrownAs: "fnf" }),
  call("fnf", "toString", `()${S}`),
  call("s", "getFileInputStream", "(Ljava/io/File;)Ljava/io/FileInputStream;", [null]),
  call("s", "getResourceAsStream", `(${CL}${S})Ljava/io/InputStream;`, [r("cl"), "some/resource"]),
  { static: SS, method: "getInstance", desc: `()L${SS.replace(/\./g, "/")};`, args: [], as: "s2" },
  same("s", "s2"),
], { props: { [ID]: "pinned" } });

add("SecuritySupport itself, which getInstance never gives", [
  { new: SS, desc: "()V", args: [], as: "s" },
  call("s", "getContextClassLoader", `()${CL}`),
  call("s", "getSystemProperty", `(${S})${S}`, [ID]),
  call("s", "getSystemProperty", `(${S})${S}`, [null]),
  call("s", "getSystemProperty", `(${S})${S}`, [""]),
  { new: FILE, desc: `(${S})V`, args: ["${FILES}\\missing.txt"], as: "f" },
  call("s", "getFileInputStream", "(Ljava/io/File;)Ljava/io/FileInputStream;", [r("f")]),
  call("s", "getFileInputStream", "(Ljava/io/File;)Ljava/io/FileInputStream;", [null]),
  loaderWith("cl", {}),
  call("s", "getResourceAsStream", `(${CL}${S})Ljava/io/InputStream;`, [r("cl"), "x/y"]),
], { props: { [ID]: "pinned" } });

console.log(JSON.stringify(scenarios, null, 1));
