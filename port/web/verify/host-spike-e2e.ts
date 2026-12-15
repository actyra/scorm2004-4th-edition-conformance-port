/**
 * The page host spike (docs/design/page-host.md, section 3.1): proves D3 to D5 in headless Chrome on the built
 * site (npm run build:web), served as GitHub Pages serves it (web/verify/harness.ts).
 *
 * For each of two browsers ADL's BrowserDetect.js tells apart (today's Chrome, which it takes for none it knows,
 * so Netscape is false; and a Netscape 8 user agent, so Netscape is true), it opens the site root, which
 * registers the worker and goes on to main.htm, then opens scoRTE/SCORTEMain.htm, and fails unless:
 *   D3  the worker controls the pages and put the host's tags first in each page's <head>: the bundle and the
 *       host script in a window's page, the host script alone in a frame's;
 *   D4  there is one JVM, on the top window, and the frames have none of their own: the log frame's
 *       LogManagerInterfaceApplet (the port's, since #68) and the instructions frame's
 *       SCORTEDriver were both made in it, and the elements Log.htm and SCORTEInstructions.htm look up
 *       (NNlogInterface, NNAPIImplementation) carry their applets' methods;
 *   D5  both applets started, the driver after "logInterface" was registered, and its start() reached the
 *       page: SCORTEInstructions.htm's loadComplete() enabled the Continue button its markup disables;
 *       beginTest()'s window.setTimeout("API_1484_11.setIsBrowserNetscape(Netscape)", 20) reached the port's
 *       SCORTEDriver with the page's own Netscape boolean;
 *   and the applets' fallback text ("This browser does not have a Java Plug-in") is not shown, as the plug-in
 *   did not show it;
 *   D8  the log frame shows the titles the port's log applet answers, and the log's own save writes it to the
 *       host's downloads folder and the browser begins one download, TestLog_<m>_<d>_<h><mm>.htm (Chrome's
 *       downloads are denied, so nothing reaches this machine's disk).
 *
 *   node --experimental-strip-types --no-warnings web/verify/host-spike-e2e.ts
 */
import { BASE, Chrome, serveSite, servedPaths } from "./harness.ts";

const NETSCAPE_8 = "Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.7.5) Gecko/20050519 Netscape/8.0.1";

const { origin, server } = await serveSite(servedPaths("host-spike-e2e"));
const chrome = await Chrome.launch("host-spike-e2e");
const problems: string[] = [];
const notes: string[] = [];

