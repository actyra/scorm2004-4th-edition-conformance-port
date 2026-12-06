// Proposes plant candidates for translated files: per tagged method (a `// @port java:<cls>#<member>` tag up
// to the next tag), up to two single-line mutants of different kinds, on live lines (not comments, not the
// line after a `node:coverage ignore next`). Deterministic: the same files give the same plants.
// Used for phase1/joda-core (docs/design/joda-slice.md section 15): its 301 candidates, run with
// scripts/plant-defects.ts against the Joda replays, became oracle/plants/joda-core.json (the caught ones as
// plants, the rest as equivalents with their reasons).
// Usage: node scripts/propose-plants.mjs <port root> <out.json> <file relative to the port>...
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [root, out, ...files] = process.argv.slice(2);

// Kinds in priority order: each finds its first match in a line and gives the replacement line.
const KINDS = [
  ["equality", /(\S) (===|!==) (\S)/, (m) => `${m[1]} ${m[2] === "===" ? "!==" : "==="} ${m[3]}`],
  ["relational", /([\w)\]]) (<=|>=|<|>) ([\w(\-!])/, (m) => `${m[1]} ${{ "<": "<=", "<=": "<", ">": ">=", ">=": ">" }[m[2]]} ${m[3]}`],
  ["boolean return", /return (true|false);/, (m) => `return ${m[1] === "true" ? "false" : "true"};`],
  ["logical", /(\S) (&&|\|\|) (\S)/, (m) => `${m[1]} ${m[2] === "&&" ? "||" : "&&"} ${m[3]}`],
  ["constant", /(?<![\w$.])(\d+)(n?)(?![\w$.])/, (m) => `${BigInt(m[1]) + 1n}${m[2]}`],
];

const plants = [];
for (const rel of files) {
  const text = readFileSync(join(root, rel), "utf8");
  const lines = text.split("\n");
  let method = null;
  let used = new Set();
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tag = /\/\/ @port java:([^#\s]+)#(\S+)/.exec(line);
    if (tag) {
      method = `${tag[1].replace(/^org\.joda\.time\./, "")}#${tag[2].replace(/\(.*$/, "")}`;
      used = new Set();
      count = 0;
      continue;
    }
    if (method === null || count >= 2) continue;
    const t = line.trim();
    if (t.startsWith("//") || t.startsWith("/*") || t.startsWith("*") || t.startsWith("import ")) continue;
    if ((lines[i - 1] ?? "").includes("node:coverage ignore next")) continue;
    if (/^\s*(static |private |protected |readonly |override |abstract )*[\w$]+(\??:|\s*=)\s/.test(line) && !line.includes("(")) continue;
    for (const [kind, re, rep] of KINDS) {
      if (used.has(kind)) continue;
      const m = re.exec(line);
      if (m === null) continue;
      if (kind === "constant" && /registerClass|\$javaName|throwJava\(|caught\(/.test(line)) continue;
      const to = line.slice(0, m.index) + rep(m) + line.slice(m.index + m[0].length);
      // The anchor: this line, with lines above added until it is unique in the file.
      let a = i;
      let from = line;
      while (text.split(from).length !== 2 && a > 0) {
        a--;
        from = lines.slice(a, i + 1).join("\n");
      }
      if (text.split(from).length !== 2) continue;
      const toFull = from.slice(0, from.length - line.length) + to;
      plants.push({ name: `${method}: ${kind} (${rel.split("/").pop()} line ${i + 1})`, file: rel, from, to: toFull });
      used.add(kind);
      count++;
      break;
    }
  }
}
writeFileSync(out, JSON.stringify({ plants }, null, 2) + "\n");
console.log(`${plants.length} plants from ${files.length} files`);
