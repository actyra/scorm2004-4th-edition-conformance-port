/**
 * The Xerces methods ADL's SAX parse executes (docs/design/cp-xml.md section 6, step 2): compiles
 * oracle/SaxParseDriver.java (for Java 8) and oracle/XercesTouched.java (a JDI tracer) into .build/sax-touched/,
 * runs the driver on Java 8 over the whole parse corpus under the tracer, and writes oracle/sax-touched.json:
 * for each Xerces class, the members whose code ran at least once, in ledger/xerces-slice.json's key form.
 *
 *   npm run sax-touched              (needs JAVA8_HOME, and JDK_HOME: a JDK with javac and jdk.jdi)
 *   npm run sax-touched -- --check   exit 1 if a fresh run differs from the committed file
 *
 * This says which methods ran, not which of their branches: a translated method's branches the corpus does not
 * take still need recorded Java 8 scenarios for the coverage gate.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";
import { FLAGS, writeCorpus } from "./cp-parse-golden.ts";

export const SAX_TOUCHED_PATH = fileURLToPath(new URL("../oracle/sax-touched.json", import.meta.url));
const port = fileURLToPath(new URL("..", import.meta.url));
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
const JDK = process.env.JDK_HOME ?? "C:\\Program Files\\Eclipse Adoptium\\jdk-25.0.5.10002-hotspot";

export interface SaxTouched {
  format: 1;
  generator: string;
  /** Class name to the members whose code ran, sorted; classes sorted. */
  executed: Record<string, string[]>;
}

function run(exe: string, args: string[]): string {
  const r = spawnSync(exe, args, { encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`${exe} exited ${r.status}: ${(r.stderr + r.stdout).slice(-2000)}`);
  return r.stderr;
}

/** "<class>#<member>" lines to the record's grouping. */
export function groupTouched(lines: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const line of lines) {
    const h = line.indexOf("#");
    if (h < 0) throw new Error(`not a member key: ${line}`);
    (out[line.slice(0, h)] ??= []).push(line.slice(h + 1));
  }
  const sorted: Record<string, string[]> = {};
  for (const c of Object.keys(out).sort()) sorted[c] = out[c].sort();
  return sorted;
}

/** Runs oracle/<driver>.java on Java 8 over the corpus under the tracer: the members whose code ran. `name`: the script's. */
export function traceCorpus(driver: string, name: string): SaxTouched {
  const build = join(port, ".build", name);
  rmSync(build, { recursive: true, force: true });
  mkdirSync(build, { recursive: true });
  run(join(JDK, "bin", "javac.exe"), ["--release", "8", "-nowarn", "-d", build, join(port, "oracle", `${driver}.java`)]);
  run(join(JDK, "bin", "javac.exe"), ["-d", build, join(port, "oracle", "XercesTouched.java")]);
  const work = mkdtempSync(join(tmpdir(), "cp-parse-"));
  try {
    const corpus = join(work, "corpus");
    writeCorpus(corpus);
    const out = join(work, "touched.txt");
    const target = [...FLAGS.map((f) => f.replace(/^-J/, "")), "-cp", build, driver, join(SUITE, "lib"), corpus];
    const note = run(join(JDK, "bin", "java.exe"), ["-cp", build, "XercesTouched", out, join(JAVA8, "bin", "java.exe"), ...target]);
    process.stderr.write(note);
    const lines = readFileSync(out, "utf8").split(/\r?\n/).filter((l) => l !== "");
    return { format: 1, generator: `scripts/${name}.ts (oracle/${driver}.java on Java 8 under oracle/XercesTouched.java)`, executed: groupTouched(lines) };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export const buildSaxTouched = (): SaxTouched => traceCorpus("SaxParseDriver", "sax-touched");

export function serializeSaxTouched(s: SaxTouched): string {
  return JSON.stringify(s, null, 1) + "\n";
}

if (process.argv[1]?.endsWith("sax-touched.ts")) {
  const text = serializeSaxTouched(buildSaxTouched());
  if (process.argv.includes("--check")) {
    if (readFileSync(SAX_TOUCHED_PATH, "utf8") !== text) {
      console.error("oracle/sax-touched.json differs from a fresh run");
      process.exit(1);
    }
    console.log("oracle/sax-touched.json is what the original runs");
  } else {
    writeFileSync(SAX_TOUCHED_PATH, text);
    const s = JSON.parse(text) as SaxTouched;
    const n = Object.values(s.executed).reduce((a, m) => a + m.length, 0);
    console.log(`wrote oracle/sax-touched.json: ${Object.keys(s.executed).length} classes, ${n} members executed`);
  }
}
