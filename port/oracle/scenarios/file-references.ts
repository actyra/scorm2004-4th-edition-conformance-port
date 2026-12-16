/**
 * Call scenarios for cp-xml.md section 6 step 4, third part: the files a manifest names, and those it does not.
 * ResourceHrefSaxParser, ExcessBaggageSaxParser, ResourceHrefChecker and ExcessBaggageChecker, for
 * oracle/call-oracle.js (the default jar list, which holds adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/file-references.ts > oracle/scenarios/file-references.json
 *   npm run oracle -- call oracle/scenarios/file-references.json oracle/golden/file-references.json
 *
 * Most scenarios are a package, given to both parsers and both checkers: the names each parser collects, and each
 * checker's result.
 * - Names: case, folders, both separators, "..", escapes and bad escapes, "?" and "#", schema files, the manifest's own.
 * - Where a name counts: each xml:base, prefixes, namespaces, a second manifest, adlcp:location and its text in parts.
 * - The package: the order its files are listed in, folders with no file, folders named like files.
 * - Its folder: written with "/", with no separator, with an escape, and with each character that means something in a
 *   regular expression, which is what ExcessBaggageChecker makes of it. A folder that is no regular expression is in
 *   test/file-references.test.ts: the exception's message holds the folder, which would be the recording machine's.
 * - Web addresses: each answer of the scenario's "web" (oracle/call-oracle.js header), with what is asked of the network.
 * - What CheckerStateData holds: another xmlFileName, none, manifestOnly, the checkers run twice; the callbacks called
 *   directly.
 */
import type { Scenario, Step, WebAnswer } from "./messages.ts";

const V = "org.adl.validator.";
const HP = V + "packagechecker.parsers.ResourceHrefSaxParser";
const EP = V + "packagechecker.parsers.ExcessBaggageSaxParser";
const HC = V + "packagechecker.checks.ResourceHrefChecker";
const EC = V + "packagechecker.checks.ExcessBaggageChecker";
const CSD = V + "util.CheckerStateData";
const S = "Ljava/lang/String;";
const LIST = "()Ljava/util/List;";
const SET = "()Ljava/util/Set;";
const START = `(${S}${S}${S}Lorg/xml/sax/Attributes;)V`;

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const make = (cls: string, as: string): Step => ({ new: cls, desc: "()V", args: [], as });

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
const ADLCP = "http://www.adlnet.org/xsd/adlcp_v1p3";

const scenarios: Scenario[] = [];
type Seed = NonNullable<Scenario["seed"]>;
type Web = Record<string, WebAnswer>;
/**
 * A clock, as Java reads its own when an https: URL is opened (call-oracle.js header, "clock").
 * Every scenario has a web, if an empty one: an address no one thought of is then refused, not asked of the real network.
 */
const add = (name: string, seed: Seed, steps: Step[], web: Web = {}): void => {
  scenarios.push({ name, files: true, userDir: "${FILES}", osName: "Windows 7", seed, steps, web, clock: "1000000000000" });
};

// ---- The steps of one package.
const fields = ["mCurrentElement", "mCharData"];
const hrefs: Step[] = [call("p", "getFileHrefs", SET), call("p", "getResourceFileHrefs", SET), ...[...fields, "mManifestCount"].map((field): Step => ({ get: "p", field }))];
const excess: Step[] = [call("x", "getFileHrefs", SET), ...fields.map((field): Step => ({ get: "x", field }))];
const parsers = (name = "${FILES}\\imsmanifest.xml"): Step[] => [
  make(HP, "p"),
  call("p", "performParse", `(${S})Z`, [name]),
  ...hrefs,
  make(EP, "x"),
  call("x", "performParse", `(${S})Z`, [name]),
  ...excess,
];
const instance: Step = { static: CSD, method: "getInstance", desc: `()L${CSD.replaceAll(".", "/")};`, args: [], as: "c" };
const clear: Step[] = [instance, call("c", "clearCollection", "()V"), instance];
const set = (k: string, v: string): Step => call("c", "setObject", `(${S}Ljava/lang/Object;)Z`, [k, v]);
const result = (k: string): Step[] => [
  call(k, "check", `()L${V.replaceAll(".", "/")}util/Result;`),
  // The field, for what an exception out of check leaves.
  { get: k, field: "mResult", as: k + "r" },
  call(k + "r", "getPackageCheckerName", `()${S}`),
  call(k + "r", "isPackageCheckerPassed", "()Z"),
  call(k + "r", "isTestStopped", "()Z"),
  call(k + "r", "isCheckerSkipped", "()Z"),
  call(k + "r", "getPackageCheckerMessages", LIST),
  call(k + "r", "getOverallStatusMessage", LIST),
];
const kept: Step = call("c", "getObjectValue", `(${S})Ljava/lang/Object;`, ["resourceFileList"]);
/** Both checkers for a folder and the state given besides; xmlFileName is imsmanifest.xml unless it gives another (null: not set). */
const checkers = (root = "${FILES}\\", state: Record<string, string | null> = {}): Step[] => [
  ...clear,
  set("rootDirectory", root),
  ...Object.entries({ xmlFileName: "imsmanifest.xml", ...state }).flatMap(([k, v]) => (v === null ? [] : [set(k, v)])),
  make(HC, "h"),
  ...result("h"),
  kept,
  make(EC, "e"),
  ...result("e"),
];
const pkg = (name: string, seed: Seed, web?: Web): void => add(name, seed, [...parsers(), ...checkers()], web);

