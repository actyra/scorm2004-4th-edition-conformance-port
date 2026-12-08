/**
 * D2 (docs/design/page-host.md): ADL's page scripts and their translations (port/src/pages/), run over the same
 * page double (test/lib/page-double.ts), must do the same to the page. Each scenario builds a page, then runs it
 * twice: once with the original script text in node:vm, once with the translation's install(). The two logs (page
 * reads, writes and calls; each step's value or error; the script globals after each step) must be equal, and a
 * scenario must have done something on the page, so a double that answers nothing cannot pass it.
 *
 * The originals are read from legacy/extracted, the installer's files as installed.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PageDouble, runOriginal, runOriginalHandler, type PageSpec } from "./lib/page-double.ts";
import { handler, scriptBlocks } from "./lib/page-html.ts";
import { pageModel } from "./lib/page-model.ts";
import * as SCORTEMain from "../src/pages/TestSuite/scoRTE/SCORTEMain.ts";
import * as SCORTETopframe from "../src/pages/TestSuite/scoRTE/SCORTETopframe.ts";
import * as aboutIntro from "../src/pages/TestSuite/scoRTE/aboutIntro.ts";
import * as SCOWrapper from "../src/pages/TestSuite/scoRTE/SCOWrapper.ts";
import * as ADLDataUI from "../src/pages/TestSuite/scoRTE/ADL_Data_UI.ts";
import * as CommentsFromLMSUI from "../src/pages/TestSuite/scoRTE/CommentsFromLMS_UI.ts";
import * as ObjectivesUI from "../src/pages/TestSuite/scoRTE/Objectives_UI.ts";
import * as Log from "../src/pages/TestSuite/Log.ts";
import * as SI from "../src/pages/TestSuite/scoRTE/SCORTEInstructions.ts";
import * as main from "../src/pages/TestSuite/main.ts";
import * as LogEditor from "../src/pages/TestSuite/LogEditor.ts";
import * as About from "../src/pages/TestSuite/scripts/About.ts";
import * as BrowserDetect from "../src/pages/TestSuite/scripts/BrowserDetect.ts";
import * as EmulationCode from "../src/pages/TestSuite/scripts/EmulationCode.ts";
import * as API13 from "../src/pages/TestSuite/css/API_13.ts";

const SUITE = new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/", import.meta.url);
const original = (path: string): string => readFileSync(fileURLToPath(new URL(path, SUITE)), "latin1");

/** A unit: its original file and its translation's install. */
interface Unit {
  path: string;
  install(g: never): void;
}
const UNITS = {
  BrowserDetect: { path: "TestSuite/scripts/BrowserDetect.js", install: BrowserDetect.install },
  About: { path: "TestSuite/scripts/About.js", install: About.install },
  EmulationCode: { path: "TestSuite/scripts/EmulationCode.js", install: EmulationCode.install },
  API13: { path: "TestSuite/css/API_13.js", install: API13.install },
} satisfies Record<string, Unit>;

/** For reading a scenario's log while writing its assertions (port/.tools/show-line.mjs): each line with the text, after its step. */
function grepLog(log: string[]): void {
  const grep = process.env.PAGE_LOG_GREP;
  if (grep === undefined) return;
  let step = "";
  for (const l of log) {
    if (l.startsWith("step ")) step = l;
    else if (l.includes(grep)) console.log(`PAGE_LOG ${step} | ${l}`);
  }
}

/**
 * How many steps threw. Both sides throwing at the same point compare equal, and nothing after the throw is
 * compared, so each scenario names the throws it means and any other fails it (a stand-in lacking a member).
 */
const throwsIn = (log: string[]): number => log.filter((l) => l.startsWith("threw ")).length;

/** Runs a scenario on both sides and compares the logs; `throws` is how many of its steps are meant to throw. */
function same(unit: Unit, page: () => PageSpec, steps: (w: Record<string, unknown>, d: PageDouble) => void, throws = 0): string[] {
  const run = (side: "original" | "translation"): string[] => {
    const d = new PageDouble(page());
    d.step("load", () => {
      if (side === "original") runOriginal(d, original(unit.path), unit.path);
      else unit.install(d.window as never);
    });
    steps(d.window, d);
    return d.log;
  };
  const want = run("original");
  const got = run("translation");
  grepLog(want);
  assert.deepEqual(got, want);
  assert.equal(throwsIn(want), throws, "the steps that throw are the ones the scenario means");
  return want;
}

/** Calls a window function the scripts defined. */
const call = (w: Record<string, unknown>, name: string, ...args: unknown[]): unknown => (w[name] as (...a: unknown[]) => unknown)(...args);

// BrowserDetect.js ----------------------------------------------------------------------------------------------

const browserPage = (userAgent: string) => (): PageSpec => ({
  navigator: { userAgent },
  alert: (_m: string) => undefined,
});

const AGENTS: [string, string][] = [
  ["Netscape 7.1, supported", "Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.4) Gecko/20030624 Netscape/7.1 (ax)"],
  ["Netscape 6.2, too old", "Mozilla/5.0 (Windows; U; Win 9x 4.90; en-US; rv:0.9.4) Gecko/20011128 Netscape6/6.2.1"],
  ["Netscape 8, every later digit gathered too", "Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.7.5) Gecko/20050519 Netscape/8.0.1"],
  ["IE 6, supported", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1; SV1)"],
  ["Netscape 8 showing as IE, taken as Netscape", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1; SV1) Netscape/8.0.4"],
  ["IE 5.5, too old", "Mozilla/4.0 (compatible; MSIE 5.5; Windows 98)"],
  ["IE with one number", "Mozilla/4.0 (compatible; MSIE 7; Windows NT 6.0)"],
  ["Opera as IE", "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1; en) Opera 8.50"],
  ["MSIE at index 0, taken as no version", "MSIE 6.0"],
  ["Firefox 3", "Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.9.0.5) Gecko/2008120122 Firefox/3.0.5"],
  ["today's Chrome, no browser it knows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"],
  ["no user agent", ""],
];

for (const [what, agent] of AGENTS) {
  test(`BrowserDetect.js: DetectBrowser for ${what}`, () => {
    const log = same(UNITS.BrowserDetect, browserPage(agent), (w, d) => d.step("DetectBrowser()", () => call(w, "DetectBrowser")));
    assert.ok(log.some((l) => l.startsWith("get navigator.userAgent")));
  });
}

test("BrowserDetect.js: the faults kept (a version from every later digit, none at index 0)", () => {
  const log = same(UNITS.BrowserDetect, browserPage("x"), (w, d) => {
    d.step("ExtractFullVersion(a netscape/8.0.1 b2)", () => call(w, "ExtractFullVersion", "a netscape/8.0.1 b2", "netscape"));
    d.step("ExtractFullVersion(at 0)", () => call(w, "ExtractFullVersion", "msie 6.0", "msie"));
    d.step("ExtractFullVersion(absent)", () => call(w, "ExtractFullVersion", "firefox", "msie"));
    d.step("ExtractFullVersion(a pattern with a digit)", () => call(w, "ExtractFullVersion", "x netscape6/6.2", "netscape6"));
    d.step("ExtractShortVersion(1.2.3.4)", () => call(w, "ExtractShortVersion", "1.2.3.4"));
    d.step("ExtractShortVersion(7)", () => call(w, "ExtractShortVersion", "7"));
    d.step("ExtractShortVersion()", () => call(w, "ExtractShortVersion", ""));
  });
  assert.ok(log.includes('value "8.0.12"'), "every digit after the pattern");
  assert.equal(log.filter((l) => l === 'value ""').length, 2);
});

