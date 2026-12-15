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
 *  6. (D11, H3, run in the first session before 5) The end of the test: Complete Test, and the log's link to
 *     the detailed log, a file:/// URL, clicked with real mouse events, opens the log's disk URL as the log
 *     view's HTML; the log's HTML keeps the link; a file:/// link to a missing file opens a 404, and an
 *     ordinary link is left to the browser (endOfTest).
 *  7. (D11, H13, after 6) The log's icons, file:/// images of the suite's folder: each looks on the screen as the
 *     site's copy of it does, and the log's HTML keeps the file:/// address; a file:/// image from anywhere else
 *     is left broken (logIcons).
 *
 * The pages' time zone is Nepal's (ZONE), and the log's name must hold the time there.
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
/** Every window a tab of this check opened, in order: its CDP session, and the label of the tab. */
const openedWindows: { sessionId: string; label: string }[] = [];
chrome.on("Target.attachedToTarget", (p, s) => {
  if (s !== undefined) return;
  const child = p.sessionId as string;
  const info = p.targetInfo as { targetId: string; openerId?: string; type: string; url: string };
  const owner = info.openerId === undefined ? undefined : tabsByTarget.get(info.openerId);
  if (owner !== undefined) {
    owner.sessions.add(child);
    tabsByTarget.set(info.targetId, owner);
    openedWindows.push({ sessionId: child, label: owner.label });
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

/** The time zone this check's pages are in: Nepal's, which is neither a whole nor a half hour from UTC. */
const ZONE = "Asia/Kathmandu";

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
  // The run's time zone is its own, not the machine's (the test run's is UTC): a log's name is the local time.
  await send("Emulation.setTimezoneOverride", { timezoneId: ZONE });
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
  if (!(await tab.waitFor("the root to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`))) return null;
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

/** Log.htm's window: the frame of the tab whose document has the log's #logText. */
const LOG_WIN = `(() => { const find = (w) => { try { if (w.document.getElementById("logText")) return w; } catch (e) {} for (let i = 0; i < w.frames.length; i++) { const r = find(w.frames[i]); if (r) return r; } return null; }; return find(top); })()`;

/** Evaluates an expression in a window this check's tab opened. */
async function inWindow(sessionId: string, expr: string): Promise<unknown> {
  const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`no answer in 10 s in an opened window to ${expr.slice(0, 80)}`)), 10000).unref());
  const r = (await Promise.race([chrome.send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }, sessionId), limit])) as { result: { value?: unknown }; exceptionDetails?: { text: string } };
  if (r.exceptionDetails) throw new Error(`${expr}: ${r.exceptionDetails.text}`);
  return r.result.value;
}

/**
 * Clicks the element an expression finds in Log.htm's window as a person does: a real mouse press and release at
 * its middle, in the tab's coordinates (a user gesture, which the popup blocker asks of a new window). Then
 * waits for a window to open, and answers its session, or null when none opens.
 */
async function clickInLog(tab: Tab, elementExpr: string, what: string): Promise<string | null> {
  const at = (await tab.evaluate(`(() => { const lw = ${LOG_WIN}; const el = (${elementExpr})(lw); el.scrollIntoView({ block: "center" }); const r = el.getBoundingClientRect(); let x = r.left + r.width / 2, y = r.top + r.height / 2; for (let w = lw; w !== w.top; w = w.parent) { const f = w.frameElement.getBoundingClientRect(); x += f.left + w.frameElement.clientLeft; y += f.top + w.frameElement.clientTop; } return { x, y }; })()`)) as { x: number; y: number };
  const before = openedWindows.length;
  for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
  for (let t = 0; t < 10000; t += 250) {
    if (openedWindows.length > before) return openedWindows[before].sessionId;
    await sleep(250);
  }
  notes.push(`no window opened for ${what}`);
  return null;
}

