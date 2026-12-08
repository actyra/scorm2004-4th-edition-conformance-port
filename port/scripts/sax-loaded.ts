/**
 * The Xerces classes ADL's SAX parse loads (docs/design/cp-xml.md section 6, step 2): runs
 * oracle/sax-loaded.js on Java 8 with -verbose:class over the whole parse corpus (the 215 inputs of
 * scripts/cp-parse-corpus.ts, in name order) and writes oracle/sax-loaded.json. Two runs:
 *  - "off": the bytecode verifier off (-Xverify:none), as scripts/xerces-loaded.ts's main record. A class
 *    loads only when code of it runs or it is instantiated, so this is the set whose code step 2 translates.
 *  - "on": the verifier on, as the applet runs. The verifier also loads classes only to check that one type
 *    is assignable to another; those are named by the code, not run.
 * For each, the classes from xercesImpl.jar, xml-apis.jar or xmlParserAPIs.jar that each input's parse
 * loaded first (inputs that loaded none are left out), sorted by name: the set is the same on every run,
 * the order the JVM loads them in is not. A Xerces class loaded outside every parse is listed apart.
 *
 *   npm run sax-loaded              (needs JAVA8_HOME)
 *   npm run sax-loaded -- --check   exit 1 if a fresh run differs from the committed file
 *
 * The union of "off" is the class set step 2's end-to-end part must hold.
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
const JARS = /[\\/](xercesImpl|xml-apis|xmlParserAPIs)\.jar$/;

export interface SaxLoadedRun {
  verifier: "off" | "on";
  /** Inputs, in parse order, with the classes their parse loaded first. */
  firstLoads: { id: string; classes: string[] }[];
  /** Xerces classes loaded outside every parse (none expected). */
  outside: string[];
  /** How many inputs were parsed. */
  inputs: number;
}
export interface SaxLoaded {
  format: 2;
  generator: string;
  runs: SaxLoadedRun[];
}

export function parseVerbose(stdout: string, verifier: "off" | "on"): SaxLoadedRun {
  const run: SaxLoadedRun = { verifier, firstLoads: [], outside: [], inputs: 0 };
  let current: { id: string; classes: string[] } | null = null;
  let ended = false;
  for (const line of stdout.split(/\r?\n/)) {
    const start = /^=== (.+)$/.exec(line);
    if (start) {
      if (current) throw new Error(`parse ${current.id} did not end`);
      if (start[1] === "end") ended = true;
      else current = { id: start[1], classes: [] };
      continue;
    }
    const stop = /^--- (.+)$/.exec(line);
    if (stop) {
      if (!current || current.id !== stop[1]) throw new Error(`unexpected end marker for ${stop[1]}`);
      run.inputs++;
      if (current.classes.length > 0) run.firstLoads.push({ id: current.id, classes: current.classes.sort() });
      current = null;
      continue;
    }
    const m = /^\[Loaded (\S+) from (.*)\]$/.exec(line);
    if (m && JARS.test(m[2])) (current ? current.classes : run.outside).push(m[1]);
  }
  if (!ended) throw new Error("the probe did not finish");
  run.outside.sort();
  return run;
}

export function buildSaxLoaded(): SaxLoaded {
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const runs = (["off", "on"] as const).map((verifier) => {
      const flags = ["-J-verbose:class", ...(verifier === "off" ? ["-J-Xverify:none"] : []), ...FLAGS];
      const r = spawnSync(join(JAVA8, "bin", "jjs.exe"), [...flags, join(port, "oracle", "sax-loaded.js"), "--", join(SUITE, "lib"), corpus], { encoding: "utf8", maxBuffer: 1 << 28 });
      if (r.status !== 0) throw new Error(`jjs exited ${r.status}: ${r.stderr.slice(-2000)}`);
      return parseVerbose(r.stdout, verifier);
    });
    return { format: 2, generator: "scripts/sax-loaded.ts (oracle/sax-loaded.js, -verbose:class, verifier off and on)", runs };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export function serializeSaxLoaded(s: SaxLoaded): string {
  return JSON.stringify(s, null, 1) + "\n";
}

/** Every class a run's parses loaded, sorted. */
export function union(run: SaxLoadedRun): string[] {
  return run.firstLoads.flatMap((f) => f.classes).sort();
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
    for (const r of s.runs) console.log(`verifier ${r.verifier}: ${r.inputs} inputs, ${union(r).length} classes; ${r.firstLoads.map((f) => `${f.id} ${f.classes.length}`).join(", ")}; outside ${r.outside.length}`);
  }
}
