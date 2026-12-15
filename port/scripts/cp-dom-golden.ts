/**
 * The Documents Xerces's DOMParser builds of the Content Package corpus under settings ADL does not use, and what ADL's
 * own parser gives of each manifest besides its Document (the Document is in oracle/cp-content.golden.json): runs
 * oracle/cp-dom.js on Java 8 over the corpus of scripts/cp-parse-corpus.ts (the 188 LMS test packages and the
 * mutations), twice, and writes oracle/cp-dom.golden.json. oracle/cp-content.golden.json's "raw" is the parser as ADL
 * sets it up, whose nodes are deferred; the code that builds the nodes at once, and the code the other features turn
 * on, runs here. Each tree is kept as the SHA-256 of its JSON, as "raw" is.
 *
 *   npm run cp-dom-golden                                (needs JAVA8_HOME, as npm run cp-parse-golden does)
 *   npm run cp-dom-golden -- --check                     exit 1 if a fresh run differs from the committed golden
 *   npm run cp-dom-golden -- --tree <input> <setting>    prints that one parse, the tree in full
 *
 * Run as scripts/cp-content-golden.ts runs its oracle.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { startXmlXsdProxy } from "./xerces-loaded.ts";
import { treeDigest, type DomNode } from "./cp-content-golden.ts";
import { FLAGS, jvmVersion, normalizeLines, runOracle, writeCorpus } from "./cp-parse-golden.ts";

export const CP_DOM_GOLDEN_PATH = fileURLToPath(new URL("../oracle/cp-dom.golden.json", import.meta.url));

export interface CpDomSetting {
  id: string;
  about: string;
  /** Set on the parser after ADL's own three features. */
  features: Record<string, boolean>;
}
const NAMESPACES = "http://xml.org/sax/features/namespaces";
const DEFER = "http://apache.org/xml/features/dom/defer-node-expansion";
const EXPANDED = {
  "http://apache.org/xml/features/dom/create-entity-ref-nodes": false,
  "http://apache.org/xml/features/include-comments": false,
  "http://apache.org/xml/features/create-cdata-nodes": false,
};
export const SETTINGS: readonly CpDomSetting[] = [
  { id: "built", about: "nodes not deferred", features: { [DEFER]: false } },
  { id: "built-no-namespaces", about: "nodes not deferred, namespaces off", features: { [DEFER]: false, [NAMESPACES]: false } },
  { id: "built-expanded", about: "nodes not deferred, no entity reference, comment or CDATA nodes", features: { [DEFER]: false, ...EXPANDED } },
  { id: "deferred-no-namespaces", about: "nodes deferred, namespaces off", features: { [NAMESPACES]: false } },
  { id: "deferred-expanded", about: "nodes deferred, no entity reference, comment or CDATA nodes", features: EXPANDED },
];

export interface CpDomParse {
  thrown: string | null;
  events: [string, string | null, number, number][];
  tree: string | null;
}
/** What ADLDOMParser gives of a manifest besides its Document, its errors and its results. */
export interface CpAdl {
  schemaLocExists: boolean;
  schemaLocation: string | null;
  extensionsFound: boolean;
  namespaces: (string | null)[];
  messages: [number, string | null][];
}
export interface CpDomGolden {
  format: 1;
  generator: string;
  jvm: string;
  flags: string[];
  settings: CpDomSetting[];
  inputs: { id: string; adl: CpAdl; parses: Record<string, CpDomParse> }[];
}

type Line = { id: string; adl: CpAdl; parses: Record<string, { thrown: string | null; events: CpDomParse["events"]; tree: DomNode | null }> };
/** The oracle's lines, run `times` times; runs that differ are an error. */
async function record(times: number, only: string[] = []): Promise<Line[]> {
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  const proxy = await startXmlXsdProxy();
  try {
    const corpus = join(work, "corpus");
    const settings = join(work, "settings.json");
    writeCorpus(corpus);
    writeFileSync(settings, JSON.stringify(SETTINGS));
    const runs: Line[][] = [];
    for (let i = 0; i < times; i++) runs.push(normalizeLines<Line>(await runOracle("cp-dom.js", [join(SUITE, "lib"), corpus, settings, ...only], proxy.port), corpus));
    if (runs.some((r) => JSON.stringify(r) !== JSON.stringify(runs[0]))) throw new Error("two runs of the oracle differ");
    if (proxy.served() !== 0 || proxy.refused.length !== 0) throw new Error("a parse fetched something");
    return runs[0];
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}

export async function buildDomGolden(): Promise<CpDomGolden> {
  const lines = await record(2);
  return {
    format: 1,
    generator: "scripts/cp-dom-golden.ts (oracle/cp-dom.js, run twice)",
    jvm: jvmVersion(),
    flags: FLAGS,
    settings: [...SETTINGS],
    inputs: lines.map((l) => ({ id: l.id, adl: l.adl, parses: Object.fromEntries(Object.entries(l.parses).map(([k, p]) => [k, { ...p, tree: p.tree === null ? null : treeDigest(p.tree) }])) })),
  };
}

/** The header fields one per line, then one input per line. */
export function serializeDomGolden(g: CpDomGolden): string {
  const { inputs, ...head } = g;
  const lines = Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  return ["{", ...lines, ' "inputs": [', inputs.map((i) => "  " + JSON.stringify(i)).join(",\n"), " ]", "}"].join("\n") + "\n";
}

if (process.argv[1]?.endsWith("cp-dom-golden.ts")) {
  const t = process.argv.indexOf("--tree");
  if (t !== -1) {
    const [l] = await record(1, process.argv.slice(t + 1, t + 3));
    console.log(JSON.stringify(l, null, 1));
  } else {
    const text = serializeDomGolden(await buildDomGolden());
    if (process.argv.includes("--check")) {
      if (readFileSync(CP_DOM_GOLDEN_PATH, "utf8") !== text) {
        console.error("oracle/cp-dom.golden.json differs from a fresh run");
        process.exit(1);
      }
      console.log("oracle/cp-dom.golden.json is what the original gives");
    } else {
      writeFileSync(CP_DOM_GOLDEN_PATH, text);
      console.log(`wrote oracle/cp-dom.golden.json: ${text.length} bytes`);
    }
  }
}