/** Waits for a window's page to finish loading, and answers its URL, content type, text, and image states. */
async function windowPage(sessionId: string): Promise<{ href: string; type: string; text: string; status: number; imgs: string[] } | null> {
  let last = "";
  for (const end = Date.now() + 15000; Date.now() < end; ) {
    try {
      const ready = (await inWindow(sessionId, `location.href !== "about:blank" && document.readyState === "complete"`)) as boolean;
      if (ready) {
        return (await inWindow(
          sessionId,
          `Promise.all([...document.images].map((im) => im.complete ? im : new Promise((r) => { im.onload = im.onerror = () => r(im); }))).then((ims) => ({ href: location.href, type: document.contentType, text: document.body ? document.body.innerText : "", status: performance.getEntriesByType("navigation")[0]?.responseStatus ?? 0, imgs: ims.map((im) => im.getAttribute("src") + " " + im.naturalWidth) }))`,
        )) as { href: string; type: string; text: string; status: number; imgs: string[] };
      }
    } catch (e) {
      // the window is between documents
      last = String(e);
    }
    await sleep(250);
  }
  step(`a window's page did not load: ${last}`);
  return null;
}

/** The disk URL the page host opens for a file: link's href: the drive path read as written, "/" as "\". */
function diskUrlOf(href: string): string {
  const names = href.slice("file:///".length).split("/");
  return origin + BASE + ["disk", names[0].slice(0, 1).toUpperCase(), ...names.slice(1).filter((n) => n !== "").map(encodeURIComponent)].join("/");
}

/**
 * 6 (D11, H13): the end of the test. Complete Test runs ADL's endTest, the port's driver writes the logs, and
 * Log.htm shows HTMLMessageFormatter's link to the detailed log, a file:/// URL. Clicked as a person clicks, it
 * opens a window at the log's disk URL, served by the log view: HTML, not the browser's XSLT banner, with this
 * run's product name and its icons. The log's HTML, which saveLog writes, still holds the file:/// link. A
 * file:/// link to a file not on the disk opens its disk URL, a 404; an ordinary link opens as it is.
 */
