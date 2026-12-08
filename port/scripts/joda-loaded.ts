/**
 * Checks the Joda slice (ledger/joda-slice.json) against the original running: runs oracle/joda-probe.js
 * under Java 8 with -verbose:class once per default zone and records every org.joda class the JVM loads
 * in oracle/joda-loaded.json. test/joda-slice.test.ts requires each of them to be in the slice.
 *
 *   npm run joda-loaded       (needs JAVA8_HOME, as npm run oracle does)
 *
 * The bytecode verifier is off (-Xverify:none): with it on, the JVM also loads classes only to check that
 * one type is assignable to another (for example BuddhistChronology and CopticChronology, named in
 * ISOChronology's code paths). Such a load runs no code of the class, so it says nothing about what the
 * port must translate. The probe runs once per zone because the default zone decides which zone classes
 * load: a zone with DST rules (America/New_York, Australia/Lord_Howe with its half-hour shift), a fixed one
 * (UTC, Asia/Kolkata), and an ID Joda's data does not have (falls back to the JDK zone's ID, then UTC).
 */
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";

export const LOADED_PATH = fileURLToPath(new URL("../oracle/joda-loaded.json", import.meta.url));
const PROBE = fileURLToPath(new URL("../oracle/joda-probe.js", import.meta.url));
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
export const ZONES = ["America/New_York", "UTC", "Asia/Kolkata", "Australia/Lord_Howe", "Mars/Olympus_Mons"];

export interface Loaded {
  format: 1;
  jvm: string;
  flags: string[];
  runs: { zone: string; probe: string; loaded: number }[];
  /** Union over the runs, sorted. */
  classes: string[];
}

if (process.argv[1]?.endsWith("joda-loaded.ts")) {
  const jjs = join(JAVA8, "bin", "jjs.exe");
  const java = join(JAVA8, "bin", "java.exe");
  // java -version prints to stderr.
  const version = spawnSync(java, ["-version"], { encoding: "utf8" }).stderr.split(/\r?\n/).slice(0, 2).join(" / ");
  const flags = ["-J-verbose:class", "-J-Xverify:none", "-J-Duser.language=en", "-J-Duser.country=US"];
  const all = new Set<string>();
  const runs: Loaded["runs"] = [];
  for (const zone of ZONES) {
    const out = execFileSync(jjs, [...flags, "-J-Duser.timezone=" + zone, PROBE, "--", join(SUITE, "lib")], { encoding: "utf8", maxBuffer: 64 << 20 });
    const probe = out.split(/\r?\n/).find((l) => l.startsWith("PROBE "));
    if (probe === undefined) throw new Error(`zone ${zone}: the probe printed no PROBE line`);
    const loaded = [...out.matchAll(/^\[Loaded (org\.joda\.[\w.$]+) from /gm)].map((m) => m[1]);
    for (const c of loaded) all.add(c);
    runs.push({ zone, probe: probe.slice(6), loaded: loaded.length });
  }
  const record: Loaded = { format: 1, jvm: version, flags, runs, classes: [...all].sort() };
  writeFileSync(LOADED_PATH, JSON.stringify(record, null, 1) + "\n");
  console.log(`wrote oracle/joda-loaded.json: ${record.classes.length} classes`, runs);
}
