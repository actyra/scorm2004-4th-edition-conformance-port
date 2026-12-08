/**
 * The Content Package parse golden (docs/design/cp-xml.md section 5): runs oracle/cp-parse.js on Java 8 over
 * the corpus of scripts/cp-parse-corpus.ts (the 188 LMS test packages and the mutations), twice, and writes
 * oracle/cp-parse.golden.json.
 *
 *   npm run cp-parse-golden              (needs JAVA8_HOME, as npm run oracle does)
 *   npm run cp-parse-golden -- --check   exit 1 if a fresh run differs from the committed golden
 *
 * The JVM's HTTP goes through the xml.xsd proxy of scripts/xerces-loaded.ts: that one URL is answered with
 * the pinned bytes, every other request with 404 (recorded in "refused": a mutation that names another URL
 * gets Xerces's message for a failed fetch, in the golden like any other event).
 *
 * The corpus is written to a fresh temporary folder; every spelling of that folder's path in the output (the
 * path itself, with "/" for "\", and as a file: URL) is written "{corpus}". A path the normalization misses
 * fails the run: the golden holds no machine path. The two runs must give the same bytes.
 */
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { startXmlXsdProxy, XML_XSD_SHA256 } from "./xerces-loaded.ts";
import { MUTATIONS, writeMutations } from "./cp-parse-corpus.ts";

export const CP_PARSE_GOLDEN_PATH = fileURLToPath(new URL("../oracle/cp-parse.golden.json", import.meta.url));
const port = fileURLToPath(new URL("..", import.meta.url));
/**
 * The JVM flags: English messages, and the default charset of a US-English Windows machine, which the
 * original's FileHandler uses through FileReader for a file without a byte order mark.
 */
export const FLAGS = ["-J-Duser.language=en", "-J-Duser.country=US", "-J-Dfile.encoding=Cp1252"];
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
export const PROFILE = "contentaggregation";

/** [kind, getMessage(), line, column, system ID, public ID]. */
export type ParseEvent = [string, string | null, number, number, string | null, string | null];
/** [ValidatorMessage type, text]. */
export type AdlMessage = [number, string];
export interface CheckerRecord {
  name: string;
  passed: boolean;
  skipped: boolean;
  stopped: boolean;
  /** In full, or for DIGESTED_CHECKERS their number and the SHA-256 of their JSON. */
  messages: AdlMessage[] | { count: number; sha256: string };
  overall: AdlMessage[];
}

/**
 * Checkers whose messages the golden keeps as a digest. APPLICATION_PROFILE is the Schematron checker: about
 * 480 messages a package, 93% of the golden's size, and the subject of cp-xml.md step 5, which records them in
 * full. The runs are compared on the full messages before the digest is taken.
 */
export const DIGESTED_CHECKERS = ["APPLICATION_PROFILE"];

export function digestMessages(m: AdlMessage[]): { count: number; sha256: string } {
  return { count: m.length, sha256: createHash("sha256").update(JSON.stringify(m)).digest("hex") };
}
export interface CpParseInput {
  id: string;
  /** The Validator, run first: what each checker reported; thrown if validate() threw. */
  validator: { thrown: string | null; stderr: string[]; checkers: CheckerRecord[] };
  /** CheckerStateData's values after PackageProcessor, which the checkers read. */
  paths: { rootDirectory: string; xmlFileName: string };
  sax: { result: boolean | null; thrown: string | null; stderr: string[]; events: ParseEvent[]; messages: AdlMessage[] };
  schema: {
    schemaLocation: string | null;
    locationThrown: string | null;
    locationStderr: string[];
    result: boolean | null;
    thrown: string | null;
    stderr: string[];
    events: ParseEvent[];
    messages: AdlMessage[];
  };
  dom: { thrown: string | null; stderr: string[]; wellformed: boolean; validToSchema: boolean; document: boolean; events: ParseEvent[] };
}
export interface CpParseGolden {
  format: 1;
  generator: string;
  jvm: string;
  flags: string[];
  profile: string;
  /** served: how many times one run fetched xml.xsd. */
  xmlXsd: { sha256: string; served: number };
  refused: string[];
  mutations: { id: string; about: string }[];
  inputs: CpParseInput[];
}

/** Every spelling of dir in the oracle's output, longest first. */
export function pathSpellings(dir: string): string[] {
  const back = dir.replace(/\//g, "\\");
  const fwd = back.replace(/\\/g, "/");
  const url = pathToFileURL(back).href; // file:///C:/...
  const out = new Set([back, fwd, url, url.replace("file:///", "file:/"), url.replace("file:///", "file://"), decodeURI(url), JSON.stringify(back).slice(1, -1)]);
  return [...out].sort((a, b) => b.length - a.length);
}

/** The JVM's description, for a golden's header. */
export function jvmVersion(): string {
  return spawnSync(join(JAVA8, "bin", "java.exe"), ["-version"], { encoding: "utf8" }).stderr.split(/\r?\n/).slice(0, 2).join(" / ");
}

/** Writes the corpus into the folder corpus: the 188 packages, extracted, and the mutations. */
export function writeCorpus(corpus: string): void {
  execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(port, "scripts", "extract-lms-packages.ts"), corpus], { stdio: "inherit" });
  writeMutations(corpus, corpus);
}

const run = (corpus: string, proxyPort: number, mode = "all") => runOracle("cp-parse.js", [join(SUITE, "lib"), corpus, PROFILE, mode], proxyPort);

