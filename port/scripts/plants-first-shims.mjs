// Writes oracle/plants/parameter-handler.json, oracle/plants/special-result.json and
// oracle/plants/current-detailed-log.json, each run against the test of the same name: hand plants for every
// statement of ParameterHandler, SpecialResult and CurrentDetailedLog (each pattern piece, each test crossed
// or dropped, each call dropped, each cast and dereference whose loss shows). Adds to
// oracle/plants/jdk-shim.json, run against test/jdk-shim.test.ts, the plants of the shims this PR adds:
// nested character classes (src/java/regex.ts), LinkedList.get and ArrayList.contains
// (src/java/collections.ts). Checks that every "from" occurs exactly once in its file. Equivalents are
// planted, run and missed before their reasons are written.
// Run from port/: node scripts/plants-first-shims.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
// LinkedList.remove(int) repeats get's bounds check, so the get plants are anchored on get's first lines too.
const GET = "  get(index: number): T {\n    const size = this.items.length;\n";
const PH = "src/org/adl/validator/util/processor/ParameterHandler.ts";
const SR = "src/org/adl/testsuite/rte/lms/util/SpecialResult.ts";
const CDL = "src/org/adl/logging/CurrentDetailedLog.ts";
const RX = "src/java/regex.ts";
const COL = "src/java/collections.ts";
const p = (file) => (name, from, to) => ({ name, file, from, to });
const ph = p(PH);
const sr = p(SR);
const cdl = p(CDL);
const rx = p(RX);
const col = p(COL);

