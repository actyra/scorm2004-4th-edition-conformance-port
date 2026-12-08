/**
 * Generates port/ledger/ledger.json: the complete inventory of ADL's code in legacy/, which the port must
 * translate. Deterministic: rerunning on the same legacy/ produces a byte-identical file.
 *
 *   node --experimental-strip-types ledger/generate.ts          (write ledger.json)
 *   node --experimental-strip-types ledger/generate.ts --check  (fail if ledger.json is stale)
 *
 * Three kinds of unit:
 *  - java-class  every class in ADL's eight jars (inner classes are their own units), deduplicated by
 *                name. Members: constructors, methods, static initializer, fields, with JVM descriptors.
 *  - js-file     ADL JavaScript: .js files and the <script> blocks / inline handlers of .htm(l) pages in
 *                TestSuite/ and inside the LMS test packages (deduplicated by content). Members: top-level
 *                function declarations, each script block's top-level statements, each inline handler.
 *  - xsl-file    ADL's XSL stylesheets. Members: templates.
 *
 * Each unit is assigned to the tests ("sco", "lms", "cp") whose entry points reach it; Java by class
 * reference closure from the constant pools, pages by folder and script includes. A page's tests also reach
 * the pages it loads in frames (transitively: every frameset's ../Log.htm), and the applet classes a page
 * names (<object classid="java:...">, <param name="code">, <applet code>) are Java entry points of its tests
 * (the log window's org.adl.logging.LogManagerInterfaceApplet is reached by no package prefix).
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, relative, posix } from "node:path";
import { fileURLToPath } from "node:url";
import * as acorn from "acorn";
import { readZipSync } from "../scripts/lib/zip.ts";
import { parseClass, type ClassInfo } from "../scripts/lib/classfile.ts";

export const LEGACY = fileURLToPath(new URL("../../legacy/", import.meta.url));
export const SUITE = join(LEGACY, "extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST");
export const LMS_PACKAGES = join(LEGACY, "SCORM.2004.4ED.TS.v1.0.ST.LMS.Packages.zip");
export const LEDGER_PATH = fileURLToPath(new URL("ledger.json", import.meta.url));

export const ADL_JARS = ["SCOTest", "LMSTest", "ContentPackageTest", "cmidatamodel", "adlvalidator", "testsuiteutil", "util", "debug"];

export type TestId = "sco" | "lms" | "cp";

export interface LedgerMember {
  /** Unique within the unit. Java: "<name><descriptor>" for methods, "<name>:<descriptor>" for fields. */
  key: string;
  kind: "constructor" | "method" | "static-init" | "field" | "function" | "toplevel" | "handler" | "template" | "content";
  synthetic?: boolean;
  line?: number;
}

export interface LedgerUnit {
  id: string;
  kind: "java-class" | "js-file" | "xsl-file" | "resource";
  tests: TestId[];
  sha256: string;
  /** java-class: jars containing it; js/xsl: legacy paths (LMS package files: "<package>.zip!/<path>"). */
  locations: string[];
  superName?: string | null;
  synthetic?: boolean;
  sourceFile?: string | null;
  references?: string[];
  parseErrors?: string[];
  members: LedgerMember[];
  /**
   * Set on units that are not ADL code but a slice of a third-party library the port translates (only
   * "joda-time-1.1"; docs/design/joda-slice.md). They are not in ledger.json: loadLedger() adds them
   * from ledger/joda-slice.json, with only the slice's members.
   */
  library?: string;
}

export interface Ledger {
  format: 1;
  source: string;
  units: LedgerUnit[];
  totals: Record<string, { units: number; members: number }>;
}

const sha = (b: Uint8Array | string) => createHash("sha256").update(b).digest("hex");
const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// ---------------------------------------------------------------------------------------------- Java

interface JarResource {
  path: string;
  hash: string;
  jars: Set<string>;
  text: string;
}

