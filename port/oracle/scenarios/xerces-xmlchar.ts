/**
 * Call scenarios for Xerces's XMLChar (step 2 of docs/design/cp-xml.md), the members step 2 needs
 * (scripts/sax-frontier.ts): those the SAX parse runs (oracle/sax-touched.json, part (b)) and those methods it
 * needs call (#117). For oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/xerces-xmlchar.ts > oracle/scenarios/xerces-xmlchar.json
 *   npm run oracle -- call oracle/scenarios/xerces-xmlchar.json oracle/golden/xerces-xmlchar.json
 *
 * - The static initializer's whole table: CHARS read once (canon "bytes"), all 65,536 bytes, so every mask's
 *   bit for every character is compared, including the masks no translated predicate reads yet.
 * - Each of the seven predicates at the points where its branches part: Integer.MIN_VALUE and -1 (a
 *   negative index: ArrayIndexOutOfBoundsException from the table read, where the predicate reads it), 0, the
 *   characters on both sides of each mask (tab, LF, CR, space, '-', '0', ':', 'A', ']', '<', '&'), the
 *   surrogate bounds, U+FFFD to U+FFFF, U+10000, U+10FFFF, U+110000 and Integer.MAX_VALUE.
 * - The four int predicates #117 adds (isLowSurrogate, isSupplemental, isMarkup, isPubid) at the same points and
 *   '%', the one markup character the others do not name, and the public id characters on both sides of each
 *   of its ranges.
 * - highSurrogate and lowSurrogate (a char return, recorded as its one-character string) at the supplementary
 *   bounds and on both sides of a 1,024-code-point block, and where the int subtraction wraps; supplemental
 *   for surrogate pairs and for chars outside the surrogates, which it does not check.
 * - isValidName and isValidNmtoken: null (NullPointerException), the empty string, and a first and a later
 *   character that does and does not start or continue a name.
 */
import type { Scenario, Step } from "./messages.ts";

const XC = "org.apache.xerces.util.XMLChar";
const PREDICATES = ["isValid", "isInvalid", "isContent", "isSpace", "isNameStart", "isName", "isHighSurrogate"];
const POINTS = [
  -2147483648, -1, 0, 8, 9, 10, 13, 32, 38, 45, 48, 58, 60, 65, 93, 95, 0xb7, 0xd7ff, 0xd800, 0xdbff, 0xdc00, 0xdfff,
  0xe000, 0xfffd, 0xfffe, 0xffff, 0x10000, 0x10ffff, 0x110000, 2147483647,
];

const MORE_PREDICATES = ["isLowSurrogate", "isSupplemental", "isMarkup", "isPubid"];
const MORE_POINTS = [...POINTS, 33, 34, 37, 39, 59, 61, 62, 63, 64, 90, 91, 96, 97, 122, 123].sort((a, b) => a - b);
const SURROGATE_POINTS = [-2147483648, -1, 0, 0xffff, 0x10000, 0x103ff, 0x10400, 0x10ffff, 0x110000, 2147483647];
const PAIRS: [number, number][] = [[0xd800, 0xdc00], [0xd800, 0xdfff], [0xdbff, 0xdc00], [0xdbff, 0xdfff], [0, 0], [0x41, 0x42], [0xffff, 0xffff]];
const NAMES = [null, "", "a", "_", ":x", "-a", "1", ".", "a-", "a.1", "a b", "ab<", "\u00b7", "a\u00b7"];

const scenarios: Scenario[] = [];
scenarios.push({ name: "XMLChar: the static initializer's table", steps: [{ get: XC, field: "CHARS", canon: "bytes" }] });
for (const p of PREDICATES) {
  const steps: Step[] = POINTS.map((n) => ({ static: XC, method: p, desc: "(I)Z", args: [n] }));
  scenarios.push({ name: `XMLChar.${p}: at each branch point`, steps });
}

for (const p of MORE_PREDICATES) {
  const steps: Step[] = MORE_POINTS.map((n) => ({ static: XC, method: p, desc: "(I)Z", args: [n] }));
  scenarios.push({ name: `XMLChar.${p}: at each branch point`, steps });
}
scenarios.push({
  name: "XMLChar.highSurrogate, lowSurrogate and supplemental",
  steps: [
    ...SURROGATE_POINTS.flatMap((n): Step[] => [
      { static: XC, method: "highSurrogate", desc: "(I)C", args: [n] },
      { static: XC, method: "lowSurrogate", desc: "(I)C", args: [n] },
    ]),
    ...PAIRS.map(([h, l]): Step => ({ static: XC, method: "supplemental", desc: "(CC)I", args: [h, l] })),
  ],
});
for (const m of ["isValidName", "isValidNmtoken"]) {
  scenarios.push({ name: `XMLChar.${m}`, steps: NAMES.map((s): Step => ({ static: XC, method: m, desc: "(Ljava/lang/String;)Z", args: [s] })) });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
