/**
 * Shows that a replay test discriminates: plants one defect at a time in a translated file, runs the
 * test, and requires it to fail. Restores the file after every plant and checks the restore.
 *
 *   npm run plant -- test/validators.test.ts oracle/plants/validators.json [test name pattern]
 *
 * A test name pattern (node --test-name-pattern) runs only the tests it matches, for a plant file aimed at one
 * test of a long file (jdk-shim.test.ts runs every jdk-oracle case). With one, a baseline run comes first: it
 * must pass and must run at least one test, or the plants would be "caught" by a test that fails anyway, or
 * "missed" because nothing ran.
 *
 * Before planting, the file's original text is written to .tools/plant-in-progress.json, and removed once the
 * file is restored. A run stopped from outside (a killed process restores nothing) leaves that record, and the
 * next run puts the file back from it before anything else.
 *
 * The plant file is JSON: { "plants": [{ "name", "file", "from", "to" }], "equivalent": [{ "name", "reason" }] },
 * where `from` must occur exactly once in
 * `file` (relative to port/). A plant file may also keep a "hangs" list, shaped as plants with an "observed" note:
 * mutants that make the test loop forever, which it does not read. A plant whose test runs longer than
 * PLANT_LIMIT_S seconds (600 unless set) is stopped and reported HUNG, which counts as not caught: move it to
 * "hangs", saying what was observed (scripts/measure-hangs.mjs runs each one alone and records how it ends), or
 * make it a plant the test catches. The report gives the first mismatch for each plant: read it, because a plant
 * that only breaks something incidental (an undefined read) also fails the test.
 * Exit status 0 only when every plant was caught.
 */
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

interface Plant {
  name: string;
  file: string;
  from: string;
  to: string;
}
/** A mutant deliberately not planted because it cannot change behavior; the reason must say why. */
interface Equivalent {
  name: string;
  reason: string;
}
interface PlantFile {
  plants: Plant[];
  equivalent?: Equivalent[];
}

const PORT = fileURLToPath(new URL("..", import.meta.url));
const [testFile, plantsFile, namePattern] = process.argv.slice(2);
if (!testFile || !plantsFile) {
  console.error("usage: plant-defects.ts <test file> <plants.json> [test name pattern]");
  process.exit(2);
}
const IN_PROGRESS = join(PORT, ".tools", "plant-in-progress.json");
/**
 * The longest one plant's test may run, in seconds from PLANT_LIMIT_S (default 600): a mutant that loops, or grows its
 * output until the heap runs out, is stopped.
 */
const PLANT_LIMIT_MS = 1000 * (Number(process.env.PLANT_LIMIT_S) || 600);
if (existsSync(IN_PROGRESS)) {
  const left = JSON.parse(readFileSync(IN_PROGRESS, "utf8")) as { file: string; orig: string; name: string };
  writeFileSync(join(PORT, left.file), left.orig);
  rmSync(IN_PROGRESS);
  console.log(`restored ${left.file}: a stopped run had left plant "${left.name}" in it`);
}
const testArgs = ["--experimental-strip-types", "--no-warnings", "--test", ...(namePattern ? [`--test-name-pattern=${namePattern}`] : []), testFile];
if (namePattern) {
  const base = spawnSync(process.execPath, testArgs, { cwd: PORT, encoding: "utf8" });
  // Not "# tests": with no test matched, node still reports the file itself as one passing test.
  const re = new RegExp(namePattern);
  const ran = [...String(base.stdout).matchAll(/^ok \d+ - (.*)$/gm)].filter((m) => re.test(m[1])).length;
  if (base.status !== 0 || ran === 0) throw new Error(`baseline: ${testFile} with pattern "${namePattern}" must pass and run a test (status ${base.status}, ${ran} tests)`);
  console.log(`baseline: ${ran} test(s) matching "${namePattern}" pass`);
}
const plantFile = JSON.parse(readFileSync(join(PORT, plantsFile), "utf8")) as PlantFile;
const plants = plantFile.plants;
for (const e of plantFile.equivalent ?? []) console.log(`equivalent, not planted  ${e.name}\n        ${e.reason}`);

let caughtAll = true;
for (const p of plants) {
  const f = join(PORT, p.file);
  const orig = readFileSync(f, "utf8");
  if (orig.split(p.from).length !== 2) throw new Error(`${p.name}: "from" must occur exactly once in ${p.file}`);
  // A function replacement: a string one would read "$$" in p.to as "$" (translated names contain "$$").
  const planted = orig.replace(p.from, () => p.to);
  if (!planted.includes(p.to)) throw new Error(`${p.name}: planted text not found after replacement`);
  let r: ReturnType<typeof spawnSync>;
  try {
    writeFileSync(IN_PROGRESS, JSON.stringify({ file: p.file, orig, name: p.name }));
    writeFileSync(f, planted);
    r = spawnSync(process.execPath, testArgs, { cwd: PORT, encoding: "utf8", timeout: PLANT_LIMIT_MS, killSignal: "SIGKILL" });
  } finally {
    writeFileSync(f, orig);
  }
  rmSync(IN_PROGRESS);
  if (readFileSync(f, "utf8") !== orig) throw new Error(`${p.name}: restore failed`);
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
    caughtAll = false;
    console.log(`HUNG    ${p.name}
        stopped after ${PLANT_LIMIT_MS / 1000} s`);
    continue;
  }
  const out = String(r.stdout);
  const failed = r.status !== 0;
  caughtAll &&= failed;
  console.log(`${failed ? "caught" : "MISSED"}  ${p.name}`);
  if (failed) {
    const at = out.match(/#\d+ .*/)?.[0] ?? "";
    const want = out.match(/want (.*)/)?.[1] ?? "";
    const got = out.match(/got {2}(.*)/)?.[1] ?? "";
    if (want === "" && got === "") {
      // Not a replay diff (e.g. test/handlers.test.ts): the first line naming a unit, or the first error: its
      // line, or for a YAML block ("error: |-") the first failed test's name and the block's first lines that say
      // something.
      const block = out.match(/^( *)error: \|-?\n((?:\1 +.*\n| *\n)*)/m)?.[2].split("\n").map((l) => l.trim());
      const said = block?.filter((l) => l !== "" && !/^(\+ actual|Expected values|\.\.\.)/.test(l));
      const differ = said?.filter((l) => /^[+-] /.test(l)) ?? [];
      const failedTest = out.match(/^ *not ok \d+ - (.*)$/m)?.[1] ?? "";
      const why = out.match(/^\s*(java:\S.*)$/m)?.[1] ?? (said === undefined ? out.match(/^\s*error: (.*)$/m)?.[1] ?? "" : `${failedTest.slice(0, 80)}: ${(differ.length > 0 ? differ : said).slice(0, 3).join(" | ")}`);
      console.log(`        ${why.slice(0, 260)}`);
    } else {
      console.log(`        ${at.slice(0, 140)}\n        want ${want.slice(0, 120)}\n        got  ${got.slice(0, 120)}`);
    }
  }
}
process.exit(caughtAll ? 0 : 1);
