/**
 * D9's check (docs/design/page-host.md): the SCO the tester picks runs, served from the page host's disk. Not
 * section 4's item 4 (that compares with a recording of the original); this one compares with what D9 says.
 *
 * On the built site (npm run build:web) in headless Chrome, with its popup blocker on:
 *
 *  1. SCORTEMain.htm's instructions: the product fields, Continue; the test SCO (web/verify/fixtures/
 *     one-file-sco.htm, copied to a file named "test sco #1 100%.htm" so the disk URL needs escapes) picked in
 *     the page's own <input type="file">, as a person picks it (DOM.setFileInputFiles); the host puts it on the
 *     disk at C:\fakepath\<name> (window.__scorm2004PortPicks); Add; step 2's and step 3's Continue; Begin Test,
 *     clicked as a person clicks (a user gesture).
 *  2. The port's SCORTEDriver opens SCOWrapper.htm through the page's launchSCO, synchronously: the window is
 *     open when the click returns, inside the click's activation, so the popup blocker lets it through.
 *     SCOWrapper's own launchSCO sends the stage frame to "file://C:/fakepath\...", which an http page may
 *     not load; the host sends it to the file's disk URL instead (H3), and the worker serves the file from
 *     the JVM's disk.
 *  3. The SCO's own calls are answered by ADL's API_13.js and the port's driver: Initialize("") is "true" with
 *     error 0, learner_id is what step 3 gave, completion_status "unknown"; SetValue and Commit are "true".
 *  4. The routes that must not redirect: a SCOWrapper opened with scoToTest naming a file not on the disk, and
 *     one with scoToTest empty (ADL alerts "There is no SCO selected to test"): both stage frames stay blank.
 *     And a disk URL for a file not on the disk is a 404.
 *  5. In a new session, Begin Test clicked without a user gesture: the popup blocker stops SCOWrapper.htm, so
 *     the check above is not passing only because popups were allowed.
 *
 *   node --experimental-strip-types --no-warnings web/verify/sco-launch-e2e.ts
 */
import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BASE, Chrome, serveSite, servedPaths } from "./harness.ts";

const SCO_NAME = "test sco #1 100%.htm";
const fixtureDir = mkdtempSync(join(tmpdir(), "scorm2004-sco-"));
const scoFile = join(fixtureDir, SCO_NAME);
copyFileSync(fileURLToPath(new URL("fixtures/one-file-sco.htm", import.meta.url)), scoFile);

const { origin, server } = await serveSite(servedPaths("sco-launch-e2e"));
const chrome = await Chrome.launch("sco-launch-e2e");
const problems: string[] = [];
const notes: string[] = [];
/** A progress line on stderr, so a run that stalls shows where. */
const step = (s: string): void => void process.stderr.write(`sco-launch-e2e: ${s}\n`);

interface Tab {
  evaluate(expr: string, gesture?: boolean): Promise<unknown>;
  objectId(expr: string): Promise<string>;
  waitFor(what: string, expr: string, ms?: number): Promise<boolean>;
  send(m: string, p?: Record<string, unknown>): Promise<Record<string, unknown>>;
  dialogs: string[];
  close(): Promise<void>;
}

/**
 * The windows a tab opens (SCOWrapper.htm) are targets of their own: a page's auto-attach covers its frames, not
 * its popups, and a popup's dialog left open blocks its opener too (they share a renderer). So every new page is
 * attached at the browser level and held until its Page domain is on; one whose opener is a tab of this check (or
 * a window such a tab opened) joins that tab, and its dialogs are answered and recorded with the tab's.
 */
interface TabState {
  label: string;
  sessions: Set<string>;
  dialogs: string[];
}
const tabsByTarget = new Map<string, TabState>();
chrome.on("Target.attachedToTarget", (p, s) => {
  if (s !== undefined) return;
  const child = p.sessionId as string;
  const info = p.targetInfo as { targetId: string; openerId?: string; type: string; url: string };
  const owner = info.openerId === undefined ? undefined : tabsByTarget.get(info.openerId);
  if (owner !== undefined) {
    owner.sessions.add(child);
    tabsByTarget.set(info.targetId, owner);
    step(`${owner.label}: a window opened (${info.url})`);
  }
  void (owner === undefined ? Promise.resolve({}) : chrome.send("Page.enable", {}, child))
    .then(() => chrome.send("Runtime.runIfWaitingForDebugger", {}, child))
    .catch(() => undefined);
});
chrome.on("Page.javascriptDialogOpening", (p, s) => {
  if (s === undefined) return;
  for (const owner of new Set(tabsByTarget.values())) {
    if (!owner.sessions.has(s)) continue;
    owner.dialogs.push(`${p.type as string}: ${p.message as string}`);
    step(`${owner.label}: answering ${p.type as string} "${p.message as string}"`);
    void chrome.send("Page.handleJavaScriptDialog", { accept: true }, s).catch(() => undefined);
  }
});
await chrome.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });

async function openTab(label: string): Promise<Tab> {
  const { targetId } = (await chrome.send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
  const { sessionId } = (await chrome.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
  const send = (m: string, p: Record<string, unknown> = {}): Promise<Record<string, unknown>> => chrome.send(m, p, sessionId);
  const state: TabState = { label, sessions: new Set([sessionId]), dialogs: [] };
  tabsByTarget.set(targetId, state);
  const dialogs = state.dialogs;
  chrome.on("Runtime.exceptionThrown", (p, s) => {
    if (s !== sessionId) return;
    const d = p.exceptionDetails as { text: string; exception?: { description?: string } };
    notes.push(`${label}: page exception ${d.exception?.description ?? d.text}`);
  });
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
    dialogs,
    async objectId(expr) {
      const r = (await send("Runtime.evaluate", { expression: expr })) as { result: { objectId?: string } };
      if (r.result.objectId === undefined) throw new Error(`${expr}: not an object`);
      return r.result.objectId;
    },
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
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** Opens SCORTEMain.htm in a new tab and takes the instructions to the point Begin Test is enabled. */
async function readyToBegin(label: string): Promise<Tab | null> {
  const tab = await openTab(label);
  step(`${label}: opening the site`);
  await tab.send("Page.navigate", { url: origin + BASE });
  if (!(await tab.waitFor("the root to reach main.htm under the worker", `location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null`))) return null;
  step(`${label}: opening SCORTEMain.htm`);
  await tab.send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
  if (!(await tab.waitFor("the Continue button of step 1", `${instr}.document.getElementById("continue1").disabled === false`))) return null;
  await sleep(500);
  await tab.evaluate(`(() => { const d = ${instr}.document; d.getElementById("pname").value = "Check product"; d.getElementById("pversion").value = "1.0"; d.getElementById("pvname").value = "Actyra"; d.getElementById("continue1").click(); })()`, true);
  step(`${label}: picking the SCO`);
  await tab.send("DOM.setFileInputFiles", { files: [scoFile], objectId: await tab.objectId(`${instr}.document.getElementById("fileLoc")`) });
  if (!(await tab.waitFor("the picked file on the disk", `${instr}.__scorm2004PortPicks.pending === 0 && ${instr}.__scorm2004PortPicks.placed.length === 1`))) return null;
  await tab.evaluate(`${instr}.document.getElementById("addToList").click()`, true);
  const list = (await tab.evaluate(`${instr}.document.getElementById("ListOfSCOs").value`)) as string;
  if (list !== `C:\\fakepath\\${SCO_NAME}\n`) problems.push(`${label}: the list of SCOs is ${JSON.stringify(list)}`);
  step(`${label}: steps 2 and 3`);
  await tab.evaluate(`${instr}.document.getElementById("continue2").click()`, true);
  if (!(await tab.waitFor("step 2 to pass", `${instr}.document.getElementById("status_ok_2").style.visibility === "visible"`, 3000))) return null;
  await tab.evaluate(`(() => { const d = ${instr}.document; d.getElementById("f_studentid").value = "learner-7"; d.getElementById("f_studentname").value = "Doe, Jo"; d.getElementById("continue3").click(); })()`, true);
  if (!(await tab.waitFor("step 3 to pass", `${instr}.document.getElementById("status_ok_3").style.visibility === "visible" && ${instr}.document.getElementById("begin").disabled === false`, 3000))) return null;
  return tab;
}

// 1 to 4: a person's run.
{
  const label = "launch";
  const tab = await readyToBegin(label);
  if (tab !== null) {
    step(`${label}: Begin Test`);
    // The window must be open when the click returns: opened synchronously in the click, it cannot fall outside
    // the click's activation however slow the machine.
    const openedInClick = (await tab.evaluate(`(() => { ${instr}.document.getElementById("begin").click(); return !!${instr}.scoWin; })()`, true)) as boolean;
    if (!openedInClick) problems.push(`${label}: SCOWrapper.htm was not open when the Begin Test click returned`);
    const sco = `${instr}.scoWin.frames.stagearea`;
    if (await tab.waitFor("SCOWrapper.htm to open and its stage frame to load the SCO", `${instr}.scoWin && ${sco}.location.pathname.startsWith(${JSON.stringify(BASE + "disk/")}) && ${sco}.document.readyState === "complete" && ${sco}.document.getElementById("calls").textContent.includes("Commit")`)) {
      const got = (await tab.evaluate(`({ path: ${sco}.location.pathname, calls: ${sco}.document.getElementById("calls").textContent.trim().split("\\n"), scoToTest: ${instr}.scoToTest })`)) as { path: string; calls: string[]; scoToTest: string };
      const wantPath = BASE + "disk/C/fakepath/" + encodeURIComponent(SCO_NAME);
      if (got.path !== wantPath) problems.push(`${label}: the stage frame is at ${got.path}, not ${wantPath}`);
      if (got.scoToTest !== `C:\\fakepath\\${SCO_NAME}`) problems.push(`${label}: scoToTest is ${JSON.stringify(got.scoToTest)}`);
      const want = [
        `Initialize("") = "true" error 0`,
        `GetValue("cmi.learner_id") = "learner-7" error 0`,
        `GetValue("cmi.completion_status") = "unknown" error 0`,
        `SetValue("cmi.location", "page 1") = "true" error 0`,
        `Commit("") = "true" error 0`,
      ];
      if (JSON.stringify(got.calls) !== JSON.stringify(want)) problems.push(`${label}: the SCO saw ${JSON.stringify(got.calls)}, not ${JSON.stringify(want)}`);
      notes.push(`${label}: the SCO at ${got.path} saw ${got.calls.length} answers`);
    } else {
      notes.push(`${label}: scoWin ${String(await tab.evaluate(`String(${instr}.scoWin)`))}, stage ${String(await tab.evaluate(`(() => { try { return ${sco}.location.href; } catch (e) { return String(e); } })()`))}, dialogs ${JSON.stringify(tab.dialogs)}`);
    }

    // 4: the routes that must not redirect, each in a SCOWrapper.htm the instructions window opens.
    for (const [what, value] of [["a file not on the disk", "C:\\\\fakepath\\\\missing.htm"], ["no SCO", ""]] as const) {
      step(`${label}: SCOWrapper.htm with ${what}`);
      const before = tab.dialogs.length;
      await tab.evaluate(`(() => { const w = ${instr}; w.scoToTest = "${value}"; w.__checkWin = w.open("SCOWrapper.htm"); })()`, true);
      if (await tab.waitFor(`SCOWrapper.htm for ${what}`, `${instr}.__checkWin.document.readyState === "complete" && ${instr}.__checkWin.frames.stagearea !== undefined`)) {
        await sleep(1500);
        const href = (await tab.evaluate(`${instr}.__checkWin.frames.stagearea.location.href`)) as string;
        if (href !== "about:blank") problems.push(`${label}: with ${what}, the stage frame went to ${href}`);
        const said = tab.dialogs.slice(before);
        const wantSaid = value === "" ? ["alert: There is no SCO selected to test"] : [];
        if (JSON.stringify(said) !== JSON.stringify(wantSaid)) problems.push(`${label}: with ${what}, the dialogs were ${JSON.stringify(said)}, not ${JSON.stringify(wantSaid)}`);
      }
      await tab.evaluate(`${instr}.__checkWin.close()`);
    }
    const missing = (await tab.evaluate(`fetch(${JSON.stringify(BASE + "disk/C/fakepath/missing.htm")}).then(r => r.status)`)) as number;
    if (missing !== 404) problems.push(`${label}: a disk URL for a file not on the disk answered ${missing}, not 404`);
    await tab.close();
  }
}

// 5: without a user gesture, the popup blocker stops SCOWrapper.htm.
{
  const label = "no gesture";
  const tab = await readyToBegin(label);
  if (tab !== null) {
    // Step 3's Continue was clicked with a gesture, and a gesture's activation lasts about 5 s in Chrome: wait it out,
    // so this click is the only thing that could let a window open.
    await sleep(6500);
    step(`${label}: Begin Test without a gesture`);
    await tab.evaluate(`${instr}.document.getElementById("begin").click()`, false);
    await sleep(2000);
    const opened = (await tab.evaluate(`${instr}.scoWin !== null && ${instr}.scoWin !== undefined`)) as boolean;
    if (opened) problems.push(`${label}: SCOWrapper.htm opened without a user gesture: the popup blocker is off, so the launch route proves nothing`);
    else notes.push(`${label}: the popup blocker stopped SCOWrapper.htm, as it should`);
    await tab.close();
  }
}

await chrome.close();
server.close();
rmSync(fixtureDir, { recursive: true, force: true });
for (const n of notes) console.log("sco-launch-e2e: " + n);
if (problems.length) {
  console.error("sco-launch-e2e: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("sco-launch-e2e: passed");
