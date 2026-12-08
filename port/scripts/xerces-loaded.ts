/**
 * What the original loads while its Content Package validator works, the check from below on the Xerces slice
 * (docs/design/cp-xml.md sections 2 and 5): runs oracle/cp-probe.js under Java 8 with -verbose:class over the
 * 188 LMS test packages (scripts/extract-lms-packages.ts) and writes oracle/xerces-loaded.json: every class
 * loaded from xercesImpl.jar and jdom.jar, and every javax.xml, org.xml.sax and org.w3c.dom class with the jar
 * it came from (rt.jar or one of the suite's API jars), plus each checker's results.
 *
 *   npm run xerces-loaded               (needs JAVA8_HOME, as npm run oracle does, and the network once, below)
 *   npm run xerces-loaded -- --verify   the same with the verifier on, into oracle/xerces-loaded-verify.json
 *
 * The bytecode verifier is off (-Xverify:none), as in scripts/joda-loaded.ts: with it on, the JVM also loads
 * classes only to check that one type is assignable to another, which runs no code of them. The --verify run
 * records that larger set too, so the slice test can show each extra class is only named, not run.
 *
 * http://www.w3.org/2001/xml.xsd, which every package's imscp_v1p1.xsd imports, is pinned (cp-xml.md
 * section 2): the JVM's HTTP goes through a proxy in this process that answers that one URL with the bytes of
 * SHA-256 61960fb3..., and refuses every other request (recorded). The bytes are fetched once from w3.org into
 * port/.build/pinned/ (not committed) and refused if their hash differs.
 */
import { spawn, spawnSync, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SUITE } from "../ledger/generate.ts";

export const XERCES_LOADED_PATH = fileURLToPath(new URL("../oracle/xerces-loaded.json", import.meta.url));
export const XERCES_LOADED_VERIFY_PATH = fileURLToPath(new URL("../oracle/xerces-loaded-verify.json", import.meta.url));
const port = fileURLToPath(new URL("..", import.meta.url));
const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
export const XML_XSD_URL = "http://www.w3.org/2001/xml.xsd";
export const XML_XSD_SHA256 = "61960fb3131e38022caad5360e2f33a3382578ab3c80cd58bd74320ede61b20c";
const PINNED = join(port, ".build", "pinned", "www.w3.org", "2001", "xml.xsd");

/** The packages of the JDK's XML APIs, whose source jar is recorded. */
const API_PACKAGES = /^(javax\.xml\.|org\.xml\.sax\.|org\.w3c\.dom\.)/;
/** The jars whose every loaded class is recorded. */
const WHOLE_JARS = ["xercesImpl.jar", "jdom.jar"];

export interface XercesLoaded {
  format: 1;
  jvm: string;
  flags: string[];
  xmlXsd: { url: string; sha256: string; served: number };
  /** HTTP requests the proxy refused (none expected). */
  refused: string[];
  saxParserFactory: { saxParserFactory: string; from: string };
  packages: number;
  /** Per checker: how many packages it passed, failed, skipped. */
  checkers: Record<string, { passed: number; failed: number; skipped: number }>;
  /** Classes loaded from the jars named in WHOLE_JARS, by jar, sorted. */
  classes: Record<string, string[]>;
  /** Classes of the XML API packages, class -> the jar it loaded from. */
  apis: Record<string, string>;
  /** How many classes loaded from each jar in all. */
  countsByJar: Record<string, number>;
}

/** The pinned xml.xsd: from port/.build/pinned/, else fetched once from w3.org; refused on a different hash. */
export async function pinnedXmlXsd(): Promise<Buffer> {
  const sha = (b: Buffer): string => createHash("sha256").update(b).digest("hex");
  if (existsSync(PINNED)) {
    const b = readFileSync(PINNED);
    if (sha(b) !== XML_XSD_SHA256) throw new Error(`${PINNED}: SHA-256 ${sha(b)}, not the pinned ${XML_XSD_SHA256}`);
    return b;
  }
  const r = await fetch("https://www.w3.org/2001/xml.xsd");
  const b = Buffer.from(await r.arrayBuffer());
  if (!r.ok || sha(b) !== XML_XSD_SHA256) throw new Error(`w3.org answered ${r.status} with SHA-256 ${sha(b)}, not the pinned ${XML_XSD_SHA256}`);
  mkdirSync(dirname(PINNED), { recursive: true });
  writeFileSync(PINNED, b);
  return b;
}

/**
 * An HTTP proxy on 127.0.0.1 for the JVM (-Dhttp.proxyHost/Port): GET of XML_XSD_URL is answered with the
 * pinned bytes; every other request gets 404 and is recorded in refused.
 */