const phPlants = [
  // The pattern
  ph("pattern: no digits", R`ParameterHandler.mUnreservedValues = "[0-9a-zA-Z]";`, R`ParameterHandler.mUnreservedValues = "[a-zA-Z]";`),
  ph("pattern: no upper case", R`ParameterHandler.mUnreservedValues = "[0-9a-zA-Z]";`, R`ParameterHandler.mUnreservedValues = "[0-9a-z]";`),
  ph("pattern: no '!' mark", R`ParameterHandler.mMark = "[-_.!*'()]";`, R`ParameterHandler.mMark = "[-_.*'()]";`),
  ph("pattern: no '-' mark", R`ParameterHandler.mMark = "[-_.!*'()]";`, R`ParameterHandler.mMark = "[_.!*'()]";`),
  ph("pattern: no '%'", R`ParameterHandler.mEscaped = "[%[[0-9a-fA-F](2)]]";`, R`ParameterHandler.mEscaped = "[[[0-9a-fA-F](2)]]";`),
  ph("pattern: no '(2)'", R`ParameterHandler.mEscaped = "[%[[0-9a-fA-F](2)]]";`, R`ParameterHandler.mEscaped = "[%[[0-9a-fA-F]]]";`),
  ph("pattern: no '|' between the classes", R`ParameterHandler.mUnreservedValues + "|" + ParameterHandler.mMark + "|" + ParameterHandler.mEscaped`, R`ParameterHandler.mUnreservedValues + ParameterHandler.mMark + ParameterHandler.mEscaped`),
  ph("pattern: '+' for '*'", R`ParameterHandler.mEscaped + "]*";`, R`ParameterHandler.mEscaped + "]+";`),
  ph("pattern: one character only", R`ParameterHandler.mEscaped + "]*";`, R`ParameterHandler.mEscaped + "]";`),
  // checkParameters
  ph("check: null passes", R`    if (string === null) {
      return false;`, R`    if (string === null) {
      return true;`),
  ph("check: blank text passes", R`    if (javaTrim(string) === "") {
      return false;`, R`    if (javaTrim(string) === "") {
      return true;`),
  ph("check: not trimmed", R`    if (javaTrim(string) === "") {`, R`    if (string === "") {`),
  ph("check: blank test dropped", R`    if (javaTrim(string) === "") {
      return false;
    }`, ""),
  ph("check: '#' not recognized", R`    if (string.startsWith("#")) {`, R`    if (string.startsWith("##")) {`),
  ph("check: the '#' kept on the fragment", R`      bl = ParameterHandler.checkPoundSyntax(javaSubstring(string, 1));
    } else if`, R`      bl = ParameterHandler.checkPoundSyntax(javaSubstring(string, 0));
    } else if`),
  ph("check: '?' not recognized", R`    } else if (string.startsWith("?")) {`, R`    } else if (string.startsWith("??")) {`),
  ph("check: the '?' kept on the query", R`      bl = ParameterHandler.checkQuestionMarkSyntax(javaSubstring(string, 1));`, R`      bl = ParameterHandler.checkQuestionMarkSyntax(javaSubstring(string, 0));`),
  ph("check: the first '#' taken", R`      let n = -1;
      n = string.lastIndexOf("#");`, R`      let n = -1;
      n = string.indexOf("#");`),
  ph("check: the fragment's '#' dropped", R`        const object = javaSubstring(string, n);
        string = javaSubstring(string, 0, n);`, R`        const object = javaSubstring(string, n + 1);
        string = javaSubstring(string, 0, n);`),
  ph("check: the fragment left on the pairs", R`        string = javaSubstring(string, 0, n);
        // Dead`, R`        // Dead`),
  ph("check: the fragment's verdict ignored", R`        if (!(object === "")) { bl = ParameterHandler.validateCrossHatch(object) && bl; }
      }
      const object = new StringTokenizer(string, "&");
      if (object.countTokens() === 1) {
        const string2`, R`        if (!(object === "")) { ParameterHandler.validateCrossHatch(object); }
      }
      const object = new StringTokenizer(string, "&");
      if (object.countTokens() === 1) {
        const string2`),
  ph("check: one pair read as several", R`      if (object.countTokens() === 1) {
        const string2`, R`      if (object.countTokens() === 0) {
        const string2`),
  ph("check: several pairs read as one", R`      if (object.countTokens() === 1) {
        const string2`, R`      if (object.countTokens() >= 1) {
        const string2`),
  ph("check: one pair keeps the fragment's verdict", R`        bl = ParameterHandler.performEqualSplit(string2);`, R`        bl = ParameterHandler.performEqualSplit(string2) && bl;`),
  ph("check: a pair with no '=' split anyway", R`          if (string3.indexOf("=") !== -1) {`, R`          if (true) {`),
  ph("check: a pair's verdict ignored", R`            bl = ParameterHandler.performEqualSplit(string3) && bl;`, R`            ParameterHandler.performEqualSplit(string3);`),
  ph("check: a pair's verdict replaces the rest", R`            bl = ParameterHandler.performEqualSplit(string3) && bl;`, R`            bl = ParameterHandler.performEqualSplit(string3);`),
  ph("check: a pair with no '=' passes", R`          bl = false;
          break;`, R`          break;`),
  ph("check: the walk goes on past a pair with no '='", R`          bl = false;
          break;`, R`          bl = false;
          continue;`),
  // checkQuestionMarkSyntax
  ph("query: the first '#' taken", R`    let n = -1;
    n = string.lastIndexOf("#");`, R`    let n = -1;
    n = string.indexOf("#");`),
  ph("query: the fragment's '#' dropped", R`      const object = javaSubstring(string, n);
      string = javaSubstring(string, 0, n);
      // Dead`, R`      const object = javaSubstring(string, n + 1);
      string = javaSubstring(string, 0, n);
      // Dead`),
  ph("query: the fragment left on the pairs", R`      string = javaSubstring(string, 0, n);
      // Dead`, R`      // Dead`),
  ph("query: the fragment's verdict ignored", R`      if (!(object === "")) { bl = ParameterHandler.validateCrossHatch(object) && bl; }
    }`, R`      if (!(object === "")) { ParameterHandler.validateCrossHatch(object); }
    }`),
  ph("query: one pair read as several", R`    if (object.countTokens() === 1) {
      bl = string.indexOf`, R`    if (object.countTokens() === 0) {
      bl = string.indexOf`),
  ph("query: several pairs read as one", R`    if (object.countTokens() === 1) {
      bl = string.indexOf`, R`    if (object.countTokens() >= 1) {
      bl = string.indexOf`),
  ph("query: one pair with no '=' split anyway", R`      bl = string.indexOf("=") === -1 ? false : ParameterHandler.performEqualSplit(string) && bl;`, R`      bl = ParameterHandler.performEqualSplit(string) && bl;`),
  ph("query: one pair drops the fragment's verdict", R`      bl = string.indexOf("=") === -1 ? false : ParameterHandler.performEqualSplit(string) && bl;`, R`      bl = string.indexOf("=") === -1 ? false : ParameterHandler.performEqualSplit(string);`),
  ph("query: a pair's verdict ignored", R`          bl = ParameterHandler.performEqualSplit(string2) && bl;`, R`          ParameterHandler.performEqualSplit(string2);`),
  ph("query: a pair with no '=' passes", R`        bl = false;
        break;
      }
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#performEqualSplit`, R`        break;
      }
    }
    return bl;
  }

  // @port java:org.adl.validator.util.processor.ParameterHandler#performEqualSplit`),
  // performEqualSplit
  ph("split: one part read as two", R`    if (stringArray.length > 1) {`, R`    if (stringArray.length >= 1) {`),
  ph("split: an empty name passes", R`      if (at(stringArray, 0) === "") {
        bl = false;`, R`      if (at(stringArray, 0) === "") {
        bl = true;`),
  ph("split: the name not matched", R`        bl = javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 0)) && bl;`, R`        bl = true;`),
  ph("split: an empty value passes", R`      bl = at(stringArray, 1) === "" ? false :`, R`      bl = at(stringArray, 1) === "" ? bl :`),
  ph("split: the value not matched", R`javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 1)) && bl;`, R`bl;`),
  ph("split: the value's verdict replaces the name's", R`javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 1)) && bl;`, R`javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 1));`),
  ph("split: the third part read as the value", R`javaMatches(deref(ParameterHandler.mPattern), at(stringArray, 1)) && bl;`, R`javaMatches(deref(ParameterHandler.mPattern), stringArray[stringArray.length - 1]) && bl;`),
  ph("split: one part passes", R`    } else {
      bl = false;
    }
    return bl;`, R`    } else {
      bl = true;
    }
    return bl;`),
  ph("split: on '=' and the rest kept", R`    const stringArray = javaSplit(string, "=");`, R`    const stringArray = string.split("=");`),
  // validateCrossHatch
  ph("fragment: the '#' kept", R`ParameterHandler.checkPoundSyntax(javaSubstring(string, 1)) : false;`, R`ParameterHandler.checkPoundSyntax(string) : false;`),
  // removeParameters
  ph("remove: '#' looked for first", R`string2 = deref(string).indexOf("?") !== -1 ? at(javaSplit(string, "[?]"), 0) : (deref(string).indexOf("#") !== -1 ? at(javaSplit(string, "#"), 0) : deref(string));`, R`string2 = deref(string).indexOf("#") !== -1 ? at(javaSplit(string, "#"), 0) : (deref(string).indexOf("?") !== -1 ? at(javaSplit(string, "[?]"), 0) : deref(string));`),
  ph("remove: the text after '?' kept", R`at(javaSplit(string, "[?]"), 0)`, R`at(javaSplit(string, "[?]"), 1)`),
  ph("remove: the text after '#' kept", R`at(javaSplit(string, "#"), 0)`, R`at(javaSplit(string, "#"), 1)`),
  ph("remove: split as JavaScript splits ('?')", R`at(javaSplit(string, "[?]"), 0)`, R`at(deref(string).split("?"), 0)`),
  ph("remove: split as JavaScript splits ('#')", R`at(javaSplit(string, "#"), 0)`, R`at(deref(string).split("#"), 0)`),
  ph("remove: '#' left in", R`(deref(string).indexOf("#") !== -1 ? at(javaSplit(string, "#"), 0) : deref(string))`, R`deref(string)`),
  ph("remove: null returned as null", R`    if (javaEquals(deref(string), null)) return null;`, R`    if (string === null) return null;`),
];