/** A manifest: its content, and what its start tag holds besides. */
const manifest = (content: string, more = ""): string => `<manifest xmlns="${IMSCP}" xmlns:adlcp="${ADLCP}" xmlns:o="urn:other"${more}>${content}</manifest>`;
const resources = (content: string, more = ""): string => `<resources${more}>${content}</resources>`;
const resource = (href: string | null, content = "", more = ""): string => `<resource${href === null ? "" : ` href="${href}"`}${more}>${content}</resource>`;
const file = (href: string): string => `<file href="${href}"/>`;
const location = (f: string): string => `<metadata><adlcp:location>${f}</adlcp:location></metadata>`;

// ---- Names.
/** One name, as a resource's and as a file's: two packages, as a set holds it once. */
const named = (href: string, files: Seed): void => {
  pkg(`a resource's ${href}`, { ...files, "imsmanifest.xml": manifest(resources(resource(href))) });
  pkg(`a file's ${href}`, { ...files, "imsmanifest.xml": manifest(resources(resource(null, file(href)))) });
};
named("a.htm", { "a.htm": "" });
named("a.htm", {});
named("A.htm", { "a.htm": "" });
named("d/a.htm", { "d/a.htm": "", "a.htm": "" });
named("d\\a.htm", { "d/a.htm": "" });
named("D/a.htm", { "d/a.htm": "" });
named("/a.htm", { "a.htm": "" });
named("./a.htm", { "a.htm": "" });
named("d//a.htm", { "d/a.htm": "" });
named("d/../a.htm", { "a.htm": "" });
named("../a.htm", { "a.htm": "" });
named("d/../../a.htm", { "a.htm": "" });
named("d", { "d/a.htm": "" });
named("d/", { "d/a.htm": "" });
named("", { "a.htm": "" });
named(" ", { "a.htm": "" });
named("a.htm.", { "a.htm": "" });
named("a.htm ", { "a.htm": "" });
named("a b.htm", { "a b.htm": "" });
named("a%20b.htm", { "a b.htm": "" });
named("a%20b.htm", { "a%20b.htm": "" });
named("d%2fa.htm", { "d/a.htm": "" });
named("a%2520b.htm", { "a%20b.htm": "" });
named("a%zz.htm", { "a%zz.htm": "" });
named("a%zz.htm", {});
named("a%", { "a%": "" });
named("a%4", { "a%4": "" });
named("a%25", { "a%": "" });
named("a.htm?b=c", { "a.htm": "" });
named("a.htm?b=c#d", { "a.htm": "" });
named("a.htm#d?b", { "a.htm": "" });
named("a.htm#d", { "a.htm": "", "a.htm#d": "" });
named("a%23d", { "a#d": "", a: "" });
named("?b", { "a.htm": "" });
named("?", {});
named("#", {});
named("##", {});
named("a|b", {});
named("c:/a.htm", { "a.htm": "" });
named("file:a.htm", { "a.htm": "" });
named("a.xsd", { "a.xsd": "" });
named("a.dtd", { "a.dtd": "" });
named("a.xsd.htm", { "a.xsd.htm": "" });
named("a.dtd.htm", { "a.dtd.htm": "" });
named("a.XSD", { "a.XSD": "" });
named(".xsd", { ".xsd": "" });
named(".dtd", { ".dtd": "" });
named("imsmanifest.xml", {});
named("d/imsmanifest.xml", { "d/imsmanifest.xml": "" });
named("$1\\2", { "$1/2": "" });

