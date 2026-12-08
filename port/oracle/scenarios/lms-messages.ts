/**
 * Call scenarios for org.adl.testsuite.rte.lms.util.LMSMessages, for oracle/call-oracle.js with the LMS test
 * applet's jars ("archive": "lms"), which hold the class and its three property bundles.
 *
 *   node --experimental-strip-types oracle/scenarios/lms-messages.ts > oracle/scenarios/lms-messages.json
 *   npm run oracle -- call oracle/scenarios/lms-messages.json oracle/golden/lms-messages.json
 *
 * - Every key of the three bundles through getString(category, key), in file order (the keys are listed
 *   from the carried files; the values come from the original), then unknown and empty categories and keys.
 * - Each formatting form: one, two and three values, a boolean form with the values taken as they are, an
 *   int, a String[] of none, one and four values, a null array, a null value; values holding '$', '\',
 *   both doubled, "$1", a trailing '\', "p2" (put in again by the next pass), 999 and 1000 chars; missing
 *   keys that hold "p1" once and twice; an unknown category.
 * - Locales: the default, en_US and fr_FR built, a null locale (the load fails, and the strings after it are
 *   empty until the locale is set again), setLocale on the instance, and de_DE, first seen by a formatting
 *   form.
 * The singleton persists from one scenario to the next in both the oracle's JVM and the replay's process;
 * every scenario starts with getInstance, which sets the locale again.
 */
import type { Scenario, Step } from "./messages.ts";
import { carriedLatin1 } from "../../src/resources/carried.ts";
import { parseProperties } from "../../src/java/properties.ts";
import commands from "../../src/resources/org/adl/testsuite/rte/lms/properties/commands.properties.ts";
import instructions from "../../src/resources/org/adl/testsuite/rte/lms/properties/Instructions.properties.ts";
import userinterface from "../../src/resources/org/adl/testsuite/rte/lms/properties/userinterface.properties.ts";

const LM = "org.adl.testsuite.rte.lms.util.LMSMessages";
const LM_D = `L${LM.replace(/\./g, "/")};`;
const S = "Ljava/lang/String;";
const LOC = "Ljava/util/Locale;";
const BUNDLES: [string, string][] = [
  ["commands", carriedLatin1(commands)],
  ["Instructions", carriedLatin1(instructions)],
  ["userinterface", carriedLatin1(userinterface)],
];

const getInstance: Step = { static: LM, method: "getInstance", desc: `()${LM_D}`, args: [], as: "m" };
const withLocale = (ref: string | null): Step => ({ static: LM, method: "getInstance", desc: `(${LOC})${LM_D}`, args: [ref === null ? null : { ref }], as: "m" });
const locale = (lang: string, country: string, as: string): Step => ({ new: "java.util.Locale", desc: `(${S}${S})V`, args: [lang, country], as });
const get = (cat: string | null, key: string | null): Step => ({ call: "m", method: "getString", desc: `(${S}${S})${S}`, args: [cat, key] });
const get1 = (cat: string | null, key: string | null, a: string | null): Step => ({ call: "m", method: "getString", desc: `(${S}${S}${S})${S}`, args: [cat, key, a] });
const get2 = (cat: string | null, key: string | null, a: string | null, b: string | null): Step => ({ call: "m", method: "getString", desc: `(${S}${S}${S}${S})${S}`, args: [cat, key, a, b] });
const get2z = (cat: string | null, key: string | null, a: string | null, b: string | null, bl: boolean): Step => ({ call: "m", method: "getString", desc: `(${S}${S}${S}${S}Z)${S}`, args: [cat, key, a, b, bl] });
const get3 = (cat: string | null, key: string | null, a: string | null, b: string | null, c: string | null): Step => ({ call: "m", method: "getString", desc: `(${S}${S}${S}${S}${S})${S}`, args: [cat, key, a, b, c] });
const getI = (cat: string | null, key: string | null, a: string | null, n: number): Step => ({ call: "m", method: "getString", desc: `(${S}${S}${S}I)${S}`, args: [cat, key, a, n] });
const getA = (cat: string | null, key: string | null, a: (string | null)[] | null, bl: boolean): Step => ({ call: "m", method: "getString", desc: `(${S}${S}[${S}Z)${S}`, args: [cat, key, a, bl] });

// Keys that hold "p1" only, "p2" (and so "p1"), and "p3", from the carried files.
const instr = parseProperties(BUNDLES[1][1]);
const keyWith = (re: RegExp, not?: RegExp): string => {
  const k = [...instr].find(([, v]) => re.test(v) && (not === undefined || !not.test(v)));
  if (k === undefined) throw new Error("no Instructions key for " + re);
  return k[0];
};
const P1 = keyWith(/p1/, /p[23]/);
const P2 = keyWith(/p2/, /p3/);
const P3 = keyWith(/p3/);