/** Runs oracle/<script> on Java 8 with FLAGS, its HTTP through the proxy at proxyPort; resolves to its stdout. */
export async function runOracle(script: string, args: string[], proxyPort: number): Promise<string> {
  const flags = FLAGS;
  const proxyFlags = ["-J-Dhttp.proxyHost=127.0.0.1", `-J-Dhttp.proxyPort=${proxyPort}`, "-J-Dhttp.nonProxyHosts="];
  return new Promise<string>((resolve, reject) => {
    const p = spawn(join(JAVA8, "bin", "jjs.exe"), [...flags, ...proxyFlags, join(port, "oracle", script), "--", ...args]);
    let out = "";
    p.stdout.setEncoding("utf8");
    p.stdout.on("data", (d: string) => (out += d));
    let err = "";
    p.stderr.setEncoding("utf8");
    p.stderr.on("data", (d: string) => (err += d)); // ADL's loggers write INFO lines there
    p.on("error", reject);
    // On failure, the JVM's own lines (not the loggers' INFO lines and their date lines).
    const why = () => err.split(/\r?\n/).filter((l) => !/^(INFO|[A-Z][a-z]{2} \d)/.test(l)).slice(-12).join("\n");
    p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`jjs exited ${code}: ${why()}`))));
  });
}

/** The oracle's JSON lines with the corpus path written "{corpus}"; throws on a path left over. */
export function normalize(stdout: string, corpus: string): CpParseInput[] {
  return normalizeLines<CpParseInput>(stdout, corpus);
}

/** Any oracle's JSON lines, normalized as normalize does. */
export function normalizeLines<T>(stdout: string, corpus: string): T[] {
  const spellings = pathSpellings(corpus);
  const inputs: T[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.startsWith("{")) continue;
    let t = line;
    for (const s of spellings) t = t.split(s).join("{corpus}");
    // A drive path not preceded by a letter ("http://" is), or the temporary folder's own name.
    const leftover = /(^|[^A-Za-z])[A-Za-z]:(\\\\|\/)(?!\/)|cp-parse-[A-Za-z0-9]{6}[\\/]/.exec(t);
    if (leftover !== null) throw new Error(`a machine path is left in the output near ${JSON.stringify(t.slice(Math.max(0, leftover.index - 60), leftover.index + 60))}`);
    inputs.push(JSON.parse(t) as T);
  }
  return inputs;
}

export async function buildGolden(): Promise<CpParseGolden> {
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  const proxy = await startXmlXsdProxy();
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const first = normalize(await run(corpus, proxy.port), corpus);
    const servedInOneRun = proxy.served();
    const second = normalize(await run(corpus, proxy.port), corpus);
    if (JSON.stringify(first) !== JSON.stringify(second)) throw new Error("two runs of the oracle differ");
    // The parses run after the Validator must not change what the next package's Validator reports: a run
    // of the Validator alone gives the same records.
    // And the other way: the Validator run first does not change what the parses report.
    const halves: [string, (i: CpParseInput) => unknown][] = [
      ["validator-only", (i) => i.validator],
      ["parsers-only", (i) => [i.paths, i.sax, i.schema, i.dom]],
    ];
    for (const [mode, part] of halves) {
      const alone = normalize(await run(corpus, proxy.port, mode), corpus);
      if (alone.length !== first.length) throw new Error(`the ${mode} run has a different number of packages`);
      for (let i = 0; i < first.length; i++) {
        if (alone[i].id !== first[i].id || JSON.stringify(part(alone[i])) !== JSON.stringify(part(first[i]))) throw new Error(`${first[i].id}: the ${mode} run reports otherwise`);
      }
    }
    const jvm = jvmVersion();
    return {
      format: 1,
      generator: "scripts/cp-parse-golden.ts (oracle/cp-parse.js, run twice, then its Validator alone and its parses alone)",
      jvm,
      flags: FLAGS,
      profile: PROFILE,
      xmlXsd: { sha256: XML_XSD_SHA256, served: servedInOneRun },
      refused: [...proxy.refused].sort(),
      mutations: MUTATIONS.map((m) => ({ id: m.id, about: m.about })),
      inputs: first.map((i) => ({
        ...i,
        validator: { ...i.validator, checkers: i.validator.checkers.map((c) => (DIGESTED_CHECKERS.includes(c.name) ? { ...c, messages: digestMessages(c.messages as AdlMessage[]) } : c)) },
      })),
    };
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}

/** The header fields one per line, then one input per line. */
export function serializeGolden(g: CpParseGolden): string {
  const { inputs, ...head } = g;
  const lines = Object.entries(head).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  return ["{", ...lines, ' "inputs": [', inputs.map((i) => "  " + JSON.stringify(i)).join(",\n"), " ]", "}"].join("\n") + "\n";
}

if (process.argv[1]?.endsWith("cp-parse-golden.ts")) {
  const g = buildGolden();
  const text = serializeGolden(await g);
  if (process.argv.includes("--check")) {
    if (readFileSync(CP_PARSE_GOLDEN_PATH, "utf8") !== text) {
      console.error("oracle/cp-parse.golden.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/cp-parse.golden.json is what the original gives");
  } else {
    writeFileSync(CP_PARSE_GOLDEN_PATH, text);
    const ev = (await g).inputs.reduce((a, i) => a + i.sax.events.length + i.schema.events.length + i.dom.events.length, 0);
    console.log(`wrote oracle/cp-parse.golden.json: ${(await g).inputs.length} inputs, ${ev} parse events, xml.xsd served ${(await g).xmlXsd.served} times, ${(await g).refused.length} requests refused`);
  }
}