// ---- Where a name counts.
const FILES = { "a.htm": "", "b.htm": "", "c.htm": "", "d.htm": "" };
const where = (name: string, content: string, more = "", files: Seed = FILES): void => pkg(name, { ...files, "imsmanifest.xml": manifest(content, more) });
where("no resource", "<organizations/>");
where("resources and files with no href, and other attributes", resources(resource(null, '<file/><file HREF="a.htm" src="b.htm"/>', ' identifier="c.htm"')));
where("the same file twice, and files in another order than the folder's", resources(resource("c.htm", file("c.htm") + file("a.htm")) + resource("b.htm", file("a.htm") + file("c.htm"))));
where("an href with a prefix", resources('<resource o:href="a.htm"><file o:href="b.htm"/></resource><resource o:href="c.htm" href="d.htm"/>'));
where("elements with a prefix", `<i:resources xmlns:i="${IMSCP}"><i:resource href="a.htm"><i:file href="b.htm"/></i:resource></i:resources>`);
where("elements of other namespaces", '<o:resource href="a.htm"/><o:file href="b.htm"/><adlcp:resource href="c.htm"/><adlcp:file href="d.htm"/>');
where("a resource and a file anywhere", `${file("a.htm")}<organizations>${resource("b.htm")}<o:x>${file("c.htm")}</o:x></organizations>`);
pkg("a manifest with no namespace", { ...FILES, "imsmanifest.xml": '<manifest><resources><resource href="a.htm"/></resources></manifest>' });
pkg("a manifest of another version", { ...FILES, "imsmanifest.xml": '<manifest xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"><resources><resource href="a.htm"/></resources></manifest>' });
where("a second manifest, and what is after it", `${resources(resource("a.htm"))}${`<manifest>${resources(resource("b.htm", file("c.htm")) + location("e.xml"))}</manifest>`}${resources(resource("d.htm", location("f.xml")))}`);
where("another namespace's manifest is no second one", `<o:manifest>${resources(resource("a.htm"))}</o:manifest><adlcp:manifest/>${resources(resource("b.htm"))}`);

// ---- xml:base.
const BASED = { "a.htm": "", "m/a.htm": "", "m/r/a.htm": "", "m/r/one/a.htm": "", "m/r/one/b.htm": "", "r/a.htm": "", "r/one/a.htm": "", "one/a.htm": "", "b.htm": "" };
const base = (b: string): string => ` xml:base="${b}"`;
const based = (name: string, content: string, more = ""): void => where(`xml:base: ${name}`, content, more, BASED);
based("on the manifest, on resources and on a resource", `${location("a.xml")}${resources(resource("a.htm", file("b.htm") + location("b.xml"), base("one/")) + location("c.xml") + resource("a.htm", file("b.htm")), base("r/"))}${location("d.xml")}`, base("m/"));
based("on resources alone", resources(resource("a.htm"), base("r/")));
based("on a resource alone", resources(resource("a.htm", "", base("one/")) + file("a.htm")));
based("with no separator", resources(resource("a.htm"), base("r")));
based("on other elements, and other attributes named base", `<organizations xml:base="x/"/><o:resources xml:base="y/"/>${resources(resource("a.htm", "", ' base="w/"') + '<o:resource xml:base="v/"/>' + file("b.htm"), ' base="z/" o:base="w/"')}`);
based("on two resources elements", `${resources("", base("r/"))}${resources(resource("a.htm"))}`);
based("a second resources clears a resource's", `${resources(resource(null, resources(file("a.htm")), base("one/")))}`);
based("in a second manifest, and what is after it", `${resources(resource("a.htm", "", base("one/")) + `<manifest${base("n/")}>${resources(resource("b.htm", "", base("two/")), base("s/"))}</manifest>` + resource("a.htm") + file("b.htm"), base("r/"))}`, base("m/"));
based("a second manifest with none", `${resources(`<manifest>${file("a.htm")}</manifest>${file("b.htm")}`, base("r/"))}`, base("m/"));
based("what follows ? in it", resources(resource("a.htm", file("a.htm")), base("r?/")));