test("BrowserDetect.js: DetectUnsupportedBrowser by the globals it reads, versions compared as JavaScript does", () => {
  const cases: [string, Record<string, unknown>][] = [
    ["nothing known", {}],
    ["IE '6.0'", { IE: true, browserVersion: "6.0" }],
    ["IE '10.0' (a number by <)", { IE: true, browserVersion: "10.0" }],
    ["IE '' (0 by <)", { IE: true, browserVersion: "" }],
    ["Netscape '6.9'", { Netscape: true, browserVersion: "6.9" }],
    ["Netscape 7", { Netscape: true, browserVersion: 7 }],
    ["Firefox", { Firefox: true, browserVersion: "abc" }],
  ];
  same(UNITS.BrowserDetect, browserPage("Mozilla/4.0 (compatible; MSIE 6.0)"), (w, d) => {
    for (const [what, set] of cases) {
      d.step(`DetectUnsupportedBrowser with ${what}`, () => {
        Object.assign(w, { IE: false, Netscape: false, Firefox: false }, set);
        return call(w, "DetectUnsupportedBrowser");
      });
    }
  });
});

test("BrowserDetect.js: a function redefined on the window is the one called (late binding)", () => {
  const log = same(UNITS.BrowserDetect, browserPage("Mozilla/4.0 (compatible; MSIE 6.0)"), (w, d) => {
    d.step("redefine", () => {
      w.ExtractShortVersion = () => "5";
    });
    d.step("DetectBrowser()", () => call(w, "DetectBrowser"));
    d.step("redefine the check", () => {
      w.DetectUnsupportedBrowser = () => "redefined";
    });
    d.step("DetectBrowser() again", () => call(w, "DetectBrowser"));
  });
  assert.ok(log.includes('call alert("Browser not tested.")'));
  assert.ok(log.includes('  browserOK = "redefined"'));
});

// About.js ------------------------------------------------------------------------------------------------------

const aboutPage = (): PageSpec => ({ document: { write: (_t: string) => undefined } });

test("About.js: each display function writes its text", () => {
  const log = same(UNITS.About, aboutPage, (w, d) => {
    for (const f of ["displayVersion", "displayScormVersion", "displayTestSuiteVersion", "displayCertification"]) d.step(`${f}()`, () => call(w, f));
    d.step("as the auditor's", () => {
      w.isAuditorVersion = true;
      return call(w, "displayTestSuiteVersion");
    });
  });
  assert.ok(log.some((l) => l.startsWith('call document.write("Version 1.0 (Auditor Test)")')));
  assert.ok(log.some((l) => l.startsWith('call document.write("Version 1.0 (Self Test)")')));
});

// EmulationCode.js ----------------------------------------------------------------------------------------------

/** A page whose elements inherit HTMLElement.prototype, so the emulated methods can be called on them. */
function emulationPage(first: Record<string, unknown> | undefined): () => PageSpec {
  return () => {
    const proto: Record<string, unknown> = {};
    const node = (name: string, own: Record<string, unknown>): Record<string, unknown> => Object.assign(Object.create(proto) as Record<string, unknown>, { name }, own);
    const parent = node("parent", { insertBefore: () => "inserted", appendChild: () => "appended" });
    const sibling = node("sibling", {});
    const outer = node("outer", { offsetLeft: 5, offsetTop: 7, offsetParent: null });
    const mid = node("mid", { offsetLeft: 10, offsetTop: 20, offsetParent: outer });
    const range = { setStartBefore: () => undefined, createContextualFragment: (html: string) => node("fragment", { html }) };
    const document = { createTextNode: (t: string) => node("text", { t }), createRange: () => range };
    const el = node("el", {
      parentNode: parent,
      firstChild: sibling,
      nextSibling: sibling,
      insertBefore: () => "inserted",
      appendChild: () => "appended",
      offsetLeft: 1,
      offsetTop: 2,
      offsetParent: mid,
      ownerDocument: document,
    });
    const last = node("last", { parentNode: parent, nextSibling: null });
    return {
      document: first === undefined ? document : Object.assign(document, { childNodes: [first] }),
      HTMLElement: { prototype: proto },
      scrollTo: (_x: number, _y: number) => undefined,
      el,
      last,
    };
  };
}

test("EmulationCode.js: no emulation where the first node has insertAdjacentHTML, or there are no childNodes", () => {
  for (const first of [{ insertAdjacentHTML: () => undefined }, undefined]) {
    const log = same(UNITS.EmulationCode, emulationPage(first), () => undefined);
    assert.ok(!log.some((l) => l.startsWith("set HTMLElement.prototype")));
  }
});

test("EmulationCode.js: the four methods it puts on HTMLElement.prototype, as the original runs them", () => {
  const log = same(UNITS.EmulationCode, emulationPage({}), (w, d) => {
    const proto = (w.HTMLElement as { prototype: Record<string, (...a: unknown[]) => unknown> }).prototype;
    const el = w.el;
    const last = w.last;
    const frag = (w.document as { createTextNode(t: string): unknown }).createTextNode("x");
    for (const where of ["beforeBegin", "afterBegin", "BeforeEnd", "afterEnd", "beforeEnd", "nowhere"]) {
      d.step(`insertAdjacentElement ${where}`, () => proto.insertAdjacentElement.call(el, where, frag));
    }
    d.step("insertAdjacentElement afterEnd, no next sibling", () => proto.insertAdjacentElement.call(last, "afterEnd", frag));
    d.step("insertAdjacentHTML", () => proto.insertAdjacentHTML.call(el, "afterBegin", "<b>hi</b>"));
    d.step("insertAdjacentText", () => proto.insertAdjacentText.call(el, "BeforeEnd", "hi"));
    d.step("scrollIntoView", () => proto.scrollIntoView.call(el));
  });
  for (const m of ["insertAdjacentElement", "insertAdjacentHTML", "insertAdjacentText", "scrollIntoView"]) assert.ok(log.includes(`set HTMLElement.prototype.${m} = function`), m);
  assert.ok(log.includes("call scrollTo(number:16, number:29)"), "1+10+5, 2+20+7");
});

// API_13.js -----------------------------------------------------------------------------------------------------

/**
 * A SCO window whose opener holds the test's API object. Each driver method answers from `answers` in turn
 * (as LiveConnect hands back a Java String, a boolean or null), so a scenario can give it what it needs.
 */
function apiPage(answers: unknown[], opener: "api" | "null" | "own" = "api"): () => PageSpec {
  return () => {
    let i = 0;
    const next = (): unknown => answers[i++ % answers.length];
    const driver: Record<string, unknown> = {};
    for (const m of ["Initialize", "Terminate", "GetValue", "SetValue", "Commit", "GetLastError", "GetErrorString", "GetDiagnostic", "doWriteLogEntry"]) driver[m] = () => next();
    const page: PageSpec = { opener: opener === "null" ? null : { logWindow: { name: "log" }, API_1484_11: driver } };
    // A window that holds an API object of its own, which findAPI does not use.
    if (opener === "own") page.API_1484_11 = { Initialize: () => "own", Terminate: () => "own" };
    return page;
  };
}

/** The arguments a SCO may pass: none, null, "", text, a number, false, a String object, an object without toString. */
const ARGS: [string, () => unknown[]][] = [
  ["no argument", () => []],
  ["null", () => [null]],
  ['""', () => [""]],
  ['"x"', () => ["x"]],
  ["0", () => [0]],
  ["false", () => [false]],
  ["a String object", () => [new String("abc")]],
  ["an empty String object", () => [new String("")]],
  ["an object with no toString", () => [Object.create(null)]],
  ['a length of "0" (!= 0 is false)', () => [{ length: "0" }]],
  ["text by toString, another by toPrimitive", () => [{ toString: () => "own text", [Symbol.toPrimitive]: () => "primitive" }]],
];

// The steps the driver's null answer (and an argument with no text) makes throw, for each function.
const SHAPED_THROWS: Record<string, number> = { Initialize: 4, Terminate: 4, Commit: 4, GetValue: 2, GetErrorString: 4, GetDiagnostic: 4 };

