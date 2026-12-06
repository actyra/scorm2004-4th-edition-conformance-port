// Writes oracle/plants/scorm-2004-dm.json (run against test/scorm-2004-dm.test.ts) and
// oracle/plants/message-collection.json (run against test/message-collection.test.ts): the proposer's
// candidates (scripts/propose-plants.mjs) less the one that edits only a comment, plus hand plants aimed at
// the descriptor table, the uniqueness and write-once rules, terminate() and the pause/accept state.
// Every `from` must occur exactly once in its file. Mutants that survived a run and were then shown
// equivalent are written to "equivalent" with their reasons. Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/datamodels/ieee/SCORM_2004_DM.ts src/org/adl/util/MessageCollection.ts
//   node scripts/plants-scorm-2004-dm.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const DM = "src/org/adl/datamodels/ieee/SCORM_2004_DM.ts";
const MC = "src/org/adl/util/MessageCollection.ts";
const text = { [DM]: readFileSync(join(root, DM), "utf8"), [MC]: readFileSync(join(root, MC), "utf8") };

function check(p) {
  const n = text[p.file].split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
const h = (file, name, from, to) => check({ name, file, from, to });

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
// Proposals that were planted, survived, and were then shown equivalent; the reasons were checked against
// the code after the run (2026-12-06).
const DEAD_STORE = /SCORM_2004_DM#(equals|getValue|setValue|validate|terminate): constant/;
const equivalent = [];
const kept = (proposed.plants ?? proposed).filter((p) => {
  // Edits the number in a comment ("section 4" in the cast note): not a change to code.
  if (p.name.includes("MessageCollection#get: constant")) return false;
  if (DEAD_STORE.test(p.name) && p.from.endsWith("let n = 0;")) {
    equivalent.push({
      name: p.name,
      reason: "A dead store: `let n = 0` is overwritten before any read, by `n = this.findElement(...)` (equals, getValue, setValue, validate; the statement between only makes a DMProcessingInfo) or by `n = this.getValue(...)` (terminate, which never reads n and returns 0).",
    });
    return false;
  }
  if (p.name.includes("SCORM_2004_DM#<init>: constant") && p.from.includes('new$SSIO("comment", null, 4000,') && p.to.includes("4001, SPMRangeValidator.new$I(4000)")) {
    equivalent.push({
      name: p.name,
      reason: "Changes only the descriptor's mValueSPM (the validator's SPM stays 4000). mValueSPM is read only under `this.mTruncSPM` (SCORM_2004_DMElement.ts lines 379 and 401, both exempted as dead), and no class in the jars sets mTruncSPM; the other occurrences are writes (grep of src and decompiled/cfr).",
    });
    return false;
  }
  return true;
}).map(check);
equivalent.push({
  name: "SCORM_2004_DM#confirmUniqueness: not paused while it runs (pause(true) at the start -> pause(false))",
  reason: "mAccept is read only by MessageCollection.add(Collection), which nothing between the two pause calls reaches (no class in the jars calls it at all: the only uses of MessageCollection are this pause pair and SCORTETester's size/get/clear), and the pause(false) at the end sets mAccept true either way.",
});
const unitEquivalent = [];

const replay = [
  ...kept.filter((p) => !p.name.includes("#hasMessages: relational")),
  // The descriptor table.
  h(DM, "SCORM_2004_DM#<init>: cmi.location SPM 1000 -> 999", `DMElementDescriptor.new$SSIO("location", null, 1000, SPMRangeValidator.new$I(1000));`, `DMElementDescriptor.new$SSIO("location", null, 999, SPMRangeValidator.new$I(999));`),
  h(DM, "SCORM_2004_DM#<init>: comments_from_lms.n.comment writable", `    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);\n    dMElementDescriptor.mIsWriteable = false;\n    vector.add(dMElementDescriptor);\n    dMElementDescriptor = DMElementDescriptor.new$SSIO("location", null, 250`, `    dMElementDescriptor.mDelimiters.add(dMDelimiterDescriptor);\n    vector.add(dMElementDescriptor);\n    dMElementDescriptor = DMElementDescriptor.new$SSIO("location", null, 250`),
  h(DM, "SCORM_2004_DM#<init>: cmi.exit readable", `VocabularyValidator.new$AS(stringArray4));\n    dMElementDescriptor.mIsReadable = false;`, `VocabularyValidator.new$AS(stringArray4));`),
  h(DM, "SCORM_2004_DM#<init>: \"logout\" missing from cmi.exit's vocabulary", `["time-out", "suspend", "logout", "normal", ""]`, `["time-out", "suspend", "normal", ""]`),
  h(DM, "SCORM_2004_DM#<init>: interactions.n.objectives.n.id not unique", `    dMElementDescriptor.mIsUnique = true;\n    vector2.add(dMElementDescriptor);`, `    vector2.add(dMElementDescriptor);`),
  h(DM, "SCORM_2004_DM#<init>: objectives.n.id not write-once", `    dMElementDescriptor.mWriteOnce = true;`, `    dMElementDescriptor.mWriteOnce = false;`),
  h(DM, "SCORM_2004_DM#<init>: total_time default PT0S", `DMElementDescriptor.new$SSO("total_time", "PT0H0M0S", DurationValidator.new$());`, `DMElementDescriptor.new$SSO("total_time", "PT0S", DurationValidator.new$());`),
  h(DM, "SCORM_2004_DM#<init>: binding \"cmj\"", `    this.mBinding$$SCORM_2004_DM = "cmi";`, `    this.mBinding$$SCORM_2004_DM = "cmj";`),
  // setValue: uniqueness, write-once, records, the SCO mark.
  h(DM, "SCORM_2004_DM#setValue: 1006 -> 1005", `              n = 1006;`, `              n = 1005;`),
  h(DM, "SCORM_2004_DM#setValue: the same id on the same record refused", `getInternalValue()) === requestToken!.getValue()) {`, `getInternalValue()) !== requestToken!.getValue()) {`),
  h(DM, "SCORM_2004_DM#setValue: 1009 -> 1008", `              n = 1009;`, `              n = 1008;`),
  h(DM, "SCORM_2004_DM#setValue: write-once test negated", `!(deref((dMProcessingInfo.mElement as SCORM_2004_DMElement).getInternalValue()) === requestToken!.getValue())`, `(deref((dMProcessingInfo.mElement as SCORM_2004_DMElement).getInternalValue()) === requestToken!.getValue())`),
  h(DM, "SCORM_2004_DM#setValue: a refused duplicate keeps its new record", `              if (n !== 0 && dMProcessingInfo.mRecords !== null) {`, `              if (n === 0 && dMProcessingInfo.mRecords !== null) {`),
  h(DM, "SCORM_2004_DM#setValue: a failed set keeps its new record", `            if (dMProcessingInfo.mRecords !== null && n !== 0 && n !== 9002) {`, `            if (dMProcessingInfo.mRecords !== null && n === 0 && n !== 9002) {`),
  h(DM, "SCORM_2004_DM#setValue: 9002 -> 9003 in the record test", `n !== 0 && n !== 9002) {`, `n !== 0 && n !== 9003) {`),
  h(DM, "SCORM_2004_DM#setValue: the SCO mark inverted", `              dMProcessingInfo.mElement!.setBySCO(bl);`, `              dMProcessingInfo.mElement!.setBySCO(!bl);`),
  h(DM, "SCORM_2004_DM#getValue: default delimiters never supplied", `dMRequest!.isAdminRequest(), dMRequest!.supplyDefaultDelimiters(), dMProcessingInfo) : 9000;`, `dMRequest!.isAdminRequest(), false, dMProcessingInfo) : 9000;`),
  // terminate.
  h(DM, "SCORM_2004_DM#terminate: total_time replaced by session_time", `      string = DMTimeUtility.add(string3, string2);`, `      string = string2;`),
  h(DM, "SCORM_2004_DM#terminate: session_time read without admin", `DMRequest.new$SZZ("cmi.session_time", true, false);`, `DMRequest.new$SZZ("cmi.session_time", false, false);`),
  h(DM, "SCORM_2004_DM#terminate: progress equal to the threshold is not completed", `      if (parseJavaDouble(string2) >= parseJavaDouble(string)) {\n        dMRequest = DMRequest.new$SSZ("cmi.completion_status"`, `      if (parseJavaDouble(string2) > parseJavaDouble(string)) {\n        dMRequest = DMRequest.new$SSZ("cmi.completion_status"`),
  h(DM, "SCORM_2004_DM#terminate: progress below the threshold not incomplete", `      } else if (parseJavaDouble(string2) < parseJavaDouble(string)) {`, `      } else if (parseJavaDouble(string2) > parseJavaDouble(string)) {`),
  h(DM, "SCORM_2004_DM#terminate: score equal to passing is failed", `        if (parseJavaDouble(string2) >= parseJavaDouble(string)) {\n          dMRequest = DMRequest.new$SSZ("cmi.success_status", "passed"`, `        if (parseJavaDouble(string2) > parseJavaDouble(string)) {\n          dMRequest = DMRequest.new$SSZ("cmi.success_status", "passed"`),
  h(DM, "SCORM_2004_DM#terminate: no score gives failed, not unknown", `DMRequest.new$SSZ("cmi.success_status", "unknown", true);`, `DMRequest.new$SSZ("cmi.success_status", "failed", true);`),
  h(DM, "SCORM_2004_DM#terminate: logout does not resume", `dMProcessingInfo.mValue === "logout"`, `dMProcessingInfo.mValue === "normal"`),
  h(DM, "SCORM_2004_DM#terminate: suspend sets entry ab-initio", `DMRequest.new$SSZ("cmi.entry", "resume", true);`, `DMRequest.new$SSZ("cmi.entry", "ab-initio", true);`),
  h(DM, "SCORM_2004_DM#terminate: session_time not re-created", `      this.mElements$$SCORM_2004_DM!.put(dMElementDescriptor.mBinding, sCORM_2004_DMElement);`, `      void sCORM_2004_DMElement;`),
  h(DM, "SCORM_2004_DM#terminate: exit left as normal", `DMRequest.new$SSZ("cmi.exit", "", true);`, `DMRequest.new$SSZ("cmi.exit", "normal", true);`),
  // confirmUniqueness.
  h(DM, "SCORM_2004_DM#confirmUniqueness: index tokens counted as elements", `      if (deref(var10).getType() !== 2) {`, `      if (deref(var10).getType() !== 1) {`),
  h(DM, "SCORM_2004_DM#confirmUniqueness: stops one index late", `        if (++var9 === var4) {`, `        if (var9++ === var4) {`),
  h(DM, "SCORM_2004_DM#confirmUniqueness: a match is not a duplicate", `        if (var8 === 9501) {`, `        if (var8 === 9502) {`),
  h(DM, "SCORM_2004_DM#confirmUniqueness: the value's delimiters dropped", `      var13 = var13 + deref(var15).showDotNotation();`, `      var13 = var13 + "";`),
  h(DM, "SCORM_2004_DM#confirmUniqueness: scans the last record too", `var33 < var29 - 1; var33++`, `var33 < var29; var33++`),
  h(DM, "SCORM_2004_DM#confirmUniqueness: left paused", `    MessageCollection.getInstance()!.pause(false);`, `    MessageCollection.getInstance()!.pause(true);`),
  // findElement.
  h(DM, "SCORM_2004_DM#findElement: unknown element 401 -> 402", `      } else {\n        n = 401;`, `      } else {\n        n = 402;`),
  h(DM, "SCORM_2004_DM#findElement: an element with children accepted", `.mChildren !== null) {\n      n = 401;`, `.mChildren === null) {\n      n = 401;`),
  h(DM, "SCORM_2004_DM#findElement: a delimiter after the element ends a SetValue request", `          } else if (requestToken.getType() === 4) {\n            n = 9000;\n            bl = true;\n          }\n        }\n        while`, `          } else if (requestToken.getType() === 4) {\n            bl = true;\n          }\n        }\n        while`),
  // MessageCollection, as the scenarios read it.
  h(MC, "MessageCollection#pause: inverted", `    this.mAccept = !bl;`, `    this.mAccept = bl;`),
  h(MC, "MessageCollection#clear: leaves it paused", `    this.mAccept = true;\n    this.mMessages!.clear();`, `    this.mAccept = false;\n    this.mMessages!.clear();`),
  h(MC, "MessageCollection#clear: keeps the messages", `    this.mAccept = true;\n    this.mMessages!.clear();`, `    this.mAccept = true;`),
  h(MC, "MessageCollection#<init>: starts paused", `    this.mAccept = true;\n    this.mDetailedLogWriterIsWaiting = false;`, `    this.mAccept = false;\n    this.mDetailedLogWriterIsWaiting = false;`),
  h(MC, "MessageCollection#add(LogMessage): drops the message", `    this.mMessages!.add(logMessage);`, `    void logMessage;`),
  h(MC, "MessageCollection#add(Collection): paused returns true", `    let bl = false;\n    if (this.mAccept) {`, `    let bl = true;\n    if (this.mAccept) {`),
  h(MC, "MessageCollection#addMessage: drops the message", `    MessageCollection.mAllMessages!.add(logMessage);`, `    void logMessage;`),
  h(MC, "MessageCollection#size: always 0", `    return this.mMessages!.size();`, `    return 0;`),
  h(MC, "MessageCollection#isEmpty: always false", `    return this.mMessages!.isEmpty();`, `    return false;`),
  h(MC, "MessageCollection#getInstance: a new collection each time", `    return MessageCollection.mInstance;`, `    return MessageCollection.new$();`),
];

const unit = [
  ...kept.filter((p) => p.name.includes("#hasMessages: relational")),
  h(MC, "MessageCollection#addMessage: notify() not called", `      javaNotify(this); // this.notify()`, `      // javaNotify(this);`),
  h(MC, "MessageCollection#addMessage: waiting flag not cleared", `      javaNotify(this); // this.notify()\n      this.mDetailedLogWriterIsWaiting = false;`, `      javaNotify(this); // this.notify()`),
  h(MC, "MessageCollection#addMessage: notify() before the message is queued", `    MessageCollection.mAllMessages!.add(logMessage);\n    if (this.mDetailedLogWriterIsWaiting) {\n      javaNotify(this); // this.notify()\n      this.mDetailedLogWriterIsWaiting = false;\n    }`, `    if (this.mDetailedLogWriterIsWaiting) {\n      javaNotify(this); // this.notify()\n      this.mDetailedLogWriterIsWaiting = false;\n    }\n    MessageCollection.mAllMessages!.add(logMessage);`),
  h(MC, "MessageCollection#<init>: keeps the previous queue (mAllMessages ??= new LinkedList)", `    MessageCollection.mAllMessages = new JavaLinkedList<LogMessage | null>();`, `    MessageCollection.mAllMessages ??= new JavaLinkedList<LogMessage | null>();`),
  h(MC, "MessageCollection#hasMessages: does not mark the writer as waiting",`        this.mDetailedLogWriterIsWaiting = true;`, `        this.mDetailedLogWriterIsWaiting = false;`),
];

for (const [name, plants, eq] of [["scorm-2004-dm", replay, equivalent], ["message-collection", unit, unitEquivalent]]) {
  writeFileSync(join(root, "oracle/plants", name + ".json"), JSON.stringify({ plants, equivalent: eq }, null, 2) + "\n");
  console.log(name, plants.length, "plants,", eq.length, "equivalent");
}
