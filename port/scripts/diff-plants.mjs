// Applies each named plant to a copy, runs diffparse.mjs against the original, restores, and prints one
// summary line per plant. Usage: node scripts/diff-plants.mjs <original port> <copy port> <plants.json>
// <names.txt> <count>, names.txt holding one plant name per line. The copy must be a copy of port/.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

const [orig, copy, plantsFile, namesFile, count] = process.argv.slice(2);
const plants = JSON.parse(readFileSync(plantsFile, "utf8")).plants;
const names = readFileSync(namesFile, "utf8").trim().split(/\r?\n/);
const script = join(import.meta.dirname, "diff-parse.mjs");
for (const name of names) {
  const p = plants.find((x) => x.name === name);
  if (p === undefined) { console.log(`no plant: ${name}`); continue; }
  const f = join(copy, p.file);
  const before = readFileSync(f, "utf8");
  if (before.split(p.from).length !== 2) { console.log(`anchor not unique: ${name}`); continue; }
  try {
    writeFileSync(f, before.replace(p.from, () => p.to));
    const r = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", script, orig, copy, count], { encoding: "utf8", timeout: 600000 });
    const out = (r.stdout + r.stderr).trim().split("\n");
    console.log(`${name}\n    ${out.at(-1)}${r.error ? " (" + r.error.message + ")" : ""}`);
  } finally {
    writeFileSync(f, before);
  }
  if (readFileSync(f, "utf8") !== before) throw new Error(`restore failed: ${name}`);
}
