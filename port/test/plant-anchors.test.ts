/**
 * Every plant in oracle/plants stays runnable: its `from` text occurs exactly once in its file, which is
 * what scripts/plant-defects.ts requires before it plants anything. The plants themselves run only on
 * request (npm run plant), so an edit that duplicates or removes an anchor would otherwise go unnoticed
 * until the next plant run, and the plant file would stop proving anything. Two anchors went stale that way
 * (phase1/joda-singles): javaRegionMatches repeated a line of javaEqualsIgnoreCase, and the replay's
 * usesUnset line changed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

interface Plant {
  name: string;
  file: string;
  from: string;
  to: string;
}

const root = new URL("../", import.meta.url);
const dir = new URL("oracle/plants/", root);
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();

test("the plant directory holds plant files", () => {
  assert.ok(files.length > 0, "no plant files in oracle/plants");
});

for (const f of files) {
  test(`${f}: every plant's "from" occurs exactly once in its file`, () => {
    const { plants } = JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")) as { plants: Plant[] };
    const problems: string[] = [];
    const names = new Set<string>();
    for (const p of plants) {
      if (names.has(p.name)) problems.push(`${p.name}: the name is used twice`);
      names.add(p.name);
      if (p.from === p.to) problems.push(`${p.name}: "to" equals "from", so nothing is planted`);
      const target = new URL(p.file, root);
      if (!fs.existsSync(target)) {
        problems.push(`${p.name}: ${p.file} does not exist`);
        continue;
      }
      const text = fs.readFileSync(target, "utf8");
      const n = text.split(p.from).length - 1;
      // A working copy saved with CRLF (the repository is LF, .gitattributes) misses every multi-line
      // anchor; say so instead of reporting the anchors as gone (phase1/joda-core: 25 at once).
      const crlf = n === 0 && p.from.includes("\n") && text.includes("\r\n") ? ` (${p.file} has CRLF line endings; the repository's are LF)` : "";
      if (n !== 1) problems.push(`${p.name}: occurs ${n} times in ${p.file}${crlf}`);
    }
    assert.deepEqual(problems, []);
  });
}
