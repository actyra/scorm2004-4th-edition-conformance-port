// Writes oracle/plants/dm-interface.json, run against test/dm-interface.test.ts: the proposer's candidates
// (scripts/propose-plants.mjs) for DMFactory, SCODataManager and DMInterface, plus hand plants aimed at the
// routing, the return codes, the handlers and addDM. Every `from` must occur exactly once in its file.
// Mutants that survive a run and are then shown equivalent go to "equivalent" with their reasons.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/datamodels/DMFactory.ts src/org/adl/datamodels/SCODataManager.ts src/org/adl/datamodels/DMInterface.ts
//   node scripts/plants-dm-interface.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const F = "src/org/adl/datamodels/DMFactory.ts";
const M = "src/org/adl/datamodels/SCODataManager.ts";
const I = "src/org/adl/datamodels/DMInterface.ts";
const text = Object.fromEntries([F, M, I].map((f) => [f, readFileSync(join(root, f), "utf8")]));

function check(p) {
  const n = text[p.file].split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
const h = (file, name, from, to) => check({ name, file, from, to });

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
// Proposals and hand plants that were planted, survived, and were then shown equivalent; the reasons were
// checked against the code after the run (2026-12-06).
const DEAD_STORE = /(SCODataManager#(equals|getValue|setValue|validate)|DMInterface#(processGetValue|processSetValue|processEquals|processValidate)): constant/;
const equivalent = [];
const kept = (proposed.plants ?? proposed).filter((p) => {
  if (DEAD_STORE.test(p.name) && p.from.endsWith("let n = 0;") && p.to.endsWith("let n = 1;")) {
    equivalent.push({
      name: p.name,
      reason: "A dead store: `let n = 0` is overwritten on every path that returns. In SCODataManager each arm of the nested if assigns n (the model's answer, 401, 9000 or 9001); in DMInterface each arm assigns n (1005, 201, the manager's answer, or 9000 in a handler), and an exception no handler catches leaves the method without reading n.",
    });
    return false;
  }
  return true;
}).map(check);
equivalent.push(
  {
    name: "SCODataManager#getValue: a null first token reads as a binding",
    reason: "The mutant lets a null token past the test and then calls `requestToken!.getValue()` on it as the argument of mDataModels.get, before get runs: the same null throws NullPointerException one call later (src/java/runtime.ts maps a null-dereference TypeError to NullPointerException), with nothing changed in between. The original throws it at getType(); the caller sees the same exception either way.",
  },
  {
    name: "SCODataManager#initialize: does nothing",
    reason: "mDataModels holds only what DMFactory.createDM makes (site C21), a SCORM_2004_DM or a SCORM_2004_NAV_DM, and both initialize() methods are `return 0` with no other statement (CFR and Vineflower agree: decompiled SCORM_2004_DM.java and SCORM_2004_NAV_DM.java), whose result SCODataManager ignores. The mutant keeps the enumeration loop and drops only that call.",
  },
);
const EQUIVALENT_HAND = new Set(equivalent.map((e) => e.name));

/** The body of one method: from its @port tag to the next tag. */
function method(file, member) {
  const t = text[file];
  const start = t.indexOf(`#${member}`);
  if (start < 0) throw new Error(`no tag for ${member}`);
  const end = t.indexOf("// @port", start + 1);
  return t.slice(start, end < 0 ? t.length : end);
}
/** A plant on the one occurrence of `from` inside a method; `from` + context must be unique in the file. */
function inMethod(file, member, name, from, to) {
  const body = method(file, member);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in ${member}`);
  // Widen to a unique slice of the file: the method's tag line through `from`.
  const tagLine = body.slice(0, body.indexOf("\n"));
  const fromAt = body.indexOf(from);
  const slice = body.slice(0, fromAt + from.length);
  void tagLine;
  return h(file, name, slice, slice.slice(0, fromAt) + to);
}

const hand = [
  // DMFactory.
  h(F, "DMFactory#createDM: type 1 makes the nav model", `        dataModel = SCORM_2004_DM.new$();`, `        dataModel = SCORM_2004_NAV_DM.new$();`),
  h(F, "DMFactory#createDM: type 2 unknown", `      case 2: {\n        dataModel = SCORM_2004_NAV_DM.new$();\n        break;\n      }`, ``),
  h(F, "DMFactory#createDM: falls through from 1 to 2", `        dataModel = SCORM_2004_DM.new$();\n        break;`, `        dataModel = SCORM_2004_DM.new$();`),
  // SCODataManager.addDM.
  h(M, "SCODataManager#addDM: a second model replaces the first", `        if (dataModel2 === null) {`, `        if (dataModel2 === null || dataModel2 !== null) {`),
  h(M, "SCODataManager#addDM: only the first addDM counts", `        if (dataModel2 === null) {\n          this.mDataModels.put(dataModel.getDMBindingString(), dataModel);\n        }`, ``),
  h(M, "SCODataManager#addDM: an unknown type makes an empty table", `    if (dataModel !== null) {\n      if (this.mDataModels === null) {`, `    if (dataModel === null) { this.mDataModels ??= new JavaHashtable<string | null, DataModel>(); }\n    if (dataModel !== null) {\n      if (this.mDataModels === null) {`),
  h(M, "SCODataManager#getDataModel: a null key answers null", `    if (this.mDataModels !== null) {\n      dataModel = this.mDataModels.get(string); // (DataModel): site C21`, `    if (this.mDataModels !== null && string !== null) {\n      dataModel = this.mDataModels.get(string); // (DataModel): site C21`),
  inMethod(M, "getValue(", "SCODataManager#getValue: unknown binding 401 -> 9000", `          n = 401;`, `          n = 9000;`),
  inMethod(M, "getValue(", "SCODataManager#getValue: no models 9001 -> 9000", `      n = 9001;`, `      n = 9000;`),
  inMethod(M, "getValue(", "SCODataManager#getValue: a null first token reads as a binding", `      if (deref(requestToken).getType() === 0) {`, `      if (requestToken === null || requestToken.getType() === 0) {`),
  inMethod(M, "setValue(Lorg/adl/datamodels/DMRequest;Z)", "SCODataManager#setValue: the SCO mark dropped", `          n = dataModel.setValue$OZ(dMRequest, bl);`, `          n = dataModel.setValue$OZ(dMRequest, false);`),
  inMethod(M, "setValue(Lorg/adl/datamodels/DMRequest;)", "SCODataManager#setValue: the one-argument form marks the SCO", `    return this.setValue$OZ(dMRequest, false);`, `    return this.setValue$OZ(dMRequest, true);`),
  inMethod(M, "equals(", "SCODataManager#equals: unknown binding 401 -> 0", `          n = 401;`, `          n = 0;`),
  inMethod(M, "validate(", "SCODataManager#validate: routed to equals", `          n = dataModel.validate(dMRequest);`, `          n = dataModel.equals$DMRequest(dMRequest);`),
  inMethod(M, "terminate(", "SCODataManager#terminate: only the first model", `      while (enumeration.hasMoreElements()) {\n        const dataModel = enumeration.nextElement(); // (DataModel): site C21\n        dataModel.terminate();\n      }`, `      if (enumeration.hasMoreElements()) {\n        const dataModel = enumeration.nextElement(); // (DataModel): site C21\n        dataModel.terminate();\n      }`),
  inMethod(M, "initialize(", "SCODataManager#initialize: does nothing", `        dataModel.initialize();`, `        void dataModel;`),
  // DMInterface.
  inMethod(I, "processGetValue(Ljava/lang/String;ZLorg", "DMInterface#processGetValue: the four-argument form is an admin request", `    return DMInterface.processGetValue$SZZOO(string, false, bl, sCODataManager, dMProcessingInfo);`, `    return DMInterface.processGetValue$SZZOO(string, true, bl, sCODataManager, dMProcessingInfo);`),
  inMethod(I, "processGetValue(Ljava/lang/String;ZZ", "DMInterface#processGetValue: empty name accepted", `    if (string !== null && !(string === "")) {`, `    if (string !== null) {`),
  inMethod(I, "processGetValue(Ljava/lang/String;ZZ", "DMInterface#processGetValue: admin and default-delimiter flags swapped", `        dMRequest = DMRequest.new$SZZ(string, bl, bl2);`, `        dMRequest = DMRequest.new$SZZ(string, bl2, bl);`),
  inMethod(I, "processGetValue(Ljava/lang/String;ZZ", "DMInterface#processGetValue: 1005 -> 1004", `      n = 1005;`, `      n = 1004;`),
  inMethod(I, "processGetValue(Ljava/lang/String;ZZ", "DMInterface#processGetValue: NullPointerException escapes", `        if (isJava($e, "NullPointerException")) {`, `        if (false) {`),
  inMethod(I, "processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;)", "DMInterface#processSetValue: the four-argument form marks the SCO", `    return DMInterface.processSetValue$SSZOZ(string, string2, bl, sCODataManager, false);`, `    return DMInterface.processSetValue$SSZOZ(string, string2, bl, sCODataManager, true);`),
  inMethod(I, "processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;Z)", "DMInterface#processSetValue: a null value 201 -> 9000", `        n = 201;`, `        n = 9000;`),
  inMethod(I, "processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;Z)", "DMInterface#processSetValue: admin flag dropped", `          dMRequest = DMRequest.new$SSZ(string, string2, bl);`, `          dMRequest = DMRequest.new$SSZ(string, string2, false);`),
  inMethod(I, "processSetValue(Ljava/lang/String;Ljava/lang/String;ZLorg/adl/datamodels/SCODataManager;Z)", "DMInterface#processSetValue: the SCO mark dropped", `          n = deref(sCODataManager).setValue$OZ(dMRequest, bl2);`, `          n = deref(sCODataManager).setValue$OZ(dMRequest, false);`),
  inMethod(I, "processEquals(", "DMInterface#processEquals: NoSuchElementException escapes", `          caught($e, "NoSuchElementException");`, `          caught($e, "NumberFormatException");`),
  inMethod(I, "processEquals(", "DMInterface#processEquals: empty name refused with 1005", `    if (string !== null) {`, `    if (string !== null && string !== "") {`),
  inMethod(I, "processValidate(", "DMInterface#processValidate: routed to equals", `        n = deref(sCODataManager).validate(dMRequest);`, `        n = deref(sCODataManager).equals$DMRequest(dMRequest);`),
  inMethod(I, "processValidate(", "DMInterface#processValidate: built as an admin request", `        dMRequest = DMRequest.new$SSZ(string, string2, false);`, `        dMRequest = DMRequest.new$SSZ(string, string2, true);`),
];

const plants = [...kept, ...hand.filter((p) => !EQUIVALENT_HAND.has(p.name))];
const names = new Set();
for (const p of plants) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
writeFileSync(join(root, "oracle/plants/dm-interface.json"), JSON.stringify({ plants, equivalent }, null, 2) + "\n");
console.log("dm-interface", plants.length, "plants,", equivalent.length, "equivalent");
