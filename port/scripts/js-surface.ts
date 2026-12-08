/**
 * Lists what each ADL JavaScript unit of one test touches outside itself, for the page-JavaScript design note
 * (docs/design/sco-page-javascript.md): the browser and page names it reads or calls (window, document, top,
 * parent, frames, navigator, location, ...), the global functions it calls (alert, confirm, setTimeout, eval,
 * escape, ...), the "new X" it makes, and the properties it reads on the applets and pages it is handed. A
 * name is reported as the dotted chain from a root identifier, cut at the first computed member or call.
 *
 * The script text is taken as ledger/generate.ts takes it: a .js file whole; an .htm file's <script> blocks
 * without src, and its inline on* handlers and javascript: URLs. Read-only; prints JSON (or, with --text, one
 * line per unit and name with its count).
 *
 *   node --experimental-strip-types --no-warnings scripts/js-surface.ts sco [--text]
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as acorn from "acorn";

const LEGACY = fileURLToPath(new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/", import.meta.url));
const LEDGER = fileURLToPath(new URL("../ledger/ledger.json", import.meta.url));

/** The page JavaScript of the SCO RTE test (ledger units whose location is under these paths). */
const TESTS: Record<string, string[]> = {
  sco: ["TestSuite/css/API_13.js", "TestSuite/scoRTE/", "TestSuite/scripts/About.js", "TestSuite/scripts/BrowserDetect.js", "TestSuite/scripts/EmulationCode.js"],
};

type Unit = { id: string; locations: string[] };

