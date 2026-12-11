/**
 * Records the parity document's evidence (docs/parity, written from it by web/parity/report.ts): the original
 * and the port taken through the same steps (web/parity/drive.ts), into .tools/parity/<flow>/<side>.
 *
 *   node --experimental-strip-types --no-warnings web/parity/run.ts [flow ...]          record both sides
 *   node --experimental-strip-types --no-warnings web/parity/run.ts --plants            show the comparison fails
 *
 * Both sides are the port's built site (npm run build:web) in the same headless Chrome; only the Java behind the
 * pages differs: the port's TypeScript, or ADL's unmodified jars on Java 8 (web/parity/original-server.ts).
 * Needs Windows, Chrome, PowerShell 7, JRE 8 (JAVA8_HOME) and a JDK (javac, jar).
 *
 * --plants serves the port with one thing changed at a time (PLANTS), runs a flow and requires the comparison
 * with the original's recording to fail.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { port, serveSite, servedPaths, site } from "../verify/harness.ts";
import { SUITE_HOME } from "../host/jvm.ts";
import { compare } from "./compare.ts";
import { CLOCK, drive, FLOWS, type Run } from "./drive.ts";
import { Original } from "./original-server.ts";

export const OUT = join(port, ".tools", "parity");

/** A change to the port's built files, which the comparison must see. */
const PLANTS: { name: string; file: string; from: string; to: string }[] = [
  { name: "a data model value: completion_status starts incomplete", file: "port/jvm.js", from: '"unknown"', to: '"incomplete"' },
  { name: "a SCO's error code: 403 for 402", file: "port/jvm.js", from: "402", to: "403" },
  { name: "the log on the page: one word, WARNING for ERROR", file: "port/jvm.js", from: '"MessageFormatter.errorString"', to: '"MessageFormatter.warningString"' },
  { name: "_children: the names parted another way", file: "port/jvm.js", from: 'info.mValue + ","', to: 'info.mValue + ";"' },
  { name: "_children: a name given twice", file: "port/jvm.js", from: "vector.indexOf(n2)", to: "-1" },
  { name: "the screen only: the page's background", file: "TestSuite/css/LogFrame.css", from: "background-color", to: "background-kolor" },
];

async function portSide(flow: string, out: string): Promise<Run> {
  const { origin, server } = await serveSite(servedPaths("parity"));
  try {
    return await drive(flow, origin, out, SUITE_HOME);
  } finally {
    server.closeAllConnections();
    server.close();
  }
}

async function originalSide(flow: string, out: string): Promise<Run> {
  const original = await Original.start(servedPaths("parity"), CLOCK);
  try {
    const run = await drive(flow, original.origin, out, null);
    for (const [path, bytes] of original.written()) run.files[path] = Buffer.from(bytes).toString("base64");
    return run;
  } finally {
    await original.stop();
  }
}

/** A run with the server's port number taken out of what the pages show. */
async function record(flow: string, side: "original" | "port", dir = join(OUT, flow, side)): Promise<void> {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  process.stderr.write(`${flow}: ${side}\n`);
  const run = side === "port" ? await portSide(flow, dir) : await originalSide(flow, dir);
  writeFileSync(join(dir, "run.json"), JSON.stringify(run, null, 1).replace(/127\.0\.0\.1:\d+/g, "127.0.0.1"));
}

const args = process.argv.slice(2);
if (args[0] === "--plants") {
  let missed = 0;
  for (const p of PLANTS) {
    const f = join(site, p.file);
    const orig = readFileSync(f, "utf8");
    if (!orig.includes(p.from)) throw new Error(`${p.name}: "${p.from}" is not in ${p.file}`);
    try {
      writeFileSync(f, orig.replaceAll(p.from, () => p.to));
      const dir = join(OUT, "plant", "port");
      let saw: string;
      try {
        await record("everything", "port", dir);
        const r = compare(join(OUT, "everything", "original"), dir);
        saw = r.differences[0] ?? "";
      } catch (e) {
        saw = `the run failed: ${String(e).slice(0, 150)}`;
      }
      if (saw === "") missed++;
      console.log(`${saw === "" ? "MISSED" : "caught"}  ${p.name}${saw === "" ? "" : `\n        ${saw}`}`);
    } finally {
      writeFileSync(f, orig);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}
for (const flow of args.length > 0 ? args : Object.keys(FLOWS)) {
  if (FLOWS[flow] === undefined) throw new Error(`no flow ${flow}: ${Object.keys(FLOWS).join(", ")}`);
  await record(flow, "original");
  await record(flow, "port");
  const r = compare(join(OUT, flow, "original"), join(OUT, flow, "port"));
  console.log(`${flow}: ${r.same ? "the same" : "DIFFERENT"} (${r.compared})`);
  for (const d of r.differences) console.log(`  ${d}`);
}
