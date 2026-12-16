/**
 * What JDOM's XPath (Jaxen 1.1.1) selects for ADL's expressions, and what JDOM's Element gives and removes, for the cases
 * of scripts/cp-jaxen-cases.ts: runs oracle/cp-jaxen.js on Java 8, twice, and writes oracle/cp-jaxen.golden.json.
 *
 *   npm run cp-jaxen-golden                    (needs JAVA8_HOME, as npm run cp-parse-golden does)
 *   npm run cp-jaxen-golden -- --check         exit 1 if a fresh run differs from the committed golden
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { CASES, DOCUMENTS, NAMESPACES } from "./cp-jaxen-cases.ts";
import { FLAGS, jvmVersion, runOracle } from "./cp-parse-golden.ts";
import { startXmlXsdProxy } from "./xerces-loaded.ts";

export const CP_JAXEN_GOLDEN_PATH = fileURLToPath(new URL("../oracle/cp-jaxen.golden.json", import.meta.url));

export type JaxenResult =
  | { id: string; nodes: string[] }
  | { id: string; thrown: [string, string | null][]; at: "newInstance" | "selectNodes" | "setValue" }
  | { id: string; value: string | null }
  | { id: string; removed: boolean; left: string[] };
export interface CpJaxenGolden {
  format: 1;
  generator: string;
  jvm: string;
  flags: string[];
  /** The chars Jaxen takes for the start of a name and within one, as [first, last, first, last, ...]. */
  chars: { start: number[]; name: number[] };
  cases: JaxenResult[];
}

export async function buildJaxenGolden(): Promise<CpJaxenGolden> {
  const work = mkdtempSync(join(tmpdir(), "cp-jaxen-"));
  const proxy = await startXmlXsdProxy();
  try {
    const cases = join(work, "cases.json");
    writeFileSync(cases, JSON.stringify({ documents: DOCUMENTS, namespaces: NAMESPACES, cases: CASES }));
    const run = (): Promise<string> => runOracle("cp-jaxen.js", [join(SUITE, "lib"), cases], proxy.port);
    const out = await run();
    if ((await run()) !== out) throw new Error("two runs of the oracle differ");
    if (proxy.served() !== 0 || proxy.refused.length !== 0) throw new Error("a parse fetched something");
    const [first, ...results] = out.split(/\r?\n/).filter(Boolean).map((l) => JSON.parse(l)) as [Pick<CpJaxenGolden, "chars">, ...JaxenResult[]];
    return { format: 1, generator: "scripts/cp-jaxen-golden.ts (oracle/cp-jaxen.js, run twice)", jvm: jvmVersion(), flags: FLAGS, chars: first.chars, cases: results };
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}

/** The header fields one per line, then one result per line; in ASCII. */
export function serializeJaxenGolden({ cases, ...head }: CpJaxenGolden): string {
  const text = ["{", ...Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`), ` "cases": [\n${cases.map((c) => "  " + JSON.stringify(c)).join(",\n")}\n ]`, "}"].join("\n") + "\n";
  return text.replace(/[\u007f-\uffff]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
}

if (process.argv[1]?.endsWith("cp-jaxen-golden.ts")) {
  const text = serializeJaxenGolden(await buildJaxenGolden());
  if (process.argv.includes("--check")) {
    if (readFileSync(CP_JAXEN_GOLDEN_PATH, "utf8") !== text) {
      console.error("oracle/cp-jaxen.golden.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/cp-jaxen.golden.json is what the original gives");
  } else {
    writeFileSync(CP_JAXEN_GOLDEN_PATH, text);
    console.log(`wrote oracle/cp-jaxen.golden.json: ${text.length} bytes`);
  }
}