async function endOfTest(tab: Tab, label: string): Promise<void> {
  step(`${label}: Complete Test`);
  await tab.evaluate(`${instr}.document.getElementById("end").click()`, true);
  if (!(await tab.waitFor("the log's link to the detailed log", `${LOG_WIN}.document.querySelector('#logText a[href^="file:///"]') !== null`))) return;
  await sleep(1000);
  const links = (await tab.evaluate(`[...${LOG_WIN}.document.querySelectorAll('#logText a[href^="file:///"]')].map((a) => ({ href: a.getAttribute("href"), target: a.getAttribute("target"), text: a.textContent }))`)) as { href: string; target: string; text: string }[];
  notes.push(`${label}: the log's file: links: ${JSON.stringify(links)}`);
  const detailed = links.find((l) => /_DetailedLog\.xml$/.test(l.href));
  if (detailed === undefined) {
    problems.push(`${label}: no link to a detailed log in the log`);
    return;
  }
  if (!detailed.href.startsWith("file:///C:/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/Logs/SCO/")) problems.push(`${label}: the detailed log's link is ${detailed.href}`);
  const stamp = /\/(\d{4}-\d\d-\d\d_\d\d\.\d\d)\.[^/]*\/[^/]*$/.exec(detailed.href)?.[1] ?? "";
  // Since the test began, less than an hour ago: the log's minute is one of the last sixty there.
  const local = (at: number): string => new Date(at + (5 * 60 + 45) * 60000).toISOString().slice(0, 16).replace("T", "_").replace(":", ".").replace("_00.", "_24.");
  if (!Array.from({ length: 60 }, (_, i) => local(Date.now() - i * 60000)).includes(stamp)) problems.push(`${label}: the detailed log's time is "${stamp}", and in ${ZONE} it is ${local(Date.now())}`);
  if (detailed.target !== "_blank") problems.push(`${label}: the detailed log's link has target ${detailed.target}`);

  step(`${label}: clicking the log's link to the detailed log`);
  const win = await clickInLog(tab, `(lw) => [...lw.document.querySelectorAll('#logText a[href^="file:///"]')].find((a) => /_DetailedLog\\.xml$/.test(a.getAttribute("href")))`, "the detailed log's link");
  if (win === null) {
    problems.push(`${label}: clicking the log's link to the detailed log opened no window`);
  } else {
    const page = await windowPage(win);
    const want = diskUrlOf(detailed.href);
    if (page === null) problems.push(`${label}: the detailed log's window did not load`);
    else {
      if (page.href !== want) problems.push(`${label}: the link opened ${page.href}, not ${want}`);
      if (page.type !== "text/html") problems.push(`${label}: the detailed log opened as ${page.type}, not text/html`);
      if (/cannot be formatted|does not support/.test(page.text)) problems.push(`${label}: the detailed log shows the browser's XSLT banner`);
      if (!page.text.includes("Check product")) problems.push(`${label}: the detailed log does not name this run's product`);
      const broken = page.imgs.filter((s) => / 0$/.test(s));
      if (page.imgs.length === 0 || broken.length > 0) problems.push(`${label}: the detailed log's icons: ${page.imgs.length} shown, not loaded: ${broken.join(", ")}`);
      notes.push(`${label}: the log's link opened ${page.href} as ${page.type}, ${page.imgs.length} icons loaded`);
    }
  }
  const kept = (await tab.evaluate(`${LOG_WIN}.document.getElementById("logText").innerHTML.includes(${JSON.stringify(`href="${detailed.href}"`)})`)) as boolean;
  if (!kept) problems.push(`${label}: the log's HTML (what saveLog writes) no longer holds the file:/// link`);

  // The routes that must not change, each with a link put in Log.htm's page outside the log and taken away
  // after. A file: link to a file not on the disk opens its disk URL, which answers 404.
  const putLink = (href: string): Promise<unknown> =>
    tab.evaluate(`(() => { const d = ${LOG_WIN}.document; const a = d.createElement("a"); a.id = "__checkLink"; a.href = ${JSON.stringify(href)}; a.target = "_blank"; a.textContent = "check link"; d.body.appendChild(a); })()`);
  const takeLink = (): Promise<unknown> => tab.evaluate(`${LOG_WIN}.document.getElementById("__checkLink").remove()`);
  {
    const what = "a file: link to a file not on the disk";
    const want = diskUrlOf("file:///C:/ADL/not there #1 100%.xml");
    step(`${label}: clicking ${what}`);
    await putLink("file:///C:/ADL/not there #1 100%.xml");
    const w = await clickInLog(tab, `(lw) => lw.document.getElementById("__checkLink")`, what);
    await takeLink();
    const page = w === null ? null : await windowPage(w);
    if (page === null) problems.push(`${label}: ${what} opened no page`);
    else if (page.href !== want || page.status !== 404) problems.push(`${label}: ${what} opened ${page.href} (${page.status}), not ${want} (404)`);
    else notes.push(`${label}: ${what} opened ${page.href} (${page.status})`);
  }
  // An ordinary link is left to the browser: the click reaches the window with its default action not cancelled.
  // (The window it would open is a noopener one, which this check cannot read, so the window's own listener
  // records the click and cancels it there.)
  {
    const what = "an ordinary link";
    step(`${label}: clicking ${what}`);
    await putLink(BASE + "TestSuite/css/LogFrame.css");
    await tab.evaluate(`(() => { const lw = ${LOG_WIN}; lw.__checkClicks = []; lw.__checkListener = (e) => { lw.__checkClicks.push(e.defaultPrevented); e.preventDefault(); }; lw.addEventListener("click", lw.__checkListener); })()`);
    const w = await clickInLog(tab, `(lw) => lw.document.getElementById("__checkLink")`, what);
    const clicks = (await tab.evaluate(`(() => { const lw = ${LOG_WIN}; lw.removeEventListener("click", lw.__checkListener); return lw.__checkClicks; })()`)) as boolean[];
    await takeLink();
    if (JSON.stringify(clicks) !== "[false]") problems.push(`${label}: ${what}: the click reached the window as ${JSON.stringify(clicks)} (cancelled?), not [false]`);
    else if (w !== null) problems.push(`${label}: ${what}: a window opened, though the click's default action was cancelled`);
    else notes.push(`${label}: ${what} was left to the browser (its click not cancelled, no window opened by the host)`);
  }
}

