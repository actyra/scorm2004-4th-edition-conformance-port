/**
 * The original's side of the parity document (web/parity/run.ts): the port's built site, served as
 * web/verify/harness.ts serves it, with port/jvm.js replaced by web/parity/original-jvm.ts, whose calls reach
 * ADL's unmodified jars in a Java 8 process (web/parity/java/parity/OriginalHost.java) through this server.
 *
 * The suite is installed for it at SUITE_HOME, where the port's virtual disk has it, from legacy/extracted (a
 * copy: ADL's classes write their logs there). The folder is made by this and removed at the end; one it did
 * not make is never touched. The process gets SCORM4ED_TS10ST_HOME in its own environment, and no setting of
 * the machine is changed.
 *
 * The log files it writes are XML with ADL's stylesheet: /__original/disk/... shows one as MSXML 3.0 (what
 * Internet Explorer used) renders it, through oracle/log-view-msxml.ps1.
 */
import { spawn, spawnSync, type ChildProcessWithoutNullStreams } from "node:child_process";
import { copyFileSync, cpSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { stripTypeScriptTypes } from "node:module";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join } from "node:path";
import { APPLET_METHODS } from "../host/applet-methods.ts";
import { HOST_PROPERTIES, SUITE_HOME } from "../host/jvm.ts";
import { BASE, port, site } from "../verify/harness.ts";

const JAVA8 = process.env.JAVA8_HOME ?? "C:\\Program Files\\Java\\jre1.8.0_491";
const JAVAC = process.env.JAVAC ?? "javac";
const JAR = process.env.JAR ?? "jar";
const LEGACY = join(port, "..", "legacy", "extracted", "PrimaryVolumePath", "ADL", "SCORM_2004_4th_Ed_TS_V1.0_ST");
const MARKER = ".made-by-the-parity-run";
const TYPES: Record<string, string> = { ".htm": "text/html", ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg", ".gif": "image/gif", ".png": "image/png", ".xml": "text/xml", ".xsl": "text/xml", ".txt": "text/plain" };

function run(cmd: string, args: string[]): void {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.error) throw r.error;
  if (r.status !== 0) throw new Error(`${cmd} exited with ${r.status}: ${r.stderr}`);
}

/** Compiles the oracle's stand-ins (JSObject, the dialogs, the clock and its agent) and OriginalHost. */
function build(): { stubs: string; agent: string; host: string } {
  const at = join(port, ".tools", "parity-java");
  rmSync(at, { recursive: true, force: true });
  const [stubs, agentDir, host] = ["stubs", "agent", "host"].map((n) => join(at, n));
  for (const d of [stubs, agentDir, host]) mkdirSync(d, { recursive: true });
  const plugin = ["plugin.jar", "deploy.jar"].map((j) => join(JAVA8, "lib", j)).join(";");
  const src = join(port, "oracle", "stubs");
  run(JAVAC, ["--release", "8", "-nowarn", "-d", stubs, join(src, "netscape", "javascript", "JSObject.java"), ...["Clock", "Dialogs", "StubChooser"].map((n) => join(src, "portoracle", n + ".java"))]);
  run(JAVAC, ["--release", "8", "-nowarn", "-cp", stubs, "-d", agentDir, join(port, "oracle", "agent", "ClockAgent.java")]);
  run(JAVAC, ["--release", "8", "-nowarn", "-cp", `${stubs};${plugin}`, "-d", host, join(port, "web", "parity", "java", "parity", "OriginalHost.java")]);
  const manifest = join(at, "MANIFEST.MF");
  writeFileSync(manifest, "Premain-Class: portoracle.agent.ClockAgent\nCan-Retransform-Classes: true\n");
  const agent = join(at, "clock-agent.jar");
  run(JAR, ["--create", "--file", agent, "--manifest", manifest, "-C", agentDir, "."]);
  return { stubs, agent, host };
}

/** Files under a folder, as paths relative to it. */
function walk(dir: string, pre = ""): string[] {
  return readdirSync(join(dir, pre)).flatMap((n) => {
    const rel = pre === "" ? n : pre + "\\" + n;
    return statSync(join(dir, rel)).isDirectory() ? walk(dir, rel) : [rel];
  });
}

export class Original {
  readonly origin: string;
  private readonly server: Server;
  private readonly java: ChildProcessWithoutNullStreams;
  private readonly installed: Set<string>;
  private readonly state: { stopping: boolean };
  /** What ADL's classes and Java itself printed, for a run that fails. */
  static readonly log = join(port, ".tools", "parity-original.log");

  private constructor(origin: string, server: Server, java: ChildProcessWithoutNullStreams, state: { stopping: boolean }) {
    this.state = state;
    this.origin = origin;
    this.server = server;
    this.java = java;
    this.installed = new Set(walk(SUITE_HOME));
  }

