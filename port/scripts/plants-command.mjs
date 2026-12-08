// Writes oracle/plants/command.json, run against test/command.test.ts: hand plants for every statement of
// Command (each test crossed or dropped, each call dropped, each constant and offset moved, each dereference
// whose loss shows), and for the jsobject double's call log, whose copy of the args the calls steps rely
// on. Checks that every "from" occurs exactly once in its file. Equivalents are planted, run and missed
// before their reasons are written.
// Run from port/: node scripts/plants-command.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const c = p("src/org/adl/testsuite/rte/lms/util/Command.ts");
const d = p("test/lib/doubles.ts");

const plants = [
  // fields, add*
  c("init: index starts at 1", R`    this.mObjIndex = 0;
  }`, R`    this.mObjIndex = 1;
  }`),
  c("addCommand: not added", R`    deref(this.mCommands).add(string);`, R`    void string;`),
  c("addParams: not added", R`    deref(this.mParams).add(string);`, R`    void string;`),
  c("addParams: added to the commands", R`    deref(this.mParams).add(string);`, R`    deref(this.mCommands).add(string);`),
  c("text: null read as \"null\"", R`    return javaStringValueOf(deref(o));`, R`    return javaStringValueOf(o);`),
  // evaluate
  c("evaluate: the index reset per evaluate", R`    const results = Results.new$();
    this.mJSObject = jSObject;`, R`    const results = Results.new$();
    this.mObjIndex = 0;
    this.mJSObject = jSObject;`),
  c("evaluate: the page not kept",R`    this.mJSObject = jSObject;
    bl = this.mJSObject === null;`, R`    bl = jSObject === null;`),
  c("evaluate: no page taken as a page", R`    bl = this.mJSObject === null;`, R`    bl = false;`),
  c("evaluate: the last command skipped", R`    for (let i = 0; i < deref(this.mCommands).size(); ++i) {`, R`    for (let i = 0; i < deref(this.mCommands).size() - 1; ++i) {`),
  c("evaluate: args not cleared per command", R`      for (n = 0; n < objectArray.length; ++n) {
        objectArray[n] = "";
      }
      if (deref(this.mParams)`, R`      n = 0;
      if (deref(this.mParams)`),
  c("evaluate: params read with none", R`      if (deref(this.mParams).size() !== 0) {`, R`      if (true) {`),
  c("evaluate: '!' not looked for", R`        if (Command.text(deref(this.mParams).get(i)).indexOf("!") > -1) {`, R`        if (false) {`),
  c("evaluate: the '!' kept in the param", R`deref(this.mParams).get(i)), 0, Command.text(deref(this.mParams).get(i)).indexOf("!")));`, R`deref(this.mParams).get(i)), 0, Command.text(deref(this.mParams).get(i)).indexOf("!") + 1));`),
  c("evaluate: the param before '!' not parsed", R`          objectArray[0] = this.parseForIndex(javaSubstring(`, R`          objectArray[0] = (javaSubstring(`),
  c("evaluate: a trailing '!' read as a value", R`.indexOf("!") === Command.text(deref(this.mParams).get(i)).length - 1 ? "" :`, R`.indexOf("!") === Command.text(deref(this.mParams).get(i)).length ? "" :`),
  c("evaluate: the value keeps the '!'", R`javaSubstring(Command.text(deref(this.mParams).get(i)), Command.text(deref(this.mParams).get(i)).indexOf("!") + 1, Command.text(deref(this.mParams).get(i)).length);`, R`javaSubstring(Command.text(deref(this.mParams).get(i)), Command.text(deref(this.mParams).get(i)).indexOf("!"), Command.text(deref(this.mParams).get(i)).length);`),
  c("evaluate: the value cut at the next '!'", R`javaSubstring(Command.text(deref(this.mParams).get(i)), Command.text(deref(this.mParams).get(i)).indexOf("!") + 1, Command.text(deref(this.mParams).get(i)).length);`, R`javaSubstring(Command.text(deref(this.mParams).get(i)), Command.text(deref(this.mParams).get(i)).indexOf("!") + 1, Command.text(deref(this.mParams).get(i)).lastIndexOf("!") > Command.text(deref(this.mParams).get(i)).indexOf("!") ? Command.text(deref(this.mParams).get(i)).lastIndexOf("!") : Command.text(deref(this.mParams).get(i)).length);`),
  c("evaluate: a plain param not parsed", R`          objectArray[0] = this.parseForIndex(Command.text(deref(this.mParams).get(i)));`, R`          objectArray[0] = Command.text(deref(this.mParams).get(i));`),
  c("evaluate: compareObjIds not recognized", R`      if (Command.text(deref(this.mCommands).get(i)) === "compareObjIds") {`, R`      if (Command.text(deref(this.mCommands).get(i)) === "compareObjId") {`),
  c("evaluate: compareObjIds run with no page", R`        if (bl) continue;
        results.addResult(this.compareObjIds());`, R`        results.addResult(this.compareObjIds());`),
  c("evaluate: compareObjIds' result dropped", R`        results.addResult(this.compareObjIds());`, R`        this.compareObjIds();`),
  c("evaluate: compareObjIds falls through", R`        results.addResult(this.compareObjIds());
        continue;`, R`        results.addResult(this.compareObjIds());`),
  c("evaluate: '-1' not looked for", R`        if (deref(objectArray[0]).indexOf("-1") > -1) { // (String): site C24`, R`        if (false) {`),
  c("evaluate: '-1' only at the start", R`        if (deref(objectArray[0]).indexOf("-1") > -1) { // (String): site C24`, R`        if (deref(objectArray[0]).indexOf("-1") === 0) {`),
  c("evaluate: the failed id from the parsed param", R`          const string = this.extractObjectiveId(Command.text(deref(this.mParams).get(i)));`, R`          const string = this.extractObjectiveId(deref(objectArray[0]));`),
  c("evaluate: the failed message changed", R`FailedResult.new$S("Attempted to access an objective with the id \"" + string`, R`FailedResult.new$S("Attempted to access objective with the id \"" + string`),
  c("evaluate: the failed result dropped", R`          results.addResult(FailedResult.new$S(`, R`          void (FailedResult.new$S(`),
  c("evaluate: a failed command still called", R`was not found."));
          continue;`, R`was not found."));`),
  c("evaluate: the command not called", R`        deref(this.mJSObject).call(Command.text(deref(this.mCommands).get(i)), objectArray);`, R`        void objectArray;`),
  c("evaluate: the command's args not passed", R`        deref(this.mJSObject).call(Command.text(deref(this.mCommands).get(i)), objectArray);`, R`        deref(this.mJSObject).call(Command.text(deref(this.mCommands).get(i)), ["", ""]);`),
  c("evaluate: lmsReturned misnamed", R`  private static readonly LMS_RETURNED: string = "lmsReturned";`, R`  private static readonly LMS_RETURNED: string = "lmsreturned";`),
  c("evaluate: args not cleared for the error", R`        for (let j = 0; j < objectArray.length; ++j) {
          objectArray[j] = "";
        }`, R`        void 0;`),
  c("evaluate: the error not asked", R`        deref(this.mJSObject).call("doGetLastError", objectArray);`, R`        void 0;`),
  c("evaluate: the error asked by another name", R`        deref(this.mJSObject).call("doGetLastError", objectArray);`, R`        deref(this.mJSObject).call("doGetDiagnostic", objectArray);`),
  c("evaluate: value and error swapped", R`        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));`, R`        results.addResult(Result.new$SSI(string2, string, this.mObjIndex));`),
  c("evaluate: the index not carried", R`        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));`, R`        results.addResult(Result.new$SSI(string, string2, 0));`),
  c("evaluate: a result added twice", R`        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));
        continue;`, R`        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));
        results.addResult(Result.new$SSI(string, string2, this.mObjIndex));
        continue;`),
  c("evaluate: no page prints nothing", R`      System.out.println("jscall: " + Command.text(deref(this.mCommands).get(i)));`, R`      void 0;`),
  c("evaluate: no page prints no args", R`        System.out.println("arg " + n + ": " + objectArray[n]); // (String): site C24`, R`        void 0;`),
  c("evaluate: no page prints one arg", R`      for (n = 0; n < objectArray.length; ++n) {
        System.out.println(`, R`      for (n = 0; n < objectArray.length - 1; ++n) {
        System.out.println(`),
  // extractObjectiveId
  c("extract: '&' not looked for", R`    if (string.indexOf("&") > -1) {`, R`    if (false) {`),
  c("extract: from the '&'", R`      return javaSubstring(string, string.indexOf("&") + 1, string.lastIndexOf("&"));`, R`      return javaSubstring(string, string.indexOf("&"), string.lastIndexOf("&"));`),
  c("extract: to the end", R`      return javaSubstring(string, string.indexOf("&") + 1, string.lastIndexOf("&"));`, R`      return javaSubstring(string, string.indexOf("&") + 1, string.length);`),
  // parseForIndex
  c("parse: looked up with no page", R`    if (this.mJSObject !== null && deref(string).indexOf("&") !== -1) {`, R`    if (deref(string).indexOf("&") !== -1) {`),
  c("parse: '&' not needed", R`    if (this.mJSObject !== null && deref(string).indexOf("&") !== -1) {`, R`    if (this.mJSObject !== null) {`),
  c("parse: data not recognized", R`      if (at(stringArray, 0).indexOf("data") !== -1) {`, R`      if (at(stringArray, 0).indexOf("dat a") !== -1) {`),
  c("parse: data's tail dropped", R`        return at(stringArray, 0) + this.findData(at(stringArray, 1)) + at(stringArray, 2);`, R`        return at(stringArray, 0) + this.findData(at(stringArray, 1));`),
  c("parse: objective not recognized", R`      if (at(stringArray, 0).indexOf("objective") !== -1) {`, R`      if (at(stringArray, 0).indexOf("objectives.x") !== -1) {`),
  c("parse: objective's head dropped", R`        return at(stringArray, 0) + this.findObjective(at(stringArray, 1)) + at(stringArray, 2);`, R`        return this.findObjective(at(stringArray, 1)) + at(stringArray, 2);`),
  c("parse: objectives looked up as data", R`        return at(stringArray, 0) + this.findObjective(at(stringArray, 1))`, R`        return at(stringArray, 0) + this.findData(at(stringArray, 1))`),
  // findObjective
  c("objective: the count asked by another name", R`    const objectArray: string[] = ["cmi.objectives._count"];`, R`    const objectArray: string[] = ["cmi.objectives.count"];`),
  c("objective: a bad count not caught", R`      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      caught($e, "Exception");
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];`, R`      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      throw $e;
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];`),
  c("objective: the id asked by another name", R`      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];`, R`      const objectArray2: string[] = ["cmi.objectives." + i + ".ID"];`),
  c("objective: the last id skipped", R`    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];`, R`    for (let i = 0; i < n - 1; ++i) {
      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];`),
  c("objective: the last match kept", R`      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];
      deref(this.mJSObject).call("doGetValue", objectArray2);
      const string3 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
      if (!(string3 === string)) continue;
      n2 = i;
      break;`, R`      const objectArray2: string[] = ["cmi.objectives." + i + ".id"];
      deref(this.mJSObject).call("doGetValue", objectArray2);
      const string3 = Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED));
      if (!(string3 === string)) continue;
      n2 = i;`),
  c("objective: the index not kept", R`    this.mObjIndex = n2;
    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#findData`, R`    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#findData`),
  // findData
  c("data: the count asked by another name", R`    const objectArray: string[] = ["adl.data._count"];`, R`    const objectArray: string[] = ["adl.data.count"];`),
  c("data: a bad count not caught", R`      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      caught($e, "Exception");
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["adl.data." + i + ".id"];`, R`      n = parseJavaInt(Command.text(deref(this.mJSObject).getMember(Command.LMS_RETURNED)));
    } catch ($e) {
      throw $e;
    }
    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["adl.data." + i + ".id"];`),
  c("data: the id asked by another name", R`      const objectArray2: string[] = ["adl.data." + i + ".id"];`, R`      const objectArray2: string[] = ["adl.data." + i + ".ID"];`),
  c("data: not found gives 0", R`    let n2 = -1;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["adl.data." + i + ".id"];`, R`    let n2 = 0;
    for (let i = 0; i < n; ++i) {
      const objectArray2: string[] = ["adl.data." + i + ".id"];`),
  c("data: the index not kept", R`    this.mObjIndex = n2;
    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#compareObjIds`, R`    string2 = "" + n2;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.Command#compareObjIds`),
  // compareObjIds
  c("compare: no ids asked", R`    for (let i = 0; i < n; ++i) {
      string = "cmi.objectives." + i + ".id";`, R`    for (let i = 0; i < 0; ++i) {
      string = "cmi.objectives." + i + ".id";`),
  c("compare: an id not kept", R`      specialResult.addObj(string3);`, R`      void string3;`),
  c("compare: a bad count read as 0", R`    const n = parseJavaInt(string2);`, R`    let n = 0;
    try {
      n = parseJavaInt(string2);
    } catch ($e) {
      caught($e, "Exception");
    }`),
  c("compare: the id asked by another name", R`      string = "cmi.objectives." + i + ".id";`, R`      string = "cmi.objectives." + i + ".identifier";`),
  // the lists
  c("lists: the iterator over the params", R`    return deref(this.mCommands).iterator();`, R`    return deref(this.mParams).iterator();`),
  c("lists: the commands for the params", R`  getParamList(): JavaArrayList<unknown> | null {
    return this.mParams;`, R`  getParamList(): JavaArrayList<unknown> | null {
    return this.mCommands;`),
  // the double: args logged by reference would show the cleared array
  d("jsobject double: args logged by reference", R`    const copy = args === null ? null : args.map((a) => (a === null ? null : String(a)));
    this.log.push(["call", methodName, copy]);`, R`    const copy = args === null ? null : args.map((a) => (a === null ? null : String(a)));
    this.log.push(["call", methodName, args]);`),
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

const EQUIV = {
  // Planted, run and missed (the "plain commands" scenario has "cmi.suspend_data!").
  "evaluate: a trailing '!' read as a value": "When the '!' is the param's last character, substring(indexOf('!') + 1, length) is already \"\", so taking the else branch gives the same value the then branch does; the original's test changes nothing it returns.",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/command.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/command.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