const srPlants = [
  sr("new: Result's fields not set", R`    super.init$();
    this.mObjs`, R`    this.mObjs`),
  sr("new: no list", R`    this.mObjs = JavaArrayList.new$<unknown>();`, R`    this.mObjs = null;`),
  sr("count: always 0", R`    return deref(this.mObjs).size();`, R`    return 0;`),
  sr("add: a null name dropped", R`    deref(this.mObjs).add(string);`, R`    if (string !== null) deref(this.mObjs).add(string);`),
  sr("add: added twice", R`    deref(this.mObjs).add(string);`, R`    deref(this.mObjs).add(string);
    deref(this.mObjs).add(string);`),
  sr("get: no cast", R`    return javaCheckCast(deref(this.mObjs).get(n), isString, "java.lang.String");`, R`    return deref(this.mObjs).get(n) as string;`),
  sr("get: the cast names another class", R`isString, "java.lang.String");`, R`isString, "java.lang.Object");`),
  sr("get: the next element", R`deref(this.mObjs).get(n)`, R`deref(this.mObjs).get(n + 1)`),
  sr("contains: always false", R`    return deref(this.mObjs).contains(string);`, R`    return false;`),
  sr("contains: null never found", R`    return deref(this.mObjs).contains(string);`, R`    return string !== null && deref(this.mObjs).contains(string);`),
];

