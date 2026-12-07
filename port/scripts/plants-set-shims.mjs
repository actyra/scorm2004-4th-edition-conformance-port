// Writes oracle/plants/launch-data.json, message-converter.json, checker-state-data.json and
// metadata-launch-data.json, each run against the test of the same name: hand plants for every statement
// of LaunchData, MessageConverter, CheckerStateData and MetadataLaunchData (each field's start value, each
// setter and getter crossed, each test crossed or dropped, each call dropped, each dereference whose loss
// shows). Adds to oracle/plants/jdk-shim.json, run against test/jdk-shim.test.ts, the plants of the
// HashMap / HashSet iteration order this PR adds (src/java/collections.ts). Checks that every "from" occurs
// exactly once in its file. Equivalents are planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-set-shims.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const LD = "src/org/adl/testsuite/contentpackage/util/validator/LaunchData.ts";
const MC = "src/org/adl/util/MessageConverter.ts";
const CSD = "src/org/adl/validator/util/CheckerStateData.ts";
const MLD = "src/org/adl/testsuite/contentpackage/util/validator/MetadataLaunchData.ts";
const COL = "src/java/collections.ts";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const ld = p(LD);
const mc = p(MC);
const csd = p(CSD);
const mld = p(MLD);
const col = p(COL);

const STRINGS = ["OrganizationIdentifier", "ItemIdentifier", "ResourceIdentifier", "ManifestXMLBase", "ResourcesXMLBase", "ResourceXMLBase", "Parameters", "PersistState", "Location", "SCORMType", "ItemTitle", "DataFromLMS", "TimeLimitAction", "MinNormalizedMeasure", "AttemptAbsoluteDurationLimit", "CompletionThreshold", "ObjectivesList"];
const BOOLS = ["Previous", "Continue", "Exit", "ExitAll", "Abandon", "SuspendAll"];

