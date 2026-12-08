/**
 * Shows that a replay test discriminates: plants one defect at a time in a translated file, runs the
 * test, and requires it to fail. Restores the file after every plant and checks the restore.
 *
 *   npm run plant -- test/validators.test.ts oracle/plants/validators.json
 *
 * The plant file is JSON: { "plants": [{ "name", "file", "from", "to" }], "equivalent": [{ "name", "reason" }] },
 * where `from` must occur exactly once in
 * `file` (relative to port/). A plant file may also keep a "hangs" list, shaped as plants with an "observed"
 * note: mutants that make the test loop forever, which this runner would wait on without end (it has no
 * timeout), so it does not read them. The report gives the first mismatch for each plant: read it, because a
 * plant that only breaks something incidental (an undefined read) also fails the test.
 * Exit status 0 only when every plant was caught.
 */
import { readFileSync, writeFileSync } from "node:fs";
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
const [testFile, plantsFile] = process.argv.slice(2);
if (!testFile || !plantsFile) {
  console.error("usage: plant-defects.ts <test file> <plants.json>");
  process.exit(2);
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
    writeFileSync(f, planted);
    r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--test", testFile], { cwd: PORT, encoding: "utf8" });
  } finally {
    writeFileSync(f, orig);
  }
  if (readFileSync(f, "utf8") !== orig) throw new Error(`${p.name}: restore failed`);
  const out = String(r.stdout);
  const failed = r.status !== 0;
  caughtAll &&= failed;
  console.log(`${failed ? "caught" : "MISSED"}  ${p.name}`);
  if (failed) {
    const at = out.match(/#\d+ .*/)?.[0] ?? "";
    const want = out.match(/want (.*)/)?.[1] ?? "";
    const got = out.match(/got {2}(.*)/)?.[1] ?? "";
    if (want === "" && got === "") {
      // Not a replay diff (e.g. test/handlers.test.ts): the first line naming a unit, or the first error line.
      const why = out.match(/^\s*(java:\S.*)$/m)?.[1] ?? out.match(/^\s*error: (.*)$/m)?.[1] ?? "";
      console.log(`        ${why.slice(0, 200)}`);
    } else {
      console.log(`        ${at.slice(0, 140)}\n        want ${want.slice(0, 120)}\n        got  ${got.slice(0, 120)}`);
    }
  }
}
process.exit(caughtAll ? 0 : 1);
