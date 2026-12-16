/**
 * Call scenarios for cp-xml.md section 6 step 4, last part: ManifestRootElementChecker, for oracle/call-oracle.js (the
 * default jar list, which holds adlvalidator.jar and jdom.jar).
 *
 *   node --experimental-strip-types oracle/scenarios/root-element.ts > oracle/scenarios/root-element.json
 *   npm run oracle -- call oracle/scenarios/root-element.json oracle/golden/root-element.json
 *
 * Each makes the checker for a folder and a file name, checks, and reads the result and the document left in
 * CheckerStateData; after an exception too.
 * - The root: its name and namespace, prefixed or not, after comments, a DOCTYPE and a default attribute.
 * - Files that are missing, empty, broken, in another encoding, or are a folder.
 * - What JDOM refuses and Xerces does not. Each such rule is in test/jdom.test.ts; here one of each exception.
 * - The name: escapes, bad ones, case, the folder with no separator, values not set.
 * - What CheckerStateData keeps: after a second check, and after a failed one.
 */
import type { Scenario, Step } from "./messages.ts";

const V = "org.adl.validator.";
const RC = V + "packagechecker.checks.ManifestRootElementChecker";
const CSD = V + "util.CheckerStateData";
const S = "Ljava/lang/String;";
const LIST = "()Ljava/util/List;";
type Seed = NonNullable<Scenario["seed"]>;

const call = (ref: string, method: string, desc: string, args: unknown[] = [], as?: string): Step => (as === undefined ? { call: ref, method, desc, args } : { call: ref, method, desc, args, as });
const instance: Step = { static: CSD, method: "getInstance", desc: `()L${CSD.replaceAll(".", "/")};`, args: [], as: "c" };
const clear: Step[] = [instance, call("c", "clearCollection", "()V"), instance];
const set = (k: string, v: unknown): Step => call("c", "setObject", `(${S}Ljava/lang/Object;)Z`, [k, v]);
const kept = (as: string): Step[] => [
  call("c", "getObjectValue", `(${S})Ljava/lang/Object;`, ["manifestDOM"], as),
  call(as, "getRootElement", "()Lorg/jdom/Element;", [], as + "e"),
  call(as + "e", "getName", `()${S}`),
  call(as + "e", "getNamespaceURI", `()${S}`),
];
const make = (as: string): Step => ({ new: RC, desc: "()V", args: [], as });
const check = (as: string): Step[] => [
  call(as, "check", `()L${V.replaceAll(".", "/")}util/Result;`),
  // The field, for what an exception out of check leaves.
  { get: as, field: "mResult", as: as + "r" },
  call(as + "r", "getPackageCheckerName", `()${S}`),
  call(as + "r", "isPackageCheckerPassed", "()Z"),
  call(as + "r", "isTestStopped", "()Z"),
  call(as + "r", "isCheckerSkipped", "()Z"),
  call(as + "r", "getPackageCheckerMessages", LIST),
  call(as + "r", "getOverallStatusMessage", LIST),
];
const file: Step = { get: "m", field: "mIMSManifestFile" };
const builder = (as: string): Step => ({ get: as, field: "mBuilder" });
const run = (as = "m"): Step[] => [make(as), builder(as), ...check(as)];

const scenarios: Scenario[] = [];
/** Every scenario has a web with no address in it, so that nothing is asked of the real network, and records System.err. */
const add = (name: string, seed: Seed, steps: Step[]): void => {
  scenarios.push({ name, files: true, userDir: "${FILES}", osName: "Windows 7", seed, steps, web: {}, clock: "1000000000000", err: true });
};
const ROOT = "${FILES}\\";
const pkg = (name: string, xml: Seed[string], more: Seed = {}): void =>
  add(name, { ...more, "imsmanifest.xml": xml }, [...clear, set("rootDirectory", ROOT), set("xmlFileName", "imsmanifest.xml"), ...run(), file, ...kept("d")]);
/** A name that is not "imsmanifest.xml" in the folder as it is. */
const named = (name: string, root: unknown, xmlFileName: unknown, seed: Seed): void =>
  add(name, seed, [...clear, ...(root === undefined ? [] : [set("rootDirectory", root)]), ...(xmlFileName === undefined ? [] : [set("xmlFileName", xmlFileName)]), ...run(), file, ...kept("d")]);