// ---- adlcp:location.
const located = (name: string, content: string): void => where(`location: ${name}`, content, "", { "m.xml": "", "n.xml": "", "a.htm": "" });
located("found", location("m.xml"));
located("missing", location("o.xml"));
located("anywhere, with no metadata around it", `<adlcp:location>m.xml</adlcp:location>${resources(resource("a.htm", "<o:x><adlcp:location>n.xml</adlcp:location></o:x>"))}`);
located("by its namespace, not its prefix", `<location xmlns="${ADLCP}">m.xml</location><adlcp:location xmlns:adlcp="urn:other">n.xml</adlcp:location><location>a.htm</location>`);
located("empty, blank and with a line break", `${location("")}${location("  ")}${location("\n m.xml")}`);
located("text in parts", location("m<!--c-->.<![CDATA[x]]>m&#108;"));
located("text after an element within", location("m.<b/>xml"));
located("a name with ? and #", location("m.xml?a") + location("n.xml#b"));
located("the same as a file", resources(resource(null, file("m.xml") + location("m.xml"))));
pkg("location: the document's element", { "m.xml": "", "imsmanifest.xml": `<adlcp:location xmlns:adlcp="${ADLCP}">m.xml</adlcp:location>` });
located("around a resource", `<adlcp:location>m.xml${resource("a.htm")}</adlcp:location>`);

// ---- The package.
const ORDER = { "b.htm": "", "B2.htm": "", "a.htm": "", "_a.htm": "", "~a.htm": "", "-a.htm": "", "10.htm": "", "9.htm": "", "a b.htm": "", "a-b.htm": "", "Z.htm": "", "[.htm": "", "c/z.htm": "", "c/a.htm": "", "C2/d/e.htm": "", "d.htm/x.htm": "", "a/": null, "e/f/": null };
pkg("the order of files no one names", { ...ORDER, "imsmanifest.xml": manifest("") });
pkg("files no one names beside files named", { ...ORDER, "imsmanifest.xml": manifest(resources(resource("a.htm", file("c/z.htm") + file("10.htm") + file("C2/d/e.htm")))) });
pkg("more files named than there are", { "a.htm": "", "z.htm": "", "imsmanifest.xml": manifest(resources(Array.from({ length: 8 }, (_, i) => file(`f${i}.htm`)).join("") + file("a.htm"))) });
pkg("files left out: schema files and other manifests", { "a.xsd": "", "a.dtd": "", "a.xsd.htm": "", "x.dtdx": "", "a.Xsd": "", "xsd": "", ".xsd": "", ".dtd": "", "xsd.htm": "", "d/imsmanifest.xml": "", "d/IMSMANIFEST.XML": "", "d/b.xsd": "", "imsmanifest.xml.bak": "", "d.xsd/a.htm": "", "imsmanifest.xml": manifest("") });
pkg("a package with nothing else", { "imsmanifest.xml": manifest("") });
pkg("no manifest", FILES);
pkg("a broken manifest", { ...FILES, "imsmanifest.xml": `<manifest xmlns="${IMSCP}"><resource href="a.htm"></manifest>` });
pkg("a manifest with errors that go on", { ...FILES, "imsmanifest.xml": manifest('<x:a/><resource href="a.htm"/>') });

// ---- Its folder.
const inFolder = (folder: string, root = "${FILES}\\" + folder + "\\"): void =>
  add(`in a folder: ${root}`, { [folder + "/a.htm"]: "", [folder + "/d/b.htm"]: "", [folder + "/d/c.htm"]: "", "c.htm": "", [folder + "/imsmanifest.xml"]: manifest(resources(resource("a.htm", file("d/b.htm") + file("../c.htm")))) }, [...checkers(root)]);
for (const name of ["pkg", "p.q", "p (1)", "p[1]", "p[]]", "p]1", "p{1}", "p+q", "+p", "$p", "p$", "p^q", "p&&q", "p-q", "#p", "p'q", "p,q;r=s~t!u@v"]) inFolder(name);
inFolder("pkg", "${FILES}\\pkg");
inFolder("pkg", "${FILES}/pkg/");
inFolder("pkg", "${FILES}\\pkg/");
inFolder("pkg", "${FILES}\\PKG\\");
inFolder("pkg", "${FILES}\\x\\..\\pkg\\");
inFolder("pkg", "${FILES}\\pkg\\\\");
inFolder("p q", "${FILES}\\p%20q\\");
inFolder("p%20q");
inFolder("pkg", "${FILES}\\nowhere\\");
// The manifest is read from the folder as it is written, the package's files from its name decoded.
add("a folder's name with an escape, both there", { "p%20q/a.htm": "", "p%20q/imsmanifest.xml": manifest(resources(resource("a.htm", file("b.htm")))), "p q/b.htm": "", "p q/c.htm": "" }, checkers("${FILES}\\p%20q\\"));
add("a folder's name with a bad escape", { "p%zz/a.htm": "", "p%zz/imsmanifest.xml": manifest(resources(resource("a.htm"))) }, checkers("${FILES}\\p%zz\\"));
add("a folder's name with a bad escape, and no file named", { "p%zz/a.htm": "", "p%zz/imsmanifest.xml": manifest("") }, checkers("${FILES}\\p%zz\\"));
add("a folder with no name", { "imsmanifest.xml": manifest("") }, checkers(""));

