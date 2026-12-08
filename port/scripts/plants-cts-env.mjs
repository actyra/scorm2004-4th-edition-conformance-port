// Writes oracle/plants/cts-env.json, run against test/cts-env.test.ts: the proposer's candidates
// (scripts/propose-plants.mjs) for CTSEnvironmentVariable and EnvironmentVariable, plus hand plants for every
// member: the static initializer's two writes, the name getter's choice, the cache (its test, its read, its
// write, the variable it picks), and in both getValue methods each os.name test, each command, the "%" test
// and its result, the cache flag, both handlers and the uncaught NullPointerException; then the host
// boundary in src/java/process.ts (the IOException text, readLine's terminators). Every `from` must occur
// exactly once in its file. Mutants that survive a run and are then shown equivalent go to "equivalent"
// with their reasons.
// Usage, from port/:
//   node scripts/propose-plants.mjs . <proposed.json> src/org/adl/testsuite/util/CTSEnvironmentVariable.ts src/org/adl/util/EnvironmentVariable.ts
//   node scripts/plants-cts-env.mjs . <proposed.json>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, proposedFile] = process.argv.slice(2);
const A = "src/org/adl/testsuite/util/CTSEnvironmentVariable.ts";
const B = "src/org/adl/util/EnvironmentVariable.ts";
const P = "src/java/process.ts";
const text = Object.fromEntries([A, B, P].map((f) => [f, readFileSync(join(root, f), "utf8")]));

function check(p) {
  const n = text[p.file].split(p.from).length - 1;
  if (n !== 1) throw new Error(`${p.name}: "from" occurs ${n} times`);
  if (p.from === p.to) throw new Error(`${p.name}: no change`);
  return p;
}
const h = (file, name, from, to) => check({ name, file, from, to });

/** The body of one member: from its @port tag to the next tag. */
function member(file, m) {
  const t = text[file];
  const start = t.indexOf(`#${m}`);
  if (start < 0) throw new Error(`no tag for ${m}`);
  const end = t.indexOf("// @port", start + 1);
  return t.slice(start, end < 0 ? t.length : end);
}
/** A plant on the one occurrence of `from` inside a member; widened to start at the member's tag. */
function inMember(file, m, name, from, to) {
  const body = member(file, m);
  if (body.split(from).length - 1 !== 1) throw new Error(`${name}: "from" not once in ${m}`);
  const fromAt = body.indexOf(from);
  const slice = body.slice(0, fromAt + from.length);
  return h(file, name, slice, slice.slice(0, fromAt) + to);
}

const proposed = JSON.parse(readFileSync(proposedFile, "utf8"));
const kept = (proposed.plants ?? proposed).map(check);

const hand = [];
const C = (m, name, from, to) => hand.push(inMember(A, m, `CTSEnvironmentVariable#${name}`, from, to));
const E = (m, name, from, to) => hand.push(inMember(B, m, `EnvironmentVariable#${name}`, from, to));
const X = (name, from, to) => hand.push(h(P, `process#${name}`, from, to));

// --- CTSEnvironmentVariable: the static initializer.
C("<clinit>()V", "<clinit>: starts looked up", "CTSEnvironmentVariable.dataAlreadyLookedUp = false;", "CTSEnvironmentVariable.dataAlreadyLookedUp = true;");
C("<clinit>()V", "<clinit>: the value starts empty, not null", "CTSEnvironmentVariable.mEnvironmentVariable = null;", "CTSEnvironmentVariable.mEnvironmentVariable = \"\";");

// --- The name getter.
const NAME = "getCTSEnvironmentVarName()Ljava/lang/String;";
C(NAME, "getCTSEnvironmentVarName: names swapped", "AuditorIndicator.ON ? \"SCORM4ED_CTS10AT_HOME\" : \"SCORM4ED_TS10ST_HOME\"", "AuditorIndicator.ON ? \"SCORM4ED_TS10ST_HOME\" : \"SCORM4ED_CTS10AT_HOME\"");
C(NAME, "getCTSEnvironmentVarName: always the ST name", "AuditorIndicator.ON ? \"SCORM4ED_CTS10AT_HOME\" : \"SCORM4ED_TS10ST_HOME\"", "\"SCORM4ED_TS10ST_HOME\"");
C(NAME, "getCTSEnvironmentVarName: reads OFF", "string = AuditorIndicator.ON ?", "string = !AuditorIndicator.OFF ?");
C(NAME, "getCTSEnvironmentVarName: returns the initial empty name", "    return string;", "    return \"\";");

