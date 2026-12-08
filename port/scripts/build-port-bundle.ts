/**
 * Builds the page host's browser files (docs/design/page-host.md) into a site folder:
 *
 *   port/jvm.js   the port's classes and web/host/jvm.ts as one classic script: loaded by a page's <script src>,
 *                 it runs before the page goes on, so the session's JVM exists before ADL's scripts call an
 *                 applet (LiveConnect calls blocked until the applet was ready; a browser cannot block). It
 *                 defines window.__scorm2004PortCreateJvm and nothing else global.
 *   port/host.js  web/host/page.ts, the script the worker puts in each of ADL's pages
 *   port/sco-folders.js  web/sco-folders.ts and what it imports, bundled the same way: the script of the
 *                 port's own SCO folders page (site/sco-folders.html, D9); it calls start(document)
 *   port/log-view.js  web/log-view/index.ts and what it imports, bundled the same way: the log view, which
 *                 the service worker loads with importScripts; it sets self.__scorm2004PortLogView
 *   sw.js         web/sw.ts, the service worker
 *
 * TypeScript emits CommonJS (tsconfig.web.json): an import becomes `const x_1 = require("./x.js")` and each use
 * `x_1.name`, a property read at the time of use, so bindings stay live as ES module bindings are. The modules
 * are wrapped in one function each and loaded through a small require; a module is evaluated the first time
 * it is required, in the order its importers require it, as Node evaluates the ES modules.
 *
 * With verbatimModuleSyntax off (CommonJS emit needs it off), TypeScript drops an import whose names are only
 * used as types. Node keeps it, so it changes when that module is evaluated. Each module's requires are
 * therefore checked against its source's value imports: a dropped one is put back as a bare require at its
 * place in the source's order, and the build fails if the emitted requires are not then the source's imports
 * in the source's order. Usage: buildPortBundle(siteDir) (called by scripts/build-web.ts).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const port = join(dirname(fileURLToPath(import.meta.url)), "..");
const EMIT = join(port, ".build", "web-emit");
const ENTRY = "web/host/jvm.js";
const FOLDERS_ENTRY = "web/sco-folders.js";
const LOG_VIEW_ENTRY = "web/log-view/index.js";

const toPosix = (p: string): string => p.split(sep).join("/");
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/**
 * The modules a TypeScript source loads, in source order, as the emitted .js specifiers ("./x.ts" becomes
 * "./x.js"): its value imports (import ... from, import "x") and its re-exports (export * from, export { } from),
 * not its type-only ones (import type, export type). Each module once, at its first place, as evaluation goes.
 */
function sourceImports(ts: string): string[] {
  const found: [number, string][] = [];
  for (const m of ts.matchAll(/^import\s+(?!type\b)(?:[^;]*?\s+from\s+)?"([^"]+)"/gm)) found.push([m.index!, m[1]]);
  for (const m of ts.matchAll(/^export\s+(?!type\b)(?:\*|\{[^}]*\})(?:\s+as\s+\w+)?\s+from\s+"([^"]+)"/gm)) found.push([m.index!, m[1]]);
  const out: string[] = [];
  for (const [, s] of found.sort((a, b) => a[0] - b[0])) {
    const js = s.replace(/\.ts$/, ".js");
    if (!out.includes(js)) out.push(js);
  }
  return out;
}

/**
 * The specifier of an emitted top-level require line, or null. TypeScript's CommonJS forms: `const x_1 =
 * require("...")`, `const x_1 = __importDefault(require("..."))` (a default import), `__exportStar(require("..."),
 * exports)` (export * from) and a bare `require("...")` (import "...").
 */
