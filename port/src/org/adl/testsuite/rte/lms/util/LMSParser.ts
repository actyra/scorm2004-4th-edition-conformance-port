// @port java:org.adl.testsuite.rte.lms.util.LMSParser
// Translated from port/decompiled/cfr/LMSTest/org/adl/testsuite/rte/lms/util/LMSParser.java (Vineflower
// agrees apart from local names and if/else for CFR's continues). javap -c -p of the class in LMSTest.jar
// read beside it on 2026-12-07: the two String constants are inlined as literals (ldc) at every use; every
// string concatenation is javac's StringBuffer chain, so null appends "null", as + on null does here;
// parseCommands' (String) cast is a checkcast on Iterator.next().
//
// The LMS test applet's parser of a test case's keys. parseCommands reads "->"-separated command keys from
// the iterator (LMSTestCaseInterface passes an Activity's command list) and fills the Command with the API
// call and its parameter, each one looked up in the "commands" bundle, and the expected Results; parseUIKeys
// turns "~"-separated question keys into text from the "userinterface" bundle. The fields other than
// mUIQuestionArray are package-private in the original and public here.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/lms-parser.json):
// - Every index into a split result has no range test: a command key with too few parts (GLE and GES read
//   the fourth part, GET the second after its loop, COI the second), a question key ending in "@", and a
//   SET parameter whose last part has no "!" (setFinalSplitArray's substring(0, -1)) throw part way, after
//   the command or the parameter is already added.
// - parseSetCommandsDMParams handles 2 to 6 "~"-separated parts; any other count keeps the first part's
//   text alone.
// - A GET's middle parts use the key itself when its text is "" and the key is not (commands.properties maps
//   "es" to ""); only the last middle part counts.
// - The no-argument constructor leaves mIter and mComm null: parseCommands is then a NullPointerException.
// - getLearnerInfoForResultValue reads the shared LMSSession without a null test: no packages, an index of
//   0 (getCurrentPackage reads index -1) and a null L2 name throw.
// - mRess is only ever added to; a second parseCommands appends to the same Results.
import { Command } from "./Command.ts";
import { LMSMessages } from "./LMSMessages.ts";
import { LMSSession } from "./LMSSession.ts";
import { Result } from "./Result.ts";
import { Results } from "./Results.ts";
import { SpecialResult } from "./SpecialResult.ts";
import type { JavaIterator } from "../../../../../../java/collections.ts";
import { javaSplit } from "../../../../../../java/regex.ts";
import { at, aset, deref, javaCheckCast, javaSubstring } from "../../../../../../java/runtime.ts";
import { registerClass } from "../../../../../../java/classes.ts";

const isString = (v: unknown): v is string => typeof v === "string";

