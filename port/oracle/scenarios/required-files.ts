/**
 * Call scenarios for cp-xml.md section 6 step 4, second part: the schema files a package needs. RequiredFilesSaxParser,
 * SchemaHandler and RequiredFilesChecker, for oracle/call-oracle.js (the default jar list, which holds
 * adlvalidator.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/required-files.ts > oracle/scenarios/required-files.json
 *   npm run oracle -- call oracle/scenarios/required-files.json oracle/golden/required-files.json
 *
 * Most scenarios are a package, given to each of the three: what the parser collects, each list SchemaHandler makes and
 * its messages, and the checker's result.
 * - Schema locations: none, odd, spaces and line breaks of each kind, folders, above the package, escapes, names of one
 *   character, the two attributes for no namespace.
 * - Namespaces: known, unknown, none, with a space, mapped and not.
 * - Metadata files: in folders, missing, blank, broken, above the package, named through each xml:base, and the places a
 *   location does not count.
 * - Web addresses: each answer of the scenario's "web" (oracle/call-oracle.js header), with what is asked of the network.
 * - The checker run twice, and made before its folder or file is named; the callbacks called directly.
 */
import type { Scenario, Step, WebAnswer } from "./messages.ts";

const V = "org.adl.validator.";
const RP = V + "packagechecker.parsers.RequiredFilesSaxParser";
const SH = V + "util.processor.SchemaHandler";
const RC = V + "packagechecker.checks.RequiredFilesChecker";
const CSD = V + "util.CheckerStateData";
const S = "Ljava/lang/String;";
const LIST = "()Ljava/util/List;";
const SET = "()Ljava/util/Set;";
const START = `(${S}${S}${S}Lorg/xml/sax/Attributes;)V`;

type Ref = { ref: string };
const r = (ref: string): Ref => ({ ref });
const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const make = (cls: string, as: string): Step => ({ new: cls, desc: "()V", args: [], as });
const at = (name: string): string => "${FILES}\\" + name;

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
const IMSSS = "http://www.imsglobal.org/xsd/imsss";
const ADLCP = "http://www.adlnet.org/xsd/adlcp_v1p3";
const LOM = "http://ltsc.ieee.org/xsd/LOM";
const XSI = "http://www.w3.org/2001/XMLSchema-instance";

const scenarios: Scenario[] = [];
type Seed = NonNullable<Scenario["seed"]>;
type Web = Record<string, WebAnswer>;
const add = (name: string, seed: Seed, steps: Step[], web?: Web): void => {
  const s: Scenario = { name, files: true, userDir: "${FILES}", osName: "Windows 7", seed, steps };
  if (web !== undefined) s.web = web;
  scenarios.push(s);
};

// ---- The steps of one package.
const parsed: Step[] = [
  call("p", "getNamespaceURIs", SET),
  call("p", "getSchemaLocation", `()${S}`),
  call("p", "getNoSchemaLocation", `()${S}`),
  call("p", "getMetadataFiles", SET),
  call("p", "getParseMessages", LIST),
  ...["mSchemaLocation", "mNoSchemaLocation", "mManifestCount", "mCharData"].map((field): Step => ({ get: "p", field })),
];
const parse = (name: string): Step[] => [call("p", "performParse", `(${S})Z`, [name]), ...parsed];
const handler = (name: string | null, as = "h"): Step => ({ new: SH, desc: `(${S})V`, args: [name], as });
const lists: Step[] = [
  call("h", "isExtensionsFound", "()Z"),
  call("h", "getErrorMessages", LIST),
  ...["createSchemaLocationList", "createRequiredFilesList", "createSchemaValidationList"].flatMap((m) => [call("h", m, `()${S}`), call("h", "getErrorMessages", LIST), call("h", "isExtensionsFound", "()Z")]),
];
const instance: Step = { static: CSD, method: "getInstance", desc: `()L${CSD.replaceAll(".", "/")};`, args: [], as: "c" };
const clear: Step[] = [instance, call("c", "clearCollection", "()V"), instance];
const set = (k: string, v: string): Step => call("c", "setObject", `(${S}Ljava/lang/Object;)Z`, [k, v]);
const result: Step[] = [
  call("k", "check", `()L${V.replaceAll(".", "/")}util/Result;`),
  // The field, for what an exception out of check leaves.
  { get: "k", field: "mResult", as: "r" },
  call("r", "getPackageCheckerName", `()${S}`),
  call("r", "isPackageCheckerPassed", "()Z"),
  call("r", "isTestStopped", "()Z"),
  call("r", "isCheckerSkipped", "()Z"),
  call("r", "getPackageCheckerMessages", LIST),
  call("r", "getOverallStatusMessage", LIST),
  call("c", "getObjectValue", `(${S})Ljava/lang/Object;`, ["controllingSchemas"]),
];
const checker = (root = "${FILES}\\"): Step[] => [...clear, set("rootDirectory", root), set("xmlFileName", "imsmanifest.xml"), make(RC, "k")];

