/**
 * The Xerces classes a plain ADL SAX parse loads (docs/design/cp-xml.md section 6, step 2): runs
 * oracle/sax-loaded.js on Java 8 with -verbose:class over three manifests of the parse corpus, CM-01 (a
 * package as shipped), WF-01 (not well-formed) and WF-22 (an internal DTD subset), and writes
 * oracle/sax-loaded.json: for each, the classes from xercesImpl.jar, xml-apis.jar or xmlParserAPIs.jar that
 * its parse loaded first, sorted by name. The set is the same on every run; the order the JVM loads them in
 * is not (three runs, three orders), so the record is the set.
 *
 *   npm run sax-loaded              (needs JAVA8_HOME)
 *   npm run sax-loaded -- --check   exit 1 if a fresh run differs from the committed file
 *
 * This is the class set step 2's end-to-end PR must hold: WellformednessSaxParser uses JAXP's SAXParser,
 * which in Xerces 2.1.0 runs on StandardParserConfiguration. That is a DTDConfiguration whose
 * configurePipeline adds the schema validator only when the schema feature is on, which ADL's SAX parse does
 * not set; so the DTD validator and its datatype validators are built even when no DTD is present.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { FLAGS, writeCorpus } from "./cp-parse-golden.ts";

export const SAX_LOADED_PATH = fileURLToPath(new URL("../oracle/sax-loaded.json", import.meta.url));
const port = fileURLToPath(new URL("..", import.meta.url));
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
export const SAX_LOADED_INPUTS = ["CM-01", "WF-01", "WF-22"];
const JARS = /[\\/](xercesImpl|xml-apis|xmlParserAPIs)\.jar\]?$/;

export interface SaxLoaded {
  format: 1;
  generator: string;
  /** Per input, in parse order: the classes from the three jars its parse loaded first, sorted. */
  loaded: { id: string; classes: string[] }[];
}

export function parseVerbose(stdout: string, ids: string[]): SaxLoaded["loaded"] {
  const out: SaxLoaded["loaded"] = [];
  let current: SaxLoaded["loaded"][number] | null = null;
  for (const line of stdout.split(/\r?\n/)) {
    const marker = /^=== (\d+|end)$/.exec(line);
    if (marker) {
      if (current) out.push(current);
      current = marker[1] === "end" ? null : { id: ids[Number(marker[1]) - 1], classes: [] };
      continue;
    }
    const m = /^\[Loaded (\S+) from (.*)\]$/.exec(line);
    if (m && current && JARS.test(m[2].replace(/\]$/, ""))) current.classes.push(m[1]);
  }
  if (out.length !== ids.length) throw new Error(`expected ${ids.length} parses in the output, found ${out.length}`);
  for (const o of out) o.classes.sort();
  return out;
}

export function buildSaxLoaded(): SaxLoaded {
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const manifests = SAX_LOADED_INPUTS.map((id) => join(corpus, id, "imsmanifest.xml"));
    const flags = ["-J-verbose:class", ...FLAGS];
    const r = spawnSync(join(JAVA8, "bin", "jjs.exe"), [...flags, join(port, "oracle", "sax-loaded.js"), "--", join(SUITE, "lib"), ...manifests], { encoding: "utf8", maxBuffer: 1 << 26 });
    if (r.status !== 0) throw new Error(`jjs exited ${r.status}: ${r.stderr.slice(-2000)}`);
    return { format: 1, generator: "scripts/sax-loaded.ts (oracle/sax-loaded.js, -verbose:class)", loaded: parseVerbose(r.stdout, SAX_LOADED_INPUTS) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export function serializeSaxLoaded(s: SaxLoaded): string {
  return JSON.stringify(s, null, 1) + "\n";
}

if (process.argv[1]?.endsWith("sax-loaded.ts")) {
  const text = serializeSaxLoaded(buildSaxLoaded());
  if (process.argv.includes("--check")) {
    if (readFileSync(SAX_LOADED_PATH, "utf8") !== text) {
      console.error("oracle/sax-loaded.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/sax-loaded.json is what the original loads");
  } else {
    writeFileSync(SAX_LOADED_PATH, text);
    const s = JSON.parse(text) as SaxLoaded;
    console.log(`wrote oracle/sax-loaded.json: ${s.loaded.map((l) => `${l.id} ${l.classes.length}`).join(", ")}`);
  }
}