for (const f of ["Initialize", "Terminate", "Commit", "GetValue", "GetErrorString", "GetDiagnostic"]) {
  test(`API_13.js: ${f} tells the driver whether the argument is acceptable, and returns its result's text`, () => {
    // Eleven arguments against five answers: the second pass meets each argument with another answer.
    const log = same(
      UNITS.API13,
      apiPage(["true", true, null, 403, "text"]),
      (w, d) => {
        for (const pass of ["", " again"]) for (const [what, args] of ARGS) d.step(`${f}(${what})${pass}`, () => call(w, f, ...args()));
      },
      SHAPED_THROWS[f],
    );
    assert.ok(log.some((l) => l.startsWith(`call opener.API_1484_11.${f}(`)));
  });
}

test("API_13.js: SetValue takes the value's text, and needs both arguments", () => {
  const log = same(UNITS.API13, apiPage(["true", false, null]), (w, d) => {
    for (const [what, args] of ARGS) {
      d.step(`SetValue("cmi.location", ${what})`, () => call(w, "SetValue", "cmi.location", ...args()));
      d.step(`SetValue(${what}, "v")`, () => call(w, "SetValue", ...(args().length === 0 ? [undefined] : args()), "v"));
    }
  }, 8);
  assert.ok(log.includes('call opener.API_1484_11.SetValue("cmi.location", "abc", boolean:true) on <opener.API_1484_11>'), "a String object's text");
});

test("API_13.js: GetLastError, and the two version 1.2 functions log once between them", () => {
  const log = same(UNITS.API13, apiPage(["0", null]), (w, d) => {
    d.step("GetLastError()", () => call(w, "GetLastError"));
    d.step("GetLastError() on null", () => call(w, "GetLastError"));
    d.step("version12APISCO()", () => call(w, "version12APISCO"));
    d.step("version12APISCO() again", () => call(w, "version12APISCO"));
    d.step("version12APICP()", () => call(w, "version12APICP"));
    d.step("again, as the CP's", () => {
      w.mCalledOnce = false;
      return call(w, "version12APICP");
    });
    d.step("findAPI(anything)", () => call(w, "findAPI", 42));
  }, 1);
  assert.equal(log.filter((l) => l.startsWith('call opener.API_1484_11.doWriteLogEntry("0", number:3, "The Test Suite detected a SCO that is using SCORM Version 1.2 API Methods")')).length, 2);
});

test("API_13.js: the opener's API object is the one called, not one on the SCO's own window", () => {
  const log = same(UNITS.API13, apiPage(["true"], "own"), (w, d) => d.step("Initialize()", () => call(w, "Initialize", "")));
  assert.ok(log.includes('value "true"'));
});

test("API_13.js: a SCO window with no opener fails at load, as the original does", () => {
  const log = same(UNITS.API13, apiPage([], "null"), (w, d) => d.step("Initialize()", () => call(w, "Initialize", "")), 2);
  // At load (opener.logWindow) and again in the call (window.opener.API_1484_11).
  assert.equal(log.filter((l) => l === "threw TypeError").length, 2);
});

// Pages (.htm) ---------------------------------------------------------------------------------------------------

/**
 * A page's translation: each inline script block's function by block number, each src script's install by the
 * src as the page writes it, and each handler by its ledger key.
 */
interface PageUnit {
  path: string;
  blocks: Record<number, (g: never) => void>;
  srcs: Record<string, (g: never) => void>;
  handlers: Record<string, (this: never, g: never, event: unknown) => unknown>;
  /** The page's elements and forms from its HTML (test/lib/page-model.ts), a handler run on its own element. */
  model?: boolean;
  /**
   * Members the model's elements get by id, made fresh for each side: the stand-ins of an applet's methods, or
   * an element's DOM methods. Getters and setters stay so. `byId` gives the side's model elements, for a member
   * that changes another (an innerHTML that makes an input afresh).
   */
  elements?: (byId: (id: string) => Record<string, unknown>) => Record<string, object>;
}

/** Runs a handler of the page on an element double made from its tag's attributes (and `own`), on both sides. */
type RunHandler = (key: string, own?: Record<string, unknown>, form?: unknown, event?: unknown) => unknown;

/**
 * Runs a page scenario on both sides and compares the logs: each script block is a step of its own (an error in one
 * block does not stop the next, as in a browser), a src block running the named file's original or its install.
 */
function samePage(unit: PageUnit, page: () => PageSpec, steps: (w: Record<string, unknown>, d: PageDouble, run: RunHandler) => void, throws = 0): string[] {
  const text = original(unit.path);
  const dir = unit.path.slice(0, unit.path.lastIndexOf("/") + 1);
  const run = (side: "original" | "translation"): string[] => {
    const model = unit.model === true ? pageModel(text) : null;
    if (model !== null) for (const [id, own] of Object.entries(unit.elements?.((id) => model.byId(id)) ?? {})) Object.defineProperties(model.byId(id), Object.getOwnPropertyDescriptors(own));
    const spec = page();
    if (model !== null) spec.document = Object.assign(model.document, (spec.document as object | undefined) ?? {});
    const d = new PageDouble(spec, model === null ? [] : model.elements.map((e) => [e.name, e.element] as [string, object]));
    for (const b of scriptBlocks(text)) {
      d.step(`block ${b.block}${"src" in b ? ` (${b.src})` : ""}`, () => {
        if ("src" in b) {
          const file = new URL(b.src, "file:///" + dir).pathname.slice(1);
          if (side === "original") runOriginal(d, original(file), file);
          else (unit.srcs[b.src] as (g: unknown) => void)(d.window);
        } else if (side === "original") runOriginal(d, b.code, `${unit.path} block ${b.block}`);
        else {
          const install = unit.blocks[b.block] as ((g: unknown) => void) | undefined;
          if (install === undefined) throw new Error(`${unit.path}: no translation of block ${b.block}`);
          install(d.window);
        }
      });
    }
    const handle: RunHandler = (key, own = {}, form = null, event = undefined) => {
      const h = handler(text, key);
      let element: unknown;
      if (model !== null) {
        const at = model.elementOf(key);
        element = d.wrap(key, Object.assign(at.element, own));
        form = form ?? (at.form === null ? null : d.wrap(`form of ${key}`, at.form));
      } else element = d.wrap(`<${key}>`, { ...h.attributes, ...own });
      if (side === "original") return runOriginalHandler(d, h.code, element, form, event);
      const fn = unit.handlers[key] as ((this: unknown, g: unknown, event: unknown) => unknown) | undefined;
      if (fn === undefined) throw new Error(`${unit.path}: no translation of ${key}`);
      return fn.call(element, d.window, event);
    };
    steps(d.window, d, handle);
    return d.log;
  };
  const want = run("original");
  const got = run("translation");
  grepLog(want);
  assert.deepEqual(got, want);
  assert.equal(throwsIn(want), throws, "the steps that throw are the ones the scenario means");
  return want;
}

test("SCORTEMain.htm: its functions pass the test's calls to the instructions frame; its onload loads that frame", () => {
  const unit: PageUnit = {
    path: "TestSuite/scoRTE/SCORTEMain.htm",
    blocks: { 1: SCORTEMain.block1 },
    srcs: {},
    handlers: { "handler:frameset.onload@85": SCORTEMain.frameset_onload_85 },
  };
  const page = (): PageSpec => {
    const instructions = { writeLogEntry: () => "logged", launchSCO: () => undefined, terminateTest: () => undefined, location: { href: "about:blank" } };
    return { instructions, parent: { instructions } };
  };
  const log = samePage(unit, page, (w, d, run) => {
    d.step("writeLogEntry(2, m)", () => call(w, "writeLogEntry", 2, "m"));
    d.step("launchSCO(C:\\s.htm)", () => call(w, "launchSCO", "C:\\s.htm"));
    d.step("terminateTest(3)", () => call(w, "terminateTest", 3));
    d.step("onload", () => run("handler:frameset.onload@85"));
  });
  // A page object is named where it was first reached: the frame as the window name "instructions".
  assert.ok(log.includes('get parent.instructions = <instructions>'));
  assert.ok(log.includes('set instructions.location.href = "SCORTEInstructions.htm"'));
  assert.ok(log.includes('call instructions.writeLogEntry(number:2, "m") on <instructions>'));
});