/** One package, given to the parser, the handler and the checker. */
const pkg = (name: string, seed: Seed, web?: Web): void => add(name, seed, [make(RP, "p"), ...parse(at("imsmanifest.xml")), handler(at("imsmanifest.xml")), ...lists, ...checker(), ...result], web);

/** A manifest: its schemaLocation (null for none), what its start tag holds besides, and its content. */
const manifest = (location: string | null, content = "", more = ""): string => `<manifest xmlns="${IMSCP}" xmlns:xsi="${XSI}" xmlns:adlcp="${ADLCP}" xmlns:imsss="${IMSSS}" xmlns:lom="${LOM}" xmlns:o="urn:other"${location === null ? "" : ` xsi:schemaLocation="${location}"`}${more}>${content}</manifest>`;
const CP = `${IMSCP} imscp_v1p1.xsd`;
const ADL = `${ADLCP} adlcp_v1p3.xsd`;
const SS = `${IMSSS} imsss_v1p0.xsd`;
const XSD = { "imscp_v1p1.xsd": "", "adlcp_v1p3.xsd": "", "imsss_v1p0.xsd": "" };

// ---- Schema locations.
pkg("every file at the root", { ...XSD, "imsmanifest.xml": manifest(`${CP} ${ADL} ${SS}`, '<resources><resource adlcp:scormType="sco"/></resources><imsss:sequencingCollection/>') });
pkg("no schemaLocation, the files there", { ...XSD, "imsmanifest.xml": manifest(null, '<o adlcp:a="b"/><imsss:a/>') });
pkg("no schemaLocation, the files not there, and a namespace nobody knows", { "imscp_v1p1.xsd": "", "imsmanifest.xml": manifest(null, '<o adlcp:a="b"/><o:a/><imsss:a/>') });
pkg("no schemaLocation and one namespace", { ...XSD, "imsmanifest.xml": manifest(null) });
for (const [name, l] of [
  ["empty", ""],
  ["one space", " "],
  ["a namespace alone", IMSCP],
  ["an odd number of entries", `${CP} ${ADLCP}`],
  ["entries for namespaces not used", `${CP} ${ADL} ${SS} ${LOM} lom.xsd`],
  ["none for the namespace used", ADL],
  ["the same namespace twice", `${IMSCP} b.xsd ${CP}`],
  ["two spaces after a word", `${IMSCP}  imscp_v1p1.xsd   ${ADL}`],
  ["line breaks and tabs", `\n${IMSCP}\n  imscp_v1p1.xsd\r\n&#32; ${ADL}\n`],
  ["a tab by its number", `${IMSCP}&#9;imscp_v1p1.xsd`],
  ["a line break by its number between the pairs", `${CP}&#10;${ADL}`],
  ["two tabs by their numbers", `${IMSCP}&#9;&#9;imscp_v1p1.xsd ${ADLCP} adlcp_v1p3.xsd`],
] as [string, string][]) {
  pkg(`schemaLocation: ${name}`, { ...XSD, "b.xsd": "", "imsmanifest.xml": manifest(l) });
}
// Namespaces that end in a character that is in no word: two spaces after one stay two.
const odd = (ns: string, l: string, content = ""): string => `<a xmlns="${ns}" xmlns:xsi="${XSI}" xsi:schemaLocation="${l}">${content}</a>`;
pkg("schemaLocation: two spaces after a slash", { "a.xsd": "", "imsmanifest.xml": odd("urn:a/", "urn:a/  a.xsd") });
pkg("schemaLocation: two spaces after a slash, the pairs even", { "a.xsd": "", "imsmanifest.xml": odd("urn:a/", "urn:a/  a.xsd urn:b") });
pkg("schemaLocation: two spaces before a name that starts with a dot", { ".xsd": "", "imsmanifest.xml": odd("urn:a", "urn:a  .xsd") });
pkg("schemaLocation: three spaces after a slash", { "a.xsd": "", "imsmanifest.xml": odd("urn:a/", "urn:a/   a.xsd") });
pkg("schemaLocation: an empty first entry", { "a.xsd": "", "imsmanifest.xml": odd("urn:a/", "urn:b/    urn:a/ a.xsd") });
pkg("schemaLocation: on two elements", { ...XSD, "imsmanifest.xml": manifest(CP, `<adlcp:a xsi:schemaLocation="${ADL}"/>`) });
pkg("the two attributes for no namespace", { ...XSD, "imsmanifest.xml": manifest(CP, `<adlcp:a xsi:noSchemaLocation="${ADL}"/><imsss:a xsi:noNamespaceSchemaLocation="${SS}" noSchemaLocation="x" schemaLocation="y"/>`) });
pkg("noSchemaLocation alone", { ...XSD, "imsmanifest.xml": manifest(null, "", ` xsi:noSchemaLocation="${IMSCP}   imscp_v1p1.xsd"`) });
pkg("noSchemaLocation alone, with two spaces", { ...XSD, "imsmanifest.xml": manifest(null, "", ` xsi:noSchemaLocation="${IMSCP}  imscp_v1p1.xsd"`) });
pkg("schemaLocation in another namespace", { ...XSD, "imsmanifest.xml": manifest(null, "", ` schemaLocation="${CP}" o:schemaLocation="${CP}"`) });