  /** Starts the original with its clock pinned at `clock` (milliseconds), serving the paths the site serves. */
  static async start(served: Set<string>, clock: number): Promise<Original> {
    const { stubs, agent, host } = build();
    if (existsSync(SUITE_HOME)) {
      if (!existsSync(join(SUITE_HOME, MARKER))) throw new Error(`${SUITE_HOME} exists and is not this run's: not touched`);
      rmSync(SUITE_HOME, { recursive: true });
    }
    mkdirSync(SUITE_HOME, { recursive: true });
    writeFileSync(join(SUITE_HOME, MARKER), "");
    for (const d of ["config", "TestSuite", "xml"]) if (existsSync(join(LEGACY, d))) cpSync(join(LEGACY, d), join(SUITE_HOME, d), { recursive: true });

    const lib = join(LEGACY, "lib");
    const jars = readdirSync(lib).filter((n) => n.endsWith(".jar") && n !== "java40.jar").map((n) => join(lib, n));
    const cp = [host, ...jars, join(JAVA8, "lib", "plugin.jar"), join(JAVA8, "lib", "deploy.jar")].join(";");
    const env: NodeJS.ProcessEnv = {};
    for (const [k, v] of Object.entries(process.env)) if (!/^SCORM4ED_/i.test(k)) env[k] = v;
    env.SCORM4ED_TS10ST_HOME = SUITE_HOME;
    const java = spawn(
      join(JAVA8, "bin", "java.exe"),
      [`-Xbootclasspath/p:${stubs}`, `-javaagent:${agent}`, `-Dportoracle.clock=${clock}`, "-Duser.language=en", "-Duser.country=US", "-Duser.timezone=America/New_York", ...Object.entries(HOST_PROPERTIES).map(([k, v]) => `-Dparity.${k}=${v}`), "-cp", cp, "parity.OriginalHost"],
      { cwd: SUITE_HOME, env },
    );
    const log = createWriteStream(Original.log);
    java.stderr.pipe(log);
    // A page being left still sends its last message while stop() ends Java: that one is dropped. Java gone at any
    // other time fails the run.
    const state = { stopping: false };
    java.stdin.on("error", (e) => {
      if (!state.stopping) throw new Error(`the original's Java has ended during the run (${e.message}); see ${basename(Original.log)}`);
    });

    // The page's one waiting call, the request left open for calls outside any, and what neither has taken yet.
    let call: { id: string; res: ServerResponse; seen: Set<string> } | null = null;
    let poll: ServerResponse | null = null;
    const results = new Map<string, string>();
    const unwaited = new Set<string>(); // calls whose answer no page waits for
    const asked = new Map<string, string>(); // J lines not yet answered
    const reply = (res: ServerResponse, text: string): void => void res.writeHead(200, { "content-type": "text/plain", "cache-control": "no-store" }).end(text);
    const deliver = (): void => {
      if (call !== null) {
        const c = call;
        const got = results.get(c.id);
        if (got !== undefined) {
          results.delete(c.id);
          call = null;
          return reply(c.res, got);
        }
        const j = [...asked].find(([id]) => !c.seen.has(id));
        if (j !== undefined) {
          call = null;
          return reply(c.res, j[1]);
        }
        return;
      }
      const first = [...asked][0];
      if (poll !== null && first !== undefined && !pollTold.has(first[0])) {
        pollTold.add(first[0]);
        const p = poll;
        poll = null;
        reply(p, first[1]);
      }
    };
    const pollTold = new Set<string>();

    let ready = (): void => undefined;
    const started = new Promise<void>((resolve, reject) => {
      ready = resolve;
      java.once("exit", (code) => reject(new Error(`the original's Java ended with ${code}; see ${basename(Original.log)}`)));
    });
    started.catch(() => undefined);
    let partial = "";
    java.stdout.setEncoding("latin1").on("data", (d: string) => {
      const lines = (partial + d).split("\n");
      partial = lines.pop()!;
      for (const line of lines) {
        const f = line.split("\t");
        if (f[0] === "READY") ready();
        else if (f[0] === "J") asked.set(f[1], line);
        else if (!unwaited.delete(f[1])) results.set(f[1], line);
      }
      deliver();
    });

    const rpc = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
      let body = "";
      for await (const part of req) body += String(part);
      const [head, line] = body.split("\n");
      const [id, seen] = head.split("\t");
      const f = (line ?? "").split("\t");
      // One line of printable ASCII (other characters come escaped), and no class but the suite's page applets.
      if (!/^[CSXMAE]\t[\t\x20-\x7e]*$/.test(line ?? "") || (f[0] === "C" && !Object.hasOwn(APPLET_METHODS, f[3]))) return void res.writeHead(400, { "content-type": "text/plain" }).end("not a call");
      if (f[0] === "A" || f[0] === "E") asked.delete(f[1]);
      else if (id === "") unwaited.add(f[1]);
      if (state.stopping) return void res.writeHead(503).end();
      java.stdin.write(line + "\n");
      if (id === "") reply(res, "");
      else call = { id, res, seen: new Set((seen ?? "").split(",")) };
      deliver();
    };