// ---- Web addresses.
const HOST = "http://web.example";
/** Each address as a file's, and then as a resource's. */
const web = (name: string, addresses: string[], table: Web, files: Seed = {}, more = ""): void => {
  pkg(`web: ${name}`, { ...files, "imsmanifest.xml": manifest(resources(resource(null, addresses.map(file).join("") + more))) }, table);
  pkg(`web: ${name}, resources'`, { ...files, "imsmanifest.xml": manifest(resources(addresses.map((a) => resource(a)).join("") + more)) }, table);
};
web("found", [`${HOST}/a.htm`], { [`${HOST}/a.htm`]: 200 });
web("found, beside a file that is there", [`${HOST}/a.htm`], { [`${HOST}/a.htm`]: 200 }, { "a.htm": "" }, file("a.htm"));
web("found, beside a file that is not", [`${HOST}/a.htm`], { [`${HOST}/a.htm`]: 200 }, {}, file("a.htm"));
web("other codes", ["201", "204", "404", "500", "304"].map((c) => `${HOST}/${c}`), Object.fromEntries([201, 204, 404, 500, 304].map((c) => [`${HOST}/${c}`, c])));
web("not found, then found", [`${HOST}/a`, `${HOST}/b`], { [`${HOST}/a`]: 404, [`${HOST}/b`]: 200 });
web("no answer", [`${HOST}/a.htm`], { [`${HOST}/a.htm`]: "closed" });
web("a redirect", [`${HOST}/a`], { [`${HOST}/a`]: [302, `${HOST}/b`], [`${HOST}/b`]: 200 });
web("https:", ["https://web.example/a.htm"], { "CONNECT web.example:443": "refused" });
web("a query and a fragment", [`${HOST}/a?b=c#d`], { [`${HOST}/a?b=c`]: 200, [`${HOST}/a`]: 404 });
web("an escape, which is sent decoded", [`${HOST}/a%26b`], { [`${HOST}/a&b`]: 200 });
web("a bad escape", [`${HOST}/a%zz`], { [`${HOST}/a%zz`]: 200 });
web("a folder up", [`${HOST}/b/../a`], { [`${HOST}/a`]: 200 });
web("above the package", [`../${HOST}/a`], { [`${HOST}/a`]: 200 });
web("an address with .. past its host, which is sent as it is", [`${HOST}/../../../../a`], { [`${HOST}/../../../../a`]: 200 });
web("a path that becomes an address", [`x/../${HOST}/a`], { [`${HOST}/a`]: 200 });
web("written with backslashes", ["http:\\\\web.example\\a"], { [`${HOST}/a`]: 200 });
web("a slash at its end, which is dropped", [`${HOST}/a/`], { [`${HOST}/a`]: 200 });
web("no address: its port", ["http://web.example:x/a"], {});
web("ftps:", ["ftps://web.example/a"], {});
web("ftp:", ["ftp://web.example/a"], {});
web("ftp: with a port that is none", ["ftp://web.example:x/a"], {});
web("ftp: alone", ["ftp:"], {});
web("ftps: alone", ["ftps:"], {});
for (const n of ["http:", "https:", "http:a"]) web(`no host: ${n}`, [n], {});
web("names like an address", ["HTTP://web.example/a", "http", "https", "ftp", "httpx:a", "gopher://web.example/a"], {});
web("as xml:base makes it", [], { [`${HOST}/a.htm`]: 200 }, {}, resource("a.htm", "", base(`${HOST}/`)));

