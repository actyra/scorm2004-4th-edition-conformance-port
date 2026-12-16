/**
 * Regenerates the reading source for the translation: decompiles ADL's eight jars, joda-time-1.1.jar and
 * xercesImpl.jar (slices of both are translated too; docs/design/joda-slice.md, cp-xml.md) and jdom.jar and jaxen-1.1.1.jar
 * (shims, src/java/jdom.ts and jaxen.ts) from legacy/ with two independent decompilers into port/decompiled/ (git-ignored; never hand-edited).
 *
 *   node --experimental-strip-types scripts/decompile.ts
 *
 * Needs `java` (any JDK/JRE 11+) on PATH or in JAVA_HOME. The decompilers are downloaded once from Maven
 * Central into port/.tools/ and verified against the SHA-256 values pinned below before use.
 *
 *   decompiled/cfr/<jar>/...          CFR 0.152        (primary reading source)
 *   decompiled/vineflower/<jar>/...   Vineflower 1.11.1 (second opinion where CFR is unclear)
 * For anything both leave unclear, `javap -c -p` on the class is the tie-breaker.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ADL_JARS, SUITE } from "../ledger/generate.ts";

const PORT = fileURLToPath(new URL("../", import.meta.url));
const TOOLS = join(PORT, ".tools");
const OUT = join(PORT, "decompiled");

const DECOMPILERS = {
  cfr: {
    url: "https://repo1.maven.org/maven2/org/benf/cfr/0.152/cfr-0.152.jar",
    sha256: "f686e8f3ded377d7bc87d216a90e9e9512df4156e75b06c655a16648ae8765b2",
  },
  vineflower: {
    url: "https://repo1.maven.org/maven2/org/vineflower/vineflower/1.11.1/vineflower-1.11.1.jar",
    sha256: "a615d07ddbbcd489369674f40e42df639c32be95410890b38f173d5c1e2ea39c",
  },
} as const;

function javaExe(): string {
  const home = process.env.JAVA_HOME;
  const exe = process.platform === "win32" ? "java.exe" : "java";
  return home && existsSync(join(home, "bin", exe)) ? join(home, "bin", exe) : "java";
}

async function tool(name: keyof typeof DECOMPILERS): Promise<string> {
  const { url, sha256 } = DECOMPILERS[name];
  const file = join(TOOLS, url.slice(url.lastIndexOf("/") + 1));
  if (!existsSync(file)) {
    mkdirSync(TOOLS, { recursive: true });
    const res = await fetch(url);
    if (!res.ok) throw new Error(`download failed: ${url} -> HTTP ${res.status}`);
    writeFileSync(file, new Uint8Array(await res.arrayBuffer()));
  }
  const got = createHash("sha256").update(readFileSync(file)).digest("hex");
  if (got !== sha256) {
    rmSync(file);
    throw new Error(`${file}: SHA-256 ${got} does not match the pinned ${sha256}; deleted`);
  }
  return file;
}

const java = javaExe();
/** ADL's jars, the third-party jars the port translates a slice of (docs/design/joda-slice.md, cp-xml.md), and jdom.jar and jaxen-1.1.1.jar, read for their shims. */
const JARS = [...ADL_JARS, "joda-time-1.1", "xercesImpl", "jdom", "jaxen-1.1.1"];
const classpath = JARS.map((j) => join(SUITE, "lib", `${j}.jar`)).join(process.platform === "win32" ? ";" : ":");
const cfr = await tool("cfr");
const vf = await tool("vineflower");
rmSync(OUT, { recursive: true, force: true });
for (const jar of JARS) {
  const input = join(SUITE, "lib", `${jar}.jar`);
  const cfrOut = join(OUT, "cfr", jar);
  const vfOut = join(OUT, "vineflower", jar);
  mkdirSync(cfrOut, { recursive: true });
  mkdirSync(vfOut, { recursive: true });
  execFileSync(java, ["-jar", cfr, input, "--outputdir", cfrOut, "--extraclasspath", classpath, "--silent", "true"], { stdio: "inherit" });
  execFileSync(java, ["-jar", vf, "-log=WARN", input, vfOut], { stdio: "inherit" });
  console.log(`decompiled ${jar}.jar`);
}
