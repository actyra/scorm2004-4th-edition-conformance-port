/**
 * The held arms (docs/design/translation-conventions.md section 2, "Held arms"): an arm of a translated method may
 * wait for a later step by throwing a plain Error, and ledger/held-arms.json lists every one with its exact text.
 *
 * Checked here: each hold under src/org/apache is listed; each listed hold occurs exactly once, in its file and
 * its method; each class it waits for is in the slice and not yet translated, so the step that translates one
 * must lift the hold (and record the arm on Java 8). The checks are functions of the sources, so the last test
 * can show each of them fail. What a hold does at run time is checked by the test of its class.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

interface Hold {
  method: string;
  file: string;
  text: string;
  step: number;
  waitsFor: string[];
  reason: string;
}

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const holds = (JSON.parse(readFileSync(join(ROOT, "ledger/held-arms.json"), "utf8")) as { holds: Hold[] }).holds;
const slice = (JSON.parse(readFileSync(join(ROOT, "ledger/xerces-slice.json"), "utf8")) as { classes: Record<string, unknown> }).classes;

/** Every .ts file under src/org/apache: its path from port/, with forward slashes, to its text. */
function sources(): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    for (const n of readdirSync(dir)) {
      const p = join(dir, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".ts")) out.set(relative(ROOT, p).replaceAll("\\", "/"), readFileSync(p, "utf8"));
    }
  };
  walk(join(ROOT, "src/org/apache"));
  return out;
}

/** A hold in the code: `new Error("held for step N ...")`, whatever quotes or spacing it has. */
const HOLD = /new\s+Error\(\s*(["'`])(held for step \d+.*?)\1\s*\)/gs;
const TAG = /@port\s+(java:[^#\s]+#\S+)/g;

function problems(files: Map<string, string>, list: Hold[]): string[] {
  const out: string[] = [];
  const found: { file: string; method: string | undefined; text: string }[] = [];
  for (const [file, text] of files) {
    for (const m of text.matchAll(HOLD)) {
      found.push({ file, method: [...text.slice(0, m.index).matchAll(TAG)].at(-1)?.[1], text: m[2] });
    }
    // Any other spelling of a hold (a constant, a template, another class) would slip past HOLD, so refuse it.
    const mentions = text.split(/\r?\n/).filter((l) => /held for step \d/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)).length;
    const matched = [...text.matchAll(HOLD)].length;
    if (mentions !== matched) out.push(`${file}: ${mentions} lines of code say "held for step", ${matched} as new Error("held for step ...")`);
  }
  for (const f of found) {
    if (!list.some((h) => h.file === f.file && h.method === f.method && h.text === f.text)) out.push(`${f.file}: a hold not listed, in ${f.method}: ${f.text}`);
  }
  for (const h of list) {
    const n = found.filter((f) => f.text === h.text).length;
    if (n !== 1) out.push(`${h.method}: its hold occurs ${n} times, not once`);
    if (!h.text.startsWith(`held for step ${h.step} `)) out.push(`${h.method}: its text does not name step ${h.step}`);
    if (h.waitsFor.length === 0) out.push(`${h.method}: waits for no class`);
    for (const c of h.waitsFor) {
      if (slice[c] === undefined) out.push(`${h.method}: waits for ${c}, which is not in the slice`);
      const tag = new RegExp(`^\\s*(?://|\\*)\\s*@port java:${c.replaceAll(/[.$]/g, "\\$&")}\\s*$`, "m");
      for (const [file, text] of files) if (tag.test(text)) out.push(`${h.method}: ${c} is translated (${file}), so the hold must be lifted`);
    }
  }
  return out;
}

test("every held arm is listed, occurs once, and waits for classes not yet translated", (t) => {
  t.diagnostic(`held arms: ${holds.map((h) => `${h.method} for step ${h.step}`).join(", ") || "none"}`);
  assert.deepEqual(problems(sources(), holds), []);
});

test("the check sees a hold not listed, one gone, one twice, one spelled another way, and a translated class", () => {
  const h = holds[0];
  const files = sources();
  const text = files.get(h.file)!;
  const one = (f: (m: Map<string, string>) => void, list = holds): string => {
    const m = new Map(files);
    f(m);
    return problems(m, list).join("\n");
  };
  assert.match(one(() => {}, []), /a hold not listed/);
  assert.match(one((m) => m.set(h.file, text.replace(h.text, "held for step 7 another text"))), /a hold not listed[\s\S]*occurs 0 times/);
  assert.match(one((m) => m.set("src/org/apache/x.ts", `// @port ${h.method}\nthrow new Error("${h.text}");\n`)), /a hold not listed[\s\S]*occurs 2 times/);
  assert.match(one((m) => m.set("src/org/apache/x.ts", `const HELD = "held for step 7";\n`)), /1 lines of code say "held for step", 0 as new Error/);
  for (const c of h.waitsFor) assert.match(one((m) => m.set("src/org/apache/x.ts", `// @port java:${c}\n`)), /is translated \(src\/org\/apache\/x\.ts\)/);
  assert.match(one(() => {}, [{ ...h, waitsFor: ["org.apache.xerces.Absent"] }]), /not in the slice/);
  assert.match(one(() => {}, [{ ...h, waitsFor: [] }]), /waits for no class/);
  assert.match(one(() => {}, [{ ...h, step: 6 }]), /does not name step 6/);
});