function javaUnits(): LedgerUnit[] {
  const byName = new Map<string, { info: ClassInfo; hash: string; jars: Set<string> }>();
  const resources = new Map<string, JarResource>();
  for (const jar of ADL_JARS) {
    for (const e of readZipSync(readFileSync(join(SUITE, "lib", `${jar}.jar`)))) {
      if (e.name.startsWith("META-INF/")) continue;
      if (!e.name.endsWith(".class")) {
        const hash = sha(e.data);
        const prev = resources.get(e.name);
        if (prev) {
          if (prev.hash !== hash) throw new Error(`resource ${e.name} differs between ${[...prev.jars]} and ${jar}.jar`);
          prev.jars.add(`${jar}.jar`);
        } else resources.set(e.name, { path: e.name, hash, jars: new Set([`${jar}.jar`]), text: new TextDecoder("latin1").decode(e.data) });
        continue;
      }
      const info = parseClass(e.data);
      const hash = sha(e.data);
      const prev = byName.get(info.name);
      if (prev) {
        if (prev.hash !== hash) throw new Error(`class ${info.name} differs between ${[...prev.jars]} and ${jar}.jar`);
        prev.jars.add(`${jar}.jar`);
      } else byName.set(info.name, { info, hash, jars: new Set([`${jar}.jar`]) });
    }
  }
  const units: LedgerUnit[] = [];
  for (const [name, { info, hash, jars }] of byName) {
    const members: LedgerMember[] = [];
    for (const m of info.methods) {
      const kind = m.name === "<init>" ? "constructor" : m.name === "<clinit>" ? "static-init" : "method";
      members.push({ key: `${m.name}${m.descriptor}`, kind, ...(m.synthetic ? { synthetic: true } : {}) });
    }
    for (const f of info.fields) members.push({ key: `${f.name}:${f.descriptor}`, kind: "field", ...(f.synthetic ? { synthetic: true } : {}) });
    members.sort((a, b) => cmp(a.key, b.key));
    units.push({
      id: `java:${name}`,
      kind: "java-class",
      tests: [],
      sha256: hash,
      locations: [...jars].sort(),
      superName: info.superName,
      ...(info.synthetic ? { synthetic: true } : {}),
      sourceFile: info.sourceFile,
      references: info.references.filter((r) => byName.has(r)),
      members,
    });
  }
  // The list of ADL classes is only complete after all jars are read: recompute references. Besides the
  // constant-pool class references, a class also reaches (evidence in the bytecode, not guesses):
  //  - ADL classes named by its String constants (loaded with Class.forName),
  //  - ADL classes named in a properties bundle whose base name is one of its String constants
  //    (ResourceBundle.getBundle(name) + Class.forName(bundle value)),
  //  - jar resources it names by bundle base name or by path.
  const resourceIdsReferencedBy = new Map<string, Set<string>>(); // resource path -> class names
  for (const u of units) {
    const info = byName.get(u.id.slice(5))!.info;
    const refs = new Set(info.references.filter((r) => byName.has(r)));
    for (const s of info.strings) {
      if (byName.has(s)) refs.add(s);
      for (const r of resources.values()) {
        const base = r.path.replace(/\.[^./]+$/, "").replace(/\//g, ".");
        const named = s === base || s === r.path || s === `/${r.path}` || (s.length > 4 && /[./]/.test(s) && r.path.endsWith(s.replace(/^\.?\//, "")));
        if (!named) continue;
        if (!resourceIdsReferencedBy.has(r.path)) resourceIdsReferencedBy.set(r.path, new Set());
        resourceIdsReferencedBy.get(r.path)!.add(info.name);
        if (r.path.endsWith(".properties")) {
          for (const m of r.text.matchAll(/org\.adl\.[\w.$]+/g)) if (byName.has(m[0])) refs.add(m[0]);
        }
      }
    }
    refs.delete(info.name);
    u.references = [...refs].sort();
  }
  for (const r of [...resources.values()].sort((a, b) => cmp(a.path, b.path))) {
    const by = [...(resourceIdsReferencedBy.get(r.path) ?? [])].sort();
    units.push({
      id: `resource:${r.path}`,
      kind: "resource",
      tests: [],
      sha256: r.hash,
      locations: [...r.jars].sort(),
      references: by, // here: the classes that name this resource
      members: [{ key: "content", kind: "content" }],
    });
  }
  return units;
}

// ------------------------------------------------------------------------------------------ JS / XSL

function lineOf(text: string, index: number): number {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

/** Members of one piece of JavaScript source that starts at line `baseLine` of its file. */
function scriptMembers(code: string, baseLine: number, blockNo: number, errors: string[]): LedgerMember[] {
  const out: LedgerMember[] = [];
  let ast: acorn.Program;
  try {
    ast = acorn.parse(code, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: true });
  } catch (e) {
    errors.push(`block ${blockNo} (line ${baseLine}): ${(e as Error).message}`);
    out.push({ key: `toplevel#${blockNo}`, kind: "toplevel", line: baseLine });
    return out;
  }
  let hasTop = false;
  for (const st of ast.body) {
    if (st.type === "FunctionDeclaration" && st.id) {
      out.push({ key: `function:${st.id.name}`, kind: "function", line: baseLine + st.loc!.start.line - 1 });
    } else if (st.type !== "EmptyStatement") hasTop = true;
  }
  if (hasTop) out.push({ key: `toplevel#${blockNo}`, kind: "toplevel", line: baseLine });
  return out;
}

function jsMembersOfFile(path: string, text: string, errors: string[]): LedgerMember[] {
  if (/\.js$/i.test(path)) return scriptMembers(text, 1, 0, errors);
  const out: LedgerMember[] = [];
  // <script> blocks without src
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let m: RegExpExecArray | null;
  let block = 0;
  const scriptSpans: [number, number][] = [];
  while ((m = scriptRe.exec(text)) !== null) {
    scriptSpans.push([m.index, m.index + m[0].length]);
    block++;
    if (/\bsrc\s*=/i.test(m[1])) continue;
    if (m[2].trim() === "") continue;
    const start = m.index + m[0].indexOf(">") + 1;
    out.push(...scriptMembers(m[2], lineOf(text, start), block, errors));
  }
  // inline event handlers and javascript: URLs, outside <script> blocks
  const inScript = (i: number) => scriptSpans.some(([a, b]) => i >= a && i < b);
  const attrRe = /<([a-zA-Z][\w:-]*)\b[^>]*?>/g;
  while ((m = attrRe.exec(text)) !== null) {
    if (inScript(m.index)) continue;
    const tag = m[1].toLowerCase();
    const a = /\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)|\s(href)\s*=\s*("\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi;
    let h: RegExpExecArray | null;
    while ((h = a.exec(m[0])) !== null) {
      const attr = (h[1] ?? h[3]).toLowerCase();
      const line = lineOf(text, m.index + h.index);
      out.push({ key: `handler:${tag}.${attr}@${line}`, kind: "handler", line });
    }
  }
  return out;
}

function xslMembers(text: string): LedgerMember[] {
  const out: LedgerMember[] = [];
  const re = /<xsl:template\b([^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const match = /\bmatch\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    const name = /\bname\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    const mode = /\bmode\s*=\s*"([^"]*)"/.exec(m[1])?.[1];
    const key = `template:${name !== undefined ? `name=${name}` : `match=${match}`}${mode !== undefined ? `;mode=${mode}` : ""}`;
    out.push({ key, kind: "template", line: lineOf(text, m.index) });
  }
  return out;
}

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/** Test that a TestSuite page or script belongs to, by folder; shared files get every test that includes them. */
function suiteTests(rel: string): TestId[] {
  if (rel.startsWith("TestSuite/scoRTE/")) return ["sco"];
  if (rel.startsWith("TestSuite/LMSRTE/")) return ["lms"];
  if (rel.startsWith("TestSuite/contentpackage/")) return ["cp"];
  return [];
}

function dedupeMemberKeys(members: LedgerMember[]): LedgerMember[] {
  // the same function name declared twice in one file: keep both, distinguished by occurrence
  const seen = new Map<string, number>();
  return members.map((mm) => {
    const n = (seen.get(mm.key) ?? 0) + 1;
    seen.set(mm.key, n);
    return n === 1 ? mm : { ...mm, key: `${mm.key}~${n}` };
  });
}

/**
 * The applet classes a page's markup names, as binary names: <object classid="java:...">, <param name="code">
 * and <applet code>. The ledger makes them entry points of the page's tests; test/page-host-applets.test.ts
 * requires the page host to import every one the port has translated.
 */
export function appletsNamedIn(text: string): string[] {
  const out: string[] = [];
  for (const a of text.matchAll(/\bclassid\s*=\s*["']java:([^"']+?)\.class["']/gi)) out.push(a[1].replaceAll("/", "."));
  for (const a of text.matchAll(/<param\b[^>]*\bname\s*=\s*["']code["'][^>]*\bvalue\s*=\s*["']([^"']+?)(?:\.class)?["']/gi)) out.push(a[1].replaceAll("/", "."));
  for (const a of text.matchAll(/<applet\b[^>]*\bcode\s*=\s*["']([^"']+?)(?:\.class)?["']/gi)) out.push(a[1].replaceAll("/", "."));
  return out;
}

/** Every applet class the suite's pages name (appletsNamedIn over each page under TestSuite/), sorted. */
export function pageAppletClasses(): string[] {
  const all = new Set<string>();
  for (const abs of walk(join(SUITE, "TestSuite"))) {
    if (!/\.html?$/i.test(abs)) continue;
    for (const c of appletsNamedIn(new TextDecoder("latin1").decode(readFileSync(abs)))) all.add(c);
  }
  return [...all].sort();
}

/** The applet classes the pages of each test name (filled by webUnits, read by assignJavaTests). */
const appletEntries = new Map<TestId, Set<string>>();

function webUnits(): LedgerUnit[] {
  const units: LedgerUnit[] = [];
  const suiteRoot = join(SUITE, "TestSuite");
  const includes = new Map<string, Set<string>>(); // script path -> pages including it
  const frames = new Map<string, Set<string>>(); // page -> pages it loads in <frame>/<iframe> (as written)
  const applets = new Map<string, Set<string>>(); // page -> applet classes it names (binary names)
  const pageNames = new Map<string, string>(); // page path in lower case -> its path (Windows ignored case)
  const addTo = (m: Map<string, Set<string>>, k: string, v: string): void => void (m.get(k) ?? m.set(k, new Set()).get(k)!).add(v);
  for (const abs of walk(suiteRoot).sort()) {
    const rel = posix.join("TestSuite", relative(suiteRoot, abs).split("\\").join("/"));
    const isPage = /\.html?$/i.test(rel);
    const isJs = /\.js$/i.test(rel);
    const isXsl = /\.xsl$/i.test(rel);
    if (!isPage && !isJs && !isXsl) continue;
    const bytes = readFileSync(abs);
    const text = new TextDecoder("latin1").decode(bytes);
    if (isPage) {
      pageNames.set(rel.toLowerCase(), rel);
      const srcRe = /<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
      let m: RegExpExecArray | null;
      while ((m = srcRe.exec(text)) !== null) {
        const target = posix.normalize(posix.join(posix.dirname(rel), m[1]));
        if (!includes.has(target)) includes.set(target, new Set());
        includes.get(target)!.add(rel);
      }
      for (const f of text.matchAll(/<i?frame\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(f[1])) continue; // about:blank, http:, ...
        addTo(frames, rel, posix.normalize(posix.join(posix.dirname(rel), f[1].replaceAll("\\", "/"))));
      }
      for (const c of appletsNamedIn(text)) addTo(applets, rel, c);
    }
    const errors: string[] = [];
    const members = isXsl ? xslMembers(text) : dedupeMemberKeys(jsMembersOfFile(rel, text, errors));
    if (members.length === 0) continue; // markup only: no code to translate
    units.push({
      id: `${isXsl ? "xsl" : "js"}:${rel}`,
      kind: isXsl ? "xsl-file" : "js-file",
      tests: suiteTests(rel),
      sha256: sha(bytes),
      locations: [rel],
      ...(errors.length ? { parseErrors: errors } : {}),
      members,
    });
  }
  // a page's tests: its folder's, and those of every page that loads it in a frame, to a fixed point
  const pageTests = new Map<string, Set<TestId>>();
  for (const rel of pageNames.values()) pageTests.set(rel, new Set(suiteTests(rel)));
  for (let changed = true; changed; ) {
    changed = false;
    for (const [page, targets] of frames) {
      for (const t of targets) {
        const target = pageNames.get(t.toLowerCase());
        if (target === undefined) continue;
        const into = pageTests.get(target)!;
        for (const x of pageTests.get(page)!) if (!into.has(x)) (into.add(x), (changed = true));
      }
    }
  }
  for (const u of units) {
    const rel = u.locations[0];
    if (pageTests.has(rel)) u.tests = [...pageTests.get(rel)!].sort() as TestId[];
  }
  // shared scripts inherit the tests of the pages that include them
  for (const u of units) {
    const rel = u.locations[0];
    const pages = includes.get(rel);
    if (!pages) continue;
    const t = new Set(u.tests);
    for (const pg of pages) for (const x of pageTests.get(pg) ?? suiteTests(pg)) t.add(x);
    u.tests = [...t].sort() as TestId[];
  }
  // the applets a page names are entry points of its tests
  for (const [page, classes] of applets) for (const x of pageTests.get(page) ?? []) for (const c of classes) addTo(appletEntries as Map<string, Set<string>>, x, c);

  // LMS test packages: nested zips; unique files by content
  const byHash = new Map<string, { path: string; text: string; bytes: Uint8Array; where: string[] }>();
  for (const outer of readZipSync(readFileSync(LMS_PACKAGES))) {
    if (!outer.name.endsWith(".zip")) continue;
    for (const inner of readZipSync(outer.data)) {
      if (!/\.(html?|js|xsl)$/i.test(inner.name)) continue;
      const h = sha(inner.data);
      const where = `${outer.name}!/${inner.name}`;
      const prev = byHash.get(h);
      if (prev) prev.where.push(where);
      else byHash.set(h, { path: inner.name, text: new TextDecoder("latin1").decode(inner.data), bytes: inner.data, where: [where] });
    }
  }
  const lmsByPath = new Map<string, string[]>(); // path -> hashes, to name content variants
  for (const [h, f] of byHash) {
    if (!lmsByPath.has(f.path)) lmsByPath.set(f.path, []);
    lmsByPath.get(f.path)!.push(h);
  }
  for (const [path, hashes] of [...lmsByPath].sort((a, b) => cmp(a[0], b[0]))) {
    for (const h of hashes.sort()) {
      const f = byHash.get(h)!;
      const errors: string[] = [];
      const isXsl = /\.xsl$/i.test(path);
      const members = isXsl ? xslMembers(f.text) : dedupeMemberKeys(jsMembersOfFile(path, f.text, errors));
      if (members.length === 0) continue;
      units.push({
        id: `${isXsl ? "xsl" : "js"}:LMSTestPackages/${path}${hashes.length > 1 ? `@${h.slice(0, 12)}` : ""}`,
        kind: isXsl ? "xsl-file" : "js-file",
        tests: ["lms"],
        sha256: h,
        locations: f.where.sort(),
        ...(errors.length ? { parseErrors: errors } : {}),
        members,
      });
    }
  }
  return units;
}

// ------------------------------------------------------------------------------------- test closure

const JAVA_ENTRY: Record<TestId, string> = {
  sco: "org.adl.testsuite.rte.sco.",
  lms: "org.adl.testsuite.rte.lms.",
  cp: "org.adl.testsuite.contentpackage.",
};

function assignJavaTests(units: LedgerUnit[]): void {
  const java = new Map(units.filter((u) => u.kind === "java-class").map((u) => [u.id.slice(5), u]));
  for (const test of Object.keys(JAVA_ENTRY) as TestId[]) {
    const prefix = JAVA_ENTRY[test];
    const queue = [...java.keys()].filter((n) => n.startsWith(prefix));
    for (const c of appletEntries.get(test) ?? []) if (java.has(c)) queue.push(c);
    const seen = new Set<string>();
    while (queue.length) {
      const n = queue.pop()!;
      if (seen.has(n)) continue;
      seen.add(n);
      const u = java.get(n)!;
      for (const r of u.references ?? []) if (!seen.has(r)) queue.push(r);
      // an inner class is reached with its outer class and vice versa (same source file)
      const outer = n.includes("$") ? n.slice(0, n.indexOf("$")) : n;
      for (const other of java.keys()) if (!seen.has(other) && (other === outer || other.startsWith(`${outer}$`))) queue.push(other);
    }
    for (const n of seen) {
      const u = java.get(n)!;
      if (!u.tests.includes(test)) u.tests.push(test);
    }
  }
  for (const u of java.values()) u.tests.sort();
  // a jar resource belongs to every test that reaches a class naming it
  for (const u of units) {
    if (u.kind !== "resource") continue;
    const t = new Set<TestId>();
    for (const c of u.references ?? []) for (const x of java.get(c)?.tests ?? []) t.add(x);
    u.tests = [...t].sort() as TestId[];
  }
}

// ------------------------------------------------------------------------------------------- output

export function buildLedger(): Ledger {
  if (!existsSync(SUITE)) throw new Error(`legacy image not found: ${SUITE}`);
  const units = [...javaUnits(), ...webUnits()];
  assignJavaTests(units);
  units.sort((a, b) => cmp(a.id, b.id));
  const totals: Ledger["totals"] = {};
  const add = (k: string, u: LedgerUnit) => {
    totals[k] ??= { units: 0, members: 0 };
    totals[k].units++;
    totals[k].members += u.members.length;
  };
  for (const u of units) {
    add("all", u);
    add(u.kind, u);
    if (u.tests.length === 0) add("test:none", u);
    for (const t of u.tests) add(`test:${t}`, u);
  }
  const sortedTotals = Object.fromEntries(Object.entries(totals).sort((a, b) => cmp(a[0], b[0])));
  return { format: 1, source: "legacy/ (see legacy/SHA256SUMS)", units, totals: sortedTotals };
}

export function serialize(l: Ledger): string {
  return JSON.stringify(l, null, 1) + "\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = serialize(buildLedger());
  if (process.argv.includes("--check")) {
    const current = existsSync(LEDGER_PATH) ? readFileSync(LEDGER_PATH, "utf8") : "";
    if (current !== text) {
      console.error("ledger.json is stale: run `npm run ledger`");
      process.exit(1);
    }
    console.log("ledger.json is up to date");
  } else {
    writeFileSync(LEDGER_PATH, text);
    const l = JSON.parse(text) as Ledger;
    for (const [k, v] of Object.entries(l.totals)) console.log(`${k.padEnd(14)} units=${String(v.units).padStart(4)} members=${String(v.members).padStart(5)}`);
    const errs = l.units.filter((u) => u.parseErrors);
    if (errs.length) {
      console.log(`\n${errs.length} unit(s) with JavaScript parse errors:`);
      for (const u of errs) console.log(`  ${u.id}: ${u.parseErrors!.join(" | ")}`);
    }
  }
}