const ldPlants = [
  ...BOOLS.map((b) => ld(`new: m${b} starts true`, `    this.m${b} = false;\n`, `    this.m${b} = true;\n`)),
  ld("new: another logger", R`Logger.getLogger("org.adl.util.debug.validator")`, R`Logger.getLogger("org.adl.util.debug")`),
  ...STRINGS.map((s) => ld(`new: m${s} starts null`, `    this.m${s} = "";\n`, `    this.m${s} = null;\n`)),
  ld("new: no data map list", R`    this.mDataMapDataList = JavaArrayList.new$<unknown>();`, R`    this.mDataMapDataList = null;`),
  ...STRINGS.map((s) => ld(`set${s}: ignored`, `  set${s}(string: string | null): void {\n    this.m${s} = string;`, `  set${s}(string: string | null): void {\n    void string;`)),
  ...BOOLS.map((b) => ld(`set${b}: ignored`, `  set${b}(bl: boolean): void {\n    this.m${b} = bl;`, `  set${b}(bl: boolean): void {\n    void bl;`)),
  ...STRINGS.map((s, i) => ld(`get${s}: another field`, `  get${s}(): string | null {\n    return this.m${s};`, `  get${s}(): string | null {\n    return this.m${STRINGS[(i + 1) % STRINGS.length]};`)),
  ...BOOLS.map((b) => ld(`get${b}: negated`, `  get${b}(): boolean {\n    return this.m${b};`, `  get${b}(): boolean {\n    return !this.m${b};`)),
  // getXMLBase
  ld("xmlbase: a null manifest part read as \"null\"", R`    const stringBuffer = JavaStringBuffer.new$S(this.mManifestXMLBase);`, R`    const stringBuffer = JavaStringBuffer.new$S(String(this.mManifestXMLBase));`),
  ld("xmlbase: the buffer compared by its text (first)", R`    if (!(javaEquals(stringBuffer, "") || deref(this.mResourcesXMLBase) === ""`, R`    if (!(stringBuffer.toString() === "" || deref(this.mResourcesXMLBase) === ""`),
  ld("xmlbase: the buffer compared by its text (second)", R`    if (!(javaEquals(stringBuffer, "") || deref(this.mResourceXMLBase) === ""`, R`    if (!(stringBuffer.toString() === "" || deref(this.mResourceXMLBase) === ""`),
  ld("xmlbase: a null resources part not dereferenced", R`deref(this.mResourcesXMLBase) === ""`, R`this.mResourcesXMLBase === ""`),
  ld("xmlbase: a null resource part not dereferenced", R`deref(this.mResourceXMLBase) === ""`, R`this.mResourceXMLBase === ""`),
  ld("xmlbase: an empty resources part gets a slash", R`deref(this.mResourcesXMLBase) === "" ||`, R`false ||`),
  ld("xmlbase: an empty resource part gets a slash", R`deref(this.mResourceXMLBase) === "" ||`, R`false ||`),
  ld("xmlbase: a second slash after the manifest part", R`deref(this.mResourcesXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {`, R`deref(this.mResourcesXMLBase) === "")) {`),
  ld("xmlbase: a second slash after the resources part", R`deref(this.mResourceXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {`, R`deref(this.mResourceXMLBase) === "")) {`),
  ld("xmlbase: the resources part left out", R`    stringBuffer.append(this.mResourcesXMLBase);
`, ""),
  ld("xmlbase: the resource part left out", R`    stringBuffer.append(this.mResourceXMLBase);
`, ""),
  ld("xmlbase: a backslash for the slash", R`deref(this.mResourcesXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {
      stringBuffer.append("/");`, R`deref(this.mResourcesXMLBase) === "" || stringBuffer.toString().endsWith("/"))) {
      stringBuffer.append("\\");`),
  // getLaunchLine
  ld("launch: no slash after the xml:base", R`    if (!(string3 === "") && !string3.endsWith("/")) {
      string3 = string3 + "/";`, R`    if (!(string3 === "") && !string3.endsWith("/")) {
      string3 = string3 + "";`),
  ld("launch: a slash after an empty xml:base", R`    if (!(string3 === "") && !string3.endsWith("/")) {`, R`    if (!string3.endsWith("/")) {`),
  ld("launch: a null parameter text not dereferenced", R`    if (!(deref(string2) === "")) {`, R`    if (!(string2 === "")) {`),
  ld("launch: one leading separator stripped", R`      while (deref(string2).startsWith("?") || deref(string2).startsWith("&")) {`, R`      if (deref(string2).startsWith("?") || deref(string2).startsWith("&")) {`),
  ld("launch: a leading '&' kept", R` || deref(string2).startsWith("&")) {`, R`) {`),
  ld("launch: a fragment treated as a query", R`      if (deref(string2).startsWith("#")) {`, R`      if (deref(string2).startsWith("##")) {`),
  ld("launch: the fragment kept after a '#' location", R`        if (deref(string).indexOf("#") !== -1) {
          return decodeHandler2.decode(string3 + string, "UTF-16");`, R`        if (deref(string).indexOf("#") !== -1) {
          return decodeHandler2.decode(string3 + string, "UTF-16") + string2;`),
  ld("launch: the fragment dropped after any location", R`        return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
      }`, R`        return String(decodeHandler2.decode(string3 + string, "UTF-16"));
      }`),
  ld("launch: '&' and '?' swapped", R`javaConcat(deref(string), "&") : javaConcat(deref(string), "?")`, R`javaConcat(deref(string), "?") : javaConcat(deref(string), "&")`),
  ld("launch: no separator before the parameters", R`      string = deref(string).indexOf("?") !== -1 ? javaConcat(deref(string), "&") : javaConcat(deref(string), "?");
`, ""),
  ld("launch: the parameters decoded too", R`    return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
  }`, R`    return String(decodeHandler2.decode(string3 + string + string2, "UTF-16"));
  }`),
  ld("launch: not decoded", R`    return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
  }`, R`    return string3 + string + string2;
  }`),
  ld("launch: the xml:base left out", R`    return String(decodeHandler2.decode(string3 + string, "UTF-16")) + string2;
  }`, R`    return String(decodeHandler2.decode(string, "UTF-16")) + string2;
  }`),
  ld("datamap: get gives null", R`    return this.mDataMapDataList;`, R`    return null;`),
  ld("datamap: set ignored", R`    this.mDataMapDataList = list;`, R`    void list;`),
];

