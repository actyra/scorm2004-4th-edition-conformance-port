/**
 * D8's check (docs/design/page-host.md): the page host's disk outlives the window whose JVM wrote it. On the
 * built site (npm run build:web) in headless Chrome:
 *
 *  1. SCORTEMain.htm: a SCO is picked in the instructions' own <input type="file"> (the host puts it on the
 *     JVM's disk at C:\fakepath\<name>), and a file is closed in C:\Downloads (one download begins); the JVM's
 *     writes to IndexedDB finish (jvm.saved()).
 *  2. The tab is reloaded: a new JVM, made by the reloaded window, has the picked file back once restored
 *     (jvm.restored), the worker serves it from the page, and no download begins again (the downloads folder
 *     is not kept, and restoring downloads nothing). The suite's own files are seeded: the JVM's
 *     TestSuite\xsl\LogMessageTranslaterSummary.xsl under the suite's home is the file the site serves.
 *  3. That tab is closed, so no ADL page is open: a new tab opened on the file's disk URL gets the file from the
 *     worker, which reads IndexedDB itself. A disk URL for a file never written is a 404, and so is a seeded
 *     file's (seeded files are the site's, not kept).
 *
 *   node --experimental-strip-types --no-warnings web/verify/disk-store-e2e.ts
 */
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, Chrome, serveSite, servedPaths } from "./harness.ts";

const SCO_NAME = "kept sco.htm";
const fixtureDir = mkdtempSync(join(tmpdir(), "scorm2004-disk-"));
const scoFile = join(fixtureDir, SCO_NAME);
copyFileSync(fileURLToPath(new URL("fixtures/one-file-sco.htm", import.meta.url)), scoFile);
const DISK_URL = BASE + "disk/C/fakepath/" + encodeURIComponent(SCO_NAME);
// A file the disk is seeded with (web/host/jvm.ts SEEDED): its site path, disk path and disk URL.
const SEEDED_SITE = "TestSuite/xsl/LogMessageTranslaterSummary.xsl";
const SEEDED_DISK = "C:\\ADL\\SCORM_2004_4th_Ed_TS_V1.0_ST\\TestSuite\\xsl\\LogMessageTranslaterSummary.xsl";
const SEEDED_DISK_URL = BASE + "disk/C/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/xsl/LogMessageTranslaterSummary.xsl";

const { origin, server } = await serveSite(servedPaths("disk-store-e2e"));
const chrome = await Chrome.launch("disk-store-e2e");
const problems: string[] = [];
const notes: string[] = [];
const step = (s: string): void => void process.stderr.write(`disk-store-e2e: ${s}\n`);
const downloadsBegun: string[] = [];
chrome.on("Browser.downloadWillBegin", (p) => void downloadsBegun.push(p.suggestedFilename as string));
await chrome.send("Browser.setDownloadBehavior", { behavior: "deny", eventsEnabled: true });

interface Tab {
  send(m: string, p?: Record<string, unknown>): Promise<Record<string, unknown>>;
  evaluate(expr: string): Promise<unknown>;
  waitFor(what: string, expr: string, ms?: number): Promise<boolean>;
  close(): Promise<void>;
}