test("SCORTETopframe.htm and aboutIntro.htm: the versions written as the page is parsed, links opened in a new window", () => {
  const opened = (): PageSpec => ({ open: (_u: unknown) => "a window", document: { write: (_t: string) => undefined } });
  const top = samePage({ path: "TestSuite/scoRTE/SCORTETopframe.htm", blocks: {}, srcs: {}, handlers: { "handler:a.onclick@91": SCORTETopframe.a_onclick_91 } }, opened, (_w, d, run) => {
    d.step("click", () => run("handler:a.onclick@91", { href: "http://host/TestSuite/scoRTE/scorteabout.htm" }));
  });
  assert.ok(top.includes('call open("http://host/TestSuite/scoRTE/scorteabout.htm")'));
  assert.ok(top.includes("value boolean:false"));
  const intro = samePage(
    {
      path: "TestSuite/scoRTE/aboutIntro.htm",
      blocks: { 2: aboutIntro.block2, 3: aboutIntro.block3 },
      srcs: { "../scripts/About.js": About.install },
      handlers: { "handler:a.onclick@172": aboutIntro.a_onclick_172 },
    },
    opened,
    (_w, d, run) => d.step("click", () => run("handler:a.onclick@172")),
  );
  assert.ok(intro.some((l) => l.startsWith('call document.write("Version 1.0 (Self Test)")')));
  assert.ok(intro.some((l) => l.startsWith('call document.write("2004 4<sup>th</sup> Edition")')));
  assert.ok(intro.includes('call open("../ComplianceMatrix.htm")'), "the attribute's own href when the double gives no other");
});

// main.htm and LogEditor.htm -----------------------------------------------------------------------------------

test("main.htm: the version and the certification note written as the page is parsed, two links opened in a new window", () => {
  const unit: PageUnit = {
    path: "TestSuite/main.htm",
    blocks: { 2: main.block2, 3: main.block3 },
    srcs: { "scripts/About.js": About.install },
    handlers: { "handler:a.onclick@70": main.a_onclick_70, "handler:a.onclick@77": main.a_onclick_77 },
  };
  const log = samePage(
    unit,
    () => ({ open: (_u: unknown) => "a window", document: { write: (_t: string) => undefined } }),
    (_w, d, run) => {
      d.step("About, as the page gives it", () => run("handler:a.onclick@70"));
      d.step("the Compliance Matrix, as the page gives it", () => run("handler:a.onclick@77"));
      d.step("About, resolved", () => run("handler:a.onclick@70", { href: "http://host/TestSuite/about.htm" }));
      d.step("the Compliance Matrix, resolved", () => run("handler:a.onclick@77", { href: "http://host/TestSuite/ComplianceMatrix.htm" }));
    },
  );
  assert.ok(log.some((l) => l.startsWith('call document.write("Version 1.0 (Self Test)")')));
  assert.ok(log.some((l) => l.startsWith("call document.write(\"<center>")), "the certification note");
  // The fault kept: the file is About.htm.
  assert.ok(log.includes('call open("about.htm")'));
  assert.ok(log.includes('call open("ComplianceMatrix.htm")'));
  assert.equal(log.filter((l) => l === "value boolean:false").length, 4, "each click cancels the link's own navigation");
});

/** LogEditor.htm in a browser with the given appVersion, its opener the log window; the text box holds `typed` if given. */
function logEditorUnit(typed?: string): PageUnit {
  return {
    path: "TestSuite/LogEditor.htm",
    model: true,
    blocks: { 1: LogEditor.block1 },
    srcs: {},
    handlers: { "handler:input.onclick@67": LogEditor.input_onclick_67 },
    elements: (): Record<string, object> => (typed === undefined ? {} : { logInput: { value: typed } }),
  };
}
const logEditorPage =
  (appVersion: string, opener: boolean = true): (() => PageSpec) =>
  () => ({
    navigator: { appVersion },
    opener: opener ? { writeLogEntry: (_t: unknown, _m: unknown) => undefined } : null,
    close: () => undefined,
  });

for (const [what, appVersion] of [
  ["IE 6", "4.0 (compatible; MSIE 6.0; Windows NT 5.1)"],
  ["Firefox 3", "5.0 (Windows; en-US)"],
] as const) {
  test(`LogEditor.htm: ${what} sends the box's text to the log as a comment and closes`, () => {
    const typed = samePage(logEditorUnit("Paused to check the SCO's log."), logEditorPage(appVersion), (_w, d, run) => d.step("Send To Log", () => run("handler:input.onclick@67")));
    assert.ok(typed.includes('call opener.writeLogEntry("6", "Paused to check the SCO\'s log.") on <opener>'));
    assert.ok(typed.includes("call close()"));
    // Untouched, the box holds the indent before its end tag (the parser drops the newline after the start tag), and that is sent.
    const untouched = samePage(logEditorUnit(), logEditorPage(appVersion), (_w, d, run) => d.step("Send To Log", () => run("handler:input.onclick@67")));
    assert.ok(untouched.includes(`call opener.writeLogEntry("6", "${" ".repeat(14)}") on <opener>`), "fourteen spaces");
  });
}

test("LogEditor.htm: with its opener gone (the log window closed), sending fails and the window stays", () => {
  for (const appVersion of ["4.0 (compatible; MSIE 6.0)", "5.0 (Windows)"]) {
    const log = samePage(logEditorUnit("x"), logEditorPage(appVersion, false), (_w, d, run) => d.step("Send To Log", () => run("handler:input.onclick@67")), 1);
    assert.ok(!log.includes("call close()"));
  }
});

/** SCOWrapper.htm's page: the opener (SCORTEInstructions.htm) with the SCO to test, the stage frame, the browser. */
function wrapperPage(appVersion: string, opener: "none" | "undefined" | { scoToTest: string; href: string }): () => PageSpec {
  return () => {
    const stagearea = { location: { href: "about:blank" } };
    const o =
      opener === "none" ? null : opener === "undefined" ? undefined : { scoToTest: opener.scoToTest, location: { href: opener.href }, logWindow: {}, API_1484_11: { Initialize: () => "true", doWriteLogEntry: (_l: unknown, _t: unknown, _m: unknown) => undefined } };
    const page: PageSpec = {
      navigator: { appVersion },
      top: { opener: o },
      parent: { frames: { stagearea } },
      stagearea,
      alert: (_m: string) => undefined,
      opener: o === undefined ? null : o,
    };
    return page;
  };
}

const wrapperUnit: PageUnit = {
  path: "TestSuite/scoRTE/SCOWrapper.htm",
  blocks: { 2: SCOWrapper.block2 },
  srcs: { "../css/API_13.js": API13.install },
  handlers: { "handler:frameset.onload@172": SCOWrapper.frameset_onload_172 },
};

// Each case, and how many of its steps throw: API_13.js's load with no opener, and IE reading a null opener.
const WRAPPERS: [string, string, Parameters<typeof wrapperPage>[1], number][] = [
  ["today's browser (5.x), a SCO picked", "5.0 (Windows NT 10.0; Win64; x64)", { scoToTest: "C:\\fakepath\\a\\sco.htm", href: "http://host/i.htm" }, 0],
  ["today's browser, no SCO", "5.0 (Windows)", { scoToTest: "", href: "http://host/i.htm" }, 0],
  ["today's browser, no opener", "5.0 (Windows)", "none", 1],
  ["today's browser, top.opener undefined", "5.0 (Windows)", "undefined", 1],
  ["IE 6, a SCO picked", "4.0 (compatible; MSIE 6.0; Windows NT 5.1)", { scoToTest: "C:\\a\\sco.htm", href: "http://host/i.htm" }, 0],
  ["IE 6, no SCO", "4.0 (compatible; MSIE 6.0)", { scoToTest: "", href: "http://host/i.htm" }, 0],
  ["IE 6, an opener with no page", "4.0 (compatible; MSIE 6.0)", { scoToTest: "x", href: "" }, 0],
  ["IE 6, top.opener undefined", "4.0 (compatible; MSIE 6.0)", "undefined", 1],
  ["IE 6, top.opener null (fails reading its location)", "4.0 (compatible; MSIE 6.0)", "none", 2],
];