// --- The cached lookup.
const LOOK = "getCTSEnvironmentVariable()Ljava/lang/String;";
C(LOOK, "getCTSEnvironmentVariable: never cached", "if (CTSEnvironmentVariable.dataAlreadyLookedUp) {", "if (false) {");
C(LOOK, "getCTSEnvironmentVariable: the cache returns empty", "      return CTSEnvironmentVariable.mEnvironmentVariable;\n    }", "      return \"\";\n    }");
C(LOOK, "getCTSEnvironmentVariable: variables swapped", "AuditorIndicator.ON ? CTSEnvironmentVariable.getValue(\"SCORM4ED_CTS10AT_HOME\") : CTSEnvironmentVariable.getValue(\"SCORM4ED_TS10ST_HOME\")", "AuditorIndicator.ON ? CTSEnvironmentVariable.getValue(\"SCORM4ED_TS10ST_HOME\") : CTSEnvironmentVariable.getValue(\"SCORM4ED_CTS10AT_HOME\")");
C(LOOK, "getCTSEnvironmentVariable: always the ST variable", "AuditorIndicator.ON ? CTSEnvironmentVariable.getValue(\"SCORM4ED_CTS10AT_HOME\") : CTSEnvironmentVariable.getValue(\"SCORM4ED_TS10ST_HOME\")", "CTSEnvironmentVariable.getValue(\"SCORM4ED_TS10ST_HOME\")");
C(LOOK, "getCTSEnvironmentVariable: the value is not kept", "    CTSEnvironmentVariable.mEnvironmentVariable = AuditorIndicator.ON ?", "    const kept = AuditorIndicator.ON ?");
C(LOOK, "getCTSEnvironmentVariable: returns empty after a read", "    return CTSEnvironmentVariable.mEnvironmentVariable;\n  }", "    return \"\";\n  }");

// --- getValue, in both classes.
const GV = "getValue(Ljava/lang/String;)Ljava/lang/String;";
for (const [F, cls] of [[C, "CTSEnvironmentVariable"], [E, "EnvironmentVariable"]]) {
  F(GV, "getValue: starts null", "let string2: string | null = \"\";", "let string2: string | null = null;");
  F(GV, "getValue: Windows 95 not recognized", "javaEqualsIgnoreCase(string3, \"Windows 95\")", "javaEqualsIgnoreCase(string3, \"Windows 95!\")");
  F(GV, "getValue: Windows 98 not recognized", "javaEqualsIgnoreCase(string3, \"Windows 98\")", "javaEqualsIgnoreCase(string3, \"Windows 98!\")");
  F(GV, "getValue: Windows Me not recognized", "javaEqualsIgnoreCase(string3, \"Windows Me\")", "javaEqualsIgnoreCase(string3, \"Windows Me!\")");
  F(GV, "getValue: os.name compared case-sensitively", "javaEqualsIgnoreCase(string3, \"Windows 98\")", "string3 === \"Windows 98\"");
  F(GV, "getValue: os.name null not dereferenced", "javaEqualsIgnoreCase(string3, \"Windows 95\") || javaEqualsIgnoreCase(string3, \"Windows 98\") || javaEqualsIgnoreCase(string3, \"Windows Me\")", "(string3 !== null && (javaEqualsIgnoreCase(string3, \"Windows 95\") || javaEqualsIgnoreCase(string3, \"Windows 98\") || javaEqualsIgnoreCase(string3, \"Windows Me\")))");
  F(GV, "getValue: cmd.exe on Windows 9x", "exec(\"command.com /c echo %\" + string + \"%\")", "exec(\"cmd.exe /c echo %\" + string + \"%\")");
  F(GV, "getValue: command.com on NT", "exec(\"cmd.exe /c echo %\" + string + \"%\")", "exec(\"command.com /c echo %\" + string + \"%\")");
  F(GV, "getValue: no closing %", "exec(\"cmd.exe /c echo %\" + string + \"%\")", "exec(\"cmd.exe /c echo %\" + string)");
  F(GV, "getValue: the % test on the second character", "if (deref(string2).startsWith(\"%\")) {", "if (deref(string2).startsWith(\"%\", 1)) {");
  F(GV, "getValue: the % test never true", "if (deref(string2).startsWith(\"%\")) {", "if (deref(string2).startsWith(\"%%\")) {");
  F(GV, "getValue: a % value kept", "        string2 = \"\";\n      }", "        string2 = string2;\n      }");
  F(GV, "getValue: a % value becomes null", "        string2 = \"\";\n      }", "        string2 = null;\n      }");
  F(GV, "getValue: no line is not an error", "if (deref(string2).startsWith(\"%\")) {", "if (string2 !== null && string2.startsWith(\"%\")) {");
  F(GV, "getValue: the second line", "string2 = bufferedReader.readLine();", "bufferedReader.readLine(); string2 = bufferedReader.readLine() ?? \"\";");
  F(GV, "getValue: IOException message changed", "System.out.println(\"Could not read environment variable key \" + string);", "System.out.println(\"Could not read environment variable \" + string);");
  F(GV, "getValue: IOException silent", "System.out.println(\"Could not read environment variable key \" + string);", "/* silent */");
  F(GV, "getValue: IOException rethrown", "System.out.println(\"Could not read environment variable key \" + string);", "throw $e;");
  F(GV, "getValue: every exception swallowed", "      else {\n        throw $e;\n      }", "      else {\n        System.out.println(\"Could not read environment variable key \" + string);\n      }");
  F(GV, "getValue: the InterruptedException message changed", "{ System.out.println(\"The process has been interrupted\"); }", "{ System.out.println(\"interrupted\"); }");
  void cls;
}
C(GV, "getValue: the cache flag never set", "      CTSEnvironmentVariable.dataAlreadyLookedUp = true;\n", "");
C(GV, "getValue: the cache flag set before the read", "      const string3 = System.getProperty(\"os.name\");", "      CTSEnvironmentVariable.dataAlreadyLookedUp = true;\n      const string3 = System.getProperty(\"os.name\");");
C(GV, "getValue: the cache flag set after a failed read too", "    return string2;\n  }\n}", "    CTSEnvironmentVariable.dataAlreadyLookedUp = true;\n    return string2;\n  }\n}");

