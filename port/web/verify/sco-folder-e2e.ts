/**
 * D9's check for SCOs of more than one file (docs/design/page-host.md): on the built site (npm run build:web)
 * in headless Chrome, with its popup blocker on:
 *
 *  1. A session is open: SCORTEMain.htm, whose instructions page has a JVM.
 *  2. In another tab, the port's SCO folders page (site/sco-folders.html) is given the test SCO's folder
 *     (web/verify/fixtures/multi-file-sco, copied as "multi file sco" so its disk URL needs escapes) as a
 *     person gives it (DOM.setFileInputFiles on its folder input). The page keeps the 3 files in IndexedDB at
 *     C:\SCOs\multi file sco\..., says it is done, lists the folder, and says so on the disk channel.
 *  3. The open session's JVM reads the kept disk again on that news: the folder's files are on its disk.
 *  4. In the session, the folder's index.htm is picked in ADL's own input, the steps are filled in, and Begin
 *     Test is clicked. The stage frame loads <site>/disk/C/SCOs/multi%20file%20sco/index.htm, not the picked
 *     copy at C:\fakepath: its style sheet and its script load by their relative links (the heading's colour is
 *     style.css's; the calls are scripts/sco.js's), and the SCO's calls get the driver's answers.
 *  5. In a fresh browser context (no worker registered, an empty disk), the folders page is the first page
 *     opened: it is given the folder, its link on to the Test Suite is followed, and the SCO is picked and
 *     launched as in 4. The link must go through the site's root, the only page that registers the worker;
 *     a link straight to TestSuite/main.htm leaves the suite's pages without the page host.
 *
 *   node --experimental-strip-types --no-warnings web/verify/sco-folder-e2e.ts
 */
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, Chrome, serveSite, servedPaths } from "./harness.ts";

const FOLDER = "multi file sco";
const fixtureRoot = mkdtempSync(join(tmpdir(), "scorm2004-folder-"));
const folder = join(fixtureRoot, FOLDER);
cpSync(fileURLToPath(new URL("fixtures/multi-file-sco/", import.meta.url)), folder, { recursive: true });
const launchFile = join(folder, "index.htm");
const STAGE_PATH = BASE + "disk/C/SCOs/" + encodeURIComponent(FOLDER) + "/index.htm";

const { origin, server } = await serveSite(servedPaths("sco-folder-e2e"));
const chrome = await Chrome.launch("sco-folder-e2e");
const problems: string[] = [];
const notes: string[] = [];
/** A progress line on stderr, so a run that stalls shows where. */
const step = (s: string): void => void process.stderr.write(`sco-folder-e2e: ${s}\n`);
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

interface Tab {
  evaluate(expr: string, gesture?: boolean): Promise<unknown>;
  objectId(expr: string): Promise<string>;
  waitFor(what: string, expr: string, ms?: number): Promise<boolean>;
  send(m: string, p?: Record<string, unknown>): Promise<Record<string, unknown>>;
  close(): Promise<void>;
}

// As in sco-launch-e2e.ts: every new page is attached at the browser level and held until its Page domain is on;
// one whose opener is a tab of this check joins that tab, so a popup's dialogs are answered too.
interface TabState {
  sessions: Set<string>;
}
const tabsByTarget = new Map<string, TabState>();
chrome.on("Target.attachedToTarget", (p, s) => {
  if (s !== undefined) return;
  const child = p.sessionId as string;
  const info = p.targetInfo as { targetId: string; openerId?: string };
  const owner = info.openerId === undefined ? undefined : tabsByTarget.get(info.openerId);
  if (owner !== undefined) {
    owner.sessions.add(child);
    tabsByTarget.set(info.targetId, owner);
  }
  void (owner === undefined ? Promise.resolve({}) : chrome.send("Page.enable", {}, child))
    .then(() => chrome.send("Runtime.runIfWaitingForDebugger", {}, child))
    .catch(() => undefined);
});
chrome.on("Page.javascriptDialogOpening", (_p, s) => {
  if (s === undefined) return;
  for (const owner of new Set(tabsByTarget.values())) if (owner.sessions.has(s)) void chrome.send("Page.handleJavaScriptDialog", { accept: true }, s).catch(() => undefined);
});
await chrome.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });

async function openTab(label: string, browserContextId?: string): Promise<Tab> {
  const { targetId } = (await chrome.send("Target.createTarget", browserContextId === undefined ? { url: "about:blank" } : { url: "about:blank", browserContextId })) as { targetId: string };
  const { sessionId } = (await chrome.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
  const send = (m: string, p: Record<string, unknown> = {}): Promise<Record<string, unknown>> => chrome.send(m, p, sessionId);
  tabsByTarget.set(targetId, { sessions: new Set([sessionId]) });
  await send("Page.enable");
  await send("Runtime.enable");
  await send("DOM.enable");
  const evaluate = async (expr: string, gesture = false): Promise<unknown> => {
    const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${label}: no answer in 20 s to ${expr.slice(0, 120)}`)), 20000).unref());
    const r = (await Promise.race([send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true, userGesture: gesture }), limit])) as { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };
    if (r.exceptionDetails) throw new Error(`${expr}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  return {
    evaluate,
    send,
    async objectId(expr) {
      const r = (await send("Runtime.evaluate", { expression: expr })) as { result: { objectId?: string } };
      if (r.result.objectId === undefined) throw new Error(`${expr}: not an object`);
      return r.result.objectId;
    },
    async waitFor(what, expr, ms = 15000) {
      for (let t = 0; t < ms; t += 250) {
        if ((await evaluate(`(() => { try { return !!(${expr}); } catch { return false; } })()`)) === true) return true;
        await sleep(250);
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

await (async (): Promise<void> => {
  // 1. The session.
  const session = await openTab("session");
  step("session: opening the site and SCORTEMain.htm");
  await session.send("Page.navigate", { url: origin + BASE });
  if (!(await session.waitFor("the root to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`))) return;
  await session.send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
  if (!(await session.waitFor("the Continue button of step 1 and the JVM", `${instr}.document.getElementById("continue1").disabled === false && top.__scorm2004Jvm !== undefined`))) return;
  await session.evaluate(`top.__scorm2004Jvm.restored`);

  // 2. The SCO folders page, in another tab.
  const page = await openTab("folders page");
  step("folders page: giving it the SCO's folder");
  await page.send("Page.navigate", { url: origin + BASE + "sco-folders.html" });
  if (!(await page.waitFor("the folders page to be ready", `document.getElementById("status").dataset.state === "ready"`))) return;
  await page.send("DOM.setFileInputFiles", { files: [folder], objectId: await page.objectId(`document.getElementById("folder")`) });
  if (!(await page.waitFor("the folder to be kept", `["done", "failed"].includes(document.getElementById("status").dataset.state)`))) return;
  const said = (await page.evaluate(`({ state: document.getElementById("status").dataset.state, text: document.getElementById("status").textContent, list: [...document.querySelectorAll("#folders li")].map((li) => li.textContent) })`)) as { state: string; text: string; list: string[] };
  const wantText = `Put 3 files on the disk at C:\\SCOs\\${FOLDER}.`;
  if (said.state !== "done" || said.text !== wantText) problems.push(`folders page: said ${JSON.stringify(said.text)} (${said.state}), not ${JSON.stringify(wantText)}`);
  if (JSON.stringify(said.list) !== JSON.stringify([`C:\\SCOs\\${FOLDER} (3 files)`])) problems.push(`folders page: lists ${JSON.stringify(said.list)}`);

  // 3. The open session's JVM has the folder's files, from the news on the disk channel.
  step("session: waiting for the folder's files on its disk");
  if (!(await session.waitFor("the folder's files on the session's disk", `top.__scorm2004Jvm.readFile(${JSON.stringify(`C:\\SCOs\\${FOLDER}\\scripts\\sco.js`)}) !== null && top.__scorm2004Jvm.readFile(${JSON.stringify(`C:\\SCOs\\${FOLDER}\\style.css`)}) !== null`))) return;

  // 4. The SCO picked and launched in the session.
  await pickAndLaunch(session, "session", "learner-9");

  // 5. A fresh context whose first page is the folders page.
  const { browserContextId } = (await chrome.send("Target.createBrowserContext", {})) as { browserContextId: string };
  const first = await openTab("folders page first", browserContextId);
  step("folders page first: giving it the folder, then following its link");
  await first.send("Page.navigate", { url: origin + BASE + "sco-folders.html" });
  if (!(await first.waitFor("the folders page to be ready", `document.getElementById("status").dataset.state === "ready" && navigator.serviceWorker.controller === null`))) return;
  await first.send("DOM.setFileInputFiles", { files: [folder], objectId: await first.objectId(`document.getElementById("folder")`) });
  if (!(await first.waitFor("the folder to be kept", `document.getElementById("status").dataset.state === "done"`))) return;
  await first.evaluate(`document.getElementById("suite").click()`, true);
  if (!(await first.waitFor("the link to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`))) return;
  await first.send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
  if (!(await first.waitFor("the Continue button of step 1 and the JVM", `${instr}.document.getElementById("continue1").disabled === false && top.__scorm2004Jvm !== undefined`))) return;
  await first.evaluate(`top.__scorm2004Jvm.restored`);
  await pickAndLaunch(first, "folders page first", "learner-5");
})();

/** Fills in SCORTEInstructions.htm's steps, picks the folder's index.htm, clicks Begin Test and checks the SCO. */
async function pickAndLaunch(session: Tab, label: string, learner: string): Promise<void> {
  step(`${label}: the steps, the pick and Begin Test`);
  await session.evaluate(`(() => { const d = ${instr}.document; d.getElementById("pname").value = "Check product"; d.getElementById("pversion").value = "1.0"; d.getElementById("pvname").value = "Actyra"; d.getElementById("continue1").click(); })()`, true);
  await session.send("DOM.setFileInputFiles", { files: [launchFile], objectId: await session.objectId(`${instr}.document.getElementById("fileLoc")`) });
  if (!(await session.waitFor("the picked file on the disk", `${instr}.__scorm2004PortPicks.pending === 0 && ${instr}.__scorm2004PortPicks.placed.length === 1`))) return;  await session.evaluate(`${instr}.document.getElementById("addToList").click()`, true);
  await session.evaluate(`${instr}.document.getElementById("continue2").click()`, true);
  if (!(await session.waitFor("step 2 to pass", `${instr}.document.getElementById("status_ok_2").style.visibility === "visible"`, 3000))) return;
  await session.evaluate(`(() => { const d = ${instr}.document; d.getElementById("f_studentid").value = "${learner}"; d.getElementById("f_studentname").value = "Roe, Al"; d.getElementById("continue3").click(); })()`, true);
  if (!(await session.waitFor("step 3 to pass", `${instr}.document.getElementById("begin").disabled === false`, 3000))) return;
  const opened = (await session.evaluate(`(() => { ${instr}.document.getElementById("begin").click(); return !!${instr}.scoWin; })()`, true)) as boolean;
  if (!opened) problems.push(`${label}: SCOWrapper.htm was not open when the Begin Test click returned`);
  const sco = `${instr}.scoWin.frames.stagearea`;
  if (!(await session.waitFor("the stage frame to load the SCO from its folder and the SCO to commit", `${sco}.document.readyState === "complete" && ${sco}.document.getElementById("calls").textContent.includes("Commit")`))) {
    notes.push(`${label}: stage ${String(await session.evaluate(`(() => { try { return ${sco}.location.pathname + " " + JSON.stringify(${sco}.document.getElementById("calls")?.textContent ?? null); } catch (e) { return String(e); } })()`))}`);
    return;
  }
  const got = (await session.evaluate(`({ path: ${sco}.location.pathname, colour: ${sco}.getComputedStyle(${sco}.document.querySelector("h1")).color, calls: ${sco}.document.getElementById("calls").textContent.trim().split("\\n") })`)) as { path: string; colour: string; calls: string[] };
  if (got.path !== STAGE_PATH) problems.push(`${label}: the stage frame is at ${got.path}, not ${STAGE_PATH}`);
  if (got.colour !== "rgb(0, 128, 0)") problems.push(`${label}: the SCO's heading is ${got.colour}: its style.css did not load`);
  const want = [`Initialize("") = "true" error 0`, `GetValue("cmi.learner_id") = "${learner}" error 0`, `Commit("") = "true" error 0`];
  if (JSON.stringify(got.calls) !== JSON.stringify(want)) problems.push(`${label}: the SCO saw ${JSON.stringify(got.calls)}, not ${JSON.stringify(want)}`);
  notes.push(`${label}: the SCO at ${got.path} loaded its style sheet and script and saw ${got.calls.length} answers`);
}

await chrome.close();
server.close();
rmSync(fixtureRoot, { recursive: true, force: true });
for (const n of notes) console.log("sco-folder-e2e: " + n);
if (problems.length) {
  console.error("sco-folder-e2e: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("sco-folder-e2e: passed");