const CAST1 = R`deref(javaCheckCast(deref(linkedList).get(i), isLogMessage, "org.adl.util.LogMessage")).getMessageType() === 7`;
const cdlPlants = [
  cdl("new: a summary processor", R`XMLLogMessageProcessor.new$S("Detailed")`, R`XMLLogMessageProcessor.new$S("Summary")`),
  cdl("view: another logger", R`Logger.getLogger("org.adl.util.debug.testsuite")`, R`Logger.getLogger("org.adl.util.debug")`),
  cdl("view: no entering record", R`    deref(this.mLogger).entering("CurrentDetailedLog", "viewLog()");
`, ""),
  cdl("view: no finer record", R`    deref(this.mLogger).finer("size of msgs collection is: " + deref(linkedList).size(), at("viewLog"));
`, R`    deref(linkedList).size();
`),
  cdl("view: the size not dereferenced", R`"size of msgs collection is: " + deref(linkedList).size()`, R`"size of msgs collection is: " + linkedList?.size()`),
  cdl("view: no info record", R`    deref(this.mLogger).info("value of currentLog is: " + string2, at("viewLog"));
`, ""),
  cdl("view: the info record at fine", R`    deref(this.mLogger).info("value of currentLog is: "`, R`    deref(this.mLogger).fine("value of currentLog is: "`),
  cdl("view: a separator added", R`    const string2 = string + "currentLog.xml";`, R`    const string2 = string + "\\currentLog.xml";`),
  cdl("view: written as UTF-8", R`JavaFileOutputStream.new$File(file), "UTF-16")`, R`JavaFileOutputStream.new$File(file), "UTF-8")`),
  cdl("view: no prologue", R`      outputStreamWriter.write$S(deref(this.proc).prepareFile());
`, ""),
  cdl("view: the loop starts at 1", R`for (let i = 0; i < deref(linkedList).size(); ++i)`, R`for (let i = 1; i < deref(linkedList).size(); ++i)`),
  cdl("view: the loop runs one past", R`for (let i = 0; i < deref(linkedList).size(); ++i)`, R`for (let i = 0; i <= deref(linkedList).size(); ++i)`),
  cdl("view: type 7 written", R`if (${CAST1}) continue;`, R`if (${CAST1}) {}`),
  cdl("view: type 8 left out", R`getMessageType() === 7) continue;`, R`getMessageType() === 8) continue;`),
  cdl("view: the first cast dropped", CAST1, R`(deref(linkedList).get(i) as LogMessage).getMessageType() === 7`),
  cdl("view: the message not cast", R`outputStreamWriter.write$S(deref(this.proc).formatMessage(javaCheckCast(deref(linkedList).get(i), isLogMessage, "org.adl.util.LogMessage")));`, R`outputStreamWriter.write$S(deref(this.proc).formatMessage(deref(linkedList).get(i) as LogMessage));`),
  cdl("view: the first message written each time", R`formatMessage(javaCheckCast(deref(linkedList).get(i),`, R`formatMessage(javaCheckCast(deref(linkedList).get(0),`),
  cdl("view: no closing element", R`      outputStreamWriter.write$S(deref(this.proc).endFile());
`, ""),
  cdl("view: not flushed", R`      outputStreamWriter.flush();
`, ""),
  cdl("view: every exception caught", R`      caught($e, "IOException");
`, ""),
  cdl("view: no severe record", R`      deref(this.mLogger).severe("IOException occurred in CurrentDetailedLog()", at("viewLog"));
`, ""),
  cdl("view: the IOException thrown on", R`      caught($e, "IOException");
`, R`      caught($e, "IOException");
      throw $e;
`),
  cdl("view: no exiting record", R`    deref(this.mLogger).exiting("CurrentDetailedLog", "viewLog()");
`, ""),
  cdl("view: the name returned as given", R`    return file.getPath();`, R`    return string2;`),
];

