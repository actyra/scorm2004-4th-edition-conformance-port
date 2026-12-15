/**
 * One side of the parity document (web/parity/run.ts): takes the Test Suite's pages through the steps of a run,
 * in headless Chrome, on the port or on the original, and records at every step what a person sees: a
 * screenshot, the text and the form fields of every frame and window, and the dialogs raised; then the answers
 * a SCO got, and the files the suite wrote. The two sides take the same steps; nothing here knows which it is.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BASE, Chrome } from "../verify/harness.ts";
import { CONFORMING, EVERYTHING, READS_FORMS, scoPage, SILENT, STARTED, type ApiCall } from "./sco-calls.ts";

/** The moment both sides' clocks are held at: 15 January 2026, 10:00 in New York. */
export const CLOCK = Date.UTC(2026, 0, 15, 15, 0, 0);
/** Their time zone: one the port carries the offsets of (src/java/ZoneOffsets.ts). */
const ZONE = "America/New_York";

const PIN = `(() => { const R = Date, T = ${CLOCK}; function D(...a) { return new.target ? (a.length ? Reflect.construct(R, a, new.target) : Reflect.construct(R, [T], new.target)) : new R(T).toString(); } D.prototype = R.prototype; D.now = () => T; D.parse = R.parse; D.UTC = R.UTC; R.prototype.constructor = D; window.Date = D; })();`;

/** Every frame of a window: its page, what it shows, its fields. (BASE is taken off: both sides serve under it.) */
const SEE = `(() => { const out = []; const walk = (w, at) => { let d; try { d = w.document; } catch { out.push({ at, page: "(another site)" }); return; } out.push({ at, page: d.location.pathname.replace(${JSON.stringify(BASE)}, "").replace(/^\\/__original\\//, ""), title: d.title, text: d.body && d.body.tagName !== "FRAMESET" ? d.body.innerText : "", fields: [...d.querySelectorAll("input, select, textarea, button")].map((e) => [e.id || e.name || e.value, e.type === "file" ? (e.files.length ? e.files[0].name : "") : e.value, e.disabled]) }); for (let i = 0; i < w.frames.length; i++) walk(w.frames[i], at + "/" + i); }; walk(window, "window"); return out; })()`;

/**
 * Whether every frame of a window has loaded, and every image in it: a page still loading can look the same for
 * seconds, and empty; and the log's icons are put on a page that has loaded, and come after their text. Such an
 * icon is a file:/// image, which Chrome refuses at once ("complete", with no pixels); what is seen is the site's
 * copy, through a style rule (web/host/page.ts, D11), so that copy is what must have loaded.
 */
const LOADED = `(() => { const shown = (w, i) => { if (!i.src.startsWith("file:")) return true; const m = /^url\\("(.*)"\\)$/.exec(w.getComputedStyle(i).content); if (m === null) return false; const c = new w.Image(); c.src = m[1]; return c.complete && c.naturalWidth > 0; }; const walk = (w) => { let s; try { s = w.document.readyState; } catch { return true; } if (s !== "complete" || [...w.document.images].some((i) => !i.complete || !shown(w, i))) return false; for (let i = 0; i < w.frames.length; i++) if (!walk(w.frames[i])) return false; return true; }; return walk(window); })()`;

const BLUR = `(() => { const walk = (w) => { try { w.document.activeElement && w.document.activeElement.blur(); } catch {} for (let i = 0; i < w.frames.length; i++) walk(w.frames[i]); }; walk(window); })()`;

const WIDTH = 1280;
const HEIGHT = 900;

export interface Step {
  id: string;
  title: string;
  /** What the person did to get here. */
  action: string;
  /** Everything compared: each window's frames, and the dialogs raised since the step before. */
  windows: unknown;
  dialogs: string[];
  /** The screenshot's file name, one per window shown (the last window opened is in front). */
  image: string;
}
export interface Run {
  steps: Step[];
  answers: [ApiCall, string, string][];
  files: Record<string, string>; // path -> base64
  /** Errors the pages themselves threw. */
  errors: string[];
}

interface Win {
  session: string;
  target: string;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const INSTR = "top.frames[1]";
const by = (id: string): string => `${INSTR}.document.getElementById(${JSON.stringify(id)})`;

class Driver {
  readonly run: Run = { steps: [], answers: [], files: {}, errors: [] };
  private dialogs: string[] = [];
  private windows: Win[] = [];
  private readonly chrome: Chrome;
  private readonly origin: string;
  private readonly out: string;
  private readonly targets = new Set<string>();