for (const [what, appVersion, opener, throws] of WRAPPERS) {
  test(`SCOWrapper.htm: onload for ${what}`, () => {
    const log = samePage(wrapperUnit, wrapperPage(appVersion, opener), (w, d, run) => {
      d.step("onload", () => run("handler:frameset.onload@172"));
      if (opener !== "none" && opener !== "undefined") {
        d.step("the SCO calls Initialize", () => (w.API_1484_11 as { Initialize(p: string): unknown }).Initialize(""));
        d.step("a SCORM 1.2 SCO calls LMSInitialize", () => (w.API as { LMSInitialize(p: string): unknown }).LMSInitialize(""));
      }
    }, throws);
    assert.ok(log.some((l) => l.startsWith("  API_1484_11 = {Initialize: function,")), "the API object made");
  });
}

test("SCOWrapper.htm: the file URL replaces only the first backslash", () => {
  const log = samePage(wrapperUnit, wrapperPage("5.0", { scoToTest: "C:\\fakepath\\a\\sco.htm", href: "h" }), (_w, d, run) => d.step("onload", () => run("handler:frameset.onload@172")));
  assert.ok(log.includes("get parent.frames.stagearea = <stagearea>"));
  assert.ok(log.includes('set stagearea.location = "file://C:/fakepath\\\\a\\\\sco.htm"'));
});

// The data-entry windows SCORTEInstructions.htm opens ----------------------------------------------------------

/** One of the data-entry windows: its opener (SCORTEInstructions.htm), which validates and takes the collection. */
function entryPage(validDates: boolean[] = []): () => PageSpec {
  return () => {
    let i = 0;
    return {
      alert: (_m: string) => undefined,
      opener: {
        validateDateTime: (_v: unknown) => validDates[i++ % Math.max(validDates.length, 1)] ?? false,
        doneAddingDataMap: () => undefined,
        doneAddingComments: () => undefined,
        doneAddingObjective: () => undefined,
      },
    };
  };
}

/** Sets form fields as a person types them: through the page's own document, on both sides alike. */
const fill = (w: Record<string, unknown>, values: Record<string, string>): void => {
  const doc = w.document as { getElementById(id: string): { value: string } };
  for (const [id, v] of Object.entries(values)) doc.getElementById(id).value = v;
};

test("ADL_Data_UI.htm: data maps checked, collected and handed to the opener", () => {
  const unit: PageUnit = {
    path: "TestSuite/scoRTE/ADL_Data_UI.htm",
    model: true,
    blocks: { 2: ADLDataUI.block2 },
    srcs: { "../scripts/EmulationCode.js": EmulationCode.install },
    handlers: { "handler:input.onclick@192": ADLDataUI.input_onclick_192, "handler:input.onclick@198": ADLDataUI.input_onclick_198 },
  };
  const log = samePage(unit, entryPage(), (w, d, run) => {
    d.step("Set with nothing typed (the selects start at true)", () => run("handler:input.onclick@192"));
    for (const values of [
      { datamap_id: "", datamap_read: "", datamap_write: "" },
      { datamap_id: "m1", datamap_read: "", datamap_write: "false" },
      { datamap_id: "m1", datamap_read: "true", datamap_write: "" },
      { datamap_id: "m1", datamap_read: "true", datamap_write: "false" },
      { datamap_id: "m2", datamap_read: "false", datamap_write: "true" },
    ]) {
      d.step(`Set ${JSON.stringify(values)}`, () => {
        fill(w, values);
        return run("handler:input.onclick@192");
      });
    }
    d.step("Done", () => run("handler:input.onclick@198"));
  });
  assert.ok(log.includes('set opener.datamapData = "[5i]m1[6a]true<>false[EODM][5i]m2[6a]false<>true[EODM]"'));
  assert.ok(log.some((l) => l.startsWith('call alert("The following errors were encountered:\\nThe DataMap Identifier is required\\nThe Read Shared Data')));
});

test("CommentsFromLMS_UI.htm: comments added when the opener accepts the time stamp", () => {
  const unit: PageUnit = {
    path: "TestSuite/scoRTE/CommentsFromLMS_UI.htm",
    model: true,
    blocks: { 2: CommentsFromLMSUI.block2 },
    srcs: { "../scripts/EmulationCode.js": EmulationCode.install },
    handlers: { "handler:input.onclick@171": CommentsFromLMSUI.input_onclick_171, "handler:input.onclick@177": CommentsFromLMSUI.input_onclick_177 },
  };
  const log = samePage(unit, entryPage([false, true, true]), (w, d, run) => {
    for (const values of [
      { comment: "c0", location: "l0", timestamp: "bad" },
      { comment: "c1", location: "l1", timestamp: "2009-04-07T12:00:00" },
      { comment: "", location: "", timestamp: "2009" },
    ]) {
      d.step(`Add ${JSON.stringify(values)}`, () => {
        fill(w, values);
        return run("handler:input.onclick@171");
      });
    }
    d.step("Done", () => run("handler:input.onclick@177"));
  });
  assert.ok(log.includes('set opener.commentsFromLMS = "[1c]c1[2l]l1[3t]2009-04-07T12:00:00[EOC][1c][2l][3t]2009[EOC]"'));
  assert.ok(log.includes('call opener.validateDateTime("bad") on <opener>'));
});

test("Objectives_UI.htm: objectives checked as JavaScript compares text with numbers, collected, handed back", () => {
  const unit: PageUnit = {
    path: "TestSuite/scoRTE/Objectives_UI.htm",
    model: true,
    blocks: { 2: ObjectivesUI.block2 },
    srcs: { "../scripts/EmulationCode.js": EmulationCode.install },
    handlers: { "handler:input.onclick@194": ObjectivesUI.input_onclick_194, "handler:input.onclick@200": ObjectivesUI.input_onclick_200 },
  };
  const log = samePage(unit, entryPage(), (w, d, run) => {
    for (const [id, score, status] of [
      ["", "0.5", ""],
      ["o1", "2", "passed"],
      ["o1", "-1.5", "passed"],
      ["o1", "abc", "passed"],
      ["", "abc", "failed"],
      ["o1", "1.0", "passed"],
      ["o2", "", "unknown"],
      ["o3", " ", ""],
      ["o4", "-1", "failed"],
    ]) {
      d.step(`Add ${id}/${JSON.stringify(score)}/${status}`, () => {
        fill(w, { obj_id: id, obj_scaled_score: score, obj_success_status: status });
        return run("handler:input.onclick@194");
      });
    }
    d.step("Done", () => run("handler:input.onclick@200"));
  });
  assert.ok(log.includes('set opener.objectivesData = "[4i]o1[5c]1.0[6u]passed[EOO][4i]o2[5c][6u]unknown[EOO][4i]o3[5c] [6u][EOO][4i]o4[5c]-1[6u]failed[EOO]"'), "an empty and a blank score let through");
});

// Log.htm -------------------------------------------------------------------------------------------------------

/** What one side's page timers were given, in order: a browser runs each text later, in the window's scope. */
let timers: unknown[] = [];

