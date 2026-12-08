// Writes oracle/plants/lms-values.json, run against test/lms-values.test.ts: hand plants for every member of
// Activity, org.adl.testsuite.rte.lms.util.Result and PackageChecker (each initial value, each constructor's
// assignments dropped or crossed, each getter crossed with a neighbor, the command list read as a copy or
// without its null check) and for the harness pieces the scenarios added (an Iterator recorded by its items,
// the packageChecker double). Adds to oracle/plants/jdk-shim.json, run against test/jdk-shim.test.ts, the
// plants of LinkedList's new iterator and toString (src/java/collections.ts). Checks that every "from" occurs
// exactly once in its file. Equivalents are planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-values.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const A = "src/org/adl/testsuite/rte/lms/testcase/Activity.ts";
const U = "src/org/adl/testsuite/rte/lms/util/Result.ts";
const P = "src/org/adl/validator/packagechecker/PackageChecker.ts";
const D = "test/lib/doubles.ts";
const H = "test/lib/call-replay.ts";
const C = "src/java/collections.ts";
const p = (file, name, from, to) => ({ name, file, from, to });
const a = (name, from, to) => p(A, name, from, to);
const u = (name, from, to) => p(U, name, from, to);
const plants = [
  // Activity
  a("activity: name starts null", R`    this.mName = "";
`, ""),
  a("activity: questions key starts null", R`    this.mUIQuestionsKey = "";
`, ""),
  a("activity: answers start null", R`    this.mUIAnswers = "";
`, ""),
  a("activity: command list not made", R`    this.mCommandsKey = JavaArrayList.new$<unknown>();
`, ""),
  a("activity: instructions start null", R`    this.mCurrentUserInstructions = "";
  }`, R`  }`),
  a("activity: field initializers skipped by the default constructor", R`    // super(): java.lang.Object
    this.fields();
  }
  static new$(): Activity {`, R`    // super(): java.lang.Object
  }
  static new$(): Activity {`),
  a("activity: name not set", R`    this.mName = string;
`, ""),
  a("activity: questions key set from the answers", R`    this.mUIQuestionsKey = string2;`, R`    this.mUIQuestionsKey = string3;`),
  a("activity: answers not set", R`    this.mUIAnswers = string3;
`, ""),
  a("activity: command list not set", R`    this.mCommandsKey = list;
`, ""),
  a("activity: instructions not set", R`    this.mCurrentUserInstructions = string4;
`, ""),
  a("activity: getName returns the instructions", R`    return this.mName;`, R`    return this.mCurrentUserInstructions;`),
  a("activity: getUIQuestionsKey returns the answers", R`    return this.mUIQuestionsKey;`, R`    return this.mUIAnswers;`),
  a("activity: getUIAnswers returns the questions key", R`    return this.mUIAnswers;`, R`    return this.mUIQuestionsKey;`),
  a("activity: getCurrentUserInstructions returns the name", R`    return this.mCurrentUserInstructions;
  }
}`, R`    return this.mName;
  }
}`),
  a("activity: command list read as a copy made once", R`    const iterator = deref(this.mCommandsKey).iterator();`, R`    const copy = JavaArrayList.new$<unknown>();
    for (const it = deref(this.mCommandsKey).iterator(); it.hasNext(); ) copy.add(it.next());
    this.mCommandsKey = copy;
    const iterator = copy.iterator();`),
  a("activity: a null command list read as empty", R`    const iterator = deref(this.mCommandsKey).iterator();`, R`    const iterator = (this.mCommandsKey ?? JavaArrayList.new$<unknown>()).iterator();`),
  // lms util Result
  u("lms result: index starts 1", R`  private fields(): void {
    this.mIndex = 0;`, R`  private fields(): void {
    this.mIndex = 1;`),
  u("lms result: no-argument value null", R`    this.fields();
    this.mValue = "";
`, R`    this.fields();
`),
  u("lms result: no-argument error code null", R`    this.mErrorCode = "";
`, ""),
  u("lms result: no-argument type empty", R`    this.mErrorCode = "";
  }`, R`    this.mErrorCode = "";
    this.mType = "";
  }`),
  u("lms result: (S,S) value and code swapped", R`  private init$SS(string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;`, R`  private init$SS(string: string | null, string2: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string2;
    this.mErrorCode = string;`),
  u("lms result: (S,S,S) type not set", R`    this.mType = string3;
`, ""),
  u("lms result: (S,S,S) value not set", R`  private init$SSS(string: string | null, string2: string | null, string3: string | null): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
`, R`  private init$SSS(string: string | null, string2: string | null, string3: string | null): void {
    // super(): java.lang.Object
    this.fields();
`),
  u("lms result: (S,S,S) error code not set", R`    this.mErrorCode = string2;
    this.mType = string3;`, R`    this.mType = string3;`),
  u("lms result: (S,S,I) index not set", R`    this.mIndex = n;
`, ""),
  u("lms result: (S,S,I) index set before the initializer", R`  private init$SSI(string: string | null, string2: string | null, n: number): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;
    this.mIndex = n;`, R`  private init$SSI(string: string | null, string2: string | null, n: number): void {
    // super(): java.lang.Object
    this.mIndex = n;
    this.fields();
    this.mValue = string;
    this.mErrorCode = string2;`),
  u("lms result: (S,S,I) value not set", R`  private init$SSI(string: string | null, string2: string | null, n: number): void {
    // super(): java.lang.Object
    this.fields();
    this.mValue = string;
`, R`  private init$SSI(string: string | null, string2: string | null, n: number): void {
    // super(): java.lang.Object
    this.fields();
`),
  u("lms result: (S,S,I) error code not set", R`    this.mErrorCode = string2;
    this.mIndex = n;`, R`    this.mIndex = n;`),
  u("lms result: getValue returns the error code", R`    return this.mValue;`, R`    return this.mErrorCode;
  }
  private unusedValue(): string | null {
    return this.mValue;`),
  u("lms result: getErrorCode returns the value", R`  getErrorCode(): string | null {
    return this.mErrorCode;`, R`  getErrorCode(): string | null {
    return this.mValue;`),
  u("lms result: getType returns null", R`    return this.mType;`, R`    return null;`),
  u("lms result: getIndex returns 0", R`    return this.mIndex;`, R`    return 0;`),
  // PackageChecker
  p(P, "package checker: mResult starts set", R`  protected mResult: Result | null = null;`, R`  protected mResult: Result | null = {} as Result;`),
  // The harness pieces
  p(D, "double: packageChecker unknown", R`  else if (name === "packageChecker")`, R`  else if (name === "packageCheckers")`),
  p(D, "double: packageChecker's check returns a value", R`  override check(): Result | null {
    return null;`, R`  override check(): Result | null {
    return {} as Result;`),
  p(H, "harness: an Iterator not recorded by its items", R`  if (typeof it.hasNext === "function" && typeof it.next === "function") {`, R`  if (false) {`),
  p(H, "harness: an Iterator's items recorded raw", R`    while (i.hasNext()) items.push(record(i.next(), "L"));`, R`    while (i.hasNext()) items.push(i.next());`),
];
// LinkedList's iterator and toString, in src/java/collections.ts, against test/jdk-shim.test.ts.
const c = (name, from, to) => p(C, name, from, to);
const shimPlants = [
  c("linked list: add not counted as a change", R`    this.items.push(v);
    this.modCount++;
`, ""),
  c("linked list: removeFirst not counted as a change", R`    this.modCount++;
    return this.items.shift() as T;`, R`    return this.items.shift() as T;`),
  c("linked list: removeFirst counted before the empty check", R`    if (this.items.length === 0) throwJava("NoSuchElementException");
    this.modCount++;
    return this.items.shift() as T;`, R`    this.modCount++;
    if (this.items.length === 0) throwJava("NoSuchElementException");
    return this.items.shift() as T;`),
  c("linked list: iterator's change check dropped", R`        if (expected !== list.modCount) throwJava("ConcurrentModificationException");
`, ""),
  c("linked list: iterator's end checked before the change", R`        if (expected !== list.modCount) throwJava("ConcurrentModificationException");
        if (!(nextIndex < list.items.length)) throwJava("NoSuchElementException");`, R`        if (!(nextIndex < list.items.length)) throwJava("NoSuchElementException");
        if (expected !== list.modCount) throwJava("ConcurrentModificationException");`),
  c("linked list: iterator's end not checked", R`        if (!(nextIndex < list.items.length)) throwJava("NoSuchElementException");
`, ""),
  c("linked list: hasNext checks for a change", R`      hasNext: () => nextIndex < list.items.length,
      next: () => {
        if (expected !== list.modCount)`, R`      hasNext: () => {
        if (expected !== list.modCount) throwJava("ConcurrentModificationException");
        return nextIndex < list.items.length;
      },
      next: () => {
        if (expected !== list.modCount)`),
  c("linked list: hasNext off by one", R`      hasNext: () => nextIndex < list.items.length,
      next: () => {
        if (expected !== list.modCount)`, R`      hasNext: () => nextIndex <= list.items.length,
      next: () => {
        if (expected !== list.modCount)`),
  c("linked list: toString's self not named", R`      parts.push(self ? "(this Collection)" : javaStringValueOf(e));`, R`      parts.push(javaStringValueOf(self ? "self" : e));`),
  c("linked list: toString's separator without a space", R`    return "[" + parts.join(", ") + "]";`, R`    return "[" + parts.join(",") + "]";`),
  c("linked list: toString's null as empty", R`      parts.push(self ? "(this Collection)" : javaStringValueOf(e));`, R`      parts.push(self ? "(this Collection)" : e === null ? "" : javaStringValueOf(e));`),
];
let bad = 0;
for (const pl of [...plants, ...shimPlants]) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of [...plants, ...shimPlants]) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);
const EQUIV = {};
const kept = plants.filter((pl) => !(pl.name in EQUIV));
const out = { plants: kept, equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-values.json", JSON.stringify(out, null, 2) + "\n");
console.log(`plants ${out.plants.length} equivalent ${out.equivalent.length}`);
const SHIM_EQUIV = {};
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(shimPlants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => !(x.name in SHIM_EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => x.name in SHIM_EQUIV).map((x) => ({ name: x.name, reason: SHIM_EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", shimPlants.length - Object.keys(SHIM_EQUIV).length);