  constructor(chrome: Chrome, origin: string, out: string) {
    this.chrome = chrome;
    this.origin = origin;
    this.out = out;
  }

  async open(): Promise<void> {
    const c = this.chrome;
    c.on("Target.attachedToTarget", (p, s) => {
      if (s !== undefined) return;
      const session = p.sessionId as string;
      const info = p.targetInfo as { targetId: string; openerId?: string; type: string };
      // A window one of this run's opened; the first one is attached to below.
      const ours = info.type === "page" && !this.targets.has(info.targetId) && info.openerId !== undefined && this.targets.has(info.openerId);
      void (async () => {
        if (ours) {
          this.targets.add(info.targetId);
          this.windows.push({ session, target: info.targetId });
          await this.prepare(session);
        }
        await c.send("Runtime.runIfWaitingForDebugger", {}, session);
      })().catch(() => undefined);
    });
    c.on("Target.targetDestroyed", (p) => void (this.windows = this.windows.filter((w) => w.target !== p.targetId)));
    c.on("Page.javascriptDialogOpening", (p, s) => {
      this.dialogs.push(`${p.type as string}: ${p.message as string}`);
      void c.send("Page.handleJavaScriptDialog", { accept: true }, s).catch(() => undefined);
    });
    c.on("Runtime.exceptionThrown", (p) => {
      const d = p.exceptionDetails as { text: string; exception?: { description?: string } };
      this.run.errors.push((d.exception?.description ?? d.text).split("\n")[0]);
    });
    await c.send("Target.setDiscoverTargets", { discover: true });
    const { targetId } = (await c.send("Target.createTarget", { url: "about:blank" })) as { targetId: string };
    this.targets.add(targetId);
    const { sessionId } = (await c.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
    this.windows.push({ session: sessionId, target: targetId });
    await this.prepare(sessionId);
    await c.send("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
    // The site's root registers the worker and goes on to main.htm.
    await this.go("");
    await this.until("the suite's first page under the worker", `(document.getElementById("launch-suite") && !document.getElementById("launch-suite").disabled ? (document.getElementById("launch-suite").click(), false) : location.pathname.endsWith("/TestSuite/main.htm") && document.readyState === "complete" && navigator.serviceWorker.controller !== null)`);
  }

  private async prepare(session: string): Promise<void> {
    for (const m of ["Page.enable", "Runtime.enable", "DOM.enable"]) await this.chrome.send(m, {}, session);
    await this.chrome.send("Page.addScriptToEvaluateOnNewDocument", { source: PIN }, session);
    await this.chrome.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false }, session);
    // Refused in a window that shares the first one's process, where it already holds.
    await this.chrome.send("Emulation.setTimezoneOverride", { timezoneId: ZONE }, session).catch(() => undefined);
  }

  private get main(): string {
    return this.windows[0].session;
  }
  private get front(): string {
    return this.windows[this.windows.length - 1].session;
  }