function requireLineSpec(line: string): string | null {
  const m = /^(?:(?:const|var|let) \w+ = (?:__importDefault\(|__importStar\()?|__exportStar\()?require\("([^"]+)"\)/.exec(line);
  return m === null ? null : m[1];
}

/** The top-level require specifiers of an emitted module, in order, each once. */
function emittedRequires(js: string): string[] {
  const out: string[] = [];
  for (const line of js.split("\n")) {
    const s = requireLineSpec(line);
    if (s !== null && !out.includes(s)) out.push(s);
  }
  return out;
}

/** Puts back each import TypeScript dropped, as a bare require before the next import it kept. */
function restoreDropped(id: string, js: string, wanted: string[]): string {
  let have = emittedRequires(js);
  const missing = wanted.filter((s) => !have.includes(s));
  if (missing.length === 0) return js;
  const lines = js.split("\n");
  for (const spec of missing) {
    const after = wanted.slice(wanted.indexOf(spec) + 1).find((s) => have.includes(s));
    const bare = `require("${spec}");`;
    let at: number;
    if (after !== undefined) at = lines.findIndex((l) => requireLineSpec(l) === after);
    else {
      const lastReq = lines.map((l, i) => (requireLineSpec(l) !== null ? i : -1)).filter((i) => i >= 0).pop();
      at = lastReq === undefined ? lines.findIndex((l) => l.startsWith("Object.defineProperty(exports")) + 1 : lastReq + 1;
    }
    if (at < 0) throw new Error(`build-port-bundle: ${id}: no place to put back ${spec}`);
    lines.splice(at, 0, bare);
    have = emittedRequires(lines.join("\n"));
  }
  return lines.join("\n");
}

export function buildPortBundle(site: string): { modules: number; restored: string[] } {
  rmSync(EMIT, { recursive: true, force: true });
  const tsc = join(port, "node_modules", "typescript", "bin", "tsc");
  execFileSync(process.execPath, [existsSync(tsc) ? tsc : join(port, "node_modules", ".bin", "tsc"), "-p", join(port, "tsconfig.web.json")], { stdio: "inherit" });

  const modules = new Map<string, string>(); // id (posix path from port/, .js) -> code
  const restored: string[] = [];
  for (const f of walk(EMIT).filter((x) => x.endsWith(".js"))) {
    const id = toPosix(relative(EMIT, f));
    let js = readFileSync(f, "utf8");
    const tsPath = join(port, id.replace(/\.js$/, ".ts"));
    if (existsSync(tsPath)) {
      const wanted = sourceImports(readFileSync(tsPath, "utf8"));
      const fixed = restoreDropped(id, js, wanted);
      if (fixed !== js) restored.push(`${id}: ${wanted.filter((s) => !emittedRequires(js).includes(s)).join(", ")}`);
      js = fixed;
      const got = emittedRequires(js);
      if (JSON.stringify(got) !== JSON.stringify(wanted)) throw new Error(`build-port-bundle: ${id} requires ${JSON.stringify(got)}, its source imports ${JSON.stringify(wanted)}`);
    }
    modules.set(id, js);
  }
  /** One classic script holding entry and every module it reaches, loaded through a small require; footer runs last. */
  const bundleOf = (entry: string, title: string, footer: string): { ids: string[]; code: string } => {
    // Every require names an emitted module; nothing outside the port is required.
    const reach = new Set<string>();
    const queue = [entry];
    while (queue.length) {
      const id = queue.pop()!;
      if (reach.has(id)) continue;
      const js = modules.get(id);
      if (js === undefined) throw new Error(`build-port-bundle: ${id} is required but was not emitted`);
      reach.add(id);
      for (const m of js.matchAll(/require\("([^"]+)"\)/g)) {
        if (!m[1].startsWith(".")) throw new Error(`build-port-bundle: ${id} requires ${m[1]}, which is not part of the port`);
        queue.push(posix.normalize(posix.join(posix.dirname(id), m[1])));
      }
    }
    const ids = [...reach].sort();
    const defs = ids.map((id) => `${JSON.stringify(id)}: function (module, exports, require) {\n${modules.get(id)}\n}`).join(",\n");
    return { ids, code: `/* ${title} (scripts/build-port-bundle.ts). */
(function () {
"use strict";
// System.nanoTime() for src/java/Random.ts (web-types/process.d.ts): the browser's monotonic clock in nanoseconds.
var process = { hrtime: { bigint: function () { return BigInt(Math.round(performance.now() * 1e6)); } } };
var defs = {
${defs}
};
var cache = {};
function load(id) {
  var m = cache[id];
  if (m) return m.exports;
  m = cache[id] = { exports: {} };
  var dir = id.slice(0, id.lastIndexOf("/") + 1);
  defs[id](m, m.exports, function (spec) { return load(resolve(dir, spec)); });
  return m.exports;
}
function resolve(dir, spec) {
  var parts = (dir + spec).split("/"), out = [];
  for (var i = 0; i < parts.length; i++) {
    if (parts[i] === "..") out.pop(); else if (parts[i] !== "." && parts[i] !== "") out.push(parts[i]);
  }
  return out.join("/");
}
${footer}
})();
` };
  };
  const jvm = bundleOf(ENTRY, "The SCORM 2004 4th Edition port's classes and its page host's JVM", `window.__scorm2004PortCreateJvm = function () { return load(${JSON.stringify(ENTRY)}).createJvm(); };`);
  const ids = jvm.ids;
  const bundle = jvm.code;
  const folders = bundleOf(FOLDERS_ENTRY, "The port's SCO folders page", `load(${JSON.stringify(FOLDERS_ENTRY)}).start(document);`);
  mkdirSync(join(site, "port"), { recursive: true });
  writeFileSync(join(site, "port", "jvm.js"), bundle);
  writeFileSync(join(site, "port", "sco-folders.js"), folders.code);
  const logView = bundleOf(LOG_VIEW_ENTRY, "The port's log view", `self.__scorm2004PortLogView = load(${JSON.stringify(LOG_VIEW_ENTRY)});`);
  writeFileSync(join(site, "port", "log-view.js"), logView.code);
  const script = (id: string): string => {
    const js = modules.get(id);
    if (js === undefined) throw new Error(`build-port-bundle: ${id} was not emitted`);
    if (/\brequire\(|\bexports\b/.test(js)) throw new Error(`build-port-bundle: ${id} must be a script with no imports or exports`);
    return js;
  };
  writeFileSync(join(site, "port", "host.js"), script("web/host/page.js"));
  writeFileSync(join(site, "sw.js"), script("web/sw.js"));
  return { modules: ids.length, restored };
}
