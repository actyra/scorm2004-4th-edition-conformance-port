/**
 * Call scenarios for org.adl.util.decode.decodeHandler, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/decode-handler.ts > oracle/scenarios/decode-handler.json
 *   npm run oracle -- call oracle/scenarios/decode-handler.json oracle/golden/decode-handler.json
 *
 * - The constructors, and the fields after each (the logger is never assigned).
 * - decodeName through decodeHandler(name, enc) and decode(name, enc) on one object: plain names, "%"
 *   escapes (hex in both cases, a sign, fullwidth and Arabic-Indic digits, a char decoded to "%" that is
 *   not decoded again), a "%" in the last two places, pairs that are not hex, chars a UTF-16 round trip
 *   changes (a lone surrogate, U+FFFE from "%-2"), the encodings UTF-16, UTF-16BE, an alias, and the
 *   unknown ones ("" from the no-argument constructor, "bogus"): mLogger.severe throws
 *   NullPointerException. null name or encoding.
 * - processWhitespace, encodeObjectiveID and decodeObjectiveID over case classes Java 8 decides with its
 *   own data (other-lowercase, letter numbers, titlecase, a supplementary letter), and their failures.
 */
import type { Scenario, Step } from "./messages.ts";

const DH = "org.adl.util.decode.decodeHandler";
const S = "Ljava/lang/String;";

const fields = (ref: string): Step[] => ["mEncodedFileName", "mDecodedFileName", "mEncoding", "mLogger"].map((field) => ({ get: ref, field }));
const decodeName = (ref: string): Step[] => [{ call: ref, method: "decodeName", desc: "()V", args: [] }, { call: ref, method: "getDecodedFileName", desc: `()${S}`, args: [] }, ...fields(ref)];
const decode = (ref: string, name: string | null, enc: string | null): Step[] => [{ call: ref, method: "decode", desc: `(${S}${S})${S}`, args: [name, enc] }, ...fields(ref)];
const stat = (method: string, arg: string | null): Step => ({ static: DH, method, desc: `(${S})${S}`, args: [arg] });

const NAMES: (string | null)[] = [
  "", "sco01", "resources/sco01.htm", "C:\\ADL\\Test Suite\\a b.htm", "a%20b", "%41%42%43", "%4a%4A%4b", "%25", "%2541", "%%41",
  "a%", "ab%", "ab%4", "%4", "%zz", "%g1", "% 1", "%-1", "%+f", "%-2", "%-f", "%00", "%7f", "%80", "%ff", "%0Ｆ", "%０ｆ", "%٣٣",
  "%İ1", "50%.htm", "%2", "a\ud800b", "\ud83d\ude00", "\ufeffa", "\ufffe", "a%25%32%30b", "%e9t%e9", "x%2Fy%5Cz", null,
];

const scenarios: Scenario[] = [];

// The constructors.
scenarios.push({
  name: "constructors",
  steps: [
    { new: DH, desc: "()V", args: [], as: "a" }, ...fields("a"), { call: "a", method: "getDecodedFileName", desc: `()${S}`, args: [] },
    { new: DH, desc: `(${S}${S})V`, args: ["x%41", "UTF-16"], as: "b" }, ...fields("b"),
    { new: DH, desc: `(${S}${S})V`, args: [null, null], as: "c" }, ...fields("c"),
  ],
});

// decodeName on a fresh object for each name and encoding.
for (const enc of ["UTF-16", "UTF-16BE", "unicode", "", "bogus", null]) {
  const steps: Step[] = [];
  NAMES.forEach((n, i) => {
    steps.push({ new: DH, desc: `(${S}${S})V`, args: [n, enc], as: `d${i}` }, ...decodeName(`d${i}`));
  });
  scenarios.push({ name: `decodeName, encoding ${JSON.stringify(enc)}`, steps });
}

// The no-argument constructor's empty name and encoding, then decode on the same object.
scenarios.push({
  name: "no-argument constructor, then decode",
  steps: [
    { new: DH, desc: "()V", args: [], as: "e" }, ...decodeName("e"),
    ...decode("e", "a%20b", "UTF-16"), ...decode("e", "c", "UTF-16"), ...decode("e", "ab%4", "UTF-16"), ...decode("e", "d", ""),
    ...decode("e", "%41", "UTF-16BE"), ...decode("e", null, "UTF-16"), ...decode("e", "f", null), ...decode("e", "g", "UTF-16"),
  ],
});

// decode on one object for every name.
scenarios.push({
  name: "decode on one object",
  steps: [{ new: DH, desc: "()V", args: [], as: "f" }, ...NAMES.flatMap((n) => decode("f", n, "UTF-16"))],
});

// The static helpers.
const WS: (string | null)[] = [null, "", " ", "a", "  a  ", "a%20%20b", "a   b", "\t a \t", "%2020", "a\u00a0b", "a%20", "%20a%20", "a \u0000 b", "a\n\nb", "%20%20%20"];
scenarios.push({ name: "processWhitespace", steps: WS.map((s) => stat("processWhitespace", s)) });

const IDS: (string | null)[] = [
  "", "abc", "ABC", "aB1_", "obj-01.primary", "ǅ", "ª", "º", "ʰ", "Ⅰ", "ⅰ", "ⓐ", "Ⓐ", "ß", "ẞ", "İ", "ı", "\ud801\udc00", "😀",
  "µ", "ꟸ", "ᴬ", "ⁱ", "a~b", "~", null,
];
scenarios.push({ name: "encodeObjectiveID", steps: IDS.map((s) => stat("encodeObjectiveID", s)) });

const ENCODED: (string | null)[] = [
  ...IDS.filter((s): s is string => s !== null).map((s) => {
    let k = "";
    for (const ch of s) k += ch.length === 2 ? "OO" : ch === ch.toUpperCase() && ch !== ch.toLowerCase() ? "U" : ch === ch.toLowerCase() && ch !== ch.toUpperCase() ? "L" : "O";
    return k + "~" + s;
  }),
  "abc", "UL~ab", "LU~AB", "U~ß", "L~İ", "UL~a", "~", "U~~", "O~x", "UU~ab~", "~~", "UL", "LL~ΣΣ", "U~ǆ", null,
];
scenarios.push({ name: "decodeObjectiveID", steps: ENCODED.map((s) => stat("decodeObjectiveID", s)) });

process.stdout.write(JSON.stringify(scenarios) + "\n");
