// Writes oracle/plants/scorte-tester.json, run against test/scorte-tester.test.ts: the proposer's candidates
// (scripts/propose-plants.mjs) for SCORTETester, plus hand plants on what the proposer's kinds do not reach:
// the Timer (the period and start time read once, the narrowing of the elapsed seconds, the asset's
// endTest argument, the time-out's messages and error), launchSCO's start second and thread name, the kept
// quirks (SetValue's "logout" test, the comment marker skip, the cast in setSCOValue), and the message copy
// loop in each of the three setValue...Data methods. Every `from` must occur exactly once in its member.
// Mutants that survive a run and are then shown equivalent go to EQUIV with their reasons.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/testsuite/rte/sco/SCORTETester.ts
//   node scripts/plants-sco-rte-tester.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const A = "src/org/adl/testsuite/rte/sco/SCORTETester.ts";
const text = readFileSync(join(root, A), "utf8");

function check(p) {
  const n = text.split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
/** The body of one member: from its @port tag to the next tag. */
function member(m) {
  const start = text.indexOf(`#${m}`);
  if (start < 0) throw new Error(`no tag for ${m}`);
  const end = text.indexOf("// @port", start + 1);
  return text.slice(start, end < 0 ? text.length : end);
}
/** A plant on the one occurrence of `from` inside a member; widened to start at the member's tag. */
function inMember(m, name, from, to) {
  const body = member(m);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in ${m}`);
  const fromAt = body.indexOf(from);
  const slice = body.slice(0, fromAt + from.length);
  return check({ name, file: A, from: slice, to: slice.slice(0, fromAt) + to });
}

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
const kept = (proposed.plants ?? proposed).map(check);

const hand = [];
const P = (m, name, from, to) => hand.push(inMember(m, `SCORTETester#${name}`, from, to));

// --- The Timer: run() and its loop.
P("run()V", "run: the period read at each wake", "sleepCurrentJavaThread(1000n, () => this.loop(var1, var4));", "sleepCurrentJavaThread(1000n, () => this.loop(var1, this.getTimeOutPeriod()));");
P("run()V", "run: the start time read at each wake", "sleepCurrentJavaThread(1000n, () => this.loop(var1, var4));", "sleepCurrentJavaThread(1000n, () => this.loop(System.currentTimeMillis(), var4));");
P("run()V", "run: the elapsed seconds not narrowed to an int", "javaLongToInt(javaLongDiv(toJavaLong(System.currentTimeMillis() - var1), 1000n)) <= var4", "Number(javaLongDiv(toJavaLong(System.currentTimeMillis() - var1), 1000n)) <= var4");
P("run()V", "run: the elapsed time in milliseconds", "javaLongToInt(javaLongDiv(toJavaLong(System.currentTimeMillis() - var1), 1000n)) <= var4", "javaLongToInt(toJavaLong(System.currentTimeMillis() - var1)) <= var4");
P("run()V", "run: an asset in a content package ends with false", "const var7: string[] = [\"true\"];", "const var7: string[] = [\"false\"];");
P("run()V", "run: an asset in a content package is not told to end", "deref(this.mJsroot).call(\"endTest\", var7);", "void var7;");
P("run()V", "run: the asset test ignores the content package", "javaToUpperCase(this.mResourceType) === \"ASSET\" && this.mIsScoInContentPackage", "javaToUpperCase(this.mResourceType) === \"ASSET\"");
P("run()V", "run: the time-out's summary message dropped", "deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(3, Messages.getString$S(\"SCORTETester.60\")));", "void 0;");
P("run()V", "run: the time-out's detailed message retyped", "DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(3, Messages.getString$S(\"SCORTETester.60\")));", "DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(4, Messages.getString$S(\"SCORTETester.60\")));");
P("run()V", "run: the time-out sets no error", "      deref(this.mSCOSession).setError();\n      const var10", "      const var10");
P("run()V", "run: the time-out ends with true", "const var10: string[] = [\"false\"];", "const var10: string[] = [\"true\"];");
P("run()V", "run: an initialized SCO keeps the loop going", "      } else {\n        var6 = true;\n      }\n    }", "      } else {\n        sleepCurrentJavaThread(1000n, () => this.loop(var1, var4));\n        return;\n      }\n    }");
P("run()V", "run: mTestComplete not reset at the start", "    this.mTestComplete = false;\n    this.loop(var1, var4);", "    this.loop(var1, var4);");

// --- launchSCO.
P("launchSCO()V", "launchSCO: the start second not read", "this.setStartTime(var4.get(13));", "this.setStartTime(0);");
P("launchSCO()V", "launchSCO: the thread named otherwise", "JavaRunnableThread.new$RunnableS(this, \"Timer\")", "JavaRunnableThread.new$RunnableS(this, \"timer\")");
P("launchSCO()V", "launchSCO: the session not cleared", "deref(this.mSCOSession).clearSession();", "void 0;");
P("launchSCO()V", "launchSCO: the page given no error count", "const var2: (string | null)[] = [this.mLaunchLine, var1];", "const var2: (string | null)[] = [this.mLaunchLine];");

// --- Kept quirks.
P("SetValue(Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;", "SetValue: logout caught for any element", "deref(var2) === \"logout\" && deref(var1) === \"cmi.exit\"", "deref(var2) === \"logout\"");
P("SetValue(Ljava/lang/String;Ljava/lang/String;Z)Ljava/lang/String;", "SetValue: a null value not dereferenced", "deref(var2) === \"logout\" && deref(var1) === \"cmi.exit\"", "var2 === \"logout\" && deref(var1) === \"cmi.exit\"");
P("setupCommentsFromLMS(Ljava/lang/String;)V", "setupCommentsFromLMS: the empty marker not skipped", "if (var3[var4] !== \"[1c][2l][3t]\") {", "if (true) {");
P("setSCOValue(Lorg/adl/datamodels/SCODataManager;)V", "setSCOValue: the casts unchecked", "javaCheckCast(deref(this.mInitData).get(i), isString, \"java.lang.String\")", "deref(this.mInitData).get(i) as string | null");
P("setSCOValue(Lorg/adl/datamodels/SCODataManager;)V", "setSCOValue: credit and mode swapped", "DMInterface.processSetValue$SSZO(\"cmi.credit\", init(2), true, var1);", "DMInterface.processSetValue$SSZO(\"cmi.credit\", init(3), true, var1);");

// --- The message copy loop in each setValue...Data method.
for (const [m, name] of [
  ["setValueCommentsFromLMS(ILjava/lang/String;Ljava/lang/String;)V", "setValueCommentsFromLMS"],
  ["setValueObjectiveData(ILjava/lang/String;Ljava/lang/String;)V", "setValueObjectiveData"],
  ["setValueDatamapData(ILjava/lang/String;Ljava/lang/String;)V", "setValueDatamapData"],
]) {
  P(m, `${name}: the messages not cleared`, "    deref(MessageCollection.getInstance()).clear();\n", "");
  P(m, `${name}: the messages copied with type 1`, "LogMessage.new$IS(var5, var6)", "LogMessage.new$IS(1, var6)");
  P(m, `${name}: the last message not copied`, "var7 < var4;", "var7 < var4 - 1;");
}

const VAR5 = "var5 (the message type) starts at 0; the loop assigns it from the message before its one read, the LogMessage it builds, and nothing reads it after the loop, so its starting value is never read.";
const EQUIV = {
  "org.adl.testsuite.rte.sco.SCORTETester#setValueCommentsFromLMS: constant (SCORTETester.ts line 998)": VAR5,
  "org.adl.testsuite.rte.sco.SCORTETester#setValueObjectiveData: constant (SCORTETester.ts line 1073)": VAR5,
  "org.adl.testsuite.rte.sco.SCORTETester#setValueDatamapData: constant (SCORTETester.ts line 1126)": VAR5,
};
// Mutants that make the replay loop forever (the plant runner has no timeout, so they are kept apart).
const HANGS = {
  "org.adl.testsuite.rte.sco.SCORTETester#run: logical (SCORTETester.ts line 401)":
    "`!this.mTestComplete || !var6`: once Initialize has run, a pass sets var6 and never sleeps, and the loop goes on while mTestComplete is false, so the Timer's task never ends and the replay's drain spins (observed 2026-12-07: the test ran over 15 minutes and was killed). The original with this change would busy-loop the Timer too.",
};
const all = [...kept, ...hand].filter((p) => !(p.name in HANGS));
for (const n of Object.keys(HANGS)) if (![...kept, ...hand].some((p) => p.name === n)) throw new Error(`hang without a plant: ${n}`);
const names = new Set();
for (const p of all) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
for (const n of Object.keys(EQUIV)) if (!names.has(n)) throw new Error(`equivalent without a plant: ${n}`);
const out = {
  plants: all.filter((p) => !(p.name in EQUIV)),
  equivalent: all.filter((p) => p.name in EQUIV).map((p) => ({ name: p.name, reason: EQUIV[p.name] })),
  hangs: [...kept, ...hand].filter((p) => p.name in HANGS).map((p) => ({ ...p, observed: HANGS[p.name] })),
};
writeFileSync(join(root, "oracle/plants/scorte-tester.json"), JSON.stringify(out, null, 2) + "\n");
console.log("scorte-tester", out.plants.length, "plants,", out.equivalent.length, "equivalent,", out.hangs.length, "hangs");