/** The script pieces of a file: [code, what it is]. */
function pieces(path: string, text: string): [string, string][] {
  if (/\.js$/i.test(path)) return [[text, "file"]];
  const out: [string, string][] = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  const spans: [number, number][] = [];
  let m: RegExpExecArray | null;
  let block = 0;
  while ((m = scriptRe.exec(text)) !== null) {
    spans.push([m.index, m.index + m[0].length]);
    block++;
    if (/\bsrc\s*=/i.test(m[1]) || m[2].trim() === "") continue;
    out.push([m[2], `block ${block}`]);
  }
  const inScript = (i: number): boolean => spans.some(([a, b]) => i >= a && i < b);
  const tagRe = /<([a-zA-Z][\w:-]*)\b[^>]*?>/g;
  while ((m = tagRe.exec(text)) !== null) {
    if (inScript(m.index)) continue;
    const a = /\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)|\s(href)\s*=\s*("\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi;
    let h: RegExpExecArray | null;
    while ((h = a.exec(m[0])) !== null) {
      let code = (h[2] ?? h[4]).replace(/^["']|["']$/g, "");
      code = code.replace(/^\s*javascript:/i, "");
      out.push([code, `${m[1].toLowerCase()}.${(h[1] ?? h[3]).toLowerCase()}`]);
    }
  }
  return out;
}

type Node = acorn.Node & Record<string, unknown>;

/** Every node, depth first. */
function* nodes(n: unknown): Generator<Node> {
  if (n === null || typeof n !== "object") return;
  if (Array.isArray(n)) {
    for (const c of n) yield* nodes(c);
    return;
  }
  const node = n as Node;
  if (typeof node.type === "string") yield node;
  for (const [k, v] of Object.entries(node)) if (k !== "loc" && k !== "start" && k !== "end") yield* nodes(v);
}

/** The dotted chain of a member expression from its root identifier, or null when the root is not a name. */
function chain(n: Node): string | null {
  if (n.type === "Identifier") return n.name as string;
  if (n.type === "ThisExpression") return "this";
  // document.getElementById("x"), and the same through any page (opener., top.frames[]., ...): "#x".
  if (n.type === "CallExpression") {
    const callee = chain(n.callee as Node);
    const arg = (n.arguments as Node[])[0];
    if (callee !== null && callee.endsWith("document.getElementById") && arg?.type === "Literal") return `${callee.slice(0, -"document.getElementById".length)}#${arg.value as string}`;
    return null;
  }
  if (n.type === "MemberExpression") {
    const obj = chain(n.object as Node);
    if (obj === null) return null;
    if (n.computed) return obj + "[]";
    return obj + "." + (n.property as Node).name;
  }
  return null;
}

/** Names declared in the unit (functions, vars, params): not browser names. */
function declared(ast: acorn.Program): Set<string> {
  const s = new Set<string>();
  for (const n of nodes(ast)) {
    if ((n.type === "FunctionDeclaration" || n.type === "FunctionExpression") && n.id) s.add((n.id as Node).name as string);
    if (n.type === "FunctionDeclaration" || n.type === "FunctionExpression") for (const p of n.params as Node[]) if (p.type === "Identifier") s.add(p.name as string);
    if (n.type === "VariableDeclarator" && (n.id as Node).type === "Identifier") s.add((n.id as Node).name as string);
  }
  return s;
}

const JS_GLOBALS = new Set(["undefined", "NaN", "Infinity", "Array", "String", "Number", "Boolean", "Object", "Math", "Date", "RegExp", "parseInt", "parseFloat", "isNaN", "Error", "arguments", "this"]);

const test = process.argv[2] ?? "sco";
const asText = process.argv.includes("--text");
const ledger = JSON.parse(readFileSync(LEDGER, "utf8")) as { units: Unit[] };
const units = ledger.units.filter((u) => u.id.startsWith("js:") && u.locations.some((l) => TESTS[test].some((p) => l.startsWith(p))));
const report: Record<string, { pieces: number; parseErrors: string[]; outside: Record<string, number>; globalsCalled: Record<string, number>; made: Record<string, number> }> = {};
for (const u of units) {
  const rel = u.locations[0];
  const text = readFileSync(join(LEGACY, rel), "latin1");
  const r = { pieces: 0, parseErrors: [] as string[], outside: {} as Record<string, number>, globalsCalled: {} as Record<string, number>, made: {} as Record<string, number> };
  const programs: acorn.Program[] = [];
  for (const [code, what] of pieces(rel, text)) {
    r.pieces++;
    try {
      programs.push(acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", allowReturnOutsideFunction: true }));
    } catch (e) {
      r.parseErrors.push(`${what}: ${(e as Error).message}`);
    }
  }
  const own = new Set<string>();
  for (const p of programs) for (const n of declared(p)) own.add(n);
  const add = (o: Record<string, number>, k: string): void => {
    o[k] = (o[k] ?? 0) + 1;
  };
  for (const p of programs) {
    const inner = new Set<Node>();
    for (const n of nodes(p)) {
      if (n.type === "MemberExpression") {
        // Only the outermost member of a chain is reported.
        inner.add(n.object as Node);
      }
    }
    for (const n of nodes(p)) {
      if (n.type === "NewExpression") {
        const c = chain(n.callee as Node);
        if (c !== null) add(r.made, c);
      }
      if (n.type === "CallExpression" && (n.callee as Node).type === "Identifier") {
        const name = (n.callee as Node).name as string;
        if (!own.has(name) && !JS_GLOBALS.has(name)) add(r.globalsCalled, name);
      }
      if ((n.type === "MemberExpression" || n.type === "Identifier") && !inner.has(n)) {
        const c = chain(n);
        if (c === null) continue;
        const root = c.split(/[.[]/)[0];
        if (own.has(root) || JS_GLOBALS.has(root)) continue;
        if (n.type === "Identifier") continue;
        add(r.outside, c);
      }
    }
  }
  report[u.id] = r;
}
if (asText) {
  for (const [id, r] of Object.entries(report)) {
    console.log(`${id}  (${r.pieces} pieces${r.parseErrors.length ? `, parse errors: ${r.parseErrors.join("; ")}` : ""})`);
    for (const [k, v] of Object.entries(r.globalsCalled).sort()) console.log(`  call   ${k}  x${v}`);
    for (const [k, v] of Object.entries(r.made).sort()) console.log(`  new    ${k}  x${v}`);
    for (const [k, v] of Object.entries(r.outside).sort()) console.log(`  name   ${k}  x${v}`);
  }
} else console.log(JSON.stringify(report, null, 1));
