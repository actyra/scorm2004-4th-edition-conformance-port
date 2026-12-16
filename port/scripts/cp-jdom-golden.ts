/**
 * What JDOM's SAXBuilder builds of the Content Package corpus (the 188 LMS test packages and the mutations of
 * scripts/cp-parse-corpus.ts) and of scripts/cp-jdom-cases.ts, or throws: runs oracle/cp-jdom.js on Java 8, twice, and
 * writes oracle/cp-jdom.golden.json. A corpus tree is kept as the SHA-256 of its JSON, as oracle/cp-dom.golden.json's
 * are; a case's in full. With them, the characters JDOM's and Xerces's name checks accept: where Xerces's are among
 * JDOM's, no parse can fail JDOM's check.
 *
 *   npm run cp-jdom-golden                     (needs JAVA8_HOME, as npm run cp-parse-golden does)
 *   npm run cp-jdom-golden -- --check          exit 1 if a fresh run differs from the committed golden
 *   npm run cp-jdom-golden -- --tree <id>      prints that input or case in full
 *
 * Run as scripts/cp-content-golden.ts runs its oracle; a machine path in the working folder is written "{corpus}".
 */
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { CASES, FILES, caseBytes } from "./cp-jdom-cases.ts";
import { FLAGS, jvmVersion, normalizeLines, runOracle, writeCorpus } from "./cp-parse-golden.ts";
import { startXmlXsdProxy } from "./xerces-loaded.ts";

export const CP_JDOM_GOLDEN_PATH = fileURLToPath(new URL("../oracle/cp-jdom.golden.json", import.meta.url));

/** The working folder's name in the corpus folder. */
export const WORKING = "working-folder";

/** A node as oracle/cp-jdom.js walks it: [type, ...]. */
export type JdomNode = [string, ...unknown[]];
/** The exception and the ones it was made for, each [class, getMessage()]. */
export type JdomThrown = [string, string | null][];
export type JdomResult<T> = { id: string; tree: T } | { id: string; thrown: JdomThrown };
export interface CpJdomGolden {
  format: 1;
  generator: string;
  jvm: string;
  flags: string[];
  /** The chars each predicate accepts, as [first, last, first, last, ...]. */
  chars: Record<string, number[]>;
  cases: JdomResult<JdomNode>[];
  inputs: JdomResult<string>[];
}
type Line = { kind: "chars"; tables: Record<string, number[]> } | ({ kind: "case" | "input" } & JdomResult<JdomNode>);

export const jdomDigest = (tree: JdomNode): string => createHash("sha256").update(JSON.stringify(tree)).digest("hex");

/** The oracle's lines, run `times` times; runs that differ are an error. */
async function record(times: number, only: string[] = []): Promise<Line[]> {
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  const proxy = await startXmlXsdProxy();
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const working = join(corpus, WORKING); // in the corpus folder, so its path is written "{corpus}" too; not an input
    mkdirSync(working);
    for (const [name, text] of Object.entries(FILES)) writeFileSync(join(working, name), text, "latin1");
    const cases = join(work, "cases.json");
    writeFileSync(cases, JSON.stringify(CASES.map((c) => ({ id: c.id, bytes: caseBytes(c).toString("base64") }))));
    const runs: Line[][] = [];
    // normalizeLines writes a file: address of the folder and its path alike; here the address keeps its "file:" and slashes.
    const path = pathToFileURL(corpus).href.slice("file:///".length);
    for (let i = 0; i < times; i++) {
      const out = await runOracle("cp-jdom.js", [join(SUITE, "lib"), corpus, cases, working, ...only], proxy.port);
      runs.push(normalizeLines<Line>(out.replace(/(file:\/*)(.*?)(?=\/working-folder)/g, (all, scheme: string, at: string) => (at === path || at === decodeURI(path) ? `${scheme}{corpus}` : all)), corpus));
    }
    if (runs.some((r) => JSON.stringify(r) !== JSON.stringify(runs[0]))) throw new Error("two runs of the oracle differ");
    if (proxy.served() !== 0 || proxy.refused.length !== 0) throw new Error("a parse fetched something");
    return runs[0];
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}

export async function buildJdomGolden(): Promise<CpJdomGolden> {
  const lines = await record(2);
  const of = (kind: "case" | "input"): JdomResult<JdomNode>[] => lines.flatMap((l): JdomResult<JdomNode>[] => (l.kind !== kind ? [] : "tree" in l ? [{ id: l.id, tree: l.tree }] : [{ id: l.id, thrown: l.thrown }]));
  const chars = lines.find((l) => l.kind === "chars");
  if (chars === undefined) throw new Error("no character tables");
  return {
    format: 1,
    generator: "scripts/cp-jdom-golden.ts (oracle/cp-jdom.js, run twice)",
    jvm: jvmVersion(),
    flags: FLAGS,
    chars: chars.tables,
    cases: of("case"),
    inputs: of("input").map((r) => ("tree" in r ? { id: r.id, tree: jdomDigest(r.tree) } : r)),
  };
}

/** The header fields and tables one per line, then one result per line; in ASCII. */
export function serializeJdomGolden(g: CpJdomGolden): string {
  const { chars, cases, inputs, ...head } = g;
  const list = (name: string, items: unknown[], end: string): string => ` ${JSON.stringify(name)}: [\n${items.map((i) => "  " + JSON.stringify(i)).join(",\n")}\n ]${end}`;
  const text = ["{", ...Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`), ' "chars": {', Object.entries(chars).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n"), " },", list("cases", cases, ","), list("inputs", inputs, ""), "}"].join("\n") + "\n";
  return text.replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
}

if (process.argv[1]?.endsWith("cp-jdom-golden.ts")) {
  const t = process.argv.indexOf("--tree");
  if (t !== -1) {
    console.log(JSON.stringify(await record(1, [process.argv[t + 1]]), null, 1));
  } else {
    const text = serializeJdomGolden(await buildJdomGolden());
    if (process.argv.includes("--check")) {
      if (readFileSync(CP_JDOM_GOLDEN_PATH, "utf8") !== text) {
        console.error("oracle/cp-jdom.golden.json differs from a fresh run");
        process.exit(1);
      }
      console.log("oracle/cp-jdom.golden.json is what the original gives");
    } else {
      writeFileSync(CP_JDOM_GOLDEN_PATH, text);
      console.log(`wrote oracle/cp-jdom.golden.json: ${text.length} bytes`);
    }
  }
}
