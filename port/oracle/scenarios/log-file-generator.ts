/**
 * Call scenarios for org.adl.logging.LogFileGenerator, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/log-file-generator.ts > oracle/scenarios/log-file-generator.json
 *   npm run oracle -- call oracle/scenarios/log-file-generator.json oracle/golden/log-file-generator.json
 *
 * Every scenario that names a log has its own folder ("files": true) as the environment variable, a seed of
 * the suite's TestSuite\xsl and TestSuite\images (or a part of it), and a pinned clock, since the folder and
 * log names carry the date ("yyyy-MM-dd_kk.mm.ssS" in America/New_York). Each step records the folders made
 * ("dirs") and the files copied into util\ ("files"). The class's four statics are read after the calls.
 * - getLogName: the types SCO, LMS and CP, detailed and summary; a second call (the folder kept, a new date);
 *   a second instance with another environment variable (the first folder kept); the clock at midnight (kk
 *   prints 24) and at a millisecond under 10 (S unpadded).
 * - Names: plain, "" (the log named by its type), null (NullPointerException in encode), a null type.
 * - Names encode changes: under SCO the resource ID from LaunchInfo (found, not found so "", and a SCO added
 *   with a null ID so "SCO"); under the other types "Manifest".
 * - checkForHttpAndFtp: a URL with "/" (the last piece), one with "\" (the last piece), "http:x" with neither
 *   (kept, so the folder name holds a ":" and the copies fail with the input left open).
 * - Names Windows refuses in a folder name ("?" and "<"): no folder, and the copies fail.
 * - copyRequiredFiles: files of 0, 1024 and 2049 bytes, a folder inside images (its copy fails), a file whose
 *   extension the harness records as text; xsl missing, images missing (the message names css).
 * - The test folder already there (no copy); setTestLogFolder before getLogName (no folder made), with null,
 *   and on an instance made with the no-argument constructor. getLogName is never called on that instance
 *   without setTestLogFolder first: its folder would be "null\TestSuite\..." under the oracle's working folder.
 * - encode called directly: every replaced character, 0x7f (kept) and chars over it (one, a surrogate pair,
 *   U+FFFF), the charsets UTF-16, UTF-16BE, "", "bogus" (both returned unchanged) and null, a null text.
 */
import type { Scenario, Step } from "./messages.ts";

const LFG = "org.adl.logging.LogFileGenerator";
const LI = "org.adl.testsuite.contentpackage.util.validator.LaunchInfo";
const S = "Ljava/lang/String;";

/** 2009-02-13 18:31:30.123 in New York: "2009-02-13_18.31.30123". */
const CLOCK = "1234567890123";
/** 2009-02-14 00:00:00.007 in New York: "2009-02-14_24.00.007". */
const MIDNIGHT = "1234587600007";
/** 2009-02-13 18:31:30.005 in New York: "2009-02-13_18.31.305". */
const SMALL_MS = "1234567890005";

const make = (env: string | null, as = "g"): Step => ({ new: LFG, desc: `(${S})V`, args: [env], as });
const make0 = (as: string): Step => ({ new: LFG, desc: "()V", args: [], as });
const logName = (g: string, type: string | null, test: string | null, detailed: boolean): Step => ({
  call: g, method: "getLogName", desc: `(${S}${S}Z)${S}`, args: [type, test, detailed],
});
const folder = (g: string): Step => ({ call: g, method: "getTestLogFolder", desc: `()${S}`, args: [] });
const setFolder = (g: string, f: string | null): Step => ({ call: g, method: "setTestLogFolder", desc: `(${S})V`, args: [f] });
const encode = (s: string | null, cs: string | null): Step => ({ static: LFG, method: "encode", desc: `(${S}${S})${S}`, args: [s, cs] });
const statics: Step[] = [
  { get: LFG, field: "mTestLogFolder" },
  { get: LFG, field: "mTestFolderCreated" },
  { get: LFG, field: "mTestFolderNameCreated" },
  { get: LFG, field: "mMANIFEST_NAME" },
];
/** The instance's fields after a call. */
const fields = (g: string): Step[] => [
  { get: g, field: "mDateTimeString" },
  { get: g, field: "mTestLogName" },
  { get: g, field: "mLogType" },
  { get: g, field: "mTestFileName" },
  { get: g, field: "mEnvironmentVariable" },
];
const launchInfo: Step = { static: LI, method: "getInstance", desc: `()L${LI.replace(/\./g, "/")};`, args: [], as: "li" };
const addSCO = (id: string | null, loc: string): Step => ({ call: "li", method: "addSCO", desc: `(${S}${S})Z`, args: [id, loc] });

const ENV = "${FILES}";
const XSL: Record<string, string | null> = {
  "TestSuite/xsl/detailed.xsl": "<xsl:stylesheet/>\n",
  "TestSuite/xsl/summary.css": "body { margin: 0 }\n",
  "TestSuite/xsl/notes.txt": "a file the harness records as text\n",
};
const IMAGES: Record<string, string | null> = {
  "TestSuite/images/empty.gif": "",
  "TestSuite/images/k1024.gif": "g".repeat(1024),
  "TestSuite/images/k2049.png": "p".repeat(2049),
  "TestSuite/images/sub/": null,
  "TestSuite/images/sub/inner.jpg": "j",
};
const SEED = { ...XSL, ...IMAGES };

