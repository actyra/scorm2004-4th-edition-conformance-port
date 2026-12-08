// Writes oracle/plants/lms-parser.json, run against test/lms-parser.test.ts: plants for the statements of
// LMSParser. Checks that every "from" occurs exactly once in the file. Equivalents are planted, run and
// missed before their reasons are written.
// Run from port/: node scripts/plants-lms-parser.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const FILE = "src/org/adl/testsuite/rte/lms/util/LMSParser.ts";
const G = R`LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, `;
const s = (name, from, to) => ({ name, file: FILE, from, to });

const plants = [
  // The constants and the constructors.
  s("constant: commands bundle", R`COMMAND_RESOURCE_BUNDLE: string = "commands";`, R`COMMAND_RESOURCE_BUNDLE: string = "userinterface";`),
  s("constant: userinterface bundle", R`UI_RESOURCE_BUNDLE: string = "userinterface";`, R`UI_RESOURCE_BUNDLE: string = "Instructions";`),
  s("init: no mRes", R`    this.mRes = Result.new$();
    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
  }
  static new$(): LMSParser {`, R`    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
  }
  static new$(): LMSParser {`),
  s("init: no mResSpecial", R`    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
  }
  static new$(): LMSParser {`, R`    this.mRess = Results.new$();
  }
  static new$(): LMSParser {`),
  s("init: no mRess", R`    this.mRess = Results.new$();
  }
  static new$(): LMSParser {`, R`  }
  static new$(): LMSParser {`),
  s("initOO: no mRes", R`    this.mRes = Result.new$();
    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
    this.mIter = iterator;`, R`    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
    this.mIter = iterator;`),
  s("initOO: no mResSpecial", R`    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
    this.mIter = iterator;`, R`    this.mRess = Results.new$();
    this.mIter = iterator;`),
  s("initOO: mRess shared", R`    this.mRess = Results.new$();
    this.mIter = iterator;`, R`    this.mRess = LMSParser.shared ?? (LMSParser.shared = Results.new$());
    this.mIter = iterator;`),
  s("initOO: mIter not kept", R`    this.mIter = iterator;`, R`    void iterator;`),
  s("initOO: mComm not kept", R`    this.mComm = command;`, R`    void command;`),

  // parseCommands.
  s("parseCommands: one key only", R`    while (deref(this.mIter).hasNext()) {`, R`    if (deref(this.mIter).hasNext()) {`),
  s("parseCommands: no cast", R`javaCheckCast(deref(this.mIter).next(), isString, "java.lang.String")`, R`String(deref(this.mIter).next())`),
  s("parseCommands: split on -", R`javaSplit(string, "->")`, R`javaSplit(string, "-")`),
  s("parseCommands: first part unchecked", R`const string2 = at(stringArray, 0);`, R`const string2 = stringArray[0];`),
  s("parseCommands: no I", R`string2 === "GET" || string2 === "I" || string2 === "C"`, R`string2 === "GET" || string2 === "C"`),
  s("parseCommands: no C", R`string2 === "GET" || string2 === "I" || string2 === "C"`, R`string2 === "GET" || string2 === "I"`),
  s("parseCommands: no GET", R`string2 === "GET" || string2 === "I" || string2 === "C"`, R`string2 === "I" || string2 === "C"`),
  s("parseCommands: SET case", R`} else if (string2 === "SET") {`, R`} else if (string2 === "Set") {`),
  s("parseCommands: no GeDi", R`string2 === "GES" || string2 === "GeDi"`, R`string2 === "GES"`),
  s("parseCommands: no GES", R`string2 === "GES" || string2 === "GeDi"`, R`string2 === "GeDi"`),
  s("parseCommands: GLE as GES", R`        this.parseGLECommands(stringArray);`, R`        this.parseGESCommands(stringArray);`),
  s("parseCommands: no T", R`} else if (string2 === "T") {`, R`} else if (string2 === "Terminate") {`),
  s("parseCommands: no COI", R`} else if (string2 === "COI") {`, R`} else if (string2 === "COIs") {`),

  // parseUIKeys and getUIMessage.
  s("parseUIKeys: split on ,", R`this.mUIQuestionArray = javaSplit(string, "~");`, R`this.mUIQuestionArray = javaSplit(string, ",");`),
  s("parseUIKeys: empty keys dropped", R`this.mUIQuestionArray = javaSplit(string, "~");`, R`this.mUIQuestionArray = javaSplit(string, "~").filter((x) => x !== "");`),
  s("parseUIKeys: first with ~", R`        stringBuffer += string3;`, R`        stringBuffer += "~" + string3;`),
  s("parseUIKeys: later without ~", R`        stringBuffer += "~" + string3;`, R`        stringBuffer += string3;`),
  s("getUIMessage: @ at the start ignored", R`if (deref(string).indexOf("@") !== -1) {`, R`if (deref(string).indexOf("@") > 0) {`),
  s("getUIMessage: dot test inverted", R`if (at(stringArray, 1).indexOf(".") !== -1) {`, R`if (at(stringArray, 1).indexOf(".") === -1) {`),
  s("getUIMessage: last dot", R`const n = at(stringArray, 1).indexOf(".");`, R`const n = at(stringArray, 1).lastIndexOf(".");`),
  s("getUIMessage: parameter keeps the dot", R`const string4 = javaSubstring(at(stringArray, 1), 0, n);`, R`const string4 = javaSubstring(at(stringArray, 1), 0, n + 1);`),
  s("getUIMessage: key loses the dot", R`string3 = string3 + javaSubstring(at(stringArray, 1), n);`, R`string3 = string3 + javaSubstring(at(stringArray, 1), n + 1);`),
  s("getUIMessage: key and parameter swapped", R`getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, string3, string4)`, R`getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, string4, string3)`),
  s("getUIMessage: parameter is the key", R`getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, at(stringArray, 0), at(stringArray, 1))`, R`getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, at(stringArray, 0), at(stringArray, 0))`),
  s("getUIMessage: plain key from commands", R`getString$SS(LMSParser.UI_RESOURCE_BUNDLE, string)`, R`getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, string)`),

  // parseCompareObjIdCommands.
  s("COI: parameter read before the call", R`    this.setCommandDMCall(at(stringArray, 0));
    string = at(stringArray, 1);`, R`    string = at(stringArray, 1);
    this.setCommandDMCall(at(stringArray, 0));`),
  s("COI: no parameter", R`    this.setCommandParams$S(string);
    const stringArray2 = javaSplit(string, ",");`, R`    const stringArray2 = javaSplit(string, ",");`),
  s("COI: split on ;", R`javaSplit(string, ",")`, R`javaSplit(string, ";")`),
  s("COI: one SpecialResult for all", R`    this.mResSpecial = SpecialResult.new$();
    for`, R`    for`),
  s("COI: last object dropped", R`    for (let i = 0; i < n; ++i) {`, R`    for (let i = 0; i < n - 1; ++i) {`),
  s("COI: result not added", R`    deref(this.mRess).addResult(this.mResSpecial);`, R`    void this.mResSpecial;`),

  // parseGLECommands.
  s("GLE: no parameter", R`    this.setCommandParams$();
    string2 = at(stringArray, 2);`, R`    string2 = at(stringArray, 2);`),
  s("GLE: parts swapped", R`    string2 = at(stringArray, 2);
    string = at(stringArray, 3);`, R`    string2 = at(stringArray, 3);
    string = at(stringArray, 2);`),
  s("GLE: result arguments swapped", R`this.mRes = Result.new$SS(string2, string);`, R`this.mRes = Result.new$SS(string, string2);`),
  s("GLE: result not added", R`    this.mRes = Result.new$SS(string2, string);
    deref(this.mRess).addResult(this.mRes);`, R`    this.mRes = Result.new$SS(string2, string);`),

  // parseGESCommands.
  s("GES: two parts read", R`    for (let i = 0; i < stringArray.length; ++i) {
      string = stringArray[i];`, R`    for (let i = 0; i < Math.min(2, stringArray.length); ++i) {
      string = stringArray[i];`),
  s("GES: parameter from part 2", R`      } else if (i === 1) {
        this.setCommandParams$S(string);`, R`      } else if (i === 2) {
        this.setCommandParams$S(string);`),
  s("GES: value from part 3", R`      } else if (i === 2) {
        string2 = string;`, R`      } else if (i === 3) {
        string2 = string;`),
  s("GES: error code from part 2", R`    string3 = at(stringArray, 3);`, R`    string3 = at(stringArray, 2);`),
  s("GES: result arguments swapped", R`this.mRes = Result.new$SS(string2, string3);`, R`this.mRes = Result.new$SS(string3, string2);`),

  // parseTerminateCommands.
  s("T: no parameter", R`    this.setCommandParams$();
    this.mRes = Result.new$SS("", "");`, R`    this.mRes = Result.new$SS("", "");`),
  s("T: a default Result", R`this.mRes = Result.new$SS("", "");`, R`this.mRes = Result.new$();`),
  s("T: a null error code", R`this.mRes = Result.new$SS("", "");`, R`this.mRes = Result.new$SS("", null);`),

  // parseSetCommands.
  s("SET: parameter from part 2", R`      } else if (i === 1) {
        this.parseSetCommandsDMParams(string2);`, R`      } else if (i === 2) {
        this.parseSetCommandsDMParams(string2);`),
  s("SET: last part is a middle part", R`      } else if (i === stringArray.length - 1) {
        string4 = string2;
      } else {
        string = LMSMessages`, R`      } else if (i === stringArray.length) {
        string4 = string2;
      } else {
        string = LMSMessages`),
  s("SET: middle not looked up", R`        string = ${G}string2);
        string3 = string;`, R`        string = string2;
        string3 = string;`),
  s("SET: first middle part wins", R`        string = ${G}string2);
        string3 = string;`, R`        string = ${G}string2);
        string3 = string3 === "" ? string : string3;`),
  s("SET: result arguments swapped", "\n    this.mRes = Result.new$SS(string3, string4);", "\n    this.mRes = Result.new$SS(string4, string3);"),

  // parseGetCommands.
  s("GET: parameter's type dropped", R`        string5 = this.parseGetCommandsDMParams(string2);`, R`        this.parseGetCommandsDMParams(string2);`),
  s("GET: parameter from part 2", R`      } else if (i === 1) {
        string5 =`, R`      } else if (i === 2) {
        string5 =`),
  s("GET: error code from the part before the last", R`      } else if (i === stringArray.length - 1) {
        string4 = string2;
      } else {
        string = deref(`, R`      } else if (i === stringArray.length - 2) {
        string4 = string2;
      } else {
        string = deref(`),
  s("GET: a key with no text gives empty", R`=== "" && !(string2 === "") ? string2 :`, R`=== "" && !(string2 === "") ? "" :`),
  s("GET: a key with no text is looked up", R`=== "" && !(string2 === "") ? string2 :`, R`=== "-" && !(string2 === "") ? string2 :`),
  s("GET: middle never looked up", R`=== "" && !(string2 === "") ? string2 : ${G}string2);`, R`=== "" && !(string2 === "") ? string2 : string2;`),
  s("GET: first middle part wins", R`string2);
        string3 = string;
      }
    }
    if (at(stringArray, 1)`, R`string2);
        string3 = string3 === "" ? string : string3;
      }
    }
    if (at(stringArray, 1)`),
  s("GET: LI not learner info", R`if (at(stringArray, 1).indexOf("LN") > -1 || at(stringArray, 1).indexOf("LI") > -1) {`, R`if (at(stringArray, 1).indexOf("LN") > -1) {`),
  s("GET: LN not learner info", R`if (at(stringArray, 1).indexOf("LN") > -1 || at(stringArray, 1).indexOf("LI") > -1) {`, R`if (at(stringArray, 1).indexOf("LI") > -1) {`),
  s("GET: learner info from the first part", R`const string6 = at(stringArray, 1);`, R`const string6 = at(stringArray, 0);`),
  s("GET: learner info not used", R`      string3 = this.getLearnerInfoForResultValue(string6);`, R`      void this.getLearnerInfoForResultValue(string6);`),
  s("GET: always two arguments", R`if (deref(string5) === "") {`, R`if (string5 !== null) {`),
  s("GET: always three arguments", R`if (deref(string5) === "") {`, R`if (string5 === null) {`),
  s("GET: type and error code swapped", R`Result.new$SSS(string3, string4, string5)`, R`Result.new$SSS(string3, string5, string4)`),
  s("GET: result not added", R`      string5 = ""; // never read again, as in the original
    }
    deref(this.mRess).addResult(this.mRes);`, R`      string5 = ""; // never read again, as in the original
    }`),

  // setCommandDMCall and setCommandParams.
  s("setCommandDMCall: the key itself", R`    deref(this.mComm).addCommand(string2);`, R`    deref(this.mComm).addCommand(string);`),
  s("setCommandDMCall: not added", R`    deref(this.mComm).addCommand(string2);`, R`    void string2;`),
  s("setCommandParams: not empty", R`    deref(this.mComm).addParams("");`, R`    deref(this.mComm).addParams("-");`),
  s("setCommandParams(String): not added", R`    deref(this.mComm).addParams(string);`, R`    void string;`),

  // parseSetCommandsDMParams.
  s("SET params: split on !", R`const stringArray = javaSplit(string2, "~");`, R`const stringArray = javaSplit(string2, "!");`),
  s("SET params: first part not looked up", R`let string3 = ${G}at(stringArray, 0));`, R`let string3: string | null = at(stringArray, 0);`),
  s("SET params: no 2-part form", R`    if (stringArray.length === 2) {`, R`    if (stringArray.length === 20) {`),
  s("SET params: no 3-part form", R`    } else if (stringArray.length === 3) {`, R`    } else if (stringArray.length === 30) {`),
  s("SET params: no 4-part form", R`    } else if (stringArray.length === 4) {`, R`    } else if (stringArray.length === 40) {`),
  s("SET params: no 5-part form", R`    } else if (stringArray.length === 5) {`, R`    } else if (stringArray.length === 50) {`),
  s("SET params: no 6-part form", R`    } else if (stringArray.length === 6) {`, R`    } else if (stringArray.length === 60) {`),
  s("SET params 2: = for !", R`at(stringArray2, 0)) + "!" +`, R`at(stringArray2, 0)) + "=" +`),
  s("SET params 2: value is the name", R`"!" + ${G}at(stringArray2, 1));`, R`"!" + ${G}at(stringArray2, 0));`),
  s("SET params 3: middle dropped", R`string3 = string3 + "." + ${G}at(stringArray, 1)) + "." + ${G}at(stringArray3, 0))`, R`string3 = string3 + "." + ${G}at(stringArray3, 0))`),
  s("SET params 3: value dropped", R`"!" + ${G}at(stringArray3, 1));`, R`"!";`),
  s("SET params 4: index looked up", R`+ "." + at(stringArray, 2) + "." +`, R`+ "." + ${G}at(stringArray, 2)) + "." +`),
  s("SET params 4: value not looked up", R`const string4 = ${G}at(stringArray4, 1));`, R`const string4 = at(stringArray4, 1);`),
  s("SET params 4: value is the name", R`const string4 = ${G}at(stringArray4, 1));`, R`const string4 = ${G}at(stringArray4, 0));`),
  s("SET params 4: name dropped", R`"." + ${G}at(stringArray4, 0)) + "!" + string4;`, R`"!" + string4;`),
  s("SET params 5: a~n~r test from 1", R`if (deref(string2).indexOf("a~n~r") > -1) {`, R`if (deref(string2).indexOf("a~n~r") > 0) {`),
  s("SET params 5: request split from part 1", R`javaSplit(at(stringArray, 2), "!")`, R`javaSplit(at(stringArray, 1), "!")`),
  s("SET params 5: target from part 4", R`getString$SSS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray5, 1), at(stringArray, 3))`, R`getString$SSS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray5, 1), at(stringArray, 4))`),
  s("SET params 5: suffix dropped", R`at(stringArray, 3)) + ${G}at(stringArray, 4));`, R`at(stringArray, 3));`),
  s("SET params 5: request name dropped", R`"." + ${G}at(stringArray5, 0)) + "!" +`, R`"!" +`),
  s("SET params 5: other split on ~", R`javaSplit(at(stringArray, 4), "!")`, R`javaSplit(at(stringArray, 4), "~")`),
  s("SET params 5: other part 3 dropped", R`"." + ${G}at(stringArray, 3)) + "." + ${G}at(stringArray6, 0))`, R`"." + ${G}at(stringArray6, 0))`),
  s("SET params 5: other value dropped", R`"!" + ${G}at(stringArray6, 1));`, R`"!";`),
  s("SET params 6: part 4 dropped", R`at(stringArray, 4)) + "." + ${G}at(stringArray7, 0))`, R`at(stringArray, 4)) + "." + "x"`),
  s("SET params 6: value dropped", R`"!" + ${G}at(stringArray7, 1));`, R`"!";`),
  s("SET params: not added", R`    this.setCommandParams$S(string3);
  }`, R`  }`),

  // setFinalSplitArray.
  s("setFinalSplitArray: second part", R`    const n = stringArray.length - 1;`, R`    const n = 1;`),
  s("setFinalSplitArray: always the ends-with-! form", R`if (at(stringArray, n).indexOf("!") === at(stringArray, n).length - 1) {`, R`if (true) {`),
  s("setFinalSplitArray: name keeps the !", R`aset(stringArray2, 0, javaSubstring(at(stringArray, n), 0, at(stringArray, n).indexOf("!")));`, R`aset(stringArray2, 0, javaSubstring(at(stringArray, n), 0, at(stringArray, n).indexOf("!") + 1));`),
  s("setFinalSplitArray: value keeps the !", R`at(stringArray, n).indexOf("!") + 1, at(stringArray, n).length));`, R`at(stringArray, n).indexOf("!"), at(stringArray, n).length));`),
  s("setFinalSplitArray: name of the ends-with-! form keeps it", R`aset(stringArray2, 0, javaSubstring(at(stringArray, n), 0, at(stringArray, n).length - 1));`, R`aset(stringArray2, 0, at(stringArray, n));`),

  // parseGetCommandsDMParams.
  s("GET params: ~ test from 2", R`if (deref(string4).indexOf("~") !== -1) {`, R`if (deref(string4).indexOf("~") > 1) {`),
  s("GET params: no ~ looked up", R`      string2 = string4;
    }`, R`      string2 = ${G}string4);
    }`),
  s("GET params: INTR is OB", R`if (at(stringArray, 1) === "INTR" &&`, R`if (at(stringArray, 1) === "OB" &&`),
  s("GET params: last part not stripped", R`        for (let i = 0; i < stringArray.length; ++i) {
          if (stringArray[i].indexOf("!") > -1) {`, R`        for (let i = 0; i < stringArray.length - 1; ++i) {
          if (stringArray[i].indexOf("!") > -1) {`),
  s("GET params: type is the name", R`string3 = ${G}at(stringArray2, 1));`, R`string3 = ${G}at(stringArray2, 0));`),
  s("GET params: first type wins", R`string3 = ${G}at(stringArray2, 1));`, R`string3 = string3 === "" ? ${G}at(stringArray2, 1)) : string3;`),
  s("GET params: part keeps its !", R`            stringArray[i] = at(stringArray2, 0);`, R`            void stringArray2;`),
  s("GET params: 6-part form without a~n~r", R`if (stringArray.length === 6 && deref(string4).indexOf("a~n~r") > -1) {`, R`if (stringArray.length === 6) {`),
  s("GET params: 6-part form never", R`if (stringArray.length === 6 && deref(string4).indexOf("a~n~r") > -1) {`, R`if (stringArray.length === 60 && deref(string4).indexOf("a~n~r") > -1) {`),
  s("GET params 6: target not a parameter", R`getString$SSS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 4), at(stringArray, 5));`, R`getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 4)) + "." + at(stringArray, 5);`),
  s("GET params 6: part 3 dropped", R`at(stringArray, 2)) + "." + ${G}at(stringArray, 3)) + "." + LMSMessages.getInstance$().getString$SSS(`, R`at(stringArray, 2)) + "." + LMSMessages.getInstance$().getString$SSS(`),
  s("GET params 4 (a~n~r): part 3 dropped", R`at(stringArray, 2)) + "." + ${G}at(stringArray, 3));`, R`at(stringArray, 2));`),
  s("GET params 4 (a~n~r): never", R`} else if (stringArray.length === 4 && deref(string4).indexOf("a~n~r") > -1) {`, R`} else if (false) {`),
  s("GET params: first part with a dot", R`            stringBuffer += ${G}stringArray[i]);`, R`            stringBuffer += "." + ${G}stringArray[i]);`),
  s("GET params: / between parts", R`            stringBuffer += "." + ${G}stringArray[i]);`, R`            stringBuffer += "/" + ${G}stringArray[i]);`),
  s("GET params: not added", R`    this.setCommandParams$S(string2);
    return string3;`, R`    return string3;`),
  s("GET params: no type", R`    this.setCommandParams$S(string2);
    return string3;`, R`    this.setCommandParams$S(string2);
    return "";`),

  // getLearnerInfoForResultValue.
  s("learner info: DMI is the API", R`getCurrentPackage()) === "API"`, R`getCurrentPackage()) === "DMI"`),
  s("learner info: no null package test", R`deref(LMSSession.getInstance().getCurrentPackage()) === "API"`, R`LMSSession.getInstance().getCurrentPackage() === "API"`),
  s("learner info: API name and ID swapped", R`=== "API" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL1Name() : LMSSession.getInstance().getL1ID())`, R`=== "API" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL1ID() : LMSSession.getInstance().getL1Name())`),
  s("learner info: no L2 name test inverted", R`deref(LMSSession.getInstance().getL2Name()) === ""`, R`deref(LMSSession.getInstance().getL2Name()) !== ""`),
  s("learner info: no null L2 name test", R`deref(LMSSession.getInstance().getL2Name()) === ""`, R`LMSSession.getInstance().getL2Name() === ""`),
  s("learner info: no L2 gives the L2 values", R`=== "" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL1Name() : LMSSession.getInstance().getL1ID())`, R`=== "" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL2Name() : LMSSession.getInstance().getL2ID())`),
  s("learner info: L2 name and ID swapped", R`(string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL2Name() : LMSSession.getInstance().getL2ID()))`, R`(string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL2ID() : LMSSession.getInstance().getL2Name()))`),
  s("learner info: LN read as LI", R`const string3 = deref(string);`, R`const string3 = deref(string).replace("LN", "LI");`),

  // The getters.
  s("getExpectedResults: a new one", R`  getExpectedResults(): Results | null {
    return this.mRess;`, R`  getExpectedResults(): Results | null {
    return Results.new$();`),
  s("getCommands: a new one", R`  getCommands(): Command | null {
    return this.mComm;`, R`  getCommands(): Command | null {
    return Command.new$();`),
];

