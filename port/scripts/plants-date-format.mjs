// Puts the plants for src/java/SimpleDateFormat.ts and TimeZone.getOffset into oracle/plants/jdk-shim.json
// (run against test/jdk-shim.test.ts), replacing any plant of the same name. The refusal plants are run
// and the kept-zone plant are run against test/date-format.test.ts (oracle/plants/date-format.json). Run from port/:
//   node scripts/plants-date-format.mjs
import { readFileSync, writeFileSync } from "node:fs";
const sdf = (name, from, to) => ({ name, file: "src/java/SimpleDateFormat.ts", from, to });
const tz = (name, from, to) => ({ name, file: "src/java/TimeZone.ts", from, to });
const shims = [
  sdf("format: no zone offset", "    const local = new Date(Number(millis) + this.zone.getOffset(millis));", "    const local = new Date(Number(millis));"),
  sdf("format: offset subtracted", "    const local = new Date(Number(millis) + this.zone.getOffset(millis));", "    const local = new Date(Number(millis) - this.zone.getOffset(millis));"),
  sdf("format: offset taken at the local time", "    const local = new Date(Number(millis) + this.zone.getOffset(millis));", "    const local = new Date(Number(millis) + this.zone.getOffset(millis + BigInt(this.zone.getOffset(millis))));"),
  sdf("y: two letters keep the full year", "        case \"y\": out += p.count === 2 ? pad(year % 100, 2) : pad(year, p.count); break;", "        case \"y\": out += pad(year, p.count); break;"),
  sdf("y: not padded", "        case \"y\": out += p.count === 2 ? pad(year % 100, 2) : pad(year, p.count); break;", "        case \"y\": out += p.count === 2 ? pad(year % 100, 2) : String(year); break;"),
  sdf("M: zero-based", "        case \"M\": out += pad(local.getUTCMonth() + 1, p.count); break;", "        case \"M\": out += pad(local.getUTCMonth(), p.count); break;"),
  sdf("k: midnight is 0", "        case \"k\": out += pad(local.getUTCHours() === 0 ? 24 : local.getUTCHours(), p.count); break;", "        case \"k\": out += pad(local.getUTCHours(), p.count); break;"),
  sdf("d: not padded", "        case \"d\": out += pad(local.getUTCDate(), p.count); break;", "        case \"d\": out += String(local.getUTCDate()); break;"),
  sdf("m: seconds", "        case \"m\": out += pad(local.getUTCMinutes(), p.count); break;", "        case \"m\": out += pad(local.getUTCSeconds(), p.count); break;"),
  sdf("s: not padded", "        case \"s\": out += pad(local.getUTCSeconds(), p.count); break;", "        case \"s\": out += String(local.getUTCSeconds()); break;"),
  sdf("S: padded to 3", "        default: out += pad(local.getUTCMilliseconds(), p.count); break; // S", "        default: out += pad(local.getUTCMilliseconds(), 3); break; // S"),
  sdf("pad: on the right", "    const pad = (v: number, count: number): string => String(v).padStart(count, \"0\");", "    const pad = (v: number, count: number): string => String(v).padEnd(count, \"0\");"),
  sdf("literals dropped", "        out += p.text;\n", ""),
  sdf("a run of one letter read as one letter", "      while (pattern[i + n] === c) n++;\n", ""),
  sdf("null pattern not refused", "    if (pattern === null) throwJava(\"NullPointerException\");\n", "    if (pattern === null) pattern = \"\";\n"),
  sdf("null date not refused", "    if (date === null) throwJava(\"NullPointerException\");\n", "    if (date === null) date = JavaDate.new$J(0n);\n"),
  tz("getOffset: custom sign ignored", "      const sign = this.id[3] === \"-\" ? -1 : 1;", "      const sign = 1;"),
  tz("getOffset: custom minutes ignored", "Number(this.id.substring(4, 6)) * 60 + Number(this.id.substring(7, 9))", "Number(this.id.substring(4, 6)) * 60"),
  tz("getOffset: the first segment always", "    return segs[lo][1];", "    return segs[0][1];"),
  tz("getOffset: the segment after", "      if (segs[mid][0] <= t) lo = mid;", "      if (segs[mid][0] < t) lo = mid;"),
];
const refusals = [
  sdf("zone read at format, not kept", "    const local = new Date(Number(millis) + this.zone.getOffset(millis));", "    const local = new Date(Number(millis) + JavaTimeZone.getDefault().getOffset(millis));"),
  sdf("month names allowed", "      if (!LETTERS.includes(c) || (c === \"M\" && n >= 3)) {", "      if (!LETTERS.includes(c)) {"),
  sdf("quotes copied", "      if (c === \"'\") throw new Error(`SimpleDateFormat: quoted text in \"${pattern}\" is not supported by the port`);\n", ""),
  tz("getOffset: no range check", "    if (date < BigInt(ZONE_RANGE_START) || date >= BigInt(ZONE_RANGE_END)) {", "    if (false) {"),
  tz("getOffset: the end of the range included", "date >= BigInt(ZONE_RANGE_END)) {", "date > BigInt(ZONE_RANGE_END)) {"),
  tz("getOffset: an unknown zone is UTC", "    if (segs === undefined) throw new Error(`TimeZone.getOffset is not supported by the port for ${this.id}: its offsets are not carried (src/java/ZoneOffsets.ts)`);", "    if (segs === undefined) return 0;"),
];
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set([...shims, ...refusals].map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shims];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
writeFileSync("oracle/plants/date-format.json", JSON.stringify({ plants: refusals, equivalent: [] }, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "date-format", refusals.length);