// ---- File names.
const named = (n: string, files: Seed = {}): void => pkg(`a file named ${n}`, { ...files, "imsmanifest.xml": odd("urn:a", `urn:a ${n}`) });
named("a.xsd");
named("A.XSD", { "a.xsd": "" });
named("xsd/a.xsd", { "xsd/a.xsd": "" });
named("xsd/a.xsd", { "a.xsd": "" });
named("xsd/a.xsd", { "a.xsd": "", "xsd/a.xsd": "" });
named("xsd\\a.xsd", { "a.xsd": "", "xsd/a.xsd": "" });
named("./a.xsd", { "a.xsd": "" });
named("/a.xsd", { "a.xsd": "" });
named("x/../a.xsd", { "a.xsd": "" });
named("../a.xsd", { "a.xsd": "" });
named("x/../../a.xsd", { "a.xsd": "" });
named("x", { x: "" });
named("xy", { xy: "" });
named("xsd/x", { "xsd/x": "", x: "" });
named("xsd/xy", { "xsd/xy": "", xy: "" });
named("xsd/", { "xsd/": null });
named("xsd", { "xsd/": null });
named("a%20b.xsd", { "a b.xsd": "" });
named("a%20b.xsd", { "a%20b.xsd": "" });
named("x%2fa.xsd", { "x/a.xsd": "" });
named("%zz.xsd", { "%zz.xsd": "" });
named("a%", { "a%": "" });
named("a%2", { "a%2": "" });
named("a%25b", { "a%b": "" });
named("a|b.xsd");
named("c:\\a.xsd");
named("file:a.xsd", { "a.xsd": "" });
named("Qa.xsd", { "Qa.xsd": "" });
pkg("one file for two namespaces, at the root and in a folder", { "a.xsd": "", "imsmanifest.xml": odd("urn:a", "urn:a a.xsd urn:b a.xsd urn:c x/a.xsd urn:d x/a.xsd", '<b xmlns="urn:b"/><b xmlns="urn:c"/><b xmlns="urn:d"/>') });

