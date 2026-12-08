// Writes oracle/plants/lms-info.json, run against test/lms-info.test.ts: plants for the statements of LMSInfo
// and LMSInfo$PrivilegedReadFile, and for what they reach in src/java that only this replay drives: the
// ObjectInputStream reader, JavaHashMap.fromStream's Java 8 rebuild, Class.getResourceAsStream's name
// resolution, ArrayList(Collection) and doPrivileged. Checks that every "from" occurs exactly once in its
// file. Equivalents are planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-lms-info.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const INFO = "src/org/adl/testsuite/rte/lms/util/LMSInfo.ts";
const OIS = "src/java/ObjectInputStream.ts";
const HM = "src/java/HashMap.ts";
const CL = "src/java/ClassLoader.ts";
const COL = "src/java/collections.ts";
const SEC = "src/java/security.ts";
const IO = "src/java/io.ts";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const i = p(INFO);
const o = p(OIS);

const plants = [
  // LMSInfo: the constructor's fields.
  i("init: mCTSHome", R`this.mCTSHome = "SCORM4ED_TS10ST_HOME";`, R`this.mCTSHome = "SCORM4ED_TS10ST_HOMe";`),
  i("init: mADLTitle", R`this.mADLTitle = "Advanced Distributed Learning (ADL)";`, R`this.mADLTitle = "Advanced Distributed Learning";`),
  i("init: mCTSName", R`this.mCTSName = "SCORM 2004 4<sup>th</sup> Edition Test Suite";`, R`this.mCTSName = "SCORM 2004 4th Edition Test Suite";`),
  i("init: mCTSVersion", R`this.mCTSVersion = "Version 1.0";`, R`this.mCTSVersion = "Version 1.1";`),
  i("init: mTestName", R`this.mTestName = "LMS Compliance Test";`, R`this.mTestName = "LMS Conformance Test";`),
  i("init: logger name", R`this.mLogger = Logger.getLogger("org.adl.util.debug.testsuite");`, R`this.mLogger = Logger.getLogger("org.adl.util.debug");`),
  i("init: mSelfAuditor", R`this.mSelfAuditor = "Self Test";`, R`this.mSelfAuditor = "Self-Test";`),
  i("init: mHashName", R`this.mHashName = "LMSTestCases.obj";`, R`this.mHashName = "LMSTestCases";`),
  i("init: no map", R`this.mAvailableTestCases = this.getTCHash();`, R`this.getTCHash();`),
  // getInstance and $clinit.
  i("getInstance: always new", R`if (LMSInfo.instance === null) {`, R`if (LMSInfo.instance === null || true) {`),
  i("getInstance: not kept", R`      LMSInfo.instance = LMSInfo.new$();
    }
    return LMSInfo.instance;`, R`      return LMSInfo.new$();
    }
    return LMSInfo.instance;`),
  i("clinit: kept between scenarios", R`  static $clinit(): void {
    LMSInfo.instance = null;
  }`, R`  static $clinit(): void {
  }`),
  // getTestCase.
  i("getTestCase: no resetState", R`    deref(lMSTestCase).resetState();
    return lMSTestCase;`, R`    return lMSTestCase;`),
  i("getTestCase: null for a missing name", R`    deref(lMSTestCase).resetState();
    return lMSTestCase;`, R`    lMSTestCase?.resetState();
    return lMSTestCase;`),
  // The getters.
  i("getTestPackageNames: sorted", R`return JavaArrayList.fromCollection(deref(this.mAvailableTestCases).keys());`, R`return JavaArrayList.fromCollection(deref(this.mAvailableTestCases).keys().sort());`),
  i("getCTSHome", R`  getCTSHome(): string {
    return "SCORM4ED_TS10ST_HOME";`, R`  getCTSHome(): string {
    return "SCORM4ED_TS10ST_HOMe";`),
  i("getADLTitle", R`  getADLTitle(): string {
    return "Advanced Distributed Learning (ADL)";`, R`  getADLTitle(): string {
    return "Advanced Distributed Learning";`),
  i("getCTSName", R`  getCTSName(): string {
    return "SCORM 2004 4<sup>th</sup> Edition Test Suite";`, R`  getCTSName(): string {
    return "SCORM 2004 4th Edition Test Suite";`),
  i("getCTSVersion", R`  getCTSVersion(): string {
    return "Version 1.0";`, R`  getCTSVersion(): string {
    return "Version 1.1";`),
  i("getNumOfTestCases: +1", R`return deref(this.mAvailableTestCases).size();`, R`return deref(this.mAvailableTestCases).size() + 1;`),
  i("getSelfAuditor", R`  getSelfAuditor(): string {
    return "Self Test";`, R`  getSelfAuditor(): string {
    return "Self-Test";`),
  i("getTestName", R`  getTestName(): string {
    return "LMS Compliance Test";`, R`  getTestName(): string {
    return "LMS Conformance Test";`),
  // getTCHash.
  i("getTCHash: no entering", R`    deref(this.mLogger).entering("LMSInfo", "getTCHash()");
`, ""),
  i("getTCHash: entering method", R`entering("LMSInfo", "getTCHash()")`, R`entering("LMSInfo", "getTCHash")`),
  i("getTCHash: entering class", R`entering("LMSInfo", "getTCHash()")`, R`entering("LMSInfo$PrivilegedReadFile", "getTCHash()")`),
  i("getTCHash: no exiting", R`    deref(this.mLogger).exiting("LMSInfo", "getTCHash():right after call to AccessController method");
`, ""),
  i("getTCHash: exiting text", R`exiting("LMSInfo", "getTCHash():right after call to AccessController method")`, R`exiting("LMSInfo", "getTCHash()")`),
  i("getTCHash: exiting after doPrivileged", R`    deref(this.mLogger).exiting("LMSInfo", "getTCHash():right after call to AccessController method");
    let map = javaCheckCast(javaDoPrivileged(privilegedReadFile), isHashMap, "java.util.HashMap");`, R`    let map = javaCheckCast(javaDoPrivileged(privilegedReadFile), isHashMap, "java.util.HashMap");
    deref(this.mLogger).exiting("LMSInfo", "getTCHash():right after call to AccessController method");`),
  // PrivilegedReadFile.run.
  i("run: another resource", R`javaClassGetResourceAsStream(LMSInfo$PrivilegedReadFile.$javaName, "LMSTestCases.obj")`, R`javaClassGetResourceAsStream(LMSInfo$PrivilegedReadFile.$javaName, "LMSTestCase.obj")`),
  i("run: absolute name", R`javaClassGetResourceAsStream(LMSInfo$PrivilegedReadFile.$javaName, "LMSTestCases.obj")`, R`javaClassGetResourceAsStream(LMSInfo$PrivilegedReadFile.$javaName, "/LMSTestCases.obj")`),
  i("run: null", R`      return objectInputStream.readObject();`, R`      objectInputStream.readObject();
      return null;`),

  // Class.getResourceAsStream's name resolution.
  p(CL)("resolveName: a leading slash kept", R`const path = name.startsWith("/") ? name.substring(1) :`, R`const path = name.startsWith("/") ? name :`),
  p(CL)("resolveName: no package", R`javaName.substring(0, javaName.lastIndexOf(".") + 1).replace(/\./g, "/") + name`, R`name`),
  p(CL)("resolveName: dots kept", R`javaName.substring(0, javaName.lastIndexOf(".") + 1).replace(/\./g, "/") + name`, R`javaName.substring(0, javaName.lastIndexOf(".") + 1) + name`),
  // doPrivileged and ArrayList(Collection).
  p(SEC)("doPrivileged: null", R`return deref(action).run();`, R`deref(action).run(); return null as T;`),
  p(COL)("fromCollection: reversed", R`l.items = [...elements];`, R`l.items = [...elements].reverse();`),
  p(COL)("fromCollection: empty", R`l.items = [...elements];`, R`l.items = [];`),

  // HashMap.readObject, Java 8.
  p(HM)("fromStream: capacity from the bucket count", R`m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));`, R`m.threshold = fc < 16 ? 16 : buckets;`),
  p(HM)("fromStream: capacity doubled", R`m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));`, R`m.threshold = fc < 16 ? 16 : 2 * tableSizeFor(Math.trunc(fc));`),
  p(HM)("fromStream: at least 32", R`m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));`, R`m.threshold = fc < 16 ? 32 : tableSizeFor(Math.trunc(fc));`),
  p(HM)("fromStream: default capacity", R`      if (entries.length > 0) {
        const fc`, R`      if (entries.length < 0) {
        const fc`),
  p(HM)("fromStream: reverse order", R`        m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));
      }
      for (const [k, v] of entries) m.put(k, v);`, R`        m.threshold = fc < 16 ? 16 : tableSizeFor(Math.trunc(fc));
      }
      for (const [k, v] of [...entries].reverse()) m.put(k, v);`),
  p(HM)("get: null key looked up", R`    if (key === null) return null;
    const e = this.findNode`, R`    const e = this.findNode`),

  // The stream reader.
  o("header: version 4 accepted", R`version !== 5`, R`version !== 4`),
  o("readObject: null is a string", R`if (tc === TC_NULL) return null;
    if (tc === TC_REFERENCE) return this.reference();`, R`if (tc === TC_NULL) return "null";
    if (tc === TC_REFERENCE) return this.reference();`),
  o("readObject: no references", R`    if (tc === TC_REFERENCE) return this.reference();
    if (tc === TC_STRING) return this.string();`, R`    if (tc === TC_STRING) return this.string();`),
  o("readObject: no long strings", R`    if (tc === TC_LONGSTRING) return this.longString();
`, ""),
  o("longString: no handle", R`    const s = this.in.readUTFBody(Number(utflen));
    this.handles.push(s);`, R`    const s = this.in.readUTFBody(Number(utflen));`),
  o("reference: off by one", R`this.handles[this.in.readInt() - BASE_WIRE_HANDLE]`, R`this.handles[this.in.readInt() - BASE_WIRE_HANDLE + 1]`),
  o("string: no handle", R`    const s = this.in.readUTF();
    this.handles.push(s);
    return s;
  }

  /** A field's`, R`    const s = this.in.readUTF();
    return s;
  }

  /** A field's`),
  o("classDesc: no handle reserved", R`    this.handles.push(null);
    const name = this.in.readUTF();`, R`    const name = this.in.readUTF();`),
  o("classDesc: field type not read", R`      if (code === "L" || code === "[") this.typeString();
      fields.push`, R`      fields.push`),
  o("object: handle after its fields", R`    const o = new c();
    this.handles.push(o);
    const values = this.fieldValues(desc);`, R`    const o = new c();
    const values = this.fieldValues(desc);
    this.handles.push(o);`),
  o("object: fields not assigned", R`      o[f.name] = values.get(f.name);`, R`      if (f.code !== "L") o[f.name] = values.get(f.name);`),
  o("fields: objects before primitives", R`    for (const f of desc.fields) {
      if (f.code === "Z")`, R`    for (const f of desc.fields) if (f.code === "L" || f.code === "[") values.set(f.name, this.readObject());
    for (const f of desc.fields) {
      if (f.code === "Z")`),
  o("fields: boolean inverted", R`values.set(f.name, this.in.readBoolean());`, R`values.set(f.name, !this.in.readBoolean());`),
  o("fields: int off by one", R`values.set(f.name, this.in.readInt());`, R`values.set(f.name, this.in.readInt() + 1);`),
  o("fields: float big-endian", R`getFloat32(0, true)`, R`getFloat32(0, false)`),
  o("blockInt: header length ignored", R`      this.blockLeft = this.in.readUnsignedByte();`, R`      this.in.readUnsignedByte();
      this.blockLeft = 8;`),
  o("hashMap: key and value swapped", R`      const k = this.readObject();
      entries.push([k, this.readObject()]);`, R`      const k = this.readObject();
      const v = this.readObject();
      entries.push([v, k]);`),
  o("hashMap: one mapping fewer", R`for (let i = 0; i < mappings; i++) {`, R`for (let i = 1; i < mappings; i++) {`),
  o("hashMap: buckets and mappings swapped", R`    const buckets = this.blockInt();
    const mappings = this.blockInt();`, R`    const mappings = this.blockInt();
    const buckets = this.blockInt();`),
  o("hashMap: handle not set", R`    this.handles[handle] = m;
    return m;`, R`    return m;`),
  o("arrayList: capacity not skipped", R`    this.blockInt();
    const list = JavaArrayList.new$<unknown>();`, R`    const list = JavaArrayList.new$<unknown>();`),
  o("arrayList: one element fewer", R`for (let i = 0; i < size; i++) list.add(this.readObject());`, R`for (let i = 1; i < size; i++) list.add(this.readObject());`),
  o("arrayList: handle not set", R`    this.handles[handle] = list;
    return list;`, R`    return list;`),
  // readUTFBody, shared by readUTF and TC_LONGSTRING.
  p(IO)("readUTFBody: one byte short", R`  readUTFBody(utflen: number): string {
    const bytearr = new Uint8Array(utflen);`, R`  readUTFBody(utflen: number): string {
    utflen = Math.max(0, utflen - 1);
    const bytearr = new Uint8Array(utflen);`),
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

// "The facts above" are the stream facts test/lms-testcases-stream.test.ts asserts over the carried
// LMSTestCases.obj (it counts them by wrapping the reader's methods): 188 HashMaps, each with a bucket count
// equal to Java 8's computed capacity (the test case map: 187 entries, 256 both ways; every other map under
// 12 entries); no null object value; back references only to strings, class descriptors and the 187
// Activities that are both an LMSTestCase's mAct and its list's first element; mDone the only boolean.
const MISSED = "Planted, run and missed 2026-12-07.";
const EQUIV = {
  "getTCHash: exiting after doPrivileged": `Nothing logs between the two places: run() logs only in its handlers, which are dead (the carried stream reads whole), and the reader logs nothing; so the records and their order are the same. ${MISSED}`,
  "resolveName: a leading slash kept": `The one caller, LMSInfo$PrivilegedReadFile.run, passes "LMSTestCases.obj", with no leading slash, so the branch that drops one never runs (the plant "run: absolute name" shows the other branch is checked). ${MISSED}`,
  "fromStream: capacity from the bucket count": `In this stream every HashMap's bucket count equals the capacity Java 8 computes from its mapping count (the facts above), so the two give the same table. ${MISSED}`,
  "fromStream: at least 32": `Only maps under 12 mappings take the 16 floor: the 187 instruction maps (the facts above), which are only read with get (LMSTestCase.getKey), and get finds a key whatever the capacity; the test case map, whose order is recorded, has 187 mappings and a capacity of 256. ${MISSED}`,
  "fromStream: default capacity": `Starting at 16, the 187 puts resize the table to 256, the capacity readObject allocates at once; Java 8's resize keeps each chain's order when it splits it, so every key ends in the same bucket after the same keys either way, and the iteration order is the same. ${MISSED}`,
  "readObject: null is a string": `The stream holds no null object value (the facts above): its TC_NULLs are all the empty superclass descriptors, which classDesc reads, not readObject. ${MISSED}`,
  "fields: boolean inverted": `The stream's only boolean is LMSTestCase.mDone (the facts above), and the only way to a test case, LMSInfo.getTestCase, runs resetState first, which sets mDone to false (and mIndex and mAct afresh) before anything reads it. ${MISSED}`,
  "hashMap: handle not set": `The stream holds no back reference to a HashMap (the facts above). Had it held one, the slot left at the INCOMPLETE marker would have been refused, so the miss itself shows there is none. ${MISSED}`,
  "arrayList: handle not set": `The stream holds no back reference to an ArrayList (the facts above); as for the HashMap, a reference would have met the INCOMPLETE marker and been refused. ${MISSED}`,
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-info.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/lms-info.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