  async evaluate(expression: string, session = this.main): Promise<unknown> {
    const limit = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`no answer in 60 s to ${expression.slice(0, 100)}`)), 60000).unref());
    const r = (await Promise.race([this.chrome.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true, userGesture: true }, session), limit])) as { result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } };
    if (r.exceptionDetails) throw new Error(`${expression.slice(0, 100)}: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    return r.result.value;
  }

  async go(page: string): Promise<void> {
    await this.chrome.send("Page.navigate", { url: this.origin + BASE + page }, this.main);
  }

  async until(what: string, expr: string, ms = 30000): Promise<void> {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) {
      if ((await this.evaluate(`(() => { try { return !!(${expr}); } catch { return false; } })()`).catch(() => false)) === true) return;
    }
    const at = await this.evaluate(`JSON.stringify([location.href, document.readyState, navigator.serviceWorker.controller !== null])`).catch((e) => String(e));
    throw new Error(`timed out waiting for ${what}, at ${String(at)}`);
  }

  /** What every window shows, once it has loaded and stopped changing. */
  private async settled(): Promise<unknown[]> {
    let last = "";
    let same = 0;
    let now: unknown[] = [];
    for (const end = Date.now() + 30000; Date.now() < end; ) {
      await sleep(500);
      let loaded = true;
      try {
        now = [];
        for (const w of this.windows) {
          if ((await this.evaluate(LOADED, w.session)) !== true) loaded = false;
          now.push(await this.evaluate(SEE, w.session));
        }
      } catch {
        same = 0; // a window is between pages, or closing
        continue;
      }
      const text = JSON.stringify([now, this.dialogs]);
      same = loaded && text === last ? same + 1 : 0;
      last = text;
      if (same === 3) return now;
    }
    throw new Error(`a page had not loaded and stopped changing after 30 s: ${last.slice(0, 300)}`);
  }

  async step(id: string, title: string, action: string): Promise<void> {
    const windows = await this.settled();
    await this.evaluate(BLUR, this.front);
    await sleep(150);
    await this.chrome.send("Emulation.setDeviceMetricsOverride", { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false }, this.front);
    const { data } = (await this.chrome.send("Page.captureScreenshot", { format: "png" }, this.front)) as { data: string };
    const image = `${id}.png`;
    writeFileSync(join(this.out, image), Buffer.from(data, "base64"));
    this.run.steps.push({ id, title, action, windows, dialogs: this.dialogs, image });
    this.dialogs = [];
    process.stderr.write(`    ${id}\n`);
  }

  async click(id: string): Promise<void> {
    await this.evaluate(`${by(id)}.click()`);
  }
  async fill(values: Record<string, string>): Promise<void> {
    await this.evaluate(`(() => { const v = ${JSON.stringify(values)}; for (const k in v) ${INSTR}.document.getElementById(k).value = v[k]; })()`);
  }
  async pick(file: string): Promise<void> {
    const r = (await this.chrome.send("Runtime.evaluate", { expression: by("fileLoc") }, this.main)) as { result: { objectId: string } };
    await this.chrome.send("DOM.setFileInputFiles", { files: [file], objectId: r.result.objectId }, this.main);
    await this.until("the picked file", `${INSTR}.__scorm2004PortPicks.pending === 0 && ${INSTR}.__scorm2004PortPicks.placed.length > 0`);
  }

  /** Clicks a button that opens a window, and waits for its page. */
  async clickToOpen(id: string): Promise<void> {
    const before = this.windows.length;
    await this.click(id);
    for (let i = 0; i < 80 && this.windows.length === before; i++) await sleep(250);
    if (this.windows.length === before) throw new Error(`${id} opened no window`);
    for (let i = 0; i < 80; i++) {
      if ((await this.evaluate(`location.href !== "about:blank" && document.readyState === "complete"`, this.front).catch(() => false)) === true) return;
      await sleep(250);
    }
    throw new Error(`${id}'s window did not load`);
  }
  /** Fills in the window in front and clicks its button; `closes`: the click closes the window. */
  async inFront(values: Record<string, string>, button: string, closes = false): Promise<void> {
    const before = this.windows.length;
    await this.evaluate(`(() => { const v = ${JSON.stringify(values)}; for (const k in v) document.getElementById(k).value = v[k]; setTimeout(() => document.getElementById(${JSON.stringify(button)}).click(), 0); })()`, this.front);
    if (!closes) return;
    for (let i = 0; i < 80 && this.windows.length === before; i++) await sleep(250);
    if (this.windows.length === before) throw new Error(`${button} did not close its window`);
  }

  async takeAnswers(): Promise<void> {
    const stage = `${INSTR}.scoWin.frames.stagearea`;
    await this.until("the SCO's calls", `${stage}.document.getElementById("done").textContent !== ""`, 120000);
    this.run.answers = (await this.evaluate(`JSON.parse(JSON.stringify(${stage}.answers))`)) as Run["answers"];
  }

  /** Opens the log's link to a log file, as a click does, and shows it. */
  async openLogLink(pattern: string): Promise<boolean> {
    const before = this.windows.length;
    const had = await this.evaluate(`(() => { const find = (w) => { try { const a = [...w.document.querySelectorAll('#logText a[href^="file:///"]')].find((x) => new RegExp(${JSON.stringify(pattern)}).test(x.getAttribute("href"))); if (a) return a; } catch {} for (let i = 0; i < w.frames.length; i++) { const r = find(w.frames[i]); if (r) return r; } return null; }; const a = find(top); if (!a) return false; a.click(); return true; })()`);
    if (had !== true) return false;
    for (let i = 0; i < 60 && this.windows.length === before; i++) await sleep(250);
    await sleep(2500);
    return this.windows.length > before;
  }

  /** The files the port's virtual disk kept, under a folder. */
  async keptFiles(under: string): Promise<Record<string, string>> {
    return (await this.evaluate(`new Promise((resolve, reject) => { const r = indexedDB.open("scorm2004-port-disk"); r.onerror = () => reject(r.error); r.onsuccess = () => { if (!r.result.objectStoreNames.contains("entries")) return resolve({}); const g = r.result.transaction("entries").objectStore("entries").getAll(); g.onsuccess = () => { const out = {}; for (const e of g.result) if (e.kind === "file" && e.path.startsWith(${JSON.stringify(under + "\\")})) { let s = ""; for (const b of e.bytes) s += String.fromCharCode(b); out[e.path] = btoa(s); } resolve(out); }; }; })`)) as Record<string, string>;
  }
}