// --- The host boundary.
X("exec: IOException text without the program", "throwJava(\"IOException\", `Cannot run program \"${program}\": CreateProcess error=2, The system cannot find the file specified`);", "throwJava(\"IOException\", `Cannot run program: CreateProcess error=2, The system cannot find the file specified`);");
X("exec: a program that cannot start gives empty output", "    if (r === null) {\n", "    if (r === null) {\n      return new JavaProcess(\"\", 0);\n");
X("exec: the exit status is lost", "return new JavaProcess(r.stdout, r.exitValue ?? 0);", "return new JavaProcess(r.stdout, 0);");
X("readLine: \\r is not a terminator", "this.text[i] !== \"\\n\" && this.text[i] !== \"\\r\"", "this.text[i] !== \"\\n\"");
X("readLine: \\r\\n is two terminators", "i += this.text[i] === \"\\r\" && this.text[i + 1] === \"\\n\" ? 2 : 1;", "i += 1;");
X("readLine: an empty text is one empty line", "if (this.pos >= this.text.length) return null;", "if (this.pos > this.text.length) return null;");

const DEAD = "The arm is dead in the original, as its comment says: InterruptedException can only come from Process.waitFor, and nothing interrupts the thread that reads the variable (the suite starts no thread that could; the port's waitFor never throws it). Its message is never printed, with or without the mutant. Planted and run: missed.";
const equivalent = [
  { name: "CTSEnvironmentVariable#getValue: the InterruptedException message changed", reason: DEAD },
  { name: "EnvironmentVariable#getValue: the InterruptedException message changed", reason: DEAD },
];
const EQUIVALENT = new Set(equivalent.map((e) => e.name));

const plants = [...kept, ...hand].filter((p) => !EQUIVALENT.has(p.name));
const names = new Set();
for (const p of plants) {
  if (names.has(p.name)) throw new Error(`duplicate plant name ${p.name}`);
  names.add(p.name);
}
for (const e of equivalent) if (![...kept, ...hand].some((p) => p.name === e.name)) throw new Error(`equivalent without a plant: ${e.name}`);
writeFileSync(join(root, "oracle/plants/cts-env.json"), JSON.stringify({ plants, equivalent }, null, 2) + "\n");
console.log("cts-env", plants.length, "plants,", equivalent.length, "equivalent");