async function openTab(label: string): Promise<Tab> {
  const { targetId } = (await chrome.send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
  const { sessionId } = (await chrome.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
  const send = (m: string, p: Record<string, unknown> = {}): Promise<Record<string, unknown>> => chrome.send(m, p, sessionId);
  chrome.on("Page.javascriptDialogOpening", (_p, s) => {
    if (s === sessionId) void send("Page.handleJavaScriptDialog", { accept: true });
  });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  const evaluate = async (expr: string): Promise<unknown> => {
    const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${label}: no answer in 20 s to ${expr.slice(0, 120)}`)), 20000).unref());
    const r = (await Promise.race([send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }), limit])) as { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };
    if (r.exceptionDetails) throw new Error(`${expr}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  return {
    send,
    evaluate,
    async waitFor(what, expr, ms = 15000) {
      for (let t = 0; t < ms; t += 250) {
        if ((await evaluate(`(() => { try { return !!(${expr}); } catch { return false; } })()`)) === true) return true;
        await new Promise((r) => setTimeout(r, 250));
      }
      problems.push(`${label}: timed out waiting for ${what}`);
      return false;
    },
    async close() {
      await chrome.send("Target.closeTarget", { targetId });
    },
  };
}

const instr = `top.frames[1]`;
const sco = await (async (): Promise<boolean> => {
  const label = "session";
  const tab = await openTab(label);
  step("opening the site and SCORTEMain.htm");
  await tab.send("Page.navigate", { url: origin + BASE });
  if (!(await tab.waitFor("the root to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`))) return false;
  await tab.send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
  if (!(await tab.waitFor("the instructions page and its JVM", `${instr}.document.getElementById("continue1").disabled === false && top.__scorm2004Jvm !== undefined`))) return false;

  // 1. A pick, a file in the downloads folder, and the writes to IndexedDB done.
  step("picking the SCO");
  const { result } = (await tab.send("Runtime.evaluate", { expression: `${instr}.document.getElementById("fileLoc")` })) as { result: { objectId: string } };
  await tab.send("DOM.setFileInputFiles", { files: [scoFile], objectId: result.objectId });
  if (!(await tab.waitFor("the picked file on the disk", `${instr}.__scorm2004PortPicks.pending === 0 && ${instr}.__scorm2004PortPicks.placed.length === 1`))) return false;
  await tab.evaluate(`top.__scorm2004Jvm.placeFile("C:\\\\Downloads\\\\handed-over.htm", new TextEncoder().encode("x"))`);
  await tab.evaluate(`top.__scorm2004Jvm.saved()`);
  await new Promise((r) => setTimeout(r, 1000));
  const before = downloadsBegun.length;
  if (before !== 1) problems.push(`${label}: downloads begun before the reload ${JSON.stringify(downloadsBegun)}, not one`);

  // 2. A reload: a new JVM, the file restored and served, nothing downloaded again.
  step("reloading the session's window");
  await tab.send("Page.reload");
  if (!(await tab.waitFor("the reloaded instructions page and its new JVM", `${instr}.document.readyState === "complete" && ${instr}.document.getElementById("continue1").disabled === false && top.__scorm2004Jvm !== undefined && top.__scorm2004Jvm.made.length > 0 && top.__scorm2004Jvm.downloads.length === 0`))) return false;
  const restored = (await tab.evaluate(`top.__scorm2004Jvm.restored.then(() => { const b = top.__scorm2004Jvm.readFile("C:\\\\fakepath\\\\${SCO_NAME}"); return b === null ? null : new TextDecoder().decode(b).includes("One-file test SCO"); })`)) as boolean | null;
  if (restored !== true) problems.push(`${label}: after the reload, the JVM's disk has the picked file: ${String(restored)}, not true`);
  const served = (await tab.evaluate(`fetch(${JSON.stringify(DISK_URL)}).then(async (r) => r.status + " " + (await r.text()).includes("One-file test SCO"))`)) as string;
  if (served !== "200 true") problems.push(`${label}: after the reload, the disk URL answered ${served}, not "200 true"`);
  // The suite's own files are seeded from the site (D8): the JVM's copy is the file the site serves.
  const seededSame = (await tab.evaluate(`fetch(${JSON.stringify(BASE + SEEDED_SITE)}).then(async (r) => { const site = new Uint8Array(await r.arrayBuffer()); const disk = top.__scorm2004Jvm.readFile(${JSON.stringify(SEEDED_DISK)}); return r.ok && disk !== null && disk.length === site.length && disk.every((b, i) => b === site[i]); })`)) as boolean;
  if (!seededSame) problems.push(`${label}: the JVM's ${SEEDED_DISK} is not the site's ${SEEDED_SITE}`);
  const handedOver = (await tab.evaluate(`top.__scorm2004Jvm.readFile("C:\\\\Downloads\\\\handed-over.htm") === null`)) as boolean;
  if (!handedOver) problems.push(`${label}: the downloads folder's file came back after the reload`);
  await new Promise((r) => setTimeout(r, 1000));
  if (downloadsBegun.length !== before) problems.push(`${label}: the reload began downloads ${JSON.stringify(downloadsBegun.slice(before))}`);
  notes.push(`${label}: after the reload the picked file was ${restored === true ? "restored" : "missing"} and the disk URL answered ${served}`);
  await tab.close();
  return true;
})();

// 3. No ADL page open: the worker reads IndexedDB itself.
if (sco) {
  const label = "no session";
  const tab = await openTab(label);
  step("opening the disk URL with no ADL page open");
  await tab.send("Page.navigate", { url: origin + DISK_URL });
  if (await tab.waitFor("the kept SCO served at its disk URL", `document.readyState === "complete" && document.title === "One-file test SCO"`)) {
    const controlled = (await tab.evaluate(`navigator.serviceWorker.controller !== null`)) as boolean;
    if (!controlled) problems.push(`${label}: the disk page is not controlled by the worker`);
    notes.push(`${label}: ${DISK_URL} served from the kept disk`);
  }
  const missing = (await tab.evaluate(`fetch(${JSON.stringify(BASE + "disk/C/fakepath/never-written.htm")}).then((r) => r.status)`)) as number;
  if (missing !== 404) problems.push(`${label}: a disk URL never written answered ${missing}, not 404`);
  const seededKept = (await tab.evaluate(`fetch(${JSON.stringify(SEEDED_DISK_URL)}).then((r) => r.status)`)) as number;
  if (seededKept !== 404) problems.push(`${label}: a seeded file's disk URL answered ${seededKept} with no page open, not 404 (seeded files are not kept)`);
  await tab.close();
}

await chrome.close();
server.close();
rmSync(fixtureDir, { recursive: true, force: true });
for (const n of notes) console.log("disk-store-e2e: " + n);
if (problems.length) {
  console.error("disk-store-e2e: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("disk-store-e2e: passed");