const mcPlants = [
  mc("new: another logger for the converter", R`Logger.getLogger("org.adl.util.debug.testsuite")`, R`Logger.getLogger("org.adl.util.debug")`),
  mc("new: the folder ignored", R`    this.mLogFolder = string;`, R`    this.mLogFolder = "";`),
  mc("convert: no entering record", R`    deref(this.mLogger).entering("MessageConverter", "convertToLogMessage()");
`, ""),
  mc("convert: no finest record", R`    deref(this.mLogger).finest("inMsg is: " + string, at("convertToLogMessage"));
`, ""),
  mc("convert: the fine record at finest", R`    deref(this.mLogger).fine("returning msgType: "`, R`    deref(this.mLogger).finest("returning msgType: "`),
  mc("convert: the fine record without the text", R` + " msgText: " + deref(logMessage).getMessageText(), at(`, R`, at(`),
  mc("convert: no exiting record", R`    deref(this.mLogger).exiting("MessageConverter", "convertToLogMessage()");
`, ""),
  mc("convert: a null line not dereferenced", R`    if (deref(string).startsWith("<header")) {`, R`    if (string?.startsWith("<header")) {`),
  mc("convert: headers not recognized", R`    if (deref(string).startsWith("<header")) {`, R`    if (deref(string).startsWith("<head ")) {`),
  mc("convert: messages not recognized", R`    } else if (deref(string).startsWith("<message")) {`, R`    } else if (deref(string).startsWith("<mess ")) {`),
  mc("convert: links not recognized", R`    } else if (deref(string).startsWith("<link")) {`, R`    } else if (deref(string).startsWith("<link ")) {`),
  mc("convert: others not recognized", R`    } else if (deref(string).startsWith("<other")) {`, R`    } else if (deref(string).startsWith("<other ")) {`),
  mc("convert: an unknown line gives no message and no failure", R`    deref(this.mLogger).fine("returning msgType: " + deref(logMessage).getMessageType()`, R`    if (logMessage !== null) deref(this.mLogger).fine("returning msgType: " + deref(logMessage).getMessageType()`),
  mc("header: head typed 13", R`      n = 10;
    } else if (string.indexOf('type="warn') > 0) {
      n = 14;`, R`      n = 13;
    } else if (string.indexOf('type="warn') > 0) {
      n = 14;`),
  mc("header: warn typed 1", R`      n = 14;
    } else if (string.indexOf('type="info') > 0) {
      n = 13;`, R`      n = 1;
    } else if (string.indexOf('type="info') > 0) {
      n = 13;`),
  mc("header: info typed 0", R`      n = 13;
    }
    const string2 = this.getMessageText(string, 1);`, R`      n = 0;
    }
    const string2 = this.getMessageText(string, 1);`),
  mc("header: an unknown type typed 10", R`  private parseHeader(string: string): LogMessage {
    let n = -1;`, R`  private parseHeader(string: string): LogMessage {
    let n = 10;`),
  mc("header: a type at the start counted", R`    if (string.indexOf('type="head') > 0) {`, R`    if (string.indexOf('type="head') >= 0) {`),
  mc("message: warn typed 14", R`      n = 1;
    } else if (string.indexOf('type="other') > 0) {`, R`      n = 14;
    } else if (string.indexOf('type="other') > 0) {`),
  mc("message: other typed 16", R`      n = 9;
    } else if (string.indexOf('type="info') > 0) {`, R`      n = 16;
    } else if (string.indexOf('type="info') > 0) {`),
  mc("message: info typed 13", R`      n = 0;
    } else if (string.indexOf('type="pass') > 0) {`, R`      n = 13;
    } else if (string.indexOf('type="pass') > 0) {`),
  mc("message: pass typed 3", R`      n = 2;
    } else if (string.indexOf('type="fail') > 0) {`, R`      n = 3;
    } else if (string.indexOf('type="fail') > 0) {`),
  mc("message: fail typed 2", R`      n = 3;
    }
    const string2 = this.getMessageText(string, 2);`, R`      n = 2;
    }
    const string2 = this.getMessageText(string, 2);`),
  mc("message: info tested before warn", R`    if (string.indexOf('type="warn') > 0) {
      n = 1;
    } else if (string.indexOf('type="other') > 0) {
      n = 9;
    } else if (string.indexOf('type="info') > 0) {
      n = 0;`, R`    if (string.indexOf('type="info') > 0) {
      n = 0;
    } else if (string.indexOf('type="other') > 0) {
      n = 9;
    } else if (string.indexOf('type="warn') > 0) {
      n = 1;`),
  mc("message: the header's closing tag", R`    const string2 = this.getMessageText(string, 2);`, R`    const string2 = this.getMessageText(string, 1);`),
  mc("link: LMS not recognized", R`    if (string.indexOf('type="LMS') > 0) {
      n = 24;`, R`    if (string.indexOf('type="LMS"') > 0) {
      n = 24;`),
  mc("link: typed 17", R`      n = 24;`, R`      n = 17;`),
  mc("link: the name from five characters on", R`string.indexOf("name=") + 6`, R`string.indexOf("name=") + 5`),
  mc("link: the name to the last quote", R`string.indexOf('">'));`, R`string.lastIndexOf('">'));`),
  mc("link: no folder", R`    const string3 = this.mLogFolder + String(this.getMessageText(string, 3));`, R`    const string3 = String(this.getMessageText(string, 3));`),
  mc("link: text and name swapped", R`    const logMessage = LogMessage.new$ISS(n, string3, string2);`, R`    const logMessage = LogMessage.new$ISS(n, string2, string3);`),
  mc("other: typed 23", R`    const n = 16;`, R`    const n = 23;`),
  mc("other: the type to the second quote", R`string.lastIndexOf('"'));`, R`string.indexOf('"', string.indexOf('"') + 1));`),
  mc("other: the type from the quote", R`string.indexOf('"') + 1, string.lastIndexOf`, R`string.indexOf('"'), string.lastIndexOf`),
  mc("other: text and type swapped", R`    const logMessage = LogMessage.new$ISS(n, string2, string3);`, R`    const logMessage = LogMessage.new$ISS(n, string3, string2);`),
  mc("text: the '>' kept (header)", R`string.indexOf(">") + 1, string.indexOf("</head"));`, R`string.indexOf(">"), string.indexOf("</head"));`),
  mc("text: the '>' kept (message)", R`string.indexOf(">") + 1, string.indexOf("</mess"));`, R`string.indexOf(">"), string.indexOf("</mess"));`),
  mc("text: the '>' kept (link)", R`string.indexOf(">") + 1, string.indexOf("</link"));`, R`string.indexOf(">"), string.indexOf("</link"));`),
  mc("text: the '>' kept (other)", R`string.indexOf(">") + 1, string.indexOf("</other"));`, R`string.indexOf(">"), string.indexOf("</other"));`),
  mc("text: the last '>' (message)", R`string.indexOf(">") + 1, string.indexOf("</mess"));`, R`string.lastIndexOf(">", string.indexOf("</mess")) + 1, string.indexOf("</mess"));`),
  mc("text: to the end when the tag is missing (message)", R`string.indexOf(">") + 1, string.indexOf("</mess"));`, R`string.indexOf(">") + 1, string.indexOf("</mess") === -1 ? string.length : string.indexOf("</mess"));`),
];

