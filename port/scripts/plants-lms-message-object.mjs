// Writes oracle/plants/lms-message-object.json, run against test/lms-message-object.test.ts: hand plants for
// every statement of LMSMessageObject (each field not set or set from the wrong argument, each constructor's
// delegated values moved, the clock read late or not at all, each getter returning another field, the
// declared serialVersionUID moved). Checks that every "from" occurs exactly once in its file. Equivalents are
// planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-message-object.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const m = p("src/org/adl/testsuite/rte/lms/comm/LMSMessageObject.ts");

const plants = [
  m("serialVersionUID: moved", R`serialVersionUID: bigint = 2n;`, R`serialVersionUID: bigint = 1n;`),
  m("init: the value not kept", R`    this.mValue = object;
    this.mFunction = string;`, R`    this.mFunction = string;`),
  m("init: the function not kept", R`    this.mValue = object;
    this.mFunction = string;`, R`    this.mValue = object;`),
  m("init: the function as the value", R`    this.mValue = object;
    this.mFunction = string;`, R`    this.mValue = string;
    this.mFunction = string;`),
  m("init: the clock not read", R`    this.mTimestamp = JavaDate.new$().getTime();`, R`    void JavaDate;`),
  m("init: the clock one off", R`    this.mTimestamp = JavaDate.new$().getTime();`, R`    this.mTimestamp = JavaDate.new$().getTime() + 1n;`),
  m("boolean: the boolean inverted", R`    this.init$SObject(string, String(bl)); // Boolean.toString(boolean)`, R`    this.init$SObject(string, String(!bl)); // Boolean.toString(boolean)`),
  m("boolean: the function dropped", R`    this.init$SObject(string, String(bl)); // Boolean.toString(boolean)`, R`    this.init$SObject("", String(bl)); // Boolean.toString(boolean)`),
  m("boolean: kept as a boolean", R`    this.init$SObject(string, String(bl)); // Boolean.toString(boolean)`, R`    this.init$SObject(string, bl); // Boolean.toString(boolean)`),
  m("string: null for the value", R`    this.init$SObject(string, "");`, R`    this.init$SObject(string, null);`),
  m("string: the function dropped", R`    this.init$SObject(string, "");`, R`    this.init$SObject("", "");`),
  m("command: null for the function", R`    this.init$SObject("", command);`, R`    this.init$SObject(null, command);`),
  m("command: not kept", R`    this.init$SObject("", command);`, R`    this.init$SObject("", null);`),
  m("results: null for the function", R`    this.init$SObject("", results);`, R`    this.init$SObject(null, results);`),
  m("results: not kept", R`    this.init$SObject("", results);`, R`    this.init$SObject("", null);`),
  m("getFunction: the value", R`  getFunction(): string | null {
    return this.mFunction;`, R`  getFunction(): string | null {
    return this.mValue as string | null;`),
  m("getTimestamp: zero", R`  getTimestamp(): bigint {
    return this.mTimestamp;`, R`  getTimestamp(): bigint {
    return 0n;`),
  m("getValue: the function", R`  getValue(): unknown {
    return this.mValue;`, R`  getValue(): unknown {
    return this.mFunction;`),
];

let bad = 0;
const names = new Set();
for (const pl of plants) {
  const n = readFileSync(pl.file, "utf8").split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-message-object.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/lms-message-object.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
