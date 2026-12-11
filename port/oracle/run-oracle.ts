/**
 * Runs a jjs oracle against the original jars and writes its normalized golden file.
 *
 *   node --experimental-strip-types oracle/run-oracle.ts sco <scenarios.json> <golden.json>
 *
 * Needs a Java 8 runtime with jjs (JAVA8_HOME, default C:\Program Files\Java\jre1.8.0_491) and a JDK whose
 * javac accepts --release 8 (JAVAC, default: javac on PATH) to build the stubs, and that JDK's jar tool (JAR,
 * default: jar on PATH) to pack the clock agent.
 *
 * Steps, all deterministic:
 *  1. compile oracle/stubs/netscape/javascript/JSObject.java and oracle/stubs/portoracle/*.java into
 *     .tools/oracle-stubs (boot classpath, so the JSObject stub wins over the JRE's plugin.jar copy; see its
 *     header), and oracle/agent/ClockAgent.java into .tools/oracle-agent/clock-agent.jar (-javaagent);
 *  2. build a throw-away test home: config/ and TestSuite/{xsl,images} copied from legacy/ (what
 *     LogConfig and LogFileGenerator read), with SCORM4ED_TS10ST_HOME pointing at it;
 *  3. run jjs, which writes the raw record;
 *  4. normalize machine-specific text (the home path) and write the golden file.
 * The raw record keeps the real home path; it stays in the temp folder and is never committed.
 */
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { normalizeRecord } from "./normalize.ts";

const PORT = resolve(import.meta.dirname, "..");
const SUITE = resolve(PORT, "../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST");
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
const JAVAC = process.env.JAVAC ?? "javac";
const JAR = process.env.JAR ?? "jar";

const ORACLES: Record<string, string> = { sco: "sco-oracle.js", jdk: "jdk-oracle.js", call: "call-oracle.js", zones: "jdk-zones.js", zoneRules: "jdk-zone-rules.js", charsets: "jdk-charsets.js", liveconnect: "liveconnect-oracle.js" };

/**
 * JVM options an oracle needs beyond the common ones. liveconnect-oracle.js calls the plug-in's own LiveConnect
 * classes: plugin.jar and deploy.jar of the recording JRE go on the class path (jjs's -cp takes one entry). The
 * stubs stay first on the boot class path, so plugin.jar's netscape.javascript.JSObject is the stub there too.
 */
const EXTRA_JVM: Record<string, string[]> = {
  liveconnect: ["-J-Djava.class.path=" + join(JAVA8, "lib", "plugin.jar") + ";" + join(JAVA8, "lib", "deploy.jar")],
};