// ---- What CheckerStateData holds.
const TWO = { ...FILES, "imsmanifest.xml": manifest(resources(resource("a.htm", file("imsmanifest.xml") + file("other.xml")))), "other.xml": manifest(resources(resource("b.htm"))) };
add("xmlFileName: another manifest", TWO, checkers("${FILES}\\", { xmlFileName: "other.xml" }));
add("xmlFileName: in another case", TWO, checkers("${FILES}\\", { xmlFileName: "IMSMANIFEST.xml" }));
add("xmlFileName: none", TWO, checkers("${FILES}\\", { xmlFileName: null }));
for (const v of ["true", "TRUE", "false", "", "true "]) add(`manifestOnly: "${v}"`, TWO, checkers("${FILES}\\", { manifestOnly: v }));
add("manifestOnly, with no manifest", {}, checkers("${FILES}\\", { manifestOnly: "true" }));
add("no folder named", TWO, [...clear, set("xmlFileName", "imsmanifest.xml"), make(HC, "h"), make(EC, "e")]);
add("the folder named after the checkers are made", TWO, [...clear, set("rootDirectory", "${FILES}\\x\\"), set("xmlFileName", "other.xml"), make(HC, "h"), make(EC, "e"), ...clear, set("rootDirectory", "${FILES}\\"), set("xmlFileName", "imsmanifest.xml"), ...result("h"), ...result("e")]);
add("the state cleared after the checkers are made", TWO, [...clear, set("rootDirectory", "${FILES}\\"), set("xmlFileName", "imsmanifest.xml"), make(HC, "h"), make(EC, "e"), ...clear, ...result("h"), ...result("e")]);
add("run twice", TWO, [...checkers(), ...result("h"), kept, ...result("e"), ...["mResourceFiles", "mPackageFiles"].map((field): Step => ({ get: "e", field }))]);
// What the results say is set to what a check does not leave, then each checker is run again.
add("run twice, the results changed between", { "d/a.htm": "", "imsmanifest.xml": manifest(resources(resource("d/a.htm", file("d\\a.htm") + file("d/b.htm")))) }, [
  ...checkers(),
  ...["hr", "er"].flatMap((k) => [call(k, "setCheckerSkipped", "(Z)V", [true]), call(k, "setPackageCheckerPassed", "(Z)V", [false])]),
  ...result("h"),
  ...result("e"),
  ...["mResourceFiles", "mPackageFiles"].map((field): Step => ({ get: "e", field })),
]);
add("run twice, the second time skipped", TWO, [...checkers(), set("manifestOnly", "true"), ...result("h"), ...result("e")]);
add("a second checker, with another package", { "one/imsmanifest.xml": manifest(file("a.htm")), "one/a.htm": "", "two/imsmanifest.xml": manifest(file("b.htm")), "two/b.htm": "", "two/c.htm": "" }, [
  ...checkers("${FILES}\\one\\"),
  set("rootDirectory", "${FILES}\\two\\"),
  make(HC, "h2"),
  ...result("h2"),
  kept,
  make(EC, "e2"),
  ...result("e2"),
]);

// ---- The callbacks, called directly.
const callbacks = (cls: string, as: string, state: Step[]): void => {
  const start = (...a: (string | null)[]): Step => call(as, "startElement", START, [...a, null]);
  const end: Step = call(as, "endElement", `(${S}${S}${S})V`, [null, null, null]);
  const text = (from: number, n: number): Step => call(as, "characters", "([CII)V", [r("ch"), from, n]);
  add(`${cls.slice(cls.lastIndexOf(".") + 1)}: the callbacks, called directly`, {}, [
    { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [6], as: "b" },
    call("b", "append", `(${S})V`, ["abcdef"]),
    { get: "b", field: "ch", as: "ch" },
    make(cls, as),
    ...state,
    text(0, 2),
    end,
    ...state,
    // No attributes at all, where the parser always gives some.
    start(IMSCP, "manifest", "manifest"),
    start(IMSCP, "resources", "resources"),
    start(IMSCP, "resource", "resource"),
    start(IMSCP, "file", "file"),
    ...state,
    start(ADLCP, "location", null),
    ...[[1, 2], [0, 0], [-1, 2], [5, 9]].map(([from, n]) => text(from, n)),
    call(as, "characters", "([CII)V", [null, 0, 1]),
    ...state,
    end,
    ...state,
    ...([[null, "item", "item"], [IMSCP, null, "item"], [null, "manifest", "manifest"], [null, "location", "location"], [null, "resource", "resource"], ["", "a", null]] as (string | null)[][]).flatMap((a) => [start(...a), text(0, 2), ...state]),
  ]);
};
callbacks(HP, "p", hrefs);
callbacks(EP, "x", excess);

// Names repeat where only the files differ.
const seen = new Map<string, number>();
for (const s of scenarios) {
  const n = (seen.get(s.name) ?? 0) + 1;
  seen.set(s.name, n);
  if (n > 1) s.name += ` (${n})`;
}
// The parser looks its configuration up with the applet's loader, as in the suite.
for (const s of scenarios) s.steps.unshift({ contextLoader: "scenario" });

console.log(JSON.stringify(scenarios, null, 1));