const long999 = "x".repeat(999);
const long1000 = "y".repeat(1000);
const odd = ["V", "a$b", "a\\b", "$1", "\\", "a\\$b", "a$$b", "a\\\\b", "$\\$", "p2", "", long999, long1000];

const scenarios: Scenario[] = [
  {
    name: "every key, the default locale",
    archive: "lms",
    steps: [
      getInstance,
      ...BUNDLES.flatMap(([cat, text]) => [...parseProperties(text).keys()].map((k) => get(cat, k))),
      get("commands", "nope"), get("Instructions", "p1x"), get("Commands", "tar"), get("other", "tar"),
      get("", "tar"), get(null, "tar"), get("commands", ""), get("commands", null), get(null, null),
      get("commands", "!tar!"), get("commands", " tar"), get("commands.properties", "tar"),
    ],
  },
  {
    name: "the formatting forms",
    archive: "lms",
    steps: [
      getInstance,
      ...odd.map((v) => get1("Instructions", P1, v)),
      get1("Instructions", P1, null),
      get1("commands", "tar", "T"),
      get1("Instructions", P2, "A"),
      ...odd.map((v) => get2("Instructions", P2, v, "B")),
      get2("Instructions", P2, "A", null),
      get2("Instructions", P2, null, "B"),
      get2("Instructions", P2, "p2", "p1"),
      ...["V", "a$b", "$1", "$", "\\", "a\\b", "a\\$b", "${x}"].flatMap((v) => [get2z("Instructions", P2, v, "B", true), get2z("Instructions", P2, v, "B", false)]),
      get2z("Instructions", P2, "A", null, true),
      ...[["A", "B", "C"], ["$1", "\\", "C"], [null, "B", "C"], ["A", "B", null]].map(([a, b, c]) => get3("Instructions", P3, a, b, c)),
      ...[0, 42, -7, 2147483647, -2147483648].map((n) => getI("Instructions", P2, "A", n)),
      getI("Instructions", P2, null, 1),
      getI("Instructions", P2, "a$b", 1),
      getI("Instructions", P2, "a\\b", 1),
      getA("Instructions", P3, [], false),
      getA("Instructions", P3, ["one"], false),
      getA("Instructions", P3, ["1", "2", "3", "4"], false),
      getA("Instructions", P3, ["1", null, "3"], false),
      getA("Instructions", P3, ["$1", "2", "3"], true),
      getA("Instructions", P3, ["a$b"], false),
      getA("Instructions", P3, null, false),
      getA("Instructions", P3, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"], false),
      get1("Instructions", "xp1y", "V"),
      get1("Instructions", "p1p1", "V"),
      get2("Instructions", "p1p2", "A", "B"),
      get1("other", P1, "V"),
      get1("", P1, "V"),
      getA("other", P1, null, false),
      getA("Instructions", "missing", null, false),
    ],
  },
  {
    name: "locales",
    archive: "lms",
    steps: [
      locale("fr", "FR", "fr"),
      locale("en", "US", "en"),
      withLocale("fr"),
      get("commands", "tar"),
      get1("Instructions", P1, "V"),
      withLocale("en"),
      get("userinterface", "toc.visible"),
      getInstance,
      get("commands", "tar"),
      withLocale(null),
      { call: "m", method: "getString", desc: `(${S}${S})${S}`, args: ["commands", "tar"] },
      get("commands", "tar"),
      get1("Instructions", P1, "V"),
      get("other", "tar"),
      { call: "m", method: "setLocale", desc: `(${LOC})V`, args: [{ ref: "fr" }] },
      get("commands", "tar"),
      withLocale(null),
      get1("Instructions", P1, "V"),
      getInstance,
      get("commands", "tar"),
      get("Instructions", P1),
      // A caller keeps the instance a null locale broke; the next getInstance() sets the locale on that same
      // instance, so the kept reference reads the bundles again.
      { static: LM, method: "getInstance", desc: `(${LOC})${LM_D}`, args: [null], as: "kept" },
      { call: "kept", method: "getString", desc: `(${S}${S})${S}`, args: ["commands", "tar"] },
      { call: "kept", method: "getString", desc: `(${S}${S})${S}`, args: ["commands", "tar"] },
      getInstance,
      { call: "kept", method: "getString", desc: `(${S}${S})${S}`, args: ["commands", "tar"] },
      // A locale not seen before, whose first call is a formatting form: that form loads the bundles itself.
      locale("de", "DE", "de"),
      withLocale("de"),
      get1("Instructions", P1, "V"),
    ],
  },
];

console.log(JSON.stringify(scenarios, null, 1));