const IMSCP = "http://www.imsglobal.org/xsd/imscp_v1p1";
const GOOD = `<manifest xmlns="${IMSCP}"/>`;

// ---- The root element.
pkg("the manifest", GOOD);
pkg("the manifest, with a prefix", `<i:manifest xmlns:i="${IMSCP}"/>`);
pkg("the manifest, after all that may come first", `<?xml version="1.0"?><!--a--><?b c?><!DOCTYPE manifest [<!ELEMENT manifest ANY>]>\n<!--d-->${GOOD}<!--e-->`);
pkg("the manifest, its namespace a default of the DTD", `<!DOCTYPE manifest [<!ATTLIST manifest xmlns CDATA "${IMSCP}">]><manifest/>`);
pkg("the manifest, with content", `<manifest xmlns="${IMSCP}" identifier="m"><manifest xmlns="urn:a"/>t</manifest>`);
pkg("another name in the namespace", `<Manifest xmlns="${IMSCP}"/>`);
pkg("another name that holds it", `<manifests xmlns="${IMSCP}"/>`);
pkg("a manifest with no namespace", "<manifest/>");
pkg("a manifest of the 1.2 namespace", '<manifest xmlns="http://www.imsproject.org/xsd/imscp_rootv1p1p2"/>');
pkg("a manifest of the namespace with a slash after it", `<manifest xmlns="${IMSCP}/"/>`);
pkg("a manifest of the namespace with white space before it", `<manifest xmlns=" ${IMSCP}"/>`);
pkg("a manifest of a namespace of white space", '<manifest xmlns="  "/>');
pkg("a manifest with the namespace only declared", `<manifest xmlns:i="${IMSCP}"/>`);
pkg("a manifest below another root", `<m><manifest xmlns="${IMSCP}"/></m>`);
pkg("neither the name nor the namespace", '<p:a xmlns:p="urn:&lt;b&gt;"/>');
pkg("a root with letters that are not ASCII", { hex: Buffer.from('<\u00e9 xmlns="urn:\u00fc"/>').toString("hex") });

pkg("a DOCTYPE with both IDs and a subset", `<!DOCTYPE manifest PUBLIC "p" "m.dtd" [<!NOTATION n PUBLIC "q">]>${GOOD}`, { "m.dtd": "" });
pkg("a DOCTYPE with a system ID and a subset", `<!DOCTYPE manifest SYSTEM "m.dtd" [<!NOTATION n PUBLIC "q"><!NOTATION o PUBLIC "r">]>${GOOD}`, { "m.dtd": "" });

// ---- What cannot be read, or is refused.
pkg("an empty file", "");
pkg("a file of one byte", "<");
pkg("a broken manifest", `<manifest xmlns="${IMSCP}">`);
pkg("a prefix that is not declared", "<i:manifest/>");
pkg("bytes that are not UTF-8", { hex: Buffer.from(`<manifest xmlns="${IMSCP}">\u00fc</manifest>`, "latin1").toString("hex") });
pkg("UTF-16 with its mark", { hex: Buffer.from(`\ufeff${GOOD}`, "utf16le").toString("hex") });
pkg("UTF-8 with its mark", { hex: Buffer.from(`\ufeff${GOOD}`, "utf8").toString("hex") });
pkg("a DTD that is missing", `<!DOCTYPE manifest SYSTEM "none.dtd">${GOOD}`);
pkg("a DTD beside the manifest", `<!DOCTYPE manifest SYSTEM "m.dtd"><manifest/>`, { "m.dtd": `<!ATTLIST manifest xmlns CDATA "${IMSCP}">` });
pkg("JDOM refuses a namespace", `<manifest xmlns="${IMSCP}"><a xmlns="1a"/></manifest>`);
pkg("JDOM refuses a prefix", `<manifest xmlns="${IMSCP}" xmlns:xmlx="urn:a"/>`);
pkg("JDOM refuses an element's name", `<manifest xmlns="${IMSCP}" xmlns:a="urn:a"><a:1/></manifest>`);
pkg("JDOM refuses a target", `<manifest xmlns="${IMSCP}"><?a:b?></manifest>`);
pkg("JDOM refuses a CDATA section", `<manifest xmlns="${IMSCP}"><![CDATA[]]]]><![CDATA[>]]></manifest>`);

