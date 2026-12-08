/**
 * Drives the built site (npm run build:web) in headless Chrome the way GitHub Pages serves it: under
 * /scorm2004-4th-edition-conformance-port/, with file names matched in exact case (this machine's NTFS ignores
 * case; Pages does not). Opens the site root and each page the front page and the About page link to, with every
 * frame they load, and records every response and every dialog (alert/confirm) a page raises.
 *
 * Fails if the root does not reach TestSuite/main.htm; if main.htm does not show ADL's title, its version line
 * (written by About.js) and its certification note; if a link of main.htm is not the original's; if any request
 * to the site gets anything but 200, apart from the original's own dead references listed in DEAD; or if a page
 * requests anything from another site. Chrome speaks the DevTools protocol over Node's built-in WebSocket: no
 * browser library is needed. Chrome is CHROME_PATH, or found in the usual places.
 *
 *   node --experimental-strip-types --no-warnings web/verify/site-e2e.ts
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const port = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const site = join(port, "site");
const BASE = "/scorm2004-4th-edition-conformance-port/";

/** Requests that fail in the original too, with why (each was checked absent from the installer). */
const DEAD: Record<string, string> = {
  "TestSuite/css/Certification.css": "Certification.htm links it; the installer has no stylesheet of that name",
};

/**
 * The dialogs the original's pages raise in today's Chrome, by the page opened, in order. Each is
 * DetectUnsupportedBrowser() in scripts/BrowserDetect.js (line 123), which alerts "Browser not tested." in every
 * frame that loads it when the browser is not IE, Netscape or Firefox: the original's behavior, kept.
 */
const NOT_TESTED = "alert: Browser not tested.";
const DIALOGS: Record<string, string[]> = {
  "TestSuite/lmsrte/LMSRTEMain.htm": [NOT_TESTED],
  "TestSuite/contentpackage/ContentPackageMain.htm": [NOT_TESTED, NOT_TESTED, NOT_TESTED],
  "TestSuite/scoRTE/SCORTEMain.htm": [NOT_TESTED, NOT_TESTED, NOT_TESTED],
  "TestSuite/contentpackage/ManifestUtilityMain.htm": [NOT_TESTED, NOT_TESTED, NOT_TESTED],
  "TestSuite/Log.htm": [NOT_TESTED, NOT_TESTED],
};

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
const served = new Set(readFileSync(join(site, "files.txt"), "utf8").split("\n").filter((l) => l !== ""));
if (process.platform === "linux") {
  const walk = (d: string, pre: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n), pre + n + "/") : [pre + n]));
  const onDisk = new Set(walk(site, ""));
  for (const p of served) if (!onDisk.has(p)) throw new Error(`site-e2e: files.txt lists ${p}, not on disk in that case`);
  for (const p of onDisk) if (!served.has(p)) throw new Error(`site-e2e: ${p} is on disk but not in files.txt`);
}
/** The file served at a path under the site, in exact case, else null (a folder serves its index.html). */
function exactFile(rel: string): string | null {
  const p = rel === "" || rel.endsWith("/") ? rel + "index.html" : rel;
  return served.has(p) ? join(site, p) : null;
}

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
const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

function findChrome(): string {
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
  if (c === undefined) throw new Error("site-e2e: Chrome not found; set CHROME_PATH");
  return c;
}