let bad = 0;
const names = new Set();
const text = readFileSync(FILE, "utf8");
for (const pl of plants) {
  const n = text.split(pl.from).length - 1;
  if (n !== 1) { console.log(`from occurs ${n} times: ${pl.name}`); bad++; }
  if (names.has(pl.name)) { console.log("duplicate name " + pl.name); bad++; }
  names.add(pl.name);
}
if (bad > 0) process.exit(1);

const EQUIV = {
  "T: a default Result": "Result() sets mValue and mErrorCode to \"\" and leaves mType null and mIndex 0, which is what Result(\"\", \"\") does (Result.ts init$ and init$SS, from the same constructors in the decompiled class). Planted, run and missed 2026-12-07.",
  "GET params 4 (a~n~r): never": "The 4-part a~n~r branch joins the commands texts of parts 0 to 3 with \".\", which is what the loop after it does for any 4 parts; a null text is \"null\" in both. Planted, run and missed 2026-12-07; the branch is still covered (GET->a~n~r~rv).",
};
const out = { plants: plants.filter((pl) => !(pl.name in EQUIV)), equivalent: plants.filter((pl) => pl.name in EQUIV).map((pl) => ({ name: pl.name, reason: EQUIV[pl.name] })) };
writeFileSync("oracle/plants/lms-parser.json", JSON.stringify(out, null, 2) + "\n");
console.log(`oracle/plants/lms-parser.json: plants ${out.plants.length} equivalent ${out.equivalent.length}`);
