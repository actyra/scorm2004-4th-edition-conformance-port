// Differential parse search: loads the Joda cycle from two port copies (original, mutant), parses the same
// generated texts with each reached ISO formatter, and prints every text whose outcome (millis or exception
// text) differs. Deterministic: a fixed-seed generator.
// Usage: node --experimental-strip-types scripts/diff-parse.mjs <original port> <mutant port> <count>
// The mutant port is a copy of port/ (src/ is enough) with one defect planted; scripts/diff-plants.mjs
// plants each in turn. Cited by oracle/plants/joda-core.json's format equivalents (200000 draws, 112,747
// distinct texts).
import { pathToFileURL } from "node:url";
import { join } from "node:path";

const [origRoot, mutRoot, countArg] = process.argv.slice(2);
const count = Number(countArg ?? 200000);

async function load(root) {
  const sys = await import(pathToFileURL(join(root, "src/java/system.ts")).href);
  sys.setSystemProperty("user.timezone", "America/New_York");
  const cyc = await import(pathToFileURL(join(root, "src/org/joda/time/cycle.ts")).href);
  const iso = await import(pathToFileURL(join(root, "src/org/joda/time/format/ISODateTimeFormat.ts")).href);
  const I = iso.ISODateTimeFormat;
  const names = ["dateElementParser", "timeElementParser", "dateTimeParser", "date", "tTime", "dateTime", "yearMonthDay", "hourMinuteSecondMillis"];
  return names.map((n) => [n, I[n]()]);
}

const BASES = ["2005", "2005-10", "2005-10-08", "2005-W40", "2005-W40-6", "2005-281", "T12", "T12:34", "T12:34:56", "T12:34:56.789", "12", "12:34", "12:34:56", "12:34:56.789", "12:34:56,5",
  "2005-10-08T12", "2005-10-08T12:34", "2005-10-08T12:34:56", "2005-10-08T12:34:56.789", "2005-10-08T12:34:56.789Z", "2005-10-08T12:34:56.789+05:30", "2005-10-08T12:34:56-04:00",
  "2005-W40-6T12:34Z", "2005-281T12:34:56.789-05", "-0001-01-01", "2005-10-08T12:34:56.123456789+05:30:15"];
const ALPHABET = "0123456789-:T.WZ+,";
let seed = 12345;
const rnd = (n) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
  return ((x ^ (x >>> 14)) >>> 0) % n;
};
function generate() {
  let text = BASES[rnd(BASES.length)];
  const edits = 1 + rnd(3);
  for (let e = 0; e < edits; e++) {
    const pos = rnd(text.length + 1);
    const op = rnd(3);
    const ch = ALPHABET[rnd(ALPHABET.length)];
    if (op === 0) text = text.slice(0, pos) + ch + text.slice(pos);
    else if (op === 1 && text.length > 0) text = text.slice(0, pos) + text.slice(pos + 1);
    else text = text.slice(0, pos) + ch + text.slice(pos + 1);
  }
  return text;
}

// Both parse entry points, each in its own try so a throw in one does not hide the other: parseMillis, and
// parseDateTime's instant and zone (it builds its own bucket and reads the parsed zone back).
const thrown = (e) => "thr " + (e && typeof e.toString === "function" ? e.toString() : String(e));
function outcome(fmt, text) {
  let millis;
  try {
    millis = "ok " + String(fmt.parseMillis(text));
  } catch (e) {
    millis = thrown(e);
  }
  let dateTime;
  try {
    const d = fmt.parseDateTime(text);
    dateTime = "ok " + String(d.getMillis()) + " " + d.getZone().getID();
  } catch (e) {
    dateTime = thrown(e);
  }
  return `parseMillis ${millis}; parseDateTime ${dateTime}`;
}

const orig = await load(origRoot);
const mut = await load(mutRoot);
let diffs = 0;
const seen = new Set();
for (let k = 0; k < count; k++) {
  const text = generate();
  if (seen.has(text)) continue;
  seen.add(text);
  for (let f = 0; f < orig.length; f++) {
    const a = outcome(orig[f][1], text);
    const b = outcome(mut[f][1], text);
    if (a !== b) {
      diffs++;
      if (diffs <= 10) console.log(orig[f][0], JSON.stringify(text), "\n  orig:", a, "\n  mut: ", b);
    }
  }
}
console.log(`texts ${seen.size}, differing outcomes ${diffs}`);