/** The log page: a browser of one user agent, a fixed clock, a window.open and a setTimeout that keeps its text. */
function logPage(userAgent: string, clock: [month: number, date: number, hour: number, min: number]): () => PageSpec {
  return () => {
    timers = [];
    class FixedDate {
      getHours(): number {
        return clock[2];
      }
      getMinutes(): number {
        return clock[3];
      }
      getMonth(): number {
        return clock[0];
      }
      getDate(): number {
        return clock[1];
      }
    }
    return {
      navigator: { userAgent },
      alert: (_m: string) => undefined,
      open: (_u: unknown, _n: unknown, _f: unknown) => "a window",
      setTimeout: (code: unknown, _delay: unknown) => {
        timers.push(code);
        return timers.length;
      },
      Date: FixedDate,
    };
  };
}

/** The applet's stand-in (src/org/adl/logging/LogManagerInterfaceApplet.ts), and the log's div, holding what is written. */
const logElements = (): Record<string, object> => {
  const applet = (): object => ({
    getPath: () => "C:/ADL/TestSuite/",
    getADLTitle: () => "Advanced Distributed Learning (ADL)",
    getSCORMTitle: () => "SCORM 2004 4th Edition",
    getTSTitle: () => "Test Suite Version 1.0",
    getTestLogTitle: () => "Test Log",
    writeEnvInfo: (_v: unknown, _n: unknown, _ok: unknown) => undefined,
    saveLogContentIE: (_c: unknown, _n: unknown) => undefined,
    saveLog: () => undefined,
  });
  let html = "";
  return {
    NNlogInterface: applet(),
    logInterface: applet(),
    logText: {
      insertAdjacentHTML: (_where: string, h: string) => {
        html += h;
      },
      insertAdjacentText: (_where: string, text: string) => {
        html += text.replace(/&/g, "&amp;").replace(/</g, "&lt;");
      },
      scrollIntoView: (_top: boolean) => undefined,
      get innerHTML(): string {
        return html;
      },
    },
  };
};

const logUnit: PageUnit = {
  path: "TestSuite/Log.htm",
  model: true,
  elements: logElements,
  blocks: { 3: Log.block3 },
  srcs: { "./scripts/EmulationCode.js": EmulationCode.install, "./scripts/BrowserDetect.js": BrowserDetect.install },
  handlers: { "handler:body.onload@355": Log.body_onload_355, "handler:a.onclick@404": Log.a_onclick_404 },
};

/** The timer fires: its text runs in the window's scope, on each side the window's own displayInterface. */
const fire = (d: PageDouble): void => {
  const code = timers.shift();
  runOriginal(d, String(code), "timer");
};

const FOURTH = "SCORM 2004 4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;/sup&gt; Edition, 4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;/sup&gt;";

test("Log.htm: saves before the applet is found fail; onload, timer, title, lines, save and the legend", () => {
  const log = samePage(logUnit, logPage("Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.9.0.5) Gecko/2008120122 Firefox/3.0.5", [3, 7, 10, 5]), (w, d, run) => {
    d.step("doSaveLog before the timer", () => call(w, "doSaveLog"));
    d.step("saveLog before the timer", () => call(w, "saveLog"));
    d.step("onload", () => run("handler:body.onload@355"));
    d.step("the timer fires", () => fire(d));
    d.step("setUp", () => call(w, "setUp"));
    d.step("setUp again: the text started afresh", () => call(w, "setUp"));
    for (const [type, msg] of [
      [1, "a line"],
      [6, "a <b>separator</b> & more"],
      ["6", "a separator by its text"],
      [2, "<hr />"],
      [6, "<hr />"],
      [3, FOURTH],
      [3, "4&lt;sup style=&quot;font-size:0x8em;&quot;&gt;th&lt;/sup&gt;"],
      [3, "4<sup>th</sup> already"],
    ] as [unknown, string][]) {
      d.step(`writeLogEntry(${JSON.stringify(type)}, ${JSON.stringify(msg)})`, () => call(w, "writeLogEntry", type, msg));
    }
    d.step("saveLog", () => call(w, "saveLog"));
    d.step("doSaveLog", () => call(w, "doSaveLog"));
    d.step("editLog", () => call(w, "editLog"));
    d.step("legendLog", () => call(w, "legendLog"));
    // A browser gives a link's href resolved against the page.
    d.step("the legend link", () => run("handler:a.onclick@404", { href: "http://host/TestSuite/LogLegend.htm" }));
  }, 2);
  assert.ok(log.includes('call setTimeout("displayInterface();", number:100)'), "the timer is given text");
  assert.ok(log.includes("get #NNlogInterface.getPath = <#NNlogInterface.getPath>"), "outside IE, the outer object");
  assert.ok(log.some((l) => l.startsWith('  navTempText = "') && l.endsWith('<body>\\n undefined"')), "setUp ends with undefined");
  assert.ok(log.some((l) => l.startsWith('call #NNlogInterface.saveLogContentIE("<html>') && l.endsWith('"TestLog_4_7_105") on <#NNlogInterface>')), "the name unpadded");
  assert.ok(log.some((l) => l.includes("4<sup>th</sup> Edition, 4<sup>th</sup></tr></table>")), "every 4th mark replaced");
  assert.ok(log.some((l) => l.includes('"<table width=\\"600\\"><tr>4<sup>th</sup></tr></table>\\n"')), "the regular expression's . matches x");
  assert.ok(log.includes('call open("LogLegend.htm", "LogLegend", "height=325, width=420")'));
  assert.ok(log.includes('call open("http://host/TestSuite/LogLegend.htm", "LogLegend", "height=325,width=420")'));
  assert.ok(log.filter((l) => l === "threw TypeError").length === 2, "both saves fail before the timer");
});

test("Log.htm: in IE the inner object is the applet, and a save on a later day at 14:30", () => {
  const log = samePage(logUnit, logPage("Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1; SV1)", [11, 31, 14, 30]), (w, d, run) => {
    d.step("onload", () => run("handler:body.onload@355"));
    d.step("the timer fires", () => fire(d));
    d.step("writeLogEntry(0, m)", () => call(w, "writeLogEntry", 0, "m"));
    d.step("saveLog", () => call(w, "saveLog"));
    d.step("doSaveLog", () => call(w, "doSaveLog"));
  });
  assert.ok(log.includes("get #logInterface.getPath = <#logInterface.getPath>"));
  assert.ok(log.some((l) => l.endsWith('"TestLog_12_31_1430") on <#logInterface>')));
});

test("Log.htm: the model keeps a style attribute as declarations, and skips commented-out tags", () => {
  const model = pageModel(original("TestSuite/Log.htm"));
  assert.deepEqual(model.byId("logbuttons").style, { visibility: "visible" });
  const commented = pageModel('<body><!-- <div id="x" title="old"></div> --><div id="x" title="new"></div></body>');
  assert.equal(commented.byId("x").title, "new");
});

test("Log.htm: a browser it does not support is told so at load, and the log still starts", () => {
  const chrome = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const log = samePage(logUnit, logPage(chrome, [0, 1, 9, 0]), (w, d, run) => {
    d.step("onload", () => run("handler:body.onload@355"));
    d.step("the timer fires", () => fire(d));
    d.step("writeLogEntry(1, m)", () => call(w, "writeLogEntry", 1, "m"));
    d.step("saveLog", () => call(w, "saveLog"));
  });
  assert.equal(log.filter((l) => l.startsWith("call alert(")).length, 2, "DetectBrowser and initializeTest each ask");
  assert.ok(log.some((l) => l.endsWith('"TestLog_1_1_90") on <#NNlogInterface>')));
});

// SCORTEInstructions.htm --------------------------------------------------------------------------------------