const shimPlants = [
  rx("class: a literal '-' not escaped", R`      members += e === "-" ? "\\-" : e;`, R`      members += e;`),
  rx("class: a '-' before a nested class made a range", R`p[j + 1] !== "]" && p[j + 1] !== "[" && p[j + 1] !== undefined`, R`p[j + 1] !== "]" && p[j + 1] !== undefined`),
  rx("class: a range from any member", R`      rangeStart = !rangeEnd;
      j++;`, R`      rangeStart = true;
      j++;`),
  rx("class: no range after an escaped character", R`      rangeStart = !rangeEnd && !"dDwWs".includes(d);`, R`      rangeStart = false;`),
  rx("class: a nested class's members dropped", R`      members += sub.members;`, ""),
  rx("class: a nested class kept as written", R`      members += sub.members;`, R`      members += "[" + sub.members + "]";`),
  rx("class: a negated nested class allowed", R`      if (sub.negated) unsupported(p, "negated nested class");
`, ""),
  rx("class: a negated class with a nested one allowed", R`  if (negated && hasNested) unsupported(p, "negated class with a nested class");
`, ""),
  rx("class: a range may end in a class escape", R`      if ("dDwWsS".includes(d) && rangeEnd) unsupported(p, "a range ending in \\" + d);
`, ""),
  rx("class: intersection allowed", R`    if (e === "&" && p[j + 1] === "&") unsupported(p, "class intersection");
`, ""),
  rx("class: the parent resumes inside the nested class", R`      j = sub.end;`, R`      j = sub.end - 1;`),
  rx("class: negation dropped", R`out += "[" + (cls.negated ? "^" : "") + cls.members + "]";`, R`out += "[" + cls.members + "]";`),
  col("LinkedList.get: a negative index read", GET + R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`" + R`);`, GET + R`    if (index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`" + R`);`),
  col("LinkedList.get: a negative index fails as ArrayList's does", GET + R`    if (index < 0 || index >= size) throwJava(`, GET + R`    if (index < 0) throwJava("ArrayIndexOutOfBoundsException", String(index));
    if (index >= size) throwJava(`),
  col("LinkedList.get: the last index refused", GET + R`    if (index < 0 || index >= size) throwJava(`, GET + R`    if (index < 0 || index >= size - 1) throwJava(`),
  col("LinkedList.get: counts as a change", R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`" + R`);
    return this.items[index];`, R`    if (index < 0 || index >= size) throwJava("IndexOutOfBoundsException", ` + "`Index: ${index}, Size: ${size}`" + R`);
    this.modCount++;
    return this.items[index];`),
  col("ArrayList.contains: null compared with equals", R`      if (o === null ? e === null : javaEquals(o, e)) return true;`, R`      if (javaEquals(o, e)) return true;`),
  col("ArrayList.contains: the element's equals", R`      if (o === null ? e === null : javaEquals(o, e)) return true;`, R`      if (e === null ? o === null : javaEquals(e, o)) return true;`),
  col("ArrayList.contains: identity", R`      if (o === null ? e === null : javaEquals(o, e)) return true;`, R`      if (o === e) return true;`),
  col("ArrayList.contains: only the first element", R`      if (o === null ? e === null : javaEquals(o, e)) return true;
    }`, R`      if (o === null ? e === null : javaEquals(o, e)) return true;
      break;
    }`),
];

let bad = 0;
const all = [...phPlants, ...srPlants, ...cdlPlants, ...shimPlants];
for (const pl of all) {
  const text = readFileSync(pl.file, "utf8");
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
}
const names = new Set();
for (const pl of all) { if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; } names.add(pl.name); }
if (bad > 0) process.exit(1);

const EQUIV = {
  "pattern: no digits":
    "The escape class [%[[0-9a-fA-F](2)]] holds 0-9 as well, and the pattern is the union of the three classes, so dropping the digits from the first changes no character the whole class allows. Planted, run: every digit in the scenarios still passes.",
  "pattern: no '(2)'":
    "'(' and ')' are in the mark class and '2' in both other classes, so the union allows the same characters without them. Planted, run: \"#(2)\" and \"a=(2)\" still pass.",
  "check: not trimmed":
    "Text that trims to \"\" but is not \"\" is only characters up to U+0020: it starts with neither '#' nor '?', has no '#', is one '&' token with no '=', and performEqualSplit fails it as one part, as the blank test does. Planted, run: the blank inputs still fail.",
  "check: '#' not recognized":
    "Text starting with one '#' then goes to the plain branch: its last '#' starts the fragment, so text with one '#' leaves no pairs and the verdict is the fragment's, which is checkPoundSyntax of the same text. With another '#', the first token starts with '#' and fails as a pair, as the '#' fails the pattern in checkPoundSyntax. \"##\" still starts with \"##\". Planted, run: every '#' input keeps its verdict.",
  "check: a pair with no '=' split anyway":
    "performEqualSplit of a token with no '=' gives one part and false, the value the skipped branch sets; the next statement after the plant's split is the && with that false, and later tokens only && into it. Planted, run: \"a=b&c\" still fails.",
  "check: the walk goes on past a pair with no '='":
    "Once bl is false, every later token's verdict is joined with && bl, so walking on cannot make it true, and performEqualSplit cannot throw on a token. Planted, run: \"a=b&c\" still fails.",
  "query: one pair with no '=' split anyway":
    "performEqualSplit of text with no '=' gives one part and returns false, the value the skipped test gives. Planted, run: \"?a\" still fails.",
  "split: on '=' and the rest kept":
    "JavaScript's split keeps the trailing empty strings Java's drops: a name with nothing after the '=' then has an empty second part and fails as Java's single part does, and after a non-empty value only the first two parts are read. Leading empty strings are kept by both. Planted, run: \"a=\", \"a==b\" and \"=b\" keep their verdicts.",
  "view: the message not cast":
    "The type test just before casts the same element first, so an element that is not a LogMessage has already thrown ClassCastException there, and a null element has passed both casts and failed on getMessageType. Planted, run: the String element still throws ClassCastException at the first cast.",
  "ArrayList.contains: null compared with equals":
    "javaEquals(null, e) is e == null by its first line, which is the test the plant drops. Planted, run: containsNull keeps every recorded result.",
  "ArrayList.contains: the element's equals":
    "The argument and the elements ADL's caller (SpecialResult) compares are Strings or null, whose equals is symmetric, and an element of another class (the list itself, a SpecialResult put in by the scenario) is unequal to a String either way. Planted, run: every contains case keeps its result.",
  "ArrayList.contains: identity":
    "The argument is a String or null (SpecialResult.contains(String)), and JavaScript strings compare by content with ===, as String.equals does; an element of another class is unequal either way. A later caller passing another class must be checked when it is translated (ledger/jdk-shims.json says so). Planted, run: every contains case keeps its result.",
};
const write = (file, list) => {
  const out = { plants: list.filter((pl) => !(pl.name in EQUIV)), equivalent: list.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
  writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
  console.log(`${file}: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
};
write("oracle/plants/parameter-handler.json", phPlants);
write("oracle/plants/special-result.json", srPlants);
write("oracle/plants/current-detailed-log.json", cdlPlants);
const f = "oracle/plants/jdk-shim.json";
const j = JSON.parse(readFileSync(f, "utf8"));
const mine = new Set(shimPlants.map((x) => x.name));
j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => !(x.name in EQUIV))];
j.equivalent = [...(j.equivalent ?? []).filter((x) => !mine.has(x.name)), ...shimPlants.filter((x) => x.name in EQUIV).map((x) => ({ name: x.name, reason: EQUIV[x.name] }))];
writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
console.log("jdk-shim plants", j.plants.length, "of which this script's", shimPlants.filter((x) => !(x.name in EQUIV)).length);