export class LMSParser {
  static readonly $javaName: string = "org.adl.testsuite.rte.lms.util.LMSParser";

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#COMMAND_RESOURCE_BUNDLE:Ljava/lang/String;
  private static readonly COMMAND_RESOURCE_BUNDLE: string = "commands";
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#UI_RESOURCE_BUNDLE:Ljava/lang/String;
  private static readonly UI_RESOURCE_BUNDLE: string = "userinterface";
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mIter:Ljava/util/Iterator;
  mIter: JavaIterator<unknown> | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mComm:Lorg/adl/testsuite/rte/lms/util/Command;
  mComm: Command | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mRes:Lorg/adl/testsuite/rte/lms/util/Result;
  mRes: Result | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mResSpecial:Lorg/adl/testsuite/rte/lms/util/SpecialResult;
  mResSpecial: SpecialResult | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mRess:Lorg/adl/testsuite/rte/lms/util/Results;
  mRess: Results | null = null;
  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#mUIQuestionArray:[Ljava/lang/String;
  private mUIQuestionArray: (string | null)[] | null = null;

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mRes = Result.new$();
    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
  }
  static new$(): LMSParser {
    const o = new LMSParser();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#<init>(Ljava/util/Iterator;Lorg/adl/testsuite/rte/lms/util/Command;)V
  private init$OO(iterator: JavaIterator<unknown> | null, command: Command | null): void {
    // super(): java.lang.Object
    this.mRes = Result.new$();
    this.mResSpecial = SpecialResult.new$();
    this.mRess = Results.new$();
    this.mIter = iterator;
    this.mComm = command;
  }
  static new$OO(iterator: JavaIterator<unknown> | null, command: Command | null): LMSParser {
    const o = new LMSParser();
    o.init$OO(iterator, command);
    return o;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseCommands()V
  parseCommands(): void {
    let string: string | null = "";
    while (deref(this.mIter).hasNext()) {
      string = javaCheckCast(deref(this.mIter).next(), isString, "java.lang.String");
      const stringArray = javaSplit(string, "->");
      const string2 = at(stringArray, 0);
      if (string2 === "GET" || string2 === "I" || string2 === "C") {
        this.parseGetCommands(stringArray);
      } else if (string2 === "SET") {
        this.parseSetCommands(stringArray);
      } else if (string2 === "GES" || string2 === "GeDi") {
        this.parseGESCommands(stringArray);
      } else if (string2 === "GLE") {
        this.parseGLECommands(stringArray);
      } else if (string2 === "T") {
        this.parseTerminateCommands(stringArray);
      } else if (string2 === "COI") {
        this.parseCompareObjIdCommands(stringArray);
      }
    }
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseUIKeys(Ljava/lang/String;)Ljava/lang/String;
  parseUIKeys(string: string | null): string | null {
    let string2 = "";
    this.mUIQuestionArray = javaSplit(string, "~");
    let stringBuffer = "";
    let string3: string | null = "";
    for (let i = 0; i < this.mUIQuestionArray.length; ++i) {
      string3 = this.getUIMessage(this.mUIQuestionArray[i]);
      if (i === 0) {
        stringBuffer += string3;
      } else {
        stringBuffer += "~" + string3;
      }
    }
    string2 = stringBuffer;
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#getUIMessage(Ljava/lang/String;)Ljava/lang/String;
  private getUIMessage(string: string | null): string | null {
    let string2: string | null = "";
    if (deref(string).indexOf("@") !== -1) {
      const stringArray = javaSplit(string, "@");
      if (at(stringArray, 1).indexOf(".") !== -1) {
        const n = at(stringArray, 1).indexOf(".");
        let string3 = at(stringArray, 0);
        const string4 = javaSubstring(at(stringArray, 1), 0, n);
        string3 = string3 + javaSubstring(at(stringArray, 1), n);
        string2 = LMSMessages.getInstance$().getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, string3, string4);
      } else {
        string2 = LMSMessages.getInstance$().getString$SSS(LMSParser.UI_RESOURCE_BUNDLE, at(stringArray, 0), at(stringArray, 1));
      }
    } else {
      string2 = LMSMessages.getInstance$().getString$SS(LMSParser.UI_RESOURCE_BUNDLE, string);
    }
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseCompareObjIdCommands([Ljava/lang/String;)V
  private parseCompareObjIdCommands(stringArray: string[]): void {
    let string = "";
    this.setCommandDMCall(at(stringArray, 0));
    string = at(stringArray, 1);
    this.setCommandParams$S(string);
    const stringArray2 = javaSplit(string, ",");
    const n = stringArray2.length;
    this.mResSpecial = SpecialResult.new$();
    for (let i = 0; i < n; ++i) {
      this.mResSpecial.addObj(stringArray2[i]);
    }
    deref(this.mRess).addResult(this.mResSpecial);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseGLECommands([Ljava/lang/String;)V
  private parseGLECommands(stringArray: string[]): void {
    let string = "";
    let string2 = "";
    this.setCommandDMCall(at(stringArray, 0));
    this.setCommandParams$();
    string2 = at(stringArray, 2);
    string = at(stringArray, 3);
    this.mRes = Result.new$SS(string2, string);
    deref(this.mRess).addResult(this.mRes);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseGESCommands([Ljava/lang/String;)V
  private parseGESCommands(stringArray: string[]): void {
    let string = "";
    let string2 = "";
    let string3 = "";
    for (let i = 0; i < stringArray.length; ++i) {
      string = stringArray[i];
      if (i === 0) {
        this.setCommandDMCall(string);
      } else if (i === 1) {
        this.setCommandParams$S(string);
      } else if (i === 2) {
        string2 = string;
      }
    }
    string3 = at(stringArray, 3);
    this.mRes = Result.new$SS(string2, string3);
    deref(this.mRess).addResult(this.mRes);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseTerminateCommands([Ljava/lang/String;)V
  private parseTerminateCommands(stringArray: string[]): void {
    this.setCommandDMCall(at(stringArray, 0));
    this.setCommandParams$();
    this.mRes = Result.new$SS("", "");
    deref(this.mRess).addResult(this.mRes);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseSetCommands([Ljava/lang/String;)V
  private parseSetCommands(stringArray: string[]): void {
    let string: string | null = "";
    let string2 = "";
    let string3: string | null = "";
    let string4 = "";
    for (let i = 0; i < stringArray.length; ++i) {
      string2 = stringArray[i];
      if (i === 0) {
        this.setCommandDMCall(string2);
      } else if (i === 1) {
        this.parseSetCommandsDMParams(string2);
      } else if (i === stringArray.length - 1) {
        string4 = string2;
      } else {
        string = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, string2);
        string3 = string;
      }
    }
    this.mRes = Result.new$SS(string3, string4);
    deref(this.mRess).addResult(this.mRes);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseGetCommands([Ljava/lang/String;)V
  private parseGetCommands(stringArray: string[]): void {
    let string: string | null = "";
    let string2 = "";
    let string3: string | null = "";
    let string4 = "";
    let string5: string | null = "";
    for (let i = 0; i < stringArray.length; ++i) {
      string2 = stringArray[i];
      if (i === 0) {
        this.setCommandDMCall(string2);
      } else if (i === 1) {
        string5 = this.parseGetCommandsDMParams(string2);
      } else if (i === stringArray.length - 1) {
        string4 = string2;
      } else {
        string = deref(LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, string2)) === "" && !(string2 === "") ? string2 : LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, string2);
        string3 = string;
      }
    }
    if (at(stringArray, 1).indexOf("LN") > -1 || at(stringArray, 1).indexOf("LI") > -1) {
      const string6 = at(stringArray, 1);
      string3 = this.getLearnerInfoForResultValue(string6);
    }
    if (deref(string5) === "") {
      this.mRes = Result.new$SS(string3, string4);
    } else {
      this.mRes = Result.new$SSS(string3, string4, string5);
      string5 = ""; // never read again, as in the original
    }
    deref(this.mRess).addResult(this.mRes);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#setCommandDMCall(Ljava/lang/String;)V
  private setCommandDMCall(string: string | null): void {
    let string2: string | null = "";
    string2 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, string);
    deref(this.mComm).addCommand(string2);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#setCommandParams()V
  private setCommandParams$(): void {
    deref(this.mComm).addParams("");
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#setCommandParams(Ljava/lang/String;)V
  private setCommandParams$S(string: string | null): void {
    deref(this.mComm).addParams(string);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseSetCommandsDMParams(Ljava/lang/String;)V
  private parseSetCommandsDMParams(string: string | null): void {
    const string2 = string;
    const stringArray = javaSplit(string2, "~");
    let string3 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 0));
    if (stringArray.length === 2) {
      const stringArray2 = this.setFinalSplitArray(stringArray);
      string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray2, 0)) + "!" + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray2, 1));
    } else if (stringArray.length === 3) {
      const stringArray3 = this.setFinalSplitArray(stringArray);
      string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray3, 0)) + "!" + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray3, 1));
    } else if (stringArray.length === 4) {
      const stringArray4 = this.setFinalSplitArray(stringArray);
      const string4 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray4, 1));
      string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + at(stringArray, 2) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray4, 0)) + "!" + string4;
    } else if (stringArray.length === 5) {
      if (deref(string2).indexOf("a~n~r") > -1) {
        const stringArray5 = javaSplit(at(stringArray, 2), "!");
        string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray5, 0)) + "!" + LMSMessages.getInstance$().getString$SSS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray5, 1), at(stringArray, 3)) + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 4));
      } else {
        const stringArray6 = javaSplit(at(stringArray, 4), "!");
        string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 2)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 3)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray6, 0)) + "!" + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray6, 1));
      }
    } else if (stringArray.length === 6) {
      const stringArray7 = this.setFinalSplitArray(stringArray);
      string3 = string3 + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 2)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 3)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 4)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray7, 0)) + "!" + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray7, 1));
    }
    this.setCommandParams$S(string3);
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#setFinalSplitArray([Ljava/lang/String;)[Ljava/lang/String;
  private setFinalSplitArray(stringArray: string[]): (string | null)[] {
    const n = stringArray.length - 1;
    const stringArray2: (string | null)[] = [null, null];
    if (at(stringArray, n).indexOf("!") === at(stringArray, n).length - 1) {
      aset(stringArray2, 0, javaSubstring(at(stringArray, n), 0, at(stringArray, n).length - 1));
      aset(stringArray2, 1, "");
    } else {
      aset(stringArray2, 0, javaSubstring(at(stringArray, n), 0, at(stringArray, n).indexOf("!")));
      aset(stringArray2, 1, javaSubstring(at(stringArray, n), at(stringArray, n).indexOf("!") + 1, at(stringArray, n).length));
    }
    return stringArray2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#parseGetCommandsDMParams(Ljava/lang/String;)Ljava/lang/String;
  private parseGetCommandsDMParams(string: string | null): string | null {
    let string2: string | null = "";
    let string3: string | null = "";
    const string4 = string;
    if (deref(string4).indexOf("~") !== -1) { // string4.toString(): the string itself
      const stringArray = javaSplit(string4, "~");
      if (at(stringArray, 1) === "INTR" && deref(string4).indexOf("!") > -1) {
        for (let i = 0; i < stringArray.length; ++i) {
          if (stringArray[i].indexOf("!") > -1) {
            const stringArray2 = javaSplit(stringArray[i], "!");
            string3 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray2, 1));
            stringArray[i] = at(stringArray2, 0);
          }
        }
      }
      if (stringArray.length === 6 && deref(string4).indexOf("a~n~r") > -1) {
        string2 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 0)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 2)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 3)) + "." + LMSMessages.getInstance$().getString$SSS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 4), at(stringArray, 5));
      } else if (stringArray.length === 4 && deref(string4).indexOf("a~n~r") > -1) {
        string2 = LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 0)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 1)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 2)) + "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, at(stringArray, 3));
      } else {
        let stringBuffer = "";
        for (let i = 0; i < stringArray.length; ++i) {
          if (i === 0) {
            stringBuffer += LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, stringArray[i]);
          } else {
            stringBuffer += "." + LMSMessages.getInstance$().getString$SS(LMSParser.COMMAND_RESOURCE_BUNDLE, stringArray[i]);
          }
        }
        string2 = stringBuffer;
      }
    } else {
      string2 = string4;
    }
    this.setCommandParams$S(string2);
    return string3;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#getLearnerInfoForResultValue(Ljava/lang/String;)Ljava/lang/String;
  private getLearnerInfoForResultValue(string: string | null): string | null {
    let string2: string | null = "";
    const string3 = deref(string);
    string2 = deref(LMSSession.getInstance().getCurrentPackage()) === "API" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL1Name() : LMSSession.getInstance().getL1ID()) : (deref(LMSSession.getInstance().getL2Name()) === "" ? (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL1Name() : LMSSession.getInstance().getL1ID()) : (string3.indexOf("LN") > -1 ? LMSSession.getInstance().getL2Name() : LMSSession.getInstance().getL2ID()));
    return string2;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#getExpectedResults()Lorg/adl/testsuite/rte/lms/util/Results;
  getExpectedResults(): Results | null {
    return this.mRess;
  }

  // @port java:org.adl.testsuite.rte.lms.util.LMSParser#getCommands()Lorg/adl/testsuite/rte/lms/util/Command;
  getCommands(): Command | null {
    return this.mComm;
  }
}

registerClass(LMSParser);