// ---- The file's name.
named("no file", ROOT, "imsmanifest.xml", {});
named("a folder of that name", ROOT, "d", { "d/a.xml": GOOD });
named("the name in another case", ROOT, "IMSManifest.XML", { "imsmanifest.xml": GOOD });
named("another file", ROOT, "d\\other.xml", { "imsmanifest.xml": GOOD, "d/other.xml": "<a/>" });
named("the folder with no separator", "${FILES}", "\\imsmanifest.xml", { "imsmanifest.xml": GOOD });
named("the folder with no separator at all", "${FILES}", "imsmanifest.xml", { "imsmanifest.xml": GOOD });
named("an escaped space", ROOT, "a%20b.xml", { "a b.xml": GOOD });
named("an escape, with the file under the name as it is", ROOT, "a%20b.xml", { "a%20b.xml": GOOD });
named("an escape in the folder", ROOT + "a%20b\\", "imsmanifest.xml", { "a b/imsmanifest.xml": GOOD });
named("an escaped separator", ROOT, "d%5Cm.xml", { "d/m.xml": GOOD });
named("an escaped percent sign", ROOT, "a%2541.xml", { "a%41.xml": GOOD });
named("a plus sign", ROOT, "a+b.xml", { "a+b.xml": GOOD });
named("a bad escape", ROOT, "a%zz.xml", { "a%zz.xml": GOOD });
named("a percent sign near the end", ROOT, "a%4", { "a%4": GOOD });
named("a percent sign at the end", ROOT, "a%", { "a%": GOOD });
// Only the name: the replay's disk has none outside ASCII.
for (const [what, name] of [["a letter", "\u00e9.xml"], ["an escaped letter", "%E9.xml"], ["a character outside the BMP", "\ud83d\ude00.xml"], ["half of one", "a\ud83d.xml"], ["a byte order mark", "\ufeffa.xml"], ["an escaped NUL", "%00"]]) {
  add(`the decoded name of ${what}`, {}, [...clear, set("rootDirectory", "C:\\"), set("xmlFileName", name), make("m"), file]);
}
named("no folder set", undefined, "imsmanifest.xml", { "imsmanifest.xml": GOOD });
named("no name set", ROOT, undefined, { "imsmanifest.xml": GOOD });
named("an empty name", ROOT, "", { "imsmanifest.xml": GOOD });

// ---- What CheckerStateData keeps.
const two: Seed = { "a.xml": GOOD, "b.xml": "<b/>", "c.xml": "<c>" };
const then = (name: string, first: string, second: string): void =>
  add(name, two, [...clear, set("rootDirectory", ROOT), set("xmlFileName", first), ...run(), ...kept("d"), set("xmlFileName", second), ...run("n"), ...kept("k"), set("manifestDOM", "x")]);
then("another file after the manifest: the first document is kept", "a.xml", "b.xml");
then("the manifest after another file: the first document is kept", "b.xml", "a.xml");
then("the manifest after a broken file: no document is kept", "c.xml", "a.xml");
then("the manifest after a bad escape: its document is kept", "a%zz.xml", "a.xml");
add("one checker, checked twice", two, [...clear, set("rootDirectory", ROOT), set("xmlFileName", "b.xml"), ...run(), ...check("m"), set("xmlFileName", "a.xml"), ...check("m"), file, ...kept("d")]);
add("a result set to failed before the check", two, [...clear, set("rootDirectory", ROOT), set("xmlFileName", "a.xml"), make("m"), { get: "m", field: "mResult", as: "mr" }, call("mr", "setPackageCheckerPassed", "(Z)V", [false]), ...check("m")]);
add("manifestDOM set before", two, [...clear, set("rootDirectory", ROOT), set("xmlFileName", "a.xml"), set("manifestDOM", "x"), ...run(), ...kept("d")]);

for (const s of scenarios) s.steps.unshift({ contextLoader: "scenario" });

// The file stays ASCII: the names outside it as escapes.
console.log(JSON.stringify(scenarios, null, 1).replace(/[^\n -~]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")));
