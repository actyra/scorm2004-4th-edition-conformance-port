/**
 * What the site's browser checks share (web/verify/site-e2e.ts, web/verify/host-spike-e2e.ts): a server that
 * serves the built site (npm run build:web) the way GitHub Pages does, under BASE with file names matched in
 * exact case (this machine's NTFS ignores case; Pages does not), and headless Chrome driven over the DevTools
 * protocol with Node's built-in WebSocket (no browser library). Chrome is CHROME_PATH, or found in the usual
 * places.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const port = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const site = join(port, "site");
export const BASE = "/scorm2004-4th-edition-conformance-port/";

const TYPES: Record<string, string> = {
  ".htm": "text/html", ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".jpg": "image/jpeg",
  ".gif": "image/gif", ".png": "image/png", ".xml": "text/xml", ".xsl": "text/xml", ".jar": "application/java-archive",
  ".txt": "text/plain",
};

/**
 * The served paths, in exact case, from the build's site/files.txt. On Linux (CI) each must be a file on disk
 * under exactly that name; on a case-blind disk two spellings share one entry, so only the listing can say which
 * spellings are served.
 */
export function servedPaths(name: string): Set<string> {
  const served = new Set(readFileSync(join(site, "files.txt"), "utf8").split("\n").filter((l) => l !== ""));
  if (process.platform === "linux") {
    const walk = (d: string, pre: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n), pre + n + "/") : [pre + n]));
    const onDisk = new Set(walk(site, ""));
    for (const p of served) if (!onDisk.has(p)) throw new Error(`${name}: files.txt lists ${p}, not on disk in that case`);
    for (const p of onDisk) if (!served.has(p)) throw new Error(`${name}: ${p} is on disk but not in files.txt`);
  }
  return served;
}

/** Serves the site's listed paths under BASE on a free local port; anything else is 404. */
export async function serveSite(served: Set<string>): Promise<{ origin: string; server: Server }> {
  const exactFile = (rel: string): string | null => {
    const p = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
    return served.has(p) ? join(site, p) : null;
  };
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname);
    const file = path.startsWith(BASE) ? exactFile(path.slice(BASE.length)) : null;
    if (file === null) {
      res.writeHead(404, { "content-type": "text/plain" }).end("404");
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream" }).end(readFileSync(file));
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  return { origin: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, server };
}

function findChrome(name: string): string {
  const c = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => p !== undefined && existsSync(p));
  if (c === undefined) throw new Error(`${name}: Chrome not found; set CHROME_PATH`);
  return c;
}

type Listener = (params: Record<string, unknown>, sessionId?: string) => void;

/** One headless Chrome with a fresh profile, and a DevTools protocol connection to it. */
export class Chrome {
  private readonly ws: WebSocket;
  private readonly profile: string;
  private nextId = 1;
  private readonly pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
  private readonly listeners = new Map<string, Listener[]>();

  private constructor(ws: WebSocket, profile: string) {
    this.ws = ws;
    this.profile = profile;
    ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string }; method?: string; params?: Record<string, unknown>; sessionId?: string };
      if (msg.id !== undefined) {
        const p = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) p?.reject(new Error(msg.error.message));
        else p?.resolve(msg.result ?? {});
      } else if (msg.method) for (const l of this.listeners.get(msg.method) ?? []) l(msg.params ?? {}, msg.sessionId);
    });
  }

  private static launches = 0;

  /**
   * Starts Chrome with a fresh profile in web/verify/out. Chrome writes its DevTools port to DevToolsActivePort
   * there; on Windows the process started can hand over to another and exit at once, so its stderr and exit say
   * nothing. It is closed through the protocol (close()), not by killing the process started. Each launch has a
   * profile of its own: close() leaves one Chrome still holds, and deleting that one here would throw.
   */
  static async launch(name: string): Promise<Chrome> {
    const profile = join(port, "web", "verify", "out", `chrome-profile-${name}-${process.pid}-${++Chrome.launches}`);
    rmSync(profile, { recursive: true, force: true });
    mkdirSync(profile, { recursive: true });
    spawn(findChrome(name), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--disable-extensions", "about:blank"], { stdio: "ignore", detached: true }).unref();
    const file = join(profile, "DevToolsActivePort");
    for (let i = 0; i < 120; i++) {
      if (existsSync(file)) {
        let text = "";
        try {
          text = readFileSync(file, "utf8");
        } catch (e) {
          // Windows refuses the read while Chrome is writing the file.
          if ((e as NodeJS.ErrnoException).code !== "EBUSY") throw e;
        }
        const [p, path] = text.split(/\r?\n/);
        if (p && path) {
          const ws = new WebSocket(`ws://127.0.0.1:${p}${path}`);
          await new Promise((r) => ws.addEventListener("open", r, { once: true }));
          const chrome = new Chrome(ws, profile);
          await chrome.killOnExit();
          return chrome;
        }
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error(`${name}: Chrome did not start (no DevToolsActivePort after 30 s)`);
  }

  send(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<Record<string, unknown>> {
    const id = this.nextId++;
    this.ws.send(JSON.stringify({ id, method, params, sessionId }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  on(method: string, l: Listener): void {
    (this.listeners.get(method) ?? this.listeners.set(method, []).get(method)!).push(l);
  }

  private browserPid: number | null = null;

  /**
   * A check that ends without close() (an uncaught error, a timeout's kill of node) would leave its headless
   * Chrome running, with the profile locked. The process the harness started may have handed over to another
   * (Windows), so the browser's own process id is asked of Chrome, and killed when node exits if close() has
   * not run. A Chrome that will not say is left to close().
   */
  private async killOnExit(): Promise<void> {
    try {
      const info = (await this.send("SystemInfo.getProcessInfo")) as { processInfo?: { type: string; id: number }[] };
      this.browserPid = info.processInfo?.find((q) => q.type === "browser")?.id ?? null;
    } catch {
      this.browserPid = null;
    }
    process.on("exit", () => {
      if (this.browserPid === null) return;
      try {
        process.kill(this.browserPid);
      } catch {
        /* already gone */
      }
    });
  }

  /** Closes the browser and removes its profile (a profile Chrome still holds is left; web/verify/out is ignored by git). */
  async close(): Promise<void> {
    this.browserPid = null;
    await this.send("Browser.close").catch(() => undefined);
    await new Promise((r) => setTimeout(r, 1500));
    try {
      rmSync(this.profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      /* left in web/verify/out */
    }
  }
}