const scenarios: Scenario[] = [];
/** A scenario with its own folder, the full seed (unless given) and the clock. */
function add(name: string, steps: Step[], seed: Record<string, string | null> = SEED, clock = CLOCK): void {
  scenarios.push({ name, files: true, seed, clock, steps });
}

add("SCO, a plain name, detailed, then a second call", [
  make(ENV), ...statics, folder("g"),
  logName("g", "SCO", "sco1.htm", true), ...fields("g"), ...statics, folder("g"),
  { clock: SMALL_MS }, logName("g", "SCO", "sco2.htm", false), ...fields("g"), ...statics,
]);

add("LMS, summary, a second instance keeps the first folder", [
  make(ENV), logName("g", "LMS", "API", false), ...fields("g"),
  make(ENV + "\\other", "h"), folder("h"), logName("h", "CP", "imsmanifest.xml", true), ...fields("h"), ...statics,
]);

add("CP at midnight (kk prints 24)", [make(ENV), logName("g", "CP", "imsmanifest.xml", true), ...fields("g"), ...statics], SEED, MIDNIGHT);

add("an empty name: the log named by its type", [make(ENV), logName("g", "CP", "", true), ...fields("g"), ...statics]);

add("a null name", [make(ENV), logName("g", "SCO", null, true), ...fields("g"), ...statics]);

add("a null type", [make(ENV), logName("g", null, "x.htm", true), ...fields("g"), ...statics]);

add("a null type with a name encode changes", [make(ENV), logName("g", null, "a#b", true), ...fields("g"), ...statics]);

add("SCO, a name encode changes, found in LaunchInfo", [
  launchInfo, addSCO("RES-0", "other.htm"), addSCO("RES-1", "100%25.htm"),
  make(ENV), logName("g", "SCO", "100%", true), ...fields("g"), ...statics,
]);

add("SCO, a name encode changes, not in LaunchInfo", [
  launchInfo, addSCO("RES-1", "100%25.htm"),
  make(ENV), logName("g", "SCO", "a&b", false), ...fields("g"), ...statics,
]);

add("SCO, a name encode changes, added with a null ID", [
  launchInfo, addSCO(null, "x%26y.htm"),
  make(ENV), logName("g", "SCO", "x&y", true), ...fields("g"), ...statics,
]);

add("SCO, a name over 0x7f, not in LaunchInfo", [make(ENV), logName("g", "SCO", "caf\u00e9", true), ...fields("g"), ...statics]);

add("LMS and CP, names encode changes: Manifest", [
  make(ENV), logName("g", "LMS", "{a}", true), ...fields("g"),
  logName("g", "CP", "b^c", false), ...fields("g"), ...statics,
]);

add("an http URL with /", [make(ENV), logName("g", "CP", "http://h/a/b.xml", true), ...fields("g"), ...statics]);

add("an ftp name with \\", [make(ENV), logName("g", "CP", "ftp:\\a\\b.xml", true), ...fields("g"), ...statics]);

add("http: with no separator: a colon in the folder name", [make(ENV), logName("g", "LMS", "http:x", true), ...fields("g"), ...statics]);

add("a ? in the name", [make(ENV), logName("g", "CP", "a?b.xml", true), ...fields("g"), ...statics]);

add("a < in the name", [make(ENV), logName("g", "CP", "a<b.xml", true), ...fields("g"), ...statics]);

add("xsl missing", [make(ENV), logName("g", "LMS", "API", true), ...fields("g"), ...statics], IMAGES);

add("images missing", [make(ENV), logName("g", "LMS", "API", true), ...fields("g"), ...statics], XSL);

add("nothing seeded", [make(ENV), logName("g", "LMS", "API", true), ...fields("g"), ...statics], {});

add("the test folder already there", [make(ENV), logName("g", "LMS", "API", false), ...fields("g"), ...statics], {
  ...SEED,
  "TestSuite/Logs/LMS/2009-02-13_18.31.30123-API/": null,
});

add("setTestLogFolder first", [
  make(ENV), setFolder("g", ENV + "\\mine\\"), ...statics, folder("g"),
  logName("g", "SCO", "sco1.htm", true), ...fields("g"), ...statics,
]);

add("setTestLogFolder null", [make(ENV), setFolder("g", null), logName("g", "LMS", "API", true), ...fields("g"), ...statics]);

add("the no-argument constructor", [
  make0("n"), folder("n"), ...fields("n"), ...statics,
  setFolder("n", ENV + "\\n\\"), logName("n", "CP", "imsmanifest.xml", false), ...fields("n"), ...statics,
]);

scenarios.push({
  name: "encode",
  steps: [
    encode("plain.htm", "UTF-16"),
    encode("%{}^&`#", "UTF-16"),
    encode("{%}", "UTF-16"),
    encode("a%20b", "UTF-16"),
    encode("a\u007fb caf\u00e9 \u0080 \u00ff \u0100", "UTF-16"),
    encode("\ud83d\ude00", "UTF-16"),
    encode("\uffff", "UTF-16"),
    encode("", "UTF-16"),
    encode("caf\u00e9#", "UTF-16BE"),
    encode("caf\u00e9#", ""),
    encode("caf\u00e9#", "bogus"),
    encode("caf\u00e9#", null),
    encode(null, "UTF-16"),
    encode(null, null),
  ],
});

console.log(JSON.stringify(scenarios, null, 1));