const csdPlants = [
  csd("new: no map", R`    this.mObjectMap = JavaHashMap.new$() as JavaHashMap<string | null, unknown>;`, R`    this.mObjectMap = null;`),
  csd("new: no reserved list", R`    this.mReservedKeyNames = JavaArrayList.new$<string | null>();`, R`    this.mReservedKeyNames = null;`),
  csd("instance: a new one each time", R`    if (CheckerStateData.instance === null) {`, R`    if (true) {`),
  csd("set: reserved names settable", R`    if (!deref(this.mReservedKeyNames).contains(string)) {
      return deref(this.mObjectMap).put(string, object) === null;`, R`    if (true) {
      return deref(this.mObjectMap).put(string, object) === null;`),
  csd("set: answers whether a value was there", R`      return deref(this.mObjectMap).put(string, object) === null;`, R`      return deref(this.mObjectMap).put(string, object) !== null;`),
  csd("set: a reserved name answers true", R`      return deref(this.mObjectMap).put(string, object) === null;
    }
    return false;`, R`      return deref(this.mObjectMap).put(string, object) === null;
    }
    return true;`),
  csd("keys: a null name read as \"null\"", R`      const string = deref(iterator.next());`, R`      const string = String(iterator.next());`),
  csd("keys: none added", R`      arrayList.add(string);
`, R`      void string;
`),
  csd("value: always null", R`    return deref(this.mObjectMap).get(string);`, R`    return null;`),
  csd("reserve: a name reserved twice answers true", R`    if (!deref(this.mReservedKeyNames).contains(string)) {
      return deref(this.mReservedKeyNames).add(string);`, R`    if (true) {
      return deref(this.mReservedKeyNames).add(string);`),
  csd("reserve: not added", R`      return deref(this.mReservedKeyNames).add(string);`, R`      return true;`),
  csd("clear: the singleton kept", R`    CheckerStateData.instance = null;`, ""),
];