/** The instructions frame: a browser of one user agent, the SCO test's frames, a fixed clock, and confirm's answers. */
function instructionsPage(userAgent: string, confirms: boolean[] = [], top: object | null = null): () => PageSpec {
  return () => {
    timers = [];
    let asked = 0;
    class FixedDate {
      toLocaleString(): string {
        return "Tuesday, April 07, 2009 10:05:00 AM";
      }
    }
    return {
      navigator: { userAgent },
      alert: (_m: string) => undefined,
      confirm: (_m: string) => confirms[asked++] ?? false,
      open: (_u: unknown, _n: unknown, _f: unknown) => ({ close: () => undefined }),
      setTimeout: (code: unknown, _delay: unknown) => {
        timers.push(code);
        return timers.length;
      },
      focus: () => undefined,
      top: top ?? { frames: [{ name: "topframe" }, { name: "instructions" }, { name: "log" }] },
      Date: FixedDate,
    };
  };
}

/**
 * The driver's stand-in (src/org/adl/testsuite/rte/sco/SCORTEDriver.ts): its checks answer as the data model's
 * would for the values the scenarios type, and its file input is a saved list. The rows scroll; scoLocDiv's
 * innerHTML makes the file input afresh, so its value is empty again.
 */
const instructionElements = (byId: (id: string) => Record<string, unknown>): Record<string, object> => {
  const driver = (): object => ({
    setIsBrowserNetscape: (_n: unknown) => undefined,
    abortSCOTest: () => undefined,
    checkDurationType: (v: unknown) => typeof v === "string" && /^P(\d+Y)?(\d+M)?(\d+D)?(T(\d+H)?(\d+M)?(\d+(\.\d+)?S)?)?$/.test(v) && v !== "P" && !v.endsWith("T"),
    checkTimeSpanType: (v: unknown) => typeof v === "string" && /^\d{4}(-\d{2}(-\d{2}(T\d{2}(:\d{2}(:\d{2})?)?)?)?)?$/.test(v),
    setTestIDInfo: (_d: unknown, _n: unknown, _v: unknown, _w: unknown) => undefined,
    startTest: (..._args: unknown[]) => undefined,
    endTest: (_a: unknown, _b: unknown, _c: unknown) => undefined,
    doWriteLogEntry: (_l: unknown, _t: unknown, _m: unknown) => undefined,
    doFileOutput: (_p: unknown, _s: unknown) => undefined,
    doFileInput: (_p: unknown) => "C:\\scos\\b.htm,C:\\scos\\c|d|e.htm,,file:///C:/f.htm,",
  });
  let html = '<input size="40" type="file" id="fileLoc" name="fileLoc" />';
  const row = (): object => ({ scrollIntoView: () => undefined });
  return {
    NNAPIImplementation: driver(),
    APIImplementation: driver(),
    row_step_2: row(),
    row_step_3: row(),
    row_step_4: row(),
    scoLocDiv: {
      get innerHTML(): string {
        return html;
      },
      set innerHTML(h: string) {
        html = h;
        byId("fileLoc").value = "";
      },
    },
  };
};

const instructionsUnit: PageUnit = {
  path: "TestSuite/scoRTE/SCORTEInstructions.htm",
  model: true,
  elements: instructionElements,
  blocks: { 3: SI.block3 },
  srcs: { "../scripts/EmulationCode.js": EmulationCode.install, "../scripts/BrowserDetect.js": BrowserDetect.install },
  handlers: {
    "handler:body.onload@1155": SI.body_onload_1155,
    "handler:body.onunload@1155": SI.body_onunload_1155,
    "handler:a.onclick@1231": SI.a_onclick_1231,
    "handler:input.onclick@1306": SI.input_onclick_1306,
    "handler:input.onclick@1375": SI.input_onclick_1375,
    "handler:input.onclick@1408": SI.input_onclick_1408,
    "handler:input.onclick@1414": SI.input_onclick_1414,
    "handler:input.onclick@1427": SI.input_onclick_1427,
    "handler:input.onclick@1526": SI.input_onclick_1526,
    "handler:input.onclick@1564": SI.input_onclick_1564,
    "handler:input.onclick@1579": SI.input_onclick_1579,
    "handler:input.onclick@1651": SI.input_onclick_1651,
    "handler:input.onclick@1694": SI.input_onclick_1694,
    "handler:input.onclick@1697": SI.input_onclick_1697,
    "handler:input.onclick@1706": SI.input_onclick_1706,
  },
};

const FIREFOX3 = "Mozilla/5.0 (Windows; U; Windows NT 5.1; en-US; rv:1.9.0.5) Gecko/2008120122 Firefox/3.0.5";
const IE6 = "Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1; SV1)";

/** The handlers by what a tester clicks. */
const CLICK = {
  continue1: "handler:input.onclick@1306",
  addToList: "handler:input.onclick@1375",
  saveList: "handler:input.onclick@1408",
  clearList: "handler:input.onclick@1414",
  continue2: "handler:input.onclick@1427",
  comment1: "handler:input.onclick@1526",
  objective1: "handler:input.onclick@1564",
  datamap1: "handler:input.onclick@1579",
  continue3: "handler:input.onclick@1651",
  begin: "handler:input.onclick@1694",
  end: "handler:input.onclick@1697",
  finish: "handler:input.onclick@1706",
};