async function run(label: string, userAgent: string | null, wantNetscape: boolean): Promise<void> {
  const { targetId } = (await chrome.send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
  const { sessionId } = (await chrome.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
  const send = (m: string, p: Record<string, unknown> = {}): Promise<Record<string, unknown>> => chrome.send(m, p, sessionId);
  const dialogs: string[] = [];
  const warnings: string[] = [];
  chrome.on("Page.javascriptDialogOpening", (p, s) => {
    if (s !== sessionId) return;
    dialogs.push(`${p.type as string}: ${p.message as string}`);
    void send("Page.handleJavaScriptDialog", { accept: true });
  });
  chrome.on("Runtime.consoleAPICalled", (p, s) => {
    if (s !== sessionId || (p.type !== "warning" && p.type !== "error")) return;
    warnings.push(((p.args as { value?: unknown; description?: string }[]) ?? []).map((a) => String(a.value ?? a.description)).join(" "));
  });
  chrome.on("Runtime.exceptionThrown", (p, s) => {
    if (s !== sessionId) return;
    const d = p.exceptionDetails as { text: string; exception?: { description?: string }; url?: string; lineNumber?: number };
    warnings.push(`exception: ${d.exception?.description ?? d.text} (${d.url ?? ""}:${d.lineNumber ?? ""})`);
  });
  // Downloads are denied, so nothing reaches this machine's disk, but reported, so the check sees each begin.
  const downloadsBegun: string[] = [];
  chrome.on("Browser.downloadWillBegin", (p) => void downloadsBegun.push(p.suggestedFilename as string));
  await chrome.send("Browser.setDownloadBehavior", { behavior: "deny", eventsEnabled: true });
  await send("Page.enable");
  await send("Runtime.enable");
  if (userAgent !== null) await send("Emulation.setUserAgentOverride", { userAgent });
  const evaluate = async (expr: string): Promise<unknown> => {
    const r = (await send("Runtime.evaluate", { expression: expr, returnByValue: true })) as { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };
    if (r.exceptionDetails) throw new Error(`${expr}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  };
  const waitFor = async (what: string, expr: string, ms = 15000): Promise<boolean> => {
    for (let t = 0; t < ms; t += 250) {
      if ((await evaluate(`(() => { try { return !!(${expr}); } catch { return false; } })()`)) === true) return true;
      await new Promise((r) => setTimeout(r, 250));
    }
    problems.push(`${label}: timed out waiting for ${what}`);
    return false;
  };

  await send("Page.navigate", { url: origin + BASE });
  if (!(await waitFor("the root to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`))) return;
  const mainHead = (await evaluate(`[...document.head.children].slice(0, 2).map(e => e.tagName + " " + (e.getAttribute("src") ?? ""))`)) as string[];
  const wantTop = [`SCRIPT ${BASE}port/jvm.js`, `SCRIPT ${BASE}port/host.js`];
  if (JSON.stringify(mainHead) !== JSON.stringify(wantTop)) problems.push(`${label}: main.htm's <head> starts ${JSON.stringify(mainHead)}, not ${JSON.stringify(wantTop)}`);

  await send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
  const instr = `top.frames[1]`;
  const log = `top.frames[2]`;
  if (!(await waitFor("the instructions frame's Continue button to be enabled", `${instr}.location.pathname.endsWith("/SCORTEInstructions.htm") && ${instr}.document.readyState === "complete" && ${instr}.document.getElementById("continue1").disabled === false`))) {
    notes.push(`${label}: warnings ${JSON.stringify(warnings)}`);
    return;
  }
  await new Promise((r) => setTimeout(r, 500)); // beginTest's 20 ms timer

  const state = (await evaluate(`(() => {
    const jvm = top.__scorm2004Jvm;
    const head = (w) => [...w.document.head.children].slice(0, 2).map(e => e.tagName + " " + (e.getAttribute("src") ?? ""));
    const api = ${instr}.document.getElementById("NNAPIImplementation");
    const logEl = ${log}.document.getElementById("NNlogInterface");
    const shown = (w) => [...w.document.querySelectorAll("object strong")].filter(e => e.checkVisibility()).length;
    const driver = jvm && jvm.made.find(m => m.javaName === "org.adl.testsuite.rte.sco.SCORTEDriver");
    return {
      jvmOnTop: !!jvm,
      jvmInFrames: [0, 1, 2].filter(i => top.frames[i].__scorm2004Jvm !== undefined || top.frames[i].__scorm2004PortCreateJvm !== undefined).length,
      made: jvm ? jvm.made.map(m => m.javaName + (m.started ? " started" : " not started")) : [],
      topHead: head(top),
      frameHeads: [head(${instr}), head(${log})],
      apiMethods: api ? ["setIsBrowserNetscape", "startTest", "doWriteLogEntry"].map(n => typeof api[n]) : null,
      logMethods: logEl ? ["getPath", "getADLTitle", "getTestLogTitle"].map(n => typeof logEl[n]) : null,
      sameApplet: !!driver && api !== null && driver.applet.getAppletInfo() === api.getAppletInfo(),
      pageNetscape: ${instr}.Netscape,
      driverNetscape: driver ? driver.applet.mIsBrowserNetscape : null,
      fallbackShown: shown(${instr}) + shown(${log}),
    };
  })()`)) as Record<string, unknown>;

  const want = (what: string, got: unknown, exp: unknown): void => {
    if (JSON.stringify(got) !== JSON.stringify(exp)) problems.push(`${label}: ${what} is ${JSON.stringify(got)}, not ${JSON.stringify(exp)}`);
  };
  want("a JVM on the top window", state.jvmOnTop, true);
  want("the frames with a JVM or its factory", state.jvmInFrames, 0);
  want("the applets made", state.made, ["org.adl.logging.LogManagerInterfaceApplet started", "org.adl.testsuite.rte.sco.SCORTEDriver started"]);
  want("SCORTEMain.htm's <head> start", state.topHead, wantTop);
  // A frame's <head> starts with the host script and does not have the bundle next.
  for (const h of state.frameHeads as string[][]) {
    if (h[0] !== `SCRIPT ${BASE}port/host.js` || h[1] === `SCRIPT ${BASE}port/jvm.js`) problems.push(`${label}: a frame's <head> starts ${JSON.stringify(h)}`);
  }
  want("NNAPIImplementation's methods", state.apiMethods, ["function", "function", "function"]);
  want("NNlogInterface's methods", state.logMethods, ["function", "function", "function"]);
  want("NNAPIImplementation's applet is the JVM's SCORTEDriver", state.sameApplet, true);
  want("the page's Netscape", state.pageNetscape, wantNetscape);
  want("SCORTEDriver's mIsBrowserNetscape (from setIsBrowserNetscape)", state.driverNetscape, wantNetscape);
  want("the fallback texts shown", state.fallbackShown, 0);

  // The log frame is the port's LogManagerInterfaceApplet: Log.htm wrote the titles its getters answer, and
  // writeEnvInfo reported the host's machine; then the log's own save (Log.htm's button calls appObj.saveLog())
  // writes the log to the host's downloads folder, which hands it to the browser as a download.
  const logState = (await evaluate(`(() => {
    const text = ${log}.document.getElementById("logText").textContent;
    const titles = ["Advanced Distributed Learning (ADL)", "2004 4th Edition", "Test Suite Version 1.0", "Self Test Log"].map(t => text.includes(t));
    const before = top.__scorm2004Jvm.downloads.length;
    ${log}.appObj.saveLog();
    const saved = top.__scorm2004Jvm.downloads.slice(before);
    return { titles, saved: saved.map(d => d.path.replace(/_\\d+_\\d+_\\d+\\.htm$/, "_M_D_HM.htm") + (d.bytes > 0 ? " not empty" : " empty")) };
  })()`)) as Record<string, unknown>;
  want("the log's titles shown", logState.titles, [true, true, true, true]);
  want("the log saved and downloaded", logState.saved, ["C:\\Downloads\\TestLog_M_D_HM.htm not empty"]);
  for (let t = 0; t < 5000 && downloadsBegun.length === 0; t += 100) await new Promise((r) => setTimeout(r, 100));
  if (downloadsBegun.length !== 1 || !/^TestLog_\d+_\d+_\d+\.htm$/.test(downloadsBegun[0])) {
    problems.push(`${label}: the browser's downloads begun are ${JSON.stringify(downloadsBegun)}, not one TestLog_<m>_<d>_<hm>.htm`);
  }
  notes.push(`${label}: dialogs ${JSON.stringify(dialogs)}; warnings ${JSON.stringify(warnings)}; downloads ${JSON.stringify(downloadsBegun)}`);
  await chrome.send("Target.closeTarget", { targetId });
}

try {
  await run("Chrome", null, false);
  await run("Netscape 8", NETSCAPE_8, true);
} finally {
  await chrome.close();
  server.close();
}
for (const n of notes) console.log(`host-spike-e2e: ${n}`);
if (problems.length) {
  console.error("host-spike-e2e: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("host-spike-e2e: passed");