/**
 * 7 (D11, H13): the log's icons. HTMLMessageFormatter writes them as file:/// images, which an http page may not
 * load; the host's style rule shows the site's copy. Each icon the log holds is drawn over the log's corner as the
 * log writes it, and then as a plain image of the site's copy: the two must be the same picture. An image from
 * outside TestSuite/images must not be: it stays the browser's broken image. And the log's HTML, which saveLog
 * writes, still has the file:/// addresses.
 */
async function logIcons(tab: Tab, label: string): Promise<void> {
  step(`${label}: the log's icons`);
  // Chrome draws no picture of a tab behind another: the windows the links opened are in front of this one.
  await tab.send("Page.bringToFront");
  const srcs = (await tab.evaluate(`[...new Set([...${LOG_WIN}.document.querySelectorAll("#logText img")].map((i) => i.getAttribute("src")))]`)) as string[];
  const home = "file:///C:/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/images/";
  if (srcs.length === 0 || srcs.some((s) => !s.startsWith(home))) {
    problems.push(`${label}: the log's icons are ${JSON.stringify(srcs)}, not all under ${home}`);
    return;
  }
  /** The picture of an image alone, 40 by 40, at the top left of Log.htm's frame. */
  const picture = async (src: string): Promise<string> => {
    const at = (await tab.evaluate(
      `(async () => { const lw = ${LOG_WIN}; const d = lw.document; const b = d.createElement("div"); b.id = "__checkIcon"; b.style.cssText = "position:fixed;left:0;top:0;width:40px;height:40px;background:white;z-index:9999"; const i = d.createElement("img"); const loaded = new Promise((r) => { i.onload = i.onerror = r; }); i.setAttribute("src", ${JSON.stringify(src)}); b.appendChild(i); d.body.appendChild(b); await loaded; await new Promise((r) => setTimeout(r, 500)); let x = 0, y = 0; for (let w = lw; w !== w.top; w = w.parent) { const f = w.frameElement.getBoundingClientRect(); x += f.left + w.frameElement.clientLeft; y += f.top + w.frameElement.clientTop; } return { x, y }; })()`,
    )) as { x: number; y: number };
    const shot = (await tab.send("Page.captureScreenshot", { format: "png", clip: { x: at.x, y: at.y, width: 40, height: 40, scale: 1 } })) as { data: string };
    await tab.evaluate(`${LOG_WIN}.document.getElementById("__checkIcon").remove()`);
    return shot.data;
  };
  const elsewhere = await picture("file:///C:/ADL/elsewhere.gif");
  for (const src of srcs) {
    const shown = await picture(src);
    const real = await picture(BASE + src.slice(src.indexOf("TestSuite/images/")));
    if (shown !== real) problems.push(`${label}: the log's icon ${src} does not look like the site's copy of it`);
    if (real === elsewhere) problems.push(`${label}: the site's copy of ${src} looks like a broken image`);
  }
  // An image outside the suite's folder of images keeps the browser's broken image: the same picture as one at
  // an address the site does not have.
  if (elsewhere !== (await picture(BASE + "TestSuite/images/no such icon.gif"))) problems.push(`${label}: a file:/// image from elsewhere is not left broken`);
  const kept = (await tab.evaluate(`${LOG_WIN}.document.getElementById("logText").innerHTML`)) as string;
  for (const src of srcs) if (!kept.includes(`src="${src}"`)) problems.push(`${label}: the log's HTML (what saveLog writes) no longer holds ${src}`);
  notes.push(`${label}: the log's icons: ${srcs.map((s) => s.slice(home.length)).join(", ")}`);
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

    await endOfTest(tab, label);
    await logIcons(tab, label);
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