test("SCORTEInstructions.htm: a tester's whole run of several SCOs outside IE, with every check refusing first", () => {
  const log = samePage(instructionsUnit, instructionsPage(FIREFOX3, [false, true]), (w, d, run) => {
    d.step("onload", () => run("handler:body.onload@1155"));
    d.step("the timer fires", () => fire(d));
    d.step("the driver has loaded", () => call(w, "loadComplete"));
    d.step("step 1", () => {
      fill(w, { pname: "Sample SCO", pversion: "1.0", pvname: "ADL" });
      return run(CLICK.continue1);
    });
    d.step("step 2 with no SCO listed", () => run(CLICK.continue2));
    d.step("a SCO added", () => {
      fill(w, { fileLoc: "C:\\scos\\a,1,2.htm" });
      return run(CLICK.addToList);
    });
    d.step("Add to List with nothing chosen", () => run(CLICK.addToList));
    d.step("a saved list added", () => {
      fill(w, { fileLoc: "C:\\lists\\scos.txt" });
      return run(CLICK.addToList);
    });
    d.step("a .txt name too short to be one", () => {
      fill(w, { fileLoc: "txt" });
      return run(CLICK.addToList);
    });
    for (const timeout of ["abc", "-1", ""]) {
      d.step(`step 2 with a time-out of ${JSON.stringify(timeout)}`, () => {
        fill(w, { inittimeout: timeout });
        return run(CLICK.continue2);
      });
    }
    d.step("Save The List with no file named", () => run(CLICK.saveList));
    d.step("Save The List to a file, not confirmed, then confirmed", () => {
      fill(w, { fileLoc: "C:\\lists\\out.txt" });
      run(CLICK.saveList);
      fill(w, { fileLoc: "C:\\lists\\out.txt" });
      return run(CLICK.saveList);
    });
    d.step("Save The List to a file named txt: taken as a .txt file, not confirmed", () => {
      fill(w, { fileLoc: "txt" });
      return run(CLICK.saveList);
    });
    d.step("the list typed with blank and Windows lines", () => fill(w, { ListOfSCOs: "C:\\x.htm\r\n\r\n\nC:\\y,z,w.htm\r\n" }));
    d.step("step 2 with a straggler in the file box", () => {
      fill(w, { inittimeout: "30", fileLoc: "C:\\scos\\last.htm" });
      return run(CLICK.continue2);
    });
    d.step("step 3 refused on every field", () => {
      fill(w, { f_scaledscore: "2", f_maxtimeallowed: "1 hour", f_completionthreshold: "x" });
      return run(CLICK.continue3);
    });
    d.step("step 3 refused on the ranges", () => {
      fill(w, { f_scaledscore: "-1.5", f_maxtimeallowed: "", f_completionthreshold: "1.5" });
      return run(CLICK.continue3);
    });
    d.step("step 3 refused on a not-a-number score", () => {
      fill(w, { f_scaledscore: "abc", f_completionthreshold: "-0.1" });
      return run(CLICK.continue3);
    });
    d.step("comments window opened and done", () => {
      run(CLICK.comment1);
      return call(w, "doneAddingComments");
    });
    d.step("objectives window opened and done", () => {
      run(CLICK.objective1);
      return call(w, "doneAddingObjective");
    });
    d.step("data map window opened and done", () => {
      run(CLICK.datamap1);
      return call(w, "doneAddingDataMap");
    });
    for (const time of ["", "2009-04-07T10:05:00", "yesterday"]) {
      d.step(`validateDateTime(${JSON.stringify(time)})`, () => call(w, "validateDateTime", time));
    }
    d.step("step 3 accepted", () => {
      fill(w, {
        f_studentid: "u2",
        f_studentname: "Jane Learner",
        f_creditflag: "no-credit",
        f_lessonmodeflag: "browse",
        f_launchdata: "start=3",
        f_scaledscore: "0.5",
        f_maxtimeallowed: "PT1H30M",
        f_timelimitaction: "exit,message",
        f_completionthreshold: "0.8",
      });
      return run(CLICK.continue3);
    });
    d.step("data the other windows handed back", () => {
      w.commentsFromLMS = "[1c]c[2l]l[3t]2009[EOC]";
      w.objectivesData = "[4i]o1[5c]0.5[6u]passed[EOO]";
      w.datamapData = "[5i]m1[6a]true<>false[EODM]";
    });
    d.step("Launch SCO", () => run(CLICK.begin));
    d.step("the driver launches the first SCO", () => call(w, "launchSCO", "C:\\scos\\a,1,2.htm", "0"));
    d.step("the driver writes to the log", () => call(w, "writeLogEntry", "0", "2", "Initialize passed"));
    d.step("confirmQuit while testing", () => call(w, "confirmQuit"));
    d.step("the driver launches the next SCO", () => call(w, "launchSCO", "C:\\scos\\b.htm", "2"));
    d.step("the driver ends the SCO", () => call(w, "terminateTest", "0"));
    d.step("confirmQuit when complete", () => call(w, "confirmQuit"));
    d.step("Complete Test", () => run(CLICK.end));
    d.step("the timer fires", () => fire(d));
    d.step("step 4", () => call(w, "step4"));
    d.step("step 3 for the next SCO: Launch SCO enabled now", () => run(CLICK.continue3));
    d.step("endTest(\"true\") as text: not == true; the next SCO, no terminate", () => {
      w.finishedCalled = false;
      return call(w, "endTest", "true");
    });
    d.step("endTest(1), with no terminate", () => {
      w.finishedCalled = false;
      return call(w, "endTest", 1);
    });
    d.step("endTest(false) past the last SCO", () => call(w, "endTest", false));
    d.step("the last SCO ended", () => {
      w.finishedCalled = true;
      w.currentSCO = (w.totalNumberOfSCOs as number) - 1;
      return call(w, "endTest", false);
    });
    d.step("the last SCO ended again, not finished", () => {
      w.finishedCalled = false;
      w.currentSCO = (w.totalNumberOfSCOs as number) - 1;
      return call(w, "endTest", true);
    });
    d.step("Launch SCO when every SCO is done: nothing started", () => run(CLICK.begin));
    d.step("Launch SCO with a blank entry in the script's list, the fields emptied by step 4", () => {
      w.scoArray = ["C:\\p.htm", "", "C:\\q.htm"];
      w.currentSCO = 0;
      return run(CLICK.begin);
    });
    d.step("both timers fire", () => {
      fire(d);
      return fire(d);
    });
    for (const loc of ["C:\\a\\b.htm", "plain.htm", "\\\\server\\share\\c.htm"]) {
      d.step(`fixString(${JSON.stringify(loc)})`, () => call(w, "fixString", loc));
    }
    d.step("Clear The List", () => {
      w.scoArray = ["kept by the script"];
      return run(CLICK.clearList);
    });
    d.step("Save The List, now empty", () => run(CLICK.saveList));
    d.step("Abort Test", () => run(CLICK.finish));
    d.step("onunload after the abort", () => run("handler:body.onunload@1155"));
    d.step("the About link", () => run("handler:a.onclick@1231", { href: "http://host/TestSuite/scoRTE/scorteabout.htm#multSCO" }));
  });
  assert.ok(log.includes('call setTimeout("API_1484_11.setIsBrowserNetscape(Netscape)", number:20)'));
  assert.ok(log.includes("call #NNAPIImplementation.setIsBrowserNetscape(boolean:false) on <#NNAPIImplementation>"), "the timer's text found the driver");
  const started = log.find((l) => l.startsWith("call #NNAPIImplementation.startTest("));
  assert.ok(started !== undefined && started.includes('y|z,w.htm,') && !started.includes("\\r") && !started.includes("\\n"), "the typed list: its comma made a bar, its line ends gone");
  assert.ok(
    started.includes('"30", "u2", "Jane Learner", "no-credit", "browse", "start=3", "[1c]c[2l]l[3t]2009[EOC]", "[4i]o1[5c]0.5[6u]passed[EOO]", "[5i]m1[6a]true<>false[EODM]", "0.5", "PT1H30M", "exit,message", "0.8")'),
    "the initialization data in the driver's order",
  );
  assert.ok(log.includes('call #NNAPIImplementation.setTestIDInfo("Tuesday, April 07, 2009 10:05:00 AM", "Sample SCO", "1.0", "ADL") on <#NNAPIImplementation>'));
  const saved = log.find((l) => l.startsWith("call #NNAPIImplementation.doFileOutput("));
  assert.ok(saved !== undefined && saved.includes("a|1,2.htm,") && saved.includes("c|d|e.htm,"), "the first comma of each made a bar again");
  assert.equal(saved.split("file:///C:/f.htm,").length, 3, "the three-letter name \"txt\" passed as a .txt file and loaded the saved list again");
  assert.ok(log.includes('call alert("You must select at least one SCO to save a .txt file.")'));
  assert.ok(log.includes('call setTimeout("API_1484_11.endTest(true, false, true)", number:100)'));
  assert.ok(log.includes('call setTimeout("API_1484_11.endTest(false, false, false)", number:100)'));
  assert.ok(log.some((l) => l.startsWith("  scoToTest = ") && l.endsWith('b.htm"')), "scoToTest lands on the window");
});

test("SCORTEInstructions.htm: in IE the inner object is the driver, the list is not wrapped, and leaving unannounced aborts", () => {
  const log = samePage(instructionsUnit, instructionsPage(IE6), (w, d, run) => {
    d.step("onload", () => run("handler:body.onload@1155"));
    d.step("the timer fires", () => fire(d));
    d.step("Abort Test before any SCO", () => run(CLICK.finish));
    d.step("onunload, the abort flag cleared", () => {
      w.isTestAborted = false;
      return run("handler:body.onunload@1155");
    });
  });
  assert.ok(log.includes('set #ListOfSCOs.wrap = "off"'));
  assert.ok(log.includes("call #APIImplementation.abortSCOTest() on <#APIImplementation>"));
});

test("SCORTEInstructions.htm: before onload no driver is known, and a frame with no frames fails the load after the declarations", () => {
  samePage(instructionsUnit, instructionsPage(FIREFOX3), (w, d, run) => {
    d.step("Abort Test before onload", () => run(CLICK.finish));
    d.step("onunload before onload", () => run("handler:body.onunload@1155"));
    d.step("validateDateTime before onload", () => call(w, "validateDateTime", "2009"));
    d.step("Complete Test with no SCO window", () => run(CLICK.end));
  }, 3);
  const log = samePage(instructionsUnit, instructionsPage(FIREFOX3, [], {}), (w, d) => {
    d.step("the functions are there", () => typeof w.startTest);
  }, 1);
  assert.ok(log.includes("threw TypeError"));
  assert.ok(log.includes("  scoWin = undefined:undefined"), "declared before the statement that threw");
  assert.ok(log.includes('value "function"'));
});