function run(cmd: string, args: string[], env?: NodeJS.ProcessEnv): void {
  const r = spawnSync(cmd, args, { stdio: "inherit", env: env ?? process.env, maxBuffer: 1 << 30 });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${cmd} exited with ${r.status}`);
}

/**
 * Compiles oracle/agent/ClockAgent.java (against the stubs, for portoracle.Clock) and packs it with a
 * manifest naming its premain and allowing retransformation: .tools/oracle-agent/clock-agent.jar.
 */
function buildClockAgent(stubs: string): string {
  const dir = join(PORT, ".tools", "oracle-agent");
  const classes = join(dir, "classes");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(classes, { recursive: true });
  run(JAVAC, ["--release", "8", "-nowarn", "-cp", stubs, "-d", classes, join(PORT, "oracle/agent/ClockAgent.java")]);
  const manifest = join(dir, "MANIFEST.MF");
  writeFileSync(manifest, "Premain-Class: portoracle.agent.ClockAgent\nCan-Retransform-Classes: true\n");
  const jar = join(dir, "clock-agent.jar");
  run(JAR, ["--create", "--file", jar, "--manifest", manifest, "-C", classes, "."]);
  return jar;
}

function main(): void {
  const [which, scenarios, golden] = process.argv.slice(2);
  const script = ORACLES[which];
  if (!script || !scenarios || !golden) {
    console.error("usage: run-oracle.ts <" + Object.keys(ORACLES).join("|") + "> <scenarios.json> <golden.json>");
    process.exit(2);
  }
  const stubs = join(PORT, ".tools", "oracle-stubs");
  mkdirSync(stubs, { recursive: true });
  run(JAVAC, ["--release", "8", "-nowarn", "-d", stubs, join(PORT, "oracle/stubs/netscape/javascript/JSObject.java"), join(PORT, "oracle/stubs/portoracle/Box.java"), join(PORT, "oracle/stubs/portoracle/LongOps.java"), join(PORT, "oracle/stubs/portoracle/MathOps.java"), join(PORT, "oracle/stubs/portoracle/Clock.java"), join(PORT, "oracle/stubs/portoracle/Dialogs.java"), join(PORT, "oracle/stubs/portoracle/StubChooser.java"), join(PORT, "oracle/stubs/portoracle/LiveConnectProbe.java"), join(PORT, "oracle/stubs/portoracle/PageObject.java")]);
  const agentJar = buildClockAgent(stubs);

  const work = mkdtempSync(join(tmpdir(), "scorm2004-oracle-"));
  const home = join(work, "home");
  try {
    cpSync(join(SUITE, "config"), join(home, "config"), { recursive: true });
    for (const d of ["xsl", "images"]) cpSync(join(SUITE, "TestSuite", d), join(home, "TestSuite", d), { recursive: true });
    const raw = join(work, "raw.json");
    const jjs = join(JAVA8, "bin", "jjs.exe");
    if (!existsSync(jjs)) throw new Error("jjs not found at " + jjs + " (set JAVA8_HOME)");
    // Locale pinned: String.toLowerCase()/toUpperCase() and ResourceBundle lookup read the default
    // locale, so a golden must not depend on the recording machine's settings (en_US: the port's
    // casing follows a non-Turkic locale; see docs/design/java-profile-sites.md). Time zone pinned too:
    // Joda-Time's DateTimeZone takes its default from user.timezone (docs/design/joda-slice.md section 4),
    // and the goldens were recorded in America/New_York before the pin. A scenario that needs another
    // zone sets it itself. Identity hash codes pinned: -XX:hashCode=2 makes HotSpot give every
    // Object.hashCode() / System.identityHashCode() the value 1, which the port's javaIdentityHashCode
    // returns too (Joda's PreciseDurationField.hashCode adds its DurationFieldType's identity hash). The
    // value is unspecified by Java; 1 is one the JVM itself produces. Adding the flag changed no record of
    // any earlier golden (docs/design/translation-conventions.md, "Identity hash codes"). Exception messages
    // pinned: -XX:-OmitStackTraceInFastThrow stops HotSpot from replacing an implicit exception that
    // compiled code throws often (an array index out of bounds, a null dereference, a failed cast) with a
    // preallocated one that has no message. Whether that happens depends on what the JIT compiled before, so
    // it is not behavior of the code: without the flag, ArrayList.get(-1) gave "-1" early in a run and no
    // message later in the same run (lms-results.json, #39). Adding the flag changed no record of any
    // earlier golden (re-recorded and compared byte for byte when it was added).
    // scorm.files: where a "files": true call scenario gets its own folder (call-oracle.js).
    const filesRoot = join(work, "files");
    mkdirSync(filesRoot, { recursive: true });
    // The clock agent: System.currentTimeMillis() in java.util.Date, the Calendar "now" paths and ADL's
    // classes answers the time a scenario pins (oracle/agent/ClockAgent.java, portoracle.Clock).
    const jjsArgs = (scenarioFile: string, rawFile: string): string[] => ["-J-XX:hashCode=2", "-J-XX:-OmitStackTraceInFastThrow", "-J-Xbootclasspath/p:" + stubs, "-J-javaagent:" + agentJar, "-J-Dscorm.home=" + home, "-J-Dscorm.files=" + filesRoot, "-J-Dfile.encoding=UTF-8", "-J-Duser.language=en", "-J-Duser.country=US", "-J-Duser.timezone=America/New_York", ...(EXTRA_JVM[which] ?? []),
      join(PORT, "oracle", script), "--", join(SUITE, "lib"), scenarioFile, rawFile];
    // The suite's two environment variables are pinned, so a golden does not depend on the recording
    // machine (CTSEnvironmentVariable and EnvironmentVariable read them through cmd.exe):
    // SCORM4ED_TS10ST_HOME is the test home, SCORM4ED_CTS10AT_HOME is unset. A call scenario may give
    // "env": { NAME: value | null } to set (null: remove) variables for itself; "${HOME}" in a value is the
    // test home. A JVM's environment is fixed when it starts, so the scenarios are run in groups, one jjs per
    // distinct env, and their records put back in scenario order (call-oracle.js checks each scenario's env
    // is the one its JVM has).
    const baseEnv = (): NodeJS.ProcessEnv => {
      // Windows names are case-insensitive: any spelling of either name already set is removed first.
      const e: NodeJS.ProcessEnv = { ...process.env };
      for (const k of Object.keys(e)) if (["SCORM4ED_TS10ST_HOME", "SCORM4ED_CTS10AT_HOME"].includes(k.toUpperCase())) delete e[k];
      e.SCORM4ED_TS10ST_HOME = home;
      return e;
    };
    let record: { scenarios: unknown[] };
    if (which === "call") {
      const all = JSON.parse(readFileSync(resolve(scenarios), "utf8")) as { env?: Record<string, string | null> }[];
      const groups = new Map<string, number[]>();
      all.forEach((sc, i) => {
        const key = JSON.stringify(sc.env === undefined ? null : Object.entries(sc.env).sort());
        groups.set(key, [...(groups.get(key) ?? []), i]);
      });
      const merged: unknown[] = new Array(all.length);
      let head: Record<string, unknown> = {};
      let g = 0;
      for (const idx of groups.values()) {
        const env = baseEnv();
        for (const [k, v] of Object.entries(all[idx[0]].env ?? {})) {
          for (const old of Object.keys(env)) if (old.toUpperCase() === k.toUpperCase()) delete env[old];
          if (v !== null) env[k] = v.split("${HOME}").join(home);
        }
        const part = join(work, `scenarios-${g}.json`);
        const partRaw = join(work, `raw-${g}.json`);
        g++;
        writeFileSync(part, JSON.stringify(idx.map((i) => all[i])));
        run(jjs, jjsArgs(part, partRaw), env);
        const r = JSON.parse(readFileSync(partRaw, "utf8")) as { scenarios: unknown[] } & Record<string, unknown>;
        if (r.scenarios.length !== idx.length) throw new Error(`group ${g}: ${r.scenarios.length} records for ${idx.length} scenarios`);
        idx.forEach((i, k) => (merged[i] = r.scenarios[k]));
        head = r;
      }
      record = { ...head, scenarios: merged };
    } else {
      run(jjs, jjsArgs(resolve(scenarios), raw), baseEnv());
      record = JSON.parse(readFileSync(raw, "utf8"));
    }
    writeFileSync(golden, JSON.stringify(normalizeRecord(record, home)) + "\n");
    console.log("golden written to " + golden);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