// ---- Namespaces.
pkg("no namespace", { "imsmanifest.xml": "<manifest/>" });
pkg("no namespace, with a schemaLocation", { "a.xsd": "", "imsmanifest.xml": `<a xmlns:xsi="${XSI}" xsi:schemaLocation="urn:a a.xsd"/>` });
pkg("no namespace beside another", { "a.xsd": "", "imsmanifest.xml": odd("urn:a", "urn:a a.xsd", '<b xmlns=""/>') });
pkg("a namespace named STOP, as the lists end", { "imsmanifest.xml": '<a xmlns="STOP"/>' });
pkg("an element in xsi's namespace, and attributes in xml's", { "a.xsd": "", "imsmanifest.xml": odd("urn:a", "urn:a a.xsd", '<xsi:a xml:lang="en"/>') });
pkg("a namespace with a space", { "a.xsd": "", "imsmanifest.xml": odd("urn:a b", "urn:a a.xsd") });
pkg("a namespace with a space, nothing mapped", { "a.xsd": "", "imsmanifest.xml": '<a xmlns="urn:a b"/>' });
pkg("a namespace only declared", { ...XSD, "imsmanifest.xml": manifest(CP) });
pkg("an extension that is mapped", { ...XSD, "o.xsd": "", "imsmanifest.xml": manifest(`${CP} urn:other o.xsd`, "<o:a/>") });
pkg("an extension that is not mapped", { ...XSD, "imsmanifest.xml": manifest(CP, "<o:a/>") });
pkg("known namespaces that are not mapped", { ...XSD, "imsmanifest.xml": manifest(CP, '<imsss:a/><a adlcp:b="c"/>') });
pkg("a known namespace mapped to another file", { "other.xsd": "", "imsmanifest.xml": manifest(`${IMSCP} other.xsd`) });
pkg("many namespaces, in the hash's order", { ...XSD, "imsmanifest.xml": odd("urn:0", Array.from({ length: 20 }, (_, i) => `urn:${i} f${i}.xsd`).join(" "), Array.from({ length: 20 }, (_, i) => `<a xmlns="urn:${i * 2}"/>`).join("")) });

// ---- The manifest itself.
pkg("a broken manifest", { ...XSD, "imsmanifest.xml": `<manifest xmlns="${IMSCP}"><a></manifest>` });
pkg("no manifest", XSD);