export async function startXmlXsdProxy(): Promise<{ port: number; served: () => number; refused: string[]; close: () => void }> {
  const xsd = await pinnedXmlXsd();
  const refused: string[] = [];
  let served = 0;
  const proxy = createServer((req, res) => {
    if (req.method === "GET" && req.url === XML_XSD_URL) {
      served++;
      res.writeHead(200, { "content-type": "application/xml", "content-length": xsd.length });
      res.end(xsd);
    } else {
      refused.push(`${req.method} ${req.url}`);
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((r) => proxy.listen(0, "127.0.0.1", r));
  return { port: (proxy.address() as AddressInfo).port, served: () => served, refused, close: () => proxy.close() };
}

/** "[Loaded a.b.C from <source>]" -> [class, the source's file name]. */
export function parseLoaded(line: string): [string, string] | null {
  const m = /^\[Loaded (\S+) from (.+)\]$/.exec(line.trim());
  if (m === null) return null;
  const src = m[2].replace(/^file:\/*/, "").replace(/\\/g, "/");
  return [m[1], src.slice(src.lastIndexOf("/") + 1)];
}

if (process.argv[1]?.endsWith("xerces-loaded.ts")) {
  const verify = process.argv.includes("--verify");
  const proxy = await startXmlXsdProxy();
  const refused = proxy.refused;
  const proxyPort = proxy.port;
  const work = mkdtempSync(join(tmpdir(), "xerces-loaded-"));
  try {
    const pkgs = join(work, "packages");
    execFileSync(process.execPath, ["--experimental-strip-types", "--no-warnings", join(port, "scripts", "extract-lms-packages.ts"), pkgs], { stdio: "inherit" });
    const java = join(JAVA8, "bin", "java.exe");
    const jvm = spawnSync(java, ["-version"], { encoding: "utf8" }).stderr.split(/\r?\n/).slice(0, 2).join(" / ");
    const flags = ["-J-verbose:class", ...(verify ? [] : ["-J-Xverify:none"]), "-J-Duser.language=en", "-J-Duser.country=US"];
    const proxyFlags = [`-J-Dhttp.proxyHost=127.0.0.1`, `-J-Dhttp.proxyPort=${proxyPort}`, "-J-Dhttp.nonProxyHosts="];
    // Asynchronous: the proxy answers in this process while the JVM runs.
    const stdout = await new Promise<string>((resolve, reject) => {
      const p = spawn(join(JAVA8, "bin", "jjs.exe"), [...flags, ...proxyFlags, join(port, "oracle", "cp-probe.js"), "--", join(SUITE, "lib"), pkgs, "contentaggregation", "all"]);
      let out = "";
      p.stdout.setEncoding("utf8");
      p.stdout.on("data", (d: string) => (out += d));
      p.stderr.pipe(process.stderr);
      p.on("error", reject);
      p.on("close", (code) => (code === 0 ? resolve(out) : reject(new Error(`jjs exited ${code}`))));
    });

    const classes: Record<string, Set<string>> = Object.fromEntries(WHOLE_JARS.map((j) => [j, new Set<string>()]));
    const apis: Record<string, string> = {};
    const countsByJar: Record<string, number> = {};
    let factory: XercesLoaded["saxParserFactory"] | null = null;
    const checkers: XercesLoaded["checkers"] = {};
    let packages = 0;
    for (const line of stdout.split(/\r?\n/)) {
      const loaded = parseLoaded(line);
      if (loaded !== null) {
        const [cls, jar] = loaded;
        countsByJar[jar] = (countsByJar[jar] ?? 0) + 1;
        if (jar in classes) classes[jar].add(cls);
        if (API_PACKAGES.test(cls)) apis[cls] = jar;
        continue;
      }
      if (!line.startsWith("{")) continue;
      const o = JSON.parse(line) as { saxParserFactory?: string; from?: string; id?: string; checkers?: { name: string; passed: boolean; skipped: boolean }[] };
      if (o.saxParserFactory !== undefined) factory = { saxParserFactory: o.saxParserFactory, from: o.from ?? "" };
      else if (o.id !== undefined) {
        packages++;
        for (const c of o.checkers ?? []) {
          const k = (checkers[c.name] ??= { passed: 0, failed: 0, skipped: 0 });
          if (c.skipped) k.skipped++;
          else if (c.passed) k.passed++;
          else k.failed++;
        }
      }
    }
    if (factory === null) throw new Error("the probe printed no factory line");
    const sortedApis: Record<string, string> = {};
    for (const k of Object.keys(apis).sort()) sortedApis[k] = apis[k];
    const sortedCounts: Record<string, number> = {};
    for (const k of Object.keys(countsByJar).sort()) sortedCounts[k] = countsByJar[k];
    const result: XercesLoaded = {
      format: 1,
      jvm,
      flags,
      xmlXsd: { url: XML_XSD_URL, sha256: XML_XSD_SHA256, served: proxy.served() },
      refused,
      saxParserFactory: factory,
      packages,
      checkers,
      classes: Object.fromEntries(Object.entries(classes).map(([j, s]) => [j, [...s].sort()])),
      apis: sortedApis,
      countsByJar: sortedCounts,
    };
    writeFileSync(verify ? XERCES_LOADED_VERIFY_PATH : XERCES_LOADED_PATH, JSON.stringify(result, null, 1) + "\n");
    console.log(`xerces-loaded: ${packages} packages; ${result.classes["xercesImpl.jar"].length} Xerces and ${result.classes["jdom.jar"].length} JDOM classes; xml.xsd served ${proxy.served()} times; ${refused.length} requests refused`);
    console.log(JSON.stringify(checkers));
  } finally {
    proxy.close();
    rmSync(work, { recursive: true, force: true });
  }
}