const mldPlants = [
  mld("new: MetadataData's fields not set", R`    super.init$();
    this.mIdentifiers`, R`    this.mIdentifiers`),
  mld("new: no set", R`    this.mIdentifiers = JavaHashSet.new$();`, R`    this.mIdentifiers = null;`),
  mld("new: the location set to \"\" again dropped", R`    super.setLocation("");
`, ""),
  mld("new: another location", R`    super.setLocation("");`, R`    super.setLocation("x");`),
  mld("ids: a null identifier read as \"null\"", R`      string2 = deref(iterator.next());`, R`      string2 = String(iterator.next());`),
  mld("ids: no separator", R`        string = string + string2 + ", ";`, R`        string = string + string2;`),
  mld("ids: a comma without a space", R`        string = string + string2 + ", ";`, R`        string = string + string2 + ",";`),
  mld("ids: a separator after the last", R`      string = string + string2;
    }`, R`      string = string + string2 + ", ";
    }`),
  mld("add: ignored", R`    deref(this.mIdentifiers).add(string);`, R`    void string;`),
];

const shimPlants = [
  col("hash order: no spread of the high bits", R`    return h ^ (h >>> 16);`, R`    return h;`),
  col("hash order: null hashed as \"null\"", R`    const h = k === null ? 0 : stringHashCode(k);`, R`    const h = stringHashCode(k === null ? "null" : k);`),
  col("hash order: a first table of 32", R`      newCap = 16;
      newThr = 12;`, R`      newCap = 32;
      newThr = 24;`),
  col("hash order: thresholds doubled below 16 too", R`      if (oldCap >= 16) newThr = oldThr * 2;`, R`      if (oldCap >= 1) newThr = oldThr * 2;`),
  col("hash order: thresholds never doubled", R`      if (oldCap >= 16) newThr = oldThr * 2;
`, ""),
  col("hash order: the threshold rounded", R`    if (newThr === 0) newThr = Math.trunc(newCap * 0.75);`, R`    if (newThr === 0) newThr = Math.round(newCap * 0.75);`),
  col("hash order: HashMap(n) as HashMap()", R`    m.layout = new JavaHashLayout(tableSizeFor(initialCapacity));
`, ""),
  col("hash order: HashMap(n) starts at n", R`    m.layout = new JavaHashLayout(tableSizeFor(initialCapacity));`, R`    m.layout = new JavaHashLayout(Math.max(initialCapacity, 1));`),
  col("hash order: tableSizeFor one size too big", R`  return n < 0 ? 1 : n >= 1073741824 ? 1073741824 : n + 1;`, R`  return n < 0 ? 1 : n >= 1073741824 ? 1073741824 : 2 * (n + 1);`),
  col("hash order: a new key first in its bucket", R`    bucket.push(k);
    if (before >= 8) {`, R`    bucket.unshift(k);
    if (before >= 8) {`),
  col("hash order: no treeifyBin resize", R`      if (this.buckets.length < 64) this.resize();
      else this.treeified = true;`, R`      if (this.buckets.length >= 64) this.treeified = true;`),
  col("hash order: treeifyBin at eight", R`    if (before >= 8) {`, R`    if (before >= 7) {`),
  col("hash order: a resize at the threshold", R`    if (size > this.threshold) this.resize();`, R`    if (size >= this.threshold) this.resize();`),
  col("hash order: a resize reverses each bucket", R`    for (const bucket of this.buckets) for (const k of bucket) next[`, R`    for (const bucket of this.buckets) for (const k of [...bucket].reverse()) next[`),
  col("hash order: iterated from the last bucket", R`    return this.buckets.flat();`, R`    return [...this.buckets].reverse().flat();`),
  col("hash order: other key classes not refused", R`    if (k !== null && typeof k !== "string") {
      this.modeled = false;
      return;
    }`, R`    if (k !== null && typeof k !== "string") {
      return;
    }`),
  col("hash order: tree bins not refused", R`    if (this.treeified) throw new Error("HashMap iteration order of a tree bin is not modeled");
`, ""),
  col("iterator: no ConcurrentModificationException", R`    if (this.modCount() !== this.expected) throwJava("ConcurrentModificationException");
`, ""),
  col("iterator: no NoSuchElementException", R`    if (this.i >= this.keys.length) throwJava("NoSuchElementException");
`, ""),
  col("iterator: the end checked before the change", R`    if (this.modCount() !== this.expected) throwJava("ConcurrentModificationException");
    if (this.i >= this.keys.length) throwJava("NoSuchElementException");`, R`    if (this.i >= this.keys.length) throwJava("NoSuchElementException");
    if (this.modCount() !== this.expected) throwJava("ConcurrentModificationException");`),
  col("iterator: hasNext one past the end", R`    return this.i < this.keys.length;
  }
  next(): T {
    if (this.modCount()`, R`    return this.i <= this.keys.length;
  }
  next(): T {
    if (this.modCount()`),
  col("HashSet.add: not a change", R`    this.items.add(v);
    this.modCount++;`, R`    this.items.add(v);`),
  col("HashSet.add: an element already there added again", R`  add(v: string | null): boolean {
    if (this.items.has(v)) return false;
    this.items.add(v);`, R`  add(v: string | null): boolean {
    const had = this.items.has(v);
    this.items.add(v);
    if (had) { this.layout.added(v, this.items.size); return false; }`),
  col("HashMap.put: a new key not a change", R`    if (!had) {
      this.modCount++;`, R`    if (!had) {`),
  col("HashMap.put: a value replaced counts as a change", R`    if (!had) {
      this.modCount++;
      this.layout.added(k, this.size());
    }`, R`    this.modCount++;
    if (!had) {
      this.layout.added(k, this.size());
    }`),
  col("HashMap.put: a key with its own equals not placed", R`      this.valued.push({ key: k, hash: javaObjectHashCode(k as object), value: v });
      this.modCount++;
      this.layout.added(k, this.size());`, R`      this.valued.push({ key: k, hash: javaObjectHashCode(k as object), value: v });
      this.modCount++;`),
];

