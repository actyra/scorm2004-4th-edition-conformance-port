/**
 * The log view's check (docs/design/page-host.md, "The log view"), on the built site (npm run build:web) in
 * headless Chrome, which has no XSLT of its own:
 *
 *  1. In SCORTEMain.htm's session, a log folder is put on the JVM's disk as a SCO test leaves it: a summary log
 *     and the detailed log it links to, both as the original wrote them in a recorded run (oracle/golden/
 *     log-view.json), encoded as the writers encode them (OutputStreamWriter "UTF-16"), and util/ holding
 *     copies of the suite's seeded TestSuite\xsl and TestSuite\images (what LogFileGenerator.copyRequiredFiles
 *     copies), read from the JVM's own disk. (The route from the test's own log page, a file: link, is #86.)
 *  2. Each log's disk URL, opened in a tab, is an HTML page whose DOM is the DOM Chrome makes of MSXML 3.0's
 *     output for that log (what IE showed), compared element by element with white space collapsed; the
 *     detailed log's icons load from util/.
 *  3. The summary log's link to the detailed log opens it (the link's href starts with a newline, which MSXML
 *     and the port keep and XSLTC would have %-escaped).
 *  4. A log still being written (no end tag) is served as the XML file it is, as IE showed an error for it.
 *  5. With no ADL page open, the kept disk (IndexedDB) still answers both the log and its stylesheet.
 *
 *   node --experimental-strip-types --no-warnings web/verify/log-view-e2e.ts
 */
import { readFileSync } from "node:fs";
import { javaGetBytes } from "../../src/java/charset.ts";
import { BASE, Chrome, serveSite, servedPaths } from "./harness.ts";

interface GoldenCase {
  from: string;
  xml: string;
  msxml: { html?: string; error?: string };
}
const golden = JSON.parse(readFileSync(new URL("../../oracle/golden/log-view.json", import.meta.url), "utf8")) as { cases: GoldenCase[] };
const RUN = "scorte-driver.json | one SCO: started, the API through the driver, endTest with step4";
const SUMMARY_NAME = "2009-02-13_18.31.30123-sco01_SummaryLog.xml";
const DETAILED_NAME = "2009-02-13_18.31.30123-sco01_DetailedLog.xml";
const pick = (name: string): GoldenCase & { html: string } => {
  const c = golden.cases.find((g) => g.from === `${RUN} | ${name}`);
  if (c === undefined || c.msxml.html === undefined) throw new Error(`log-view-e2e: no rendered golden case for ${name}`);
  return { ...c, html: c.msxml.html };
};
const summary = pick(SUMMARY_NAME);
const detailed = pick(DETAILED_NAME);
/** A log as the suite's writers encode it, as a plain array for the page. */
const writerBytes = (xml: string): number[] => javaGetBytes(xml, "UTF-16").map((b) => b & 0xff);

const HOME = "C:\\ADL\\SCORM_2004_4th_Ed_TS_V1.0_ST";
const FOLDER = HOME + "\\TestSuite\\Logs\\SCO\\2009-02-13_18.31.30123-sco01";
const SITE_FOLDER = BASE + "disk/C/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/Logs/SCO/2009-02-13_18.31.30123-sco01/";
const UTIL = ["xsl/LogMessageTranslaterDetailed.xsl", "xsl/LogMessageTranslaterSummary.xsl", "images/adl_tm_small.jpg", "images/smallcheck.gif", "images/smallinfo.gif", "images/smallstop.gif", "images/smallwarning.gif", "images/smallxuser.gif"];

const { origin, server } = await serveSite(servedPaths("log-view-e2e"));
const chrome = await Chrome.launch("log-view-e2e");
const problems: string[] = [];
const notes: string[] = [];
const step = (s: string): void => void process.stderr.write(`log-view-e2e: ${s}\n`);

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
  const evaluate = async (expr: string): Promise<unknown> => {
    const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`${label}: no answer in 20 s to ${expr.slice(0, 120)}`)), 20000).unref());
    const r = (await Promise.race([send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }), limit])) as { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };
    if (r.exceptionDetails) throw new Error(`${expr.slice(0, 200)}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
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

/**
 * A page-side function: a document's body as nested [name, sorted attributes, children], text with runs of
 * white space as one space, white-space-only text dropped. Applied to the served page and to the oracle's HTML
 * parsed by the same browser.
 */
const SHAPE = `(function shape(n) {
  if (n.nodeType === 3) { const t = n.data.replace(/\\s+/g, " "); return t.trim() === "" ? null : t; }
  if (n.nodeType !== 1) return null;
  const attrs = [...n.attributes].map((a) => a.name + "=" + a.value.replace(/\\s+/g, " ")).sort();
  return [n.nodeName, attrs, [...n.childNodes].map(shape).filter((c) => c !== null)];
})`;

/** Checks one opened log page against MSXML's output: HTML, no XSLT banner, the same DOM, icons loaded. */
async function checkLog(tab: Tab, label: string, expectedHtml: string, icons: boolean): Promise<void> {
  const type = (await tab.evaluate(`document.contentType`)) as string;
  if (type !== "text/html") problems.push(`${label}: the log is ${type}, not text/html`);
  const text = (await tab.evaluate(`document.body ? document.body.innerText : ""`)) as string;
  if (/cannot be formatted|does not support/.test(text)) problems.push(`${label}: the page shows the browser's XSLT banner`);
  const served = JSON.stringify(await tab.evaluate(`${SHAPE}(document.body)`));
  const expected = JSON.stringify(await tab.evaluate(`${SHAPE}(new DOMParser().parseFromString(${JSON.stringify(expectedHtml)}, "text/html").body)`));
  if (served !== expected) {
    let i = 0;
    while (served[i] === expected[i]) i++;
    problems.push(`${label}: the page's DOM differs from the oracle's at ${i}: page ${served.slice(Math.max(0, i - 80), i + 80)} | oracle ${expected.slice(Math.max(0, i - 80), i + 80)}`);
  }
  const imgs = (await tab.evaluate(`Promise.all([...document.images].map((im) => im.complete ? im : new Promise((r) => { im.onload = im.onerror = () => r(im); }))).then((ims) => ims.map((im) => im.getAttribute("src") + " " + im.naturalWidth))`)) as string[];
  if (icons && imgs.length === 0) problems.push(`${label}: the log has no icons`);
  const broken = imgs.filter((s) => / 0$/.test(s));
  if (broken.length > 0) problems.push(`${label}: icons that did not load: ${broken.join(", ")}`);
  notes.push(`${label}: rendered as MSXML's output parsed by Chrome (${served.length} characters of shape), ${imgs.length} icons loaded`);
}

