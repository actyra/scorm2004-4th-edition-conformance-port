// Puts the plants for src/java/Date.ts (the host clock, new Date(), new Date(long), getTime) into
// oracle/plants/jdk-shim.json (run against test/jdk-shim.test.ts), replacing any plant of the same name.
// Run from port/:
//   node scripts/plants-clock.mjs
import { readFileSync, writeFileSync } from "node:fs";
const p = (name, from, to) => ({ name, file: "src/java/Date.ts", from, to });
const plants = [
  p("new Date(): the epoch, not the host clock", "    return new JavaDate(hostClock());", "    return new JavaDate(0n);"),
  p("new Date(): no refusal without a host clock", "    if (hostClock === null) throw new Error(\"new Date() is not supported by the port without a host clock (setHostClock)\");\n", "    if (hostClock === null) return new JavaDate(0n);\n"),
  p("new Date(): the clock read once and kept", "  static new$(): JavaDate {\n", "  private static kept: bigint | null = null;\n  static new$(): JavaDate {\n    if (hostClock !== null && JavaDate.kept !== null) return new JavaDate(JavaDate.kept);\n    if (hostClock !== null) JavaDate.kept = hostClock();\n"),
  p("new Date(long): the argument dropped", "    return new JavaDate(date);", "    return new JavaDate(0n);"),
  p("getTime(): through a double", "    return this.fastTime;", "    return BigInt(Number(this.fastTime));"),
  p("setHostClock: ignored", "  hostClock = clock;\n", ""),
];
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(plants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...plants];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length);