// ---- Metadata files.
const location = (f: string): string => `<metadata><adlcp:location>${f}</adlcp:location></metadata>`;
const meta = (l: string | null, content = ""): string => `<lom xmlns="${LOM}" xmlns:o="urn:other" xmlns:xsi="${XSI}"${l === null ? "" : ` xsi:schemaLocation="${l}"`}>${content}</lom>`;
const withMeta = (name: string, locations: string, files: Seed): void => pkg(`metadata: ${name}`, { ...XSD, "imsmanifest.xml": manifest(`${CP} ${ADL}`, locations), ...files });
withMeta("found, with its file", location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd`), "lom.xsd": "" });
withMeta("found, its file not", location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd`) });
withMeta("no schemaLocation", location("m.xml"), { "m.xml": meta(null) });
withMeta("no schemaLocation, a known namespace", location("m.xml"), { "m.xml": `<a xmlns="${IMSCP}"/>` });
withMeta("an odd schemaLocation", location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd ${LOM}`) });
withMeta("noSchemaLocation", location("m.xml"), { "m.xml": meta(null).replace("<lom ", `<lom xsi:noSchemaLocation="${LOM} lom.xsd" `), "lom.xsd": "" });
withMeta("both attributes", location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd`, `<o:a xsi:noSchemaLocation="urn:other o.xsd"/>`), "lom.xsd": "", "o.xsd": "" });
withMeta("an extension in it", location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd urn:other o.xsd`, "<o:a/>"), "lom.xsd": "", "o.xsd": "" });
withMeta("in a folder", location("md/m.xml"), { "md/m.xml": meta(`${LOM} lom.xsd`), "md/lom.xsd": "", "lom.xsd": "" });
withMeta("in a folder, its file at the root", location("md/m.xml"), { "md/m.xml": meta(`${LOM} ../lom.xsd`), "lom.xsd": "" });
withMeta("in a folder, its file above the package", location("md/m.xml"), { "md/m.xml": meta(`${LOM} ../../lom.xsd`), "lom.xsd": "" });
withMeta("in a folder, written with a backslash", location("md\\m.xml"), { "md/m.xml": meta(`${LOM} lom.xsd`), "md/lom.xsd": "", "lom.xsd": "" });
withMeta("missing", location("m.xml"), {});
withMeta("a blank name", location("  "), {});
withMeta("a name that is a line break", location("\n"), {});
withMeta("a name that is a tab, and one that is there", location("&#9;") + location("m.xml"), { "m.xml": meta(null) });
withMeta("an empty name", location(""), {});
withMeta("a folder's name", location("md"), { "md/": null });
withMeta("broken", location("m.xml"), { "m.xml": "<a><b></a>" });
withMeta("broken, with an error before", location("m.xml"), { "m.xml": "<a><x:b/><b></a>" });
withMeta("above the package", location("../m.xml"), { "m.xml": meta(`${LOM} lom.xsd`) });
withMeta("far above the package", location("../../../../../../../../../../../../m.xml"), {});
withMeta("out of a folder and back", location("md/../m.xml"), { "m.xml": meta(`${LOM} lom.xsd`), "lom.xsd": "" });
withMeta("an escape in its name", location("a%20b.xml"), { "a b.xml": meta(`${LOM} lom.xsd`), "lom.xsd": "" });
withMeta("an escaped escape in its name", location("a%2520b.xml"), { "a%20b.xml": meta(`${LOM} lom.xsd`), "lom.xsd": "" });
withMeta("a bad escape in its name", location("a%zz.xml"), {});
withMeta("two in one, and the same twice", location("m.xml") + location("n.xml") + location("m.xml"), { "m.xml": meta(`${LOM} lom.xsd`), "n.xml": meta(`${LOM} other.xsd`), "lom.xsd": "", "other.xsd": "" });
withMeta("text in parts", location("m<!--c-->.<![CDATA[x]]>m&#108;"), { "m.xml": meta(null) });
withMeta("text after an element within", location("m.<b/>xml"), { "m.": meta(null), "m.xml": meta(null) });
withMeta("the places a location does not count", [
  "<adlcp:location>a.xml</adlcp:location>",
  "<metadata><b><adlcp:location>b.xml</adlcp:location></b></metadata>",
  "<metadata><location>c.xml</location></metadata>",
  "<metadata><o:location>d.xml</o:location></metadata>",
  `<metadata><x:location xmlns:x="${ADLCP}">e.xml</x:location></metadata>`,
  "<o:metadata><adlcp:location>f.xml</adlcp:location></o:metadata>",
  "<metadata><adlcp:Location>g.xml</adlcp:Location></metadata>",
].join(""), {});
withMeta("the other places it does", [
  `<metadata><location xmlns="${ADLCP}">h.xml</location></metadata>`,
  '<metadata><adlcp:location xmlns:adlcp="urn:other">i.xml</adlcp:location></metadata>',
  '<metadata xmlns="urn:other"><adlcp:location>j.xml</adlcp:location></metadata>',
].join(""), {});
withMeta("in a metadata's metadata, with text after it", "<metadata><metadata><adlcp:location>m.xml</adlcp:location>text</metadata></metadata>", {});
withMeta("in a second manifest, and after it", location("m.xml") + `<manifest>${location("n.xml")}</manifest>` + location("o.xml"), { "m.xml": meta(null), "n.xml": meta(null), "o.xml": meta(null) });
withMeta("another namespace's manifest is no second one", `<o:manifest>${location("m.xml")}</o:manifest>`, { "m.xml": meta(null) });
add("a location as the document's element", { "imsmanifest.xml": `<adlcp:location xmlns:adlcp="${ADLCP}">m.xml</adlcp:location>` }, [make(RP, "p"), ...parse(at("imsmanifest.xml"))]);

const based = (name: string, text: string): void => add(`xml:base: ${name}`, { "imsmanifest.xml": text }, [make(RP, "p"), ...parse(at("imsmanifest.xml")), handler(at("imsmanifest.xml")), call("h", "createSchemaLocationList", `()${S}`), call("h", "getErrorMessages", LIST)]);
const res = (base: string, f: string): string => `<resource${base === "" ? "" : ` xml:base="${base}"`}>${location(f)}</resource>`;
based("on the manifest, on resources and on a resource", manifest(CP, `${location("a.xml")}<resources xml:base="r/">${location("b.xml")}${res("one/", "c.xml")}${location("d.xml")}${res("", "e.xml")}${res("two/", "f.xml")}</resources>${location("g.xml")}`, ' xml:base="m/"'));
based("on resources alone", manifest(CP, `<resources xml:base="r/">${res("", "a.xml")}</resources>`));
based("on other elements, and other attributes named base", manifest(CP, `<organizations xml:base="x/"/><o:resources xml:base="y/"/><resources base="z/" o:base="w/">${res("", "a.xml")}<o:resource xml:base="v/"/>${location("b.xml")}<o:resource/></resources>`, ' base="q/"'));
based("in a second manifest", manifest(CP, `${location("a.xml")}<resources xml:base="r/">${res("one/", "b.xml")}</resources><manifest xml:base="n/"><resources xml:base="s/">${res("two/", "c.xml")}</resources></manifest>`, ' xml:base="m/"'));
// The text is joined to the bases when the first element within ends, with the second manifest already open.
const within = (inner: string): string => manifest(CP, `<resources xml:base="r/"><resource xml:base="one/"><metadata><adlcp:location>a.xml<manifest xml:base="n/"><resources xml:base="s/">${inner}</resources></manifest></adlcp:location></metadata></resource></resources>`, ' xml:base="m/"');
based("in a second manifest within a location", within('<resource xml:base="two/"/>'));
based("in a second manifest within a location, its resource with none", within("<resource/>"));
based("on two resources elements", manifest(CP, `<resources xml:base="r/"/><resources>${res("", "a.xml")}</resources>`));
based("on a metadata's location", manifest(CP, '<metadata><adlcp:location xml:base="x/">a.xml</adlcp:location></metadata>'));

// ---- Web addresses.
const HOST = "http://web.example";
const web = (name: string, addresses: string[], table: Web, files: Seed = { "a.xsd": "" }): void =>
  pkg(`web: ${name}`, { ...files, "imsmanifest.xml": odd("urn:0", addresses.map((a, i) => `urn:${i} ${a}`).join(" "), addresses.map((_, i) => `<b xmlns="urn:${i}"/>`).join("")) }, table);
web("found", [`${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: 200 });
web("found, its file not at the root", [`${HOST}/b.xsd`], { [`${HOST}/b.xsd`]: 200 });
web("other codes", ["201", "204", "404", "500", "304"].map((c) => `${HOST}/${c}/a.xsd`), Object.fromEntries([201, 204, 404, 500, 304].map((c) => [`${HOST}/${c}/a.xsd`, c])));
web("no answer", [`${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: "closed" });
web("a redirect", [`${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: [302, `${HOST}/b/c.xsd`], [`${HOST}/b/c.xsd`]: 200 });
web("two redirects, to nothing", [`${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: [301, `${HOST}/b`], [`${HOST}/b`]: [303, `${HOST}/c`], [`${HOST}/c`]: 404 });
web("a redirect to https:", [`${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: [302, "https://web.example/a.xsd"] });
web("https:", ["https://web.example/a.xsd", "https://web.example:8443/a.xsd"], { "CONNECT web.example:443": "refused", "CONNECT web.example:8443": "refused" });
web("a port, a query, a fragment, no path", ["http://web.example:81/a.xsd", `${HOST}/a.xsd?b=c`, `${HOST}/a.xsd#b`, HOST, `${HOST}?b`], { "http://web.example:81/a.xsd": 200, [`${HOST}/a.xsd?b=c`]: 200, [`${HOST}/a.xsd`]: 200, [`${HOST}/`]: 200, [`${HOST}/?b`]: 200 });
web("the same address twice", [`${HOST}/a.xsd`, `${HOST}/a.xsd`], { [`${HOST}/a.xsd`]: 200 });
web("a folder up", [`${HOST}/b/../a.xsd`], { [`${HOST}/a.xsd`]: 200 });
web("addresses that are no address", ["ftps://web.example/a.xsd", "http://web.example:x/a.xsd", "https://web.example:-2/a.xsd"], {});
web("ftp:", ["ftp://web.example/a.xsd"], {});
for (const n of ["http:", "https:", "http:a.xsd", "http:/a.xsd", "http:///a.xsd", "https:a.xsd"]) web(`no host: ${n}`, [n], {});
web("a port with no host: it is asked for", ["http://:80/a.xsd"], { "http://:80/a.xsd": 404 });
web("names like an address", ["HTTP://web.example/a.xsd", "http", "ftp", "httpx://web.example/a.xsd"], {});
web("a line break in the path", [`${HOST}/b&#10;/a.xsd`], { [`${HOST}/a.xsd`]: 200 });
pkg("web: a metadata file's", { ...XSD, "imsmanifest.xml": manifest(`${CP} ${ADL}`, location("md/m.xml")), "md/m.xml": meta(`${LOM} ${HOST}/x/../lom.xsd`), "lom.xsd": "" }, { [`${HOST}/x/../lom.xsd`]: 200, [`${HOST}/lom.xsd`]: 200 });

// ---- SchemaHandler by itself.
const SETS = "Ljava/util/Set;";
add("findExtensions and isKnownNamespace", { "known.xml": `<a xmlns="${IMSCP}"/>`, "mixed.xml": `<a xmlns="${IMSCP}"><b xmlns="${IMSCP} urn:x"/></a>`, "none.xml": "<a/>", "other.xml": '<a xmlns="urn:x"/>' }, [
  handler(null),
  ...["known", "mixed", "none", "other"].flatMap((n) => [make(RP, "p"), call("p", "performParse", `(${S})Z`, [at(n + ".xml")]), call("p", "getNamespaceURIs", SET, [], "n" + n), call("h", "findExtensions", `(${SETS})Z`, [r("n" + n)])]),
  call("h", "findExtensions", `(${SETS})Z`, [null]),
  ...[IMSCP, IMSSS, ADLCP, LOM, "urn:x", "http", "", " ", IMSCP + " ", " " + IMSCP, "STOP", null].map((n): Step => ({ static: SH, method: "isKnownNamespace", desc: `(${S})Z`, args: [n] })),
]);
add("SchemaHandler: names that are no file", {}, [null, "", "none.xml", at("none.xml")].flatMap((n) => [handler(n), ...lists]));
add("SchemaHandler: a name with no folder", { "imsmanifest.xml": manifest(CP, location("m.xml")), "m.xml": meta(null) }, [handler("imsmanifest.xml"), ...lists]);
add("SchemaHandler: the constants", {}, ["TWO", "STOP", "BUNDLE_NAME", "NS_BUNDLE_NAME", "SPACE"].map((field): Step => ({ get: SH, field })));

// ---- RequiredFilesChecker by itself.
const GOOD = { ...XSD, "imsmanifest.xml": manifest(CP) };
add("RequiredFilesChecker: run twice", { "imsmanifest.xml": manifest(`${IMSCP} x/a.xsd`) }, [...checker(), ...result, call("r", "setCheckerSkipped", "(Z)V", [true]), ...result]);
add("RequiredFilesChecker: a file missing, then there", { "imsmanifest.xml": manifest(CP) }, [...checker(), ...result, { outputStreamWriter: at("imscp_v1p1.xsd"), as: "w" }, { closeWriter: "w" }, ...result]);
add("RequiredFilesChecker: a second checker, with another manifest", { ...GOOD, "two/imsmanifest.xml": manifest(`${IMSCP} b.xsd`) }, [...checker(), ...result, set("rootDirectory", "${FILES}\\two\\"), make(RC, "k"), ...result]);
// A package in a folder of its own: ".." counts from the drive, so files beside the package are found.
add("RequiredFilesChecker: files beside the package's folder", { "pkg/imsmanifest.xml": manifest(`${IMSCP} ../a.xsd ${ADL}`, location("../m.xml")), "pkg/adlcp_v1p3.xsd": "", "a.xsd": "", "m.xml": meta(`${LOM} ../lom.xsd`), "lom.xsd": "" }, [...checker("${FILES}\\pkg\\"), ...result]);
add("RequiredFilesChecker: the folder with no separator at its end", GOOD, [...checker("${FILES}"), ...result]);
add("RequiredFilesChecker: the folder written with /", GOOD, [...checker("${FILES}/"), ...result]);
add("RequiredFilesChecker: an escape in the folder's name", { "a%20b/imsmanifest.xml": manifest(CP), "a b/imsmanifest.xml": manifest(CP), "a b/imscp_v1p1.xsd": "" }, [...checker("${FILES}\\a%20b\\"), ...result]);
add("RequiredFilesChecker: names not set", GOOD, [...clear, make(RC, "k1"), set("xmlFileName", "imsmanifest.xml"), make(RC, "k2"), ...clear, set("rootDirectory", "${FILES}\\"), make(RC, "k"), ...["mRootDirectory", "mIMSManifestFile"].map((field): Step => ({ get: "k", field })), ...result]);
add("RequiredFilesChecker: a manifest named null", { null: manifest(CP), "imscp_v1p1.xsd": "" }, [...clear, set("rootDirectory", "${FILES}\\"), make(RC, "k"), ...result]);

// ---- The callbacks, called directly.
const attributes = { attributes: [["base", "B"], ["schemaLocation", "L"], ["noSchemaLocation", "N"]], as: "a" } as unknown as Step;
add("RequiredFilesSaxParser: the callbacks, called directly", {}, [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [6], as: "b" },
  call("b", "append", `(${S})V`, ["abcdef"]),
  { get: "b", field: "ch", as: "ch" },
  make(RP, "p"),
  ...parsed,
  call("p", "characters", "([CII)V", [r("ch"), 0, 2]),
  call("p", "endElement", `(${S}${S}${S})V`, [null, null, null]),
  attributes,
  call("p", "startElement", START, [IMSCP, "manifest", "manifest", r("a")]),
  call("p", "startElement", START, [IMSCP, "metadata", "metadata", null]),
  call("p", "startElement", START, [ADLCP, "location", "adlcp:location", null]),
  ...[[1, 2], [0, 0], [-1, 2], [5, 9]].map(([from, n]) => call("p", "characters", "([CII)V", [r("ch"), from, n])),
  call("p", "characters", "([CII)V", [null, 0, 1]),
  ...parsed,
  call("p", "endElement", `(${S}${S}${S})V`, [null, null, null]),
  ...parsed,
  ...([[null, "item", "item"], [IMSCP, null, "item"], [null, "manifest", "manifest"], ["urn:a", "a", null]] as (string | null)[][]).flatMap((a) => [call("p", "startElement", START, [...a, null]), call("p", "characters", "([CII)V", [r("ch"), 0, 2]), ...["mCurrentElement", "mCurrentElementNS", "mElementList"].map((field): Step => ({ get: "p", field }))]),
  ...parsed,
]);
add("RequiredFilesSaxParser: a location with no namespace, and one with nothing around it", {}, [
  { new: "org.apache.xerces.util.XMLStringBuffer", desc: "(I)V", args: [6], as: "b" },
  call("b", "append", `(${S})V`, ["abcdef"]),
  { get: "b", field: "ch", as: "ch" },
  make(RP, "p"),
  call("p", "startElement", START, ["", "location", "adlcp:location", null]),
  call("p", "characters", "([CII)V", [r("ch"), 0, 2]),
  // startElement throws for a null namespace after it has kept the names.
  call("p", "startElement", START, [null, "location", "location", null]),
  call("p", "characters", "([CII)V", [r("ch"), 0, 2]),
  make(RP, "p"),
  call("p", "startElement", START, ["", "a", null, null]),
  call("p", "startElement", START, ["", "location", "adlcp:location", null]),
  call("p", "characters", "([CII)V", [r("ch"), 0, 2]),
  { get: "p", field: "mCharData" },
]);

// Java reads its clock when an https: URL is opened (call-oracle.js header, "clock").
for (const s of scenarios) if (JSON.stringify(s).includes("https:") || s.web !== undefined) s.clock = "1000000000000";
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
