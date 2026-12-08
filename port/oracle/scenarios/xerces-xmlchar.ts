/**
 * Call scenarios for Xerces's XMLChar (step 2 part (b) of docs/design/cp-xml.md), the members the SAX parse runs
 * (oracle/sax-touched.json). For oracle/call-oracle.js:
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
 */
import type { Scenario, Step } from "./messages.ts";

const XC = "org.apache.xerces.util.XMLChar";
const PREDICATES = ["isValid", "isInvalid", "isContent", "isSpace", "isNameStart", "isName", "isHighSurrogate"];
const POINTS = [
  -2147483648, -1, 0, 8, 9, 10, 13, 32, 38, 45, 48, 58, 60, 65, 93, 95, 0xb7, 0xd7ff, 0xd800, 0xdbff, 0xdc00, 0xdfff,
  0xe000, 0xfffd, 0xfffe, 0xffff, 0x10000, 0x10ffff, 0x110000, 2147483647,
];

const scenarios: Scenario[] = [];
scenarios.push({ name: "XMLChar: the static initializer's table", steps: [{ get: XC, field: "CHARS", canon: "bytes" }] });
for (const p of PREDICATES) {
  const steps: Step[] = POINTS.map((n) => ({ static: XC, method: p, desc: "(I)Z", args: [n] }));
  scenarios.push({ name: `XMLChar.${p}: at each branch point`, steps });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
