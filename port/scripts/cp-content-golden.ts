/**
 * The Content Package content golden (docs/design/cp-xml.md section 5): runs oracle/cp-content.js on Java 8
 * over the corpus of scripts/cp-parse-corpus.ts (the 188 LMS test packages and the mutations), twice, and
 * writes oracle/cp-content.golden.json: for each input, every call ADL's SAX parse delivers to its handlers
 * with the Locator's line and column, and the whole Document ADLDOMParser builds. The Document Xerces builds
 * before ADL prunes it ("raw") is kept as the SHA-256 of its JSON: it is, node for node, the tree the SAX
 * stream describes (test/lib/sax-tree.ts rebuilds it, and test/cp-content.test.ts checks the digest), so the
 * whole tree would repeat what the SAX record already holds.
 *
 *   npm run cp-content-golden              (needs JAVA8_HOME, as npm run cp-parse-golden does)
 *   npm run cp-content-golden -- --check   exit 1 if a fresh run differs from the committed golden
 *
 * Run as scripts/cp-parse-golden.ts runs its oracle: the same JVM flags, the xml.xsd proxy (no parse here
 * fetches anything; a request would be recorded in "refused"), the corpus in a fresh temporary folder written
 * "{corpus}" in the output, two runs that must give the same bytes.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { startXmlXsdProxy } from "./xerces-loaded.ts";
import { MUTATIONS } from "./cp-parse-corpus.ts";
import { FLAGS, jvmVersion, normalizeLines, runOracle, writeCorpus } from "./cp-parse-golden.ts";

export const CP_CONTENT_GOLDEN_PATH = fileURLToPath(new URL("../oracle/cp-content.golden.json", import.meta.url));

/** [kind, line, column, ...arguments], the Locator's line and column when the call was made. */
export type SaxEvent = [string, number, number, ...unknown[]];
/** A DOM node: ["#", children], ["E", name, ns, prefix, local, attributes, children], ["T", text], ... */
export type DomNode = unknown[];
export interface CpContentInput {
  id: string;
  sax: { result: boolean | null; thrown: string | null; events: SaxEvent[] };
  /** ADLDOMParser's Document, pruned by ADL (what ADL's code reads). */
  dom: { thrown: string | null; tree: DomNode | null };
  /** The Document Xerces's DOMParser builds, set up as ADLDOMParser's, before ADL prunes; its ErrorHandler calls. */
  raw: { thrown: string | null; events: [string, string | null, number, number][]; tree: string | null };
}

/** How the golden keeps a whole tree it does not spell out: the SHA-256 of its JSON. */
export function treeDigest(tree: DomNode): string {
  return createHash("sha256").update(JSON.stringify(tree)).digest("hex");
}
export interface CpContentGolden {
  format: 1;
  generator: string;
  jvm: string;
  flags: string[];
  /** Requests the proxy refused, and how many times one run fetched xml.xsd: none expected. */
  requests: { xmlXsd: number; refused: string[] };
  mutations: { id: string; about: string }[];
  inputs: CpContentInput[];
}

export async function buildContentGolden(): Promise<CpContentGolden> {
  // The prefix cp-parse-golden.ts's normalization checks for a leftover temporary path.
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  const proxy = await startXmlXsdProxy();
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const run = async () => normalizeLines<CpContentInput>(await runOracle("cp-content.js", [join(SUITE, "lib"), corpus], proxy.port), corpus);
    const first = await run();
    const xmlXsd = proxy.served();
    const second = await run();
    if (JSON.stringify(first) !== JSON.stringify(second)) throw new Error("two runs of the oracle differ");
    return {
      format: 1,
      generator: "scripts/cp-content-golden.ts (oracle/cp-content.js, run twice)",
      jvm: jvmVersion(),
      flags: FLAGS,
      requests: { xmlXsd, refused: [...proxy.refused].sort() },
      mutations: MUTATIONS.map((m) => ({ id: m.id, about: m.about })),
      inputs: first.map((i) => ({ ...i, raw: { ...i.raw, tree: i.raw.tree === null ? null : treeDigest(i.raw.tree as unknown as DomNode) } })),
    };
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}

/** The header fields one per line, then one input per line. */
export function serializeContentGolden(g: CpContentGolden): string {
  const { inputs, ...head } = g;
  const lines = Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  return ["{", ...lines, ' "inputs": [', inputs.map((i) => "  " + JSON.stringify(i)).join(",\n"), " ]", "}"].join("\n") + "\n";
}

if (process.argv[1]?.endsWith("cp-content-golden.ts")) {
  const g = await buildContentGolden();
  const text = serializeContentGolden(g);
  if (process.argv.includes("--check")) {
    if (readFileSync(CP_CONTENT_GOLDEN_PATH, "utf8") !== text) {
      console.error("oracle/cp-content.golden.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/cp-content.golden.json is what the original gives");
  } else {
    writeFileSync(CP_CONTENT_GOLDEN_PATH, text);
    const ev = g.inputs.reduce((a, i) => a + i.sax.events.length, 0);
    console.log(`wrote oracle/cp-content.golden.json: ${g.inputs.length} inputs, ${ev} SAX events, ${g.inputs.filter((i) => i.dom.tree !== null).length} documents, ${text.length} bytes; requests: xml.xsd ${g.requests.xmlXsd}, refused ${g.requests.refused.length}`);
  }
}