// A fresh profile each run. Chrome writes its DevTools port to DevToolsActivePort there; on Windows the process
// started can hand over to another and exit at once, so its stderr and exit say nothing. It is closed through
// the protocol (Browser.close), not by killing the process started.
const profile = join(port, "web", "verify", "out", `chrome-profile-${process.pid}`);
rmSync(profile, { recursive: true, force: true });
mkdirSync(profile, { recursive: true });
spawn(findChrome(), ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--disable-gpu", "--disable-extensions", "about:blank"], { stdio: "ignore", detached: true }).unref();
const wsUrl = await (async (): Promise<string> => {
  const file = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 120; i++) {
    if (existsSync(file)) {
      const [p, path] = readFileSync(file, "utf8").split(/\r?\n/);
      if (p && path) return `ws://127.0.0.1:${p}${path}`;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("site-e2e: Chrome did not start (no DevToolsActivePort after 30 s)");
})();

const ws = new WebSocket(wsUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let nextId = 1;
const pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();
type Listener = (params: Record<string, unknown>, sessionId?: string) => void;
const listeners = new Map<string, Listener[]>();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(String(ev.data)) as { id?: number; result?: Record<string, unknown>; error?: { message: string }; method?: string; params?: Record<string, unknown>; sessionId?: string };
  if (msg.id !== undefined) {
    const p = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) p?.reject(new Error(msg.error.message));
    else p?.resolve(msg.result ?? {});
  } else if (msg.method) for (const l of listeners.get(msg.method) ?? []) l(msg.params ?? {}, msg.sessionId);
});
function send(method: string, params: Record<string, unknown> = {}, sessionId?: string): Promise<Record<string, unknown>> {
  const id = nextId++;
  ws.send(JSON.stringify({ id, method, params, sessionId }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
const on = (method: string, l: Listener): void => void (listeners.get(method) ?? listeners.set(method, []).get(method)!).push(l);

const { targetId } = (await send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
const { sessionId } = (await send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
const problems: string[] = [];
const responses = new Map<string, number>(); // url -> status
const dialogs: Record<string, string[]> = {};
let current = "";
const urlOf = new Map<string, string>(); // requestId -> url
on("Network.requestWillBeSent", (p) => void urlOf.set(p.requestId as string, (p.request as { url: string }).url));
on("Network.responseReceived", (p) => {
  const r = p.response as { url: string; status: number };
  responses.set(r.url, r.status);
});
on("Network.loadingFailed", (p) => {
  const u = urlOf.get(p.requestId as string) ?? `(request ${p.requestId as string})`;
  if (u.startsWith(origin) && !(p.canceled as boolean) && !responses.has(u)) responses.set(u, 0);
});
// Every request passes through here: this site's go on; any other site's is refused (never sent) and reported.
on("Fetch.requestPaused", (p) => {
  const u = (p.request as { url: string }).url;
  if (u.startsWith(origin)) void send("Fetch.continueRequest", { requestId: p.requestId }, sessionId);
  else {
    problems.push(`a page requests ${u}, from another site`);
    void send("Fetch.failRequest", { requestId: p.requestId, errorReason: "BlockedByClient" }, sessionId);
  }
});
on("Page.javascriptDialogOpening", (p) => {
  (dialogs[current] ??= []).push(`${p.type as string}: ${(p.message as string).replace(/\s+/g, " ").trim()}`);
  void send("Page.handleJavaScriptDialog", { accept: true }, sessionId);
});
let loaded: (() => void) | null = null;
on("Page.loadEventFired", () => loaded?.());
await send("Page.enable", {}, sessionId);
await send("Network.enable", {}, sessionId);
await send("Runtime.enable", {}, sessionId);
await send("Fetch.enable", { patterns: [{ urlPattern: "*" }] }, sessionId);

async function open(rel: string): Promise<void> {
  current = rel;
  const done = new Promise<void>((r) => (loaded = r));
  await send("Page.navigate", { url: origin + BASE + rel }, sessionId);
  await Promise.race([done, new Promise((r) => setTimeout(r, 15000))]);
  await new Promise((r) => setTimeout(r, 1500)); // frames and redirects settle
}
async function evaluate(expr: string): Promise<unknown> {
  const r = (await send("Runtime.evaluate", { expression: expr, returnByValue: true }, sessionId)) as { result: { value?: unknown } };
  return r.result.value;
}

// 1. The root sends the browser to the front page.
await open("");
const front = await evaluate("location.pathname");
if (front !== BASE + "TestSuite/main.htm") problems.push(`the site root ends at ${String(front)}, not ${BASE}TestSuite/main.htm`);
// 2. The front page is ADL's, with what About.js writes.
const shown = (await evaluate("document.body.innerText")) as string;
const flat = shown.replace(/\s+/g, " ");
for (const want of [
  "Welcome to the Advanced Distributed Learning (ADL) Sharable Content Object Reference Model (SCORM®) 2004 4th Edition Test Suite",
  "Version 1.0 (Self Test)",
  "Certification Note: Successful outcome of this test does not constitute ADL Certification unless an ADL Certification Auditor conducted the test.",
  "Learning Management System (LMS) Compliance Test",
  "Content Package Compliance Test",
  "Sharable Content Object (SCO) Run-Time Environment (RTE) Compliance Utility Test",
  "Manifest Utility Test",
]) if (!flat.includes(want)) problems.push(`main.htm does not show "${want}"`);
// A picture of the front page for review: web/verify/out/main.png (not committed).
const shot = (await send("Page.captureScreenshot", { format: "png" }, sessionId)) as { data: string };
writeFileSync(join(port, "web", "verify", "out", "main.png"), Buffer.from(shot.data, "base64"));
const links = (await evaluate("[...document.links].map(a => a.getAttribute('href'))")) as string[];
const wantLinks = ["about.htm", "ComplianceMatrix.htm", "lmsrte/LMSRTEMain.htm", "contentpackage/ContentPackageMain.htm", "scoRTE/SCORTEMain.htm", "contentpackage/ManifestUtilityMain.htm"];
if (JSON.stringify(links) !== JSON.stringify(wantLinks)) problems.push(`main.htm links ${JSON.stringify(links)}, not the original's ${JSON.stringify(wantLinks)}`);
// 3. Every page main.htm and About.htm link to, as they spell it, with all their frames.
const visited: string[] = ["", "TestSuite/main.htm"];
for (const l of wantLinks) {
  await open("TestSuite/" + l);
  visited.push("TestSuite/" + l);
}
await open("TestSuite/About.htm");
const aboutLinks = ((await evaluate("[...document.links].map(a => a.getAttribute('href'))")) as string[]).filter((h) => !/^[a-z]+:/i.test(h));
for (const l of aboutLinks) {
  await open("TestSuite/" + l);
  visited.push("TestSuite/" + l);
}
for (const p of ["TestSuite/Certification.htm", "TestSuite/Log.htm", "TestSuite/LogLegend.htm", "TestSuite/CTS_Readme/main.html"]) {
  await open(p);
  visited.push(p);
}

// Only requests under the site's path are the site's: Chrome's own /favicon.ico is the domain root's, which on
// Pages is actyra.github.io, not this site.
const bad: string[] = [];
const deadSeen = new Set<string>();
let ours = 0;
for (const [url, status] of responses) {
  if (!url.startsWith(origin + BASE)) continue;
  ours++;
  const rel = url.slice((origin + BASE).length);
  if (status === 200) continue;
  if (status === 404 && rel in DEAD) {
    deadSeen.add(rel);
    continue;
  }
  bad.push(`${status} ${rel}`);
}
if (bad.length) problems.push(...bad.map((b) => `request failed: ${b}`));
for (const d of Object.keys(DEAD)) if (!deadSeen.has(d)) problems.push(`DEAD lists ${d}, which no page requested`);
if (JSON.stringify(dialogs) !== JSON.stringify(DIALOGS)) problems.push(`dialogs raised ${JSON.stringify(dialogs)}, not ${JSON.stringify(DIALOGS)}`);

await send("Browser.close").catch(() => undefined);
server.close();
await new Promise((r) => setTimeout(r, 1500));
try {
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
} catch {
  /* a profile Chrome still holds is left in web/verify/out (ignored by git) */
}
console.log(`site-e2e: ${visited.length} pages opened, ${ours} requests to the site, ${ours - bad.length} as expected (${deadSeen.size} the original's dead references)`);
if (problems.length) {
  console.error("site-e2e: FAILED\n  " + [...new Set(problems)].join("\n  "));
  process.exit(1);
}
console.log("site-e2e: passed");
