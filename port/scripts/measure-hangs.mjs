/**
 * Measures each "hangs" plant of a plant file alone, for the "observed" note scripts/plant-defects.ts asks for:
 * applies it, runs the replay test with a time limit, records how it ended (still running at the limit, out of
 * heap, a failure at a step, or another exit), and restores the file, checking the restore. Run it on its own: it
 * edits the translated file while it runs, as the plant runner does, and writes the same .tools/plant-in-progress.json
 * record before each plant, so a stopped run is put back by the plant runner's next start.
 *
 *   node scripts/measure-hangs.mjs test/xerces-scanners.test.ts oracle/plants/xerces-scanners.json 120 out.json
 */
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
const [testFile, plantsFile, limitS, outFile] = process.argv.slice(2);
const pf = JSON.parse(readFileSync(plantsFile, "utf8"));
const IN_PROGRESS = ".tools/plant-in-progress.json";
const out = [];
for (const p of pf.hangs) {
  const orig = readFileSync(p.file, "utf8");
  if (orig.split(p.from).length !== 2) throw new Error("from not unique: " + p.name);
  const t0 = Date.now();
  let r;
  try {
    writeFileSync(IN_PROGRESS, JSON.stringify({ file: p.file, orig, name: p.name }));
    writeFileSync(p.file, orig.replace(p.from, () => p.to));
    r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--test", testFile], { encoding: "utf8", timeout: 1000 * Number(limitS), killSignal: "SIGKILL", maxBuffer: 64 * 1024 * 1024 });
  } finally {
    writeFileSync(p.file, orig);
  }
  if (readFileSync(p.file, "utf8") !== orig) throw new Error("restore failed: " + p.name);
  rmSync(IN_PROGRESS);
  const s = Math.round((Date.now() - t0) / 1000);
  const all = String(r.stdout ?? "") + String(r.stderr ?? "");
  let how;
  if (r.error && r.error.code === "ETIMEDOUT") how = "still running at " + limitS + " s, stopped";
  else if (/heap out of memory|Reached heap limit/.test(all)) how = "out of heap after " + s + " s";
  else if (/#\d+ /.test(all)) how = "failed at " + (all.match(/#\d+ [^\n]{0,120}/) ?? [""])[0] + " after " + s + " s";
  else how = "exit " + r.status + " after " + s + " s";
  out.push({ name: p.name, how });
  console.log(how.padEnd(40).slice(0, 40) + "  " + p.name);
}
writeFileSync(outFile, JSON.stringify(out, null, 1) + "\n");
