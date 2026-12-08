/**
 * Writes oracle/golden/log-view.json, the log view's golden file (docs/design/page-host.md D11): the finished
 * log files the recorded runs of the original wrote (every scenario of oracle/golden/*.json, each step's
 * "files" being what that step appended; kept when the log ends with </logmessages>, once per distinct
 * content) and oracle/log-view-cases.ts, each with what two processors make of it with the suite's stylesheet:
 *
 *  - msxml: MSXML 3.0 through COM (oracle/log-view-msxml.ps1), what IE's XML viewer ran: the reference;
 *    msxml6Same says whether MSXML 6.0 made the same;
 *  - xsltc: the JDK's XSLTC (oracle/log-view-oracle.js), a second processor.
 *
 * Each log is given to both as the bytes the suite's writers put on the disk: OutputStreamWriter "UTF-16"
 * (src/java/charset.ts javaGetBytes, FE FF and big-endian units).
 *
 *   node --experimental-strip-types --no-warnings scripts/log-view-golden.ts          write the golden file
 *   node --experimental-strip-types --no-warnings scripts/log-view-golden.ts --check  fail if it would change
 *
 * Needs Windows (MSXML, PowerShell 7 as pwsh) and Java 8's jjs (JAVA8_HOME, default
 * C:\Program Files\Java\jre1.8.0_491).
 */
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { javaGetBytes } from "../src/java/charset.ts";
import { CASES } from "../oracle/log-view-cases.ts";

const port = join(dirname(fileURLToPath(import.meta.url)), "..");
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
const XSL_DIR = join(port, "..", "legacy", "extracted", "PrimaryVolumePath", "ADL", "SCORM_2004_4th_Ed_TS_V1.0_ST", "TestSuite", "xsl");
const XSL_NAMES = ["LogMessageTranslaterDetailed.xsl", "LogMessageTranslaterSummary.xsl"];
const GOLDEN = join(port, "oracle", "golden", "log-view.json");

interface Case {
  from: string;
  xml: string;
}
type Output = { html: string } | { error: string };

/** The finished logs of the recorded runs, in file, scenario and first-write order, each content once. */
function recordedLogs(): Case[] {
  const dir = join(port, "oracle", "golden");
  const seen = new Set<string>();
  const out: Case[] = [];
  for (const f of readdirSync(dir).sort()) {
    if (f === "log-view.json") continue;
    const text = readFileSync(join(dir, f), "utf8");
    if (!/Log\.xml"/.test(text)) continue;
    const g = JSON.parse(text) as { scenarios?: { name: string; results?: ({ files?: Record<string, unknown> } | null)[] }[] };
    for (const sc of g.scenarios ?? []) {
      const acc = new Map<string, string>();
      for (const r of sc.results ?? []) {
        for (const [k, v] of Object.entries(r?.files ?? {})) {
          if (/\.xml$/.test(k) && typeof v === "string") acc.set(k, (acc.get(k) ?? "") + v);
        }
      }
      for (const [k, v] of acc) {
        if (!/<\/logmessages>\s*$/.test(v) || !/<\?xml-stylesheet/.test(v) || seen.has(v)) continue;
        seen.add(v);
        out.push({ from: `${f} | ${sc.name} | ${k}`, xml: v });
      }
    }
  }
  return out;
}

/** A log as the suite's writers encode it. */
function writerBytes(xml: string): Uint8Array {
  return Uint8Array.from(javaGetBytes(xml, "UTF-16"), (b) => b & 0xff);
}

const cases: Case[] = [...recordedLogs(), ...CASES];
const work = mkdtempSync(join(tmpdir(), "log-view-"));
let text: string;
try {
  // XSLTC.
  const inFile = join(work, "cases.json");
  const outFile = join(work, "xsltc.json");
  writeFileSync(inFile, JSON.stringify(cases));
  execFileSync(join(JAVA8, "bin", "jjs.exe"), ["-J-Duser.language=en", "-J-Duser.country=US", join(port, "oracle", "log-view-oracle.js"), "--", XSL_DIR, inFile, outFile], { stdio: "inherit" });
  const xsltc = JSON.parse(readFileSync(outFile, "utf8")) as { jvm: string; factory: string; results: { from: string; html?: string; error?: string }[] };

  // MSXML: each log a file beside util/, as a log folder holds it.
  const logs = join(work, "logs");
  mkdirSync(join(logs, "util"), { recursive: true });
  for (const n of XSL_NAMES) copyFileSync(join(XSL_DIR, n), join(logs, "util", n));
  const fileOf = (i: number): string => `c${String(i).padStart(4, "0")}.xml`;
  cases.forEach((c, i) => writeFileSync(join(logs, fileOf(i)), writerBytes(c.xml)));
  const msxmlFile = join(work, "msxml.json");
  execFileSync("pwsh", ["-NoProfile", "-File", join(port, "oracle", "log-view-msxml.ps1"), logs, msxmlFile], { stdio: "inherit" });
  const msxml = JSON.parse(readFileSync(msxmlFile, "utf8")) as { file: string; msxml6Same: boolean; html?: string; error?: string }[];
  if (msxml.length !== cases.length) throw new Error(`log-view-golden: MSXML answered ${msxml.length} of ${cases.length} logs`);

  const out = (r: { html?: string; error?: string }): Output => (r.error === undefined ? { html: r.html ?? "" } : { error: r.error });
  const results = cases.map((c, i) => {
    if (msxml[i].file !== fileOf(i)) throw new Error(`log-view-golden: MSXML's answer ${i} is for ${msxml[i].file}`);
    return { from: c.from, xml: c.xml, msxml: out(msxml[i]), msxml6Same: msxml[i].msxml6Same, xsltc: out(xsltc.results[i]) };
  });
  text = JSON.stringify({ generator: "scripts/log-view-golden.ts", msxml: "Msxml2.DOMDocument.3.0 transformNode", jvm: xsltc.jvm, factory: xsltc.factory, cases: results }, null, 1) + "\n";
} finally {
  rmSync(work, { recursive: true, force: true });
}
if (process.argv.includes("--check")) {
  const now = readFileSync(GOLDEN, "utf8");
  if (now !== text) {
    console.error("log-view-golden: oracle/golden/log-view.json is not what the processors make now");
    process.exit(1);
  }
  console.log("log-view-golden: up to date");
} else {
  writeFileSync(GOLDEN, text);
  const g = JSON.parse(text) as { cases: { msxml: Output; xsltc: Output; msxml6Same: boolean }[] };
  const errs = (k: "msxml" | "xsltc"): number => g.cases.filter((c) => "error" in c[k]).length;
  console.log(`log-view-golden: ${g.cases.length} cases; MSXML 3.0 refused ${errs("msxml")}, XSLTC ${errs("xsltc")}; MSXML 6.0 differed on ${g.cases.filter((c) => !c.msxml6Same).length}`);
}