let bad = 0;
const all = [...ldPlants, ...mcPlants, ...csdPlants, ...mldPlants, ...shimPlants];
for (const pl of all) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of all) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);

const EQUIV = {
  "new: another logger":
    "LaunchData makes mLogger and never logs through it, and Logger.getLogger records nothing, so the logger's name is not observable. Planted, run: every step keeps its result and no record appears.",
  "launch: a null parameter text not dereferenced":
    "A null parameter text then passes the emptiness test, and the loop's first startsWith dereferences it at once: the same NullPointerException, with nothing done in between. Planted, run: the null-parameters step still throws NullPointerException.",
  "convert: a null line not dereferenced":
    "A null line then fails the first prefix test without throwing, and the second test dereferences it: the same NullPointerException after the same finest record. Planted, run: the null line still throws NullPointerException with the same records.",
  "header: a type at the start counted":
    "Only lines that start with \"<header\" reach parseHeader, so type=\"head can never sit at index 0, and >= 0 accepts the same lines as > 0. Planted, run: every header keeps its type.",
  "new: the location set to \"\" again dropped":
    "MetadataData() has just set the location to \"\", and nothing runs between it and the second setLocation(\"\"). Planted, run: getLocation still gives \"\".",
  "hash order: thresholds never doubled":
    "From a capacity of 16 on, the threshold is always three quarters of the capacity (16 and 12 by default; tableSizeFor's capacity with its threshold computed; every smaller table computes its own), so doubling it gives what the computation gives. Planted, run: every hashOrder case keeps its order.",
};
const write = (file, list) => {
  const out = { plants: list.filter((pl) => !(pl.name in EQUIV)), equivalent: list.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
};
write("oracle/plants/launch-data.json", ldPlants);
write("oracle/plants/message-converter.json", mcPlants);
write("oracle/plants/checker-state-data.json", csdPlants);
write("oracle/plants/metadata-launch-data.json", mldPlants);
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(shimPlants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => !(x.name in EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", shimPlants.filter((x) => !(x.name in EQUIV)).length);
