/**
 * A coverage exemption (`node:coverage ignore`) is allowed only for a branch that is dead in the original,
 * and must say why on the line directly above: `// Dead in the original: <reason>`. Without this, an
 * ignore comment would turn a red coverage gate green with no trace. The count per file is printed so a
 * new exemption is visible in review.
 *
 * The one other kind is a branch live in the original only through a second thread, which the port's single
 * thread cannot be: `// Unreachable in the port: <reason>`, allowed only at the sites UNREACHABLE lists
 * (translation-conventions.md, section 6, gate 2), so it cannot spread unreviewed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

/** The "Unreachable in the port" sites: the file and the exempted line, trimmed. */
const UNREACHABLE: [string, string][] = [
  // SCORTEDriver.start(): the spin until the log window's applet registers "logInterface".
  [join("org", "adl", "testsuite", "rte", "sco", "SCORTEDriver.ts"), `while (!AppletList.hasApplet("logInterface")) { /* spin */ }`],
];

function files(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...files(p));
    else if (n.endsWith(".ts")) out.push(p);
  }
  return out;
}

test("every coverage exemption is directly preceded by its reason", (t) => {
  const problems: string[] = [];
  const counts: string[] = [];
  for (const f of files(SRC)) {
    const lines = readFileSync(f, "utf8").split(/\r?\n/);
    let n = 0;
    lines.forEach((line, i) => {
      if (!/node:coverage\s+(ignore|disable)/.test(line)) return;
      n++;
      if (line.trim() !== "/* node:coverage ignore next */") {
        problems.push(`${relative(SRC, f)}:${i + 1} only "/* node:coverage ignore next */" is allowed (no disable/ranges)`);
      }
      const listed = UNREACHABLE.some(([file, code]) => relative(SRC, f) === file && (lines[i + 1] ?? "").trim() === code);
      if (listed && /^\s*\/\/ Unreachable in the port: \S/.test(lines[i - 1] ?? "")) return;
      if (!/^\s*\/\/ Dead in the original: \S/.test(lines[i - 1] ?? "")) {
        problems.push(`${relative(SRC, f)}:${i + 1} exemption without "// Dead in the original: <reason>" on the line above`);
      }
    });
    if (n > 0) counts.push(`${relative(SRC, f)}: ${n}`);
  }
  t.diagnostic(`coverage exemptions: ${counts.length === 0 ? "none" : counts.join(", ")}`);
  assert.equal(problems.length, 0, problems.join("\n"));
});
