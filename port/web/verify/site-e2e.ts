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
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE, Chrome, port, serveSite, servedPaths } from "./harness.ts";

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

const { origin, server } = await serveSite(servedPaths("site-e2e"));
const chrome = await Chrome.launch("site-e2e");
const send = chrome.send.bind(chrome);
const on = chrome.on.bind(chrome);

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

// 1. The root presents Actyra's notice before opening the original front page.
await open("");
if (!(await evaluate('document.body.innerText.includes("without warranties") && !!document.getElementById("launch-suite")'))) problems.push("the Actyra launch page does not show the disclaimer and launch button");
await evaluate('document.getElementById("launch-suite").click()');
for (let i = 0; i < 60 && !(await evaluate('location.pathname === '+JSON.stringify(BASE+"TestSuite/main.htm")+' && document.readyState === "complete"')); i++) await new Promise(r => setTimeout(r, 250));
await new Promise(r => setTimeout(r, 1500));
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

await chrome.close();
server.close();
console.log(`site-e2e: ${visited.length} pages opened, ${ours} requests to the site, ${ours - bad.length} as expected (${deadSeen.size} the original's dead references)`);
if (problems.length) {
  console.error("site-e2e: FAILED\n  " + [...new Set(problems)].join("\n  "));
  process.exit(1);
}
console.log("site-e2e: passed");