export const FLOWS: Record<string, { title: string; ported: boolean }> = {
  pages: { title: "The suite's pages", ported: true },
  sco: { title: "SCO test: a SCO that follows SCORM 2004", ported: true },
  everything: { title: "SCO test: every data model element, with good values and bad", ported: true },
  forms: { title: "SCO test: what an LMS would provide, entered in step 3's forms", ported: true },
  silent: { title: "SCO test: a SCO that does not call the API", ported: true },
  abort: { title: "SCO test: aborted", ported: true },
  cp: { title: "Content package test", ported: false },
  lms: { title: "LMS test", ported: false },
  manifest: { title: "Manifest utility", ported: false },
};

/** Takes one side through one flow; `keep` is called before Chrome closes, with the flow's last window open. */
export async function drive(flow: string, origin: string, out: string, portDisk: string | null): Promise<Run> {
  mkdirSync(out, { recursive: true });
  const chrome = await Chrome.launch("parity");
  const d = new Driver(chrome, origin, out);
  try {
    await d.open();
    if (flow === "pages") {
      for (const [id, page, title] of [
        ["main", "TestSuite/main.htm", "The suite's first page"],
        ["about", "TestSuite/About.htm", "About"],
        ["matrix", "TestSuite/ComplianceMatrix.htm", "Compliance matrix"],
        ["sco-about", "TestSuite/scoRTE/SCORTEAbout.htm", "About the SCO test"],
        ["legend", "TestSuite/LogLegend.htm", "Log legend"],
        ["readme", "TestSuite/CTS_Readme/main.html", "The readme"],
      ]) {
        await d.go(page);
        await d.step(id, title, `Opened ${page}`);
      }
    } else if (flow === "cp" || flow === "lms" || flow === "manifest") {
      const page = { cp: "TestSuite/contentpackage/ContentPackageMain.htm", lms: "TestSuite/LMSRTE/LMSRTEMain.htm", manifest: "TestSuite/contentpackage/ManifestUtilityMain.htm" }[flow];
      await d.go(page);
      await sleep(3000);
      await d.step("start", "The test's first screen", `Opened ${page}`);
    } else {
      const sco: [string, ApiCall[]] = flow === "everything" ? ["SCO that uses the whole data model", EVERYTHING] : flow === "abort" ? ["SCO left running", STARTED] : flow === "silent" ? ["SCO that does not call the API", SILENT] : flow === "forms" ? ["SCO that reads what the LMS provides", READS_FORMS] : ["SCO that follows SCORM 2004", CONFORMING];
      const file = join(out, "parity sco.htm");
      writeFileSync(file, scoPage(...sco));
      await d.go("TestSuite/scoRTE/SCORTEMain.htm");
      await d.until("step 1", `${by("continue1")}.disabled === false`);
      await sleep(1000);
      const full = flow === "sco";
      if (full) await d.step("1-start", "The SCO test opened", "Opened the SCO test");
      if (full) {
        await d.click("continue1");
        await d.step("1-empty", "Step 1 continued with nothing filled in", "Clicked Continue with the three fields empty");
        await d.go("TestSuite/scoRTE/SCORTEMain.htm");
        await d.until("step 1 again", `${by("continue1")}.disabled === false`);
        await sleep(1000);
      }
      await d.fill({ pname: "Parity check", pversion: "1.0", pvname: "Actyra" });
      await d.click("continue1");
      if (full) {
        await d.step("2-start", "Step 2", "Filled in the product, version and vendor; clicked Continue");
        await d.click("continue2");
        await d.step("2-no-sco", "Step 2 continued with no SCO", "Clicked Continue with no SCO in the list");
        await d.fill({ inittimeout: "soon" });
        await d.click("continue2");
        await d.step("2-timeout-text", "Step 2 with a timeout that is not a number", 'Typed "soon" as the timeout; clicked Continue');
        await d.fill({ inittimeout: "-5" });
        await d.click("continue2");
        await d.step("2-timeout-negative", "Step 2 with a negative timeout", "Typed -5 as the timeout; clicked Continue");
        await d.fill({ inittimeout: "0" });
      }
      await d.pick(file);
      await d.click("addToList");
      if (full) await d.step("2-added", "Step 2 with a SCO added", "Picked a SCO; clicked Add");
      await d.click("continue2");
      if (full) {
        await d.step("3-start", "Step 3", "Clicked Continue");
        await d.fill({ f_scaledscore: "7", f_maxtimeallowed: "ten minutes", f_completionthreshold: "-1" });
        await d.click("continue3");
        await d.step("3-bad", "Step 3 with values SCORM 2004 does not allow", 'Typed a passing score of 7, a time of "ten minutes" and a threshold of -1; clicked Continue');
      }
      if (flow === "forms") {
        await d.clickToOpen("comment1");
        await d.inFront({ comment: "Welcome to the course", location: "page 1", timestamp: "yesterday" }, "addCommentFromLMS");
        await d.step("3-comment-bad", "The comments form, with a time SCORM 2004 does not allow", 'Clicked Add Comments From LMS; typed a comment with the time "yesterday"; clicked Add');
        await d.inFront({ comment: "Welcome to the course", location: "page 1", timestamp: "2026-01-15T09:00:00" }, "addCommentFromLMS");
        await d.step("3-comment", "The comments form, a comment added", "Typed an allowed time; clicked Add");
        await d.inFront({}, "doneAddingCommentFromLMS", true);
        await d.clickToOpen("objective1");
        await d.inFront({ obj_scaled_score: "5" }, "addObjectiveData");
        await d.step("3-objective-bad", "The objectives form, with no identifier and a score of 5", "Clicked Done; clicked Add Objective Data; typed a score of 5 and no identifier; clicked Add");
        await d.inFront({ obj_id: "urn:objective:1", obj_scaled_score: "0.5", obj_success_status: "passed" }, "addObjectiveData");
        await d.step("3-objective", "The objectives form, an objective added", "Typed an identifier and an allowed score; clicked Add");
        await d.inFront({}, "doneAddingObjectiveData", true);
        await d.clickToOpen("datamap1");
        await d.inFront({}, "addDataMap");
        await d.step("3-data-bad", "The data map form, with nothing filled in", "Clicked Done; clicked Add Data Map; clicked Add");
        await d.inFront({ datamap_id: "urn:data:1" }, "addDataMap");
        await d.inFront({ datamap_id: "urn:data:2", datamap_read: "true", datamap_write: "false" }, "addDataMap");
        await d.step("3-data", "The data map form, two added", "Added one data store that may be written and one that may not");
        await d.inFront({}, "doneAddingDataMap", true);
        await d.step("3-forms", "Step 3, its forms done", "Clicked Done");
      }
      await d.fill({ f_studentid: "learner-7", f_studentname: "Doe, Jo", f_launchdata: "start=1", f_scaledscore: "0.8", f_maxtimeallowed: "PT1H", f_completionthreshold: "0.5" });
      await d.click("continue3");
      await d.until("step 4", `${by("begin")}.disabled === false`);
      if (full) await d.step("4-start", "Step 4", "Filled in step 3 with allowed values; clicked Continue");
      await d.click("begin");
      await d.takeAnswers();
      await d.step("4-sco", "The SCO, launched by the suite", "Clicked Launch SCO");
      if (flow === "abort") {
        await d.click("finish");
        await d.step("5-aborted", "The test aborted", "Clicked Abort Test");
      } else {
        await d.click("end");
        await d.step("5-complete", "The test completed", "Clicked Complete Test");
      }
      if (await d.openLogLink("_DetailedLog\\.xml$")) await d.step("6-detailed", "The detailed log", "Clicked the log's link to the detailed log");
      if (portDisk !== null) d.run.files = await d.keptFiles(portDisk);
    }
    return d.run;
  } finally {
    await chrome.close();
  }
}