    // The Java behind this server can write files, so it answers only this server's own pages: not another site's
    // page open in some browser of this machine (guard), nor one that does not know this run's secret.
    const secret = randomBytes(16).toString("hex");
    const guard = (req: IncomingMessage): boolean => {
      const own = `127.0.0.1:${(server.address() as AddressInfo).port}`;
      const { host, origin } = req.headers;
      const site = req.headers["sec-fetch-site"];
      if (host !== own || (origin !== undefined && origin !== `http://${own}`)) return false;
      if (site !== undefined && site !== "same-origin" && site !== "none") return false;
      return req.method === "GET" || (req.method === "POST" && origin !== undefined);
    };
    const jvmJs = stripTypeScriptTypes(readFileSync(join(port, "web", "parity", "original-jvm.ts"), "utf8")).replaceAll("__SECRET__", () => JSON.stringify(secret)).replaceAll(
      "__METHODS__",
      () => `(${JSON.stringify(Object.fromEntries(Object.entries(APPLET_METHODS).map(([k, v]) => [k, [...new Set(v.map((m) => m.name))]])))})`,
    );
    const server = createServer((req, res) => {
      if (!guard(req)) return void res.writeHead(403, { "content-type": "text/plain" }).end("403");
      res.setHeader("cross-origin-resource-policy", "same-origin");
      const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
      const missing = (): void => void res.writeHead(404, { "content-type": "text/plain" }).end("404");
      if (path === `/__original/${secret}/rpc` && req.method === "POST") return void rpc(req, res);
      if (path === `/__original/${secret}/poll`) {
        req.resume();
        // A page left behind leaves its request open; the newest page's is the one to answer.
        if (poll !== null) poll.writeHead(410).end();
        poll = res;
        const mine = res;
        setTimeout(() => {
          if (poll !== mine) return;
          poll = null;
          reply(mine, "");
        }, 20000);
        return deliver();
      }
      const disk = /^\/__original\/disk\/([A-Z])\/(.+)$/.exec(path);
      if (disk !== null) {
        const file = `${disk[1]}:\\${disk[2].replaceAll("/", "\\")}`;
        if (!file.startsWith(SUITE_HOME + "\\") || file.includes("..") || !existsSync(file)) return missing();
        const type = extname(file).toLowerCase();
        if (type === ".xml") return void res.writeHead(200, { "content-type": "text/html; charset=utf-8" }).end(msxml(file));
        return void res.writeHead(200, { "content-type": TYPES[type] ?? "application/octet-stream" }).end(readFileSync(file));
      }
      if (!path.startsWith(BASE)) return missing();
      const rel = path.slice(BASE.length);
      const name = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
      if (!served.has(name)) return missing();
      if (name === "port/jvm.js") return void res.writeHead(200, { "content-type": "text/javascript" }).end(jvmJs);
      res.writeHead(200, { "content-type": TYPES[extname(name).toLowerCase()] ?? "application/octet-stream" }).end(readFileSync(join(site, name)));
    });
    await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
    await started;
    return new Original(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, server, java, state);
  }

  /** The files ADL's classes wrote since the start: path under the machine's disk, and bytes. */
  written(): Map<string, Uint8Array> {
    const out = new Map<string, Uint8Array>();
    for (const rel of walk(SUITE_HOME)) if (!this.installed.has(rel)) out.set(SUITE_HOME + "\\" + rel, new Uint8Array(readFileSync(join(SUITE_HOME, rel))));
    return out;
  }

  async stop(): Promise<void> {
    if (this.java.exitCode !== null || this.java.signalCode !== null) throw new Error(`the original's Java had ended before the run did; see ${basename(Original.log)}`);
    this.state.stopping = true;
    this.java.removeAllListeners("exit");
    const gone = new Promise((r) => this.java.once("exit", r));
    this.java.kill();
    await gone;
    this.server.closeAllConnections();
    this.server.close();
    if (existsSync(join(SUITE_HOME, MARKER))) rmSync(SUITE_HOME, { recursive: true, maxRetries: 5, retryDelay: 200 });
    // The folder above, if this left it empty.
    const parent = dirname(SUITE_HOME);
    if (existsSync(parent) && readdirSync(parent).length === 0) rmSync(parent, { recursive: true });
  }
}

/** A log file as Internet Explorer's XML viewer rendered it: MSXML 3.0 and the stylesheet beside the log. */
export function msxml(file: string): string {
  const dir = mkdtempSync(join(tmpdir(), "parity-log-"));
  try {
    copyFileSync(file, join(dir, "log.xml"));
    if (existsSync(join(dirname(file), "util"))) cpSync(join(dirname(file), "util"), join(dir, "util"), { recursive: true });
    const out = join(dir, "out.json");
    run("pwsh", ["-NoProfile", "-File", join(port, "oracle", "log-view-msxml.ps1"), dir, out]);
    const [r] = JSON.parse(readFileSync(out, "utf8")) as { html?: string; error?: string }[];
    return r.html ?? `MSXML 3.0 could not show the log: ${r.error}`;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