const DETAILED_URL = origin + SITE_FOLDER + DETAILED_NAME;
const SUMMARY_URL = origin + SITE_FOLDER + SUMMARY_NAME;
let session = false;
{
  const label = "session";
  const tab = await openTab(label);
  step("opening the site and SCORTEMain.htm");
  await tab.send("Page.navigate", { url: origin + BASE });
  if (await tab.waitFor("the root to reach main.htm under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname === ${JSON.stringify(BASE + "TestSuite/main.htm")} && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`)) {
    await tab.send("Page.navigate", { url: origin + BASE + "TestSuite/scoRTE/SCORTEMain.htm" });
    if (await tab.waitFor("the instructions page and its JVM", `top.frames[1].document.getElementById("continue1").disabled === false && top.__scorm2004Jvm !== undefined`)) {
      step("putting a log folder on the disk");
      await tab.evaluate(`top.__scorm2004Jvm.restored`);
      const placed = (await tab.evaluate(`(() => {
        const jvm = top.__scorm2004Jvm;
        const folder = ${JSON.stringify(FOLDER)};
        const missing = [];
        for (const f of ${JSON.stringify(UTIL)}) {
          const b = jvm.readFile(${JSON.stringify(HOME + "\\TestSuite\\")} + f.replace("/", "\\\\"));
          if (b === null) { missing.push(f); continue; }
          jvm.placeFile(folder + "\\\\util\\\\" + f.slice(f.indexOf("/") + 1), b);
        }
        jvm.placeFile(folder + "\\\\" + ${JSON.stringify(SUMMARY_NAME)}, new Uint8Array(${JSON.stringify(writerBytes(summary.xml))}));
        jvm.placeFile(folder + "\\\\" + ${JSON.stringify(DETAILED_NAME)}, new Uint8Array(${JSON.stringify(writerBytes(detailed.xml))}));
        jvm.placeFile(folder + "\\\\open.xml", new Uint8Array(${JSON.stringify(writerBytes(detailed.xml.replace(/<\/logmessages>\s*$/, "")))}));
        return jvm.saved().then(() => missing);
      })()`)) as string[];
      if (placed.length > 0) problems.push(`${label}: seeded files missing from the JVM's disk: ${placed.join(", ")}`);
      session = placed.length === 0;
    }
  }

  if (session) {
    const view = await openTab("detailed log");
    step("opening the detailed log");
    await view.send("Page.navigate", { url: DETAILED_URL });
    if (await view.waitFor("the detailed log", `document.readyState === "complete" && document.body !== null && document.body.innerText.length > 0`)) await checkLog(view, "detailed log", detailed.html, true);

    step("following the summary log's link");
    await view.send("Page.navigate", { url: SUMMARY_URL });
    if (await view.waitFor("the summary log", `document.readyState === "complete" && document.querySelector("a") !== null`)) {
      await checkLog(view, "summary log", summary.html, false);
      const raw = (await view.evaluate(`document.querySelector("a").getAttribute("href")`)) as string;
      if (!/^\n +\.\//.test(raw)) problems.push(`${label}: the summary's link href is ${JSON.stringify(raw)}, not a newline, spaces and "./"`);
      const resolved = (await view.evaluate(`document.querySelector("a").href`)) as string;
      if (resolved !== DETAILED_URL) problems.push(`${label}: the summary's link goes to ${resolved}, not ${DETAILED_URL}`);
      await view.evaluate(`document.querySelector("a").click()`);
      if (await view.waitFor("the link to open the detailed log", `location.href === ${JSON.stringify(DETAILED_URL)} && document.readyState === "complete" && document.images.length > 0`)) {
        notes.push(`${label}: the summary log's link opened the detailed log`);
      }
    }

    step("opening a log still being written");
    await view.send("Page.navigate", { url: origin + SITE_FOLDER + "open.xml" });
    if (await view.waitFor("the unfinished log", `document.readyState === "complete"`)) {
      const type = (await view.evaluate(`document.contentType`)) as string;
      if (type !== "text/xml") problems.push(`${label}: a log without its end tag was served as ${type}, not as the XML file it is`);
      else notes.push(`${label}: a log still being written was served as text/xml`);
    }
    await view.close();
  }
  await tab.close();
}

if (session) {
  const label = "no session";
  const tab = await openTab(label);
  step("opening the detailed log with no ADL page open");
  await tab.send("Page.navigate", { url: DETAILED_URL });
  if (await tab.waitFor("the detailed log from the kept disk", `document.readyState === "complete" && document.body !== null && document.body.innerText.length > 0`)) await checkLog(tab, label, detailed.html, true);
  await tab.close();
}

await chrome.close();
server.close();
for (const n of notes) console.log("log-view-e2e: " + n);
if (problems.length) {
  console.error("log-view-e2e: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("log-view-e2e: passed");
