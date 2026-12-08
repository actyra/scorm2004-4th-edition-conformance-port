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
import { PageDouble, runOriginal, type PageSpec } from "./lib/page-double.ts";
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

/** Runs a scenario on both sides and compares the logs. */
function same(unit: Unit, page: () => PageSpec, steps: (w: Record<string, unknown>, d: PageDouble) => void): string[] {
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
  assert.deepEqual(got, want);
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

for (const f of ["Initialize", "Terminate", "Commit", "GetValue", "GetErrorString", "GetDiagnostic"]) {
  test(`API_13.js: ${f} tells the driver whether the argument is acceptable, and returns its result's text`, () => {
    const log = same(UNITS.API13, apiPage(["true", true, null, 403, "text"]), (w, d) => {
      for (const [what, args] of ARGS) d.step(`${f}(${what})`, () => call(w, f, ...args()));
    });
    assert.ok(log.some((l) => l.startsWith(`call opener.API_1484_11.${f}(`)));
  });
}

test("API_13.js: SetValue takes the value's text, and needs both arguments", () => {
  const log = same(UNITS.API13, apiPage(["true", false, null]), (w, d) => {
    for (const [what, args] of ARGS) {
      d.step(`SetValue("cmi.location", ${what})`, () => call(w, "SetValue", "cmi.location", ...args()));
      d.step(`SetValue(${what}, "v")`, () => call(w, "SetValue", ...(args().length === 0 ? [undefined] : args()), "v"));
    }
  });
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
  });
  assert.equal(log.filter((l) => l.startsWith('call opener.API_1484_11.doWriteLogEntry("0", number:3, "The Test Suite detected a SCO that is using SCORM Version 1.2 API Methods")')).length, 2);
});

test("API_13.js: the opener's API object is the one called, not one on the SCO's own window", () => {
  const log = same(UNITS.API13, apiPage(["true"], "own"), (w, d) => d.step("Initialize()", () => call(w, "Initialize", "")));
  assert.ok(log.includes('value "true"'));
});

test("API_13.js: a SCO window with no opener fails at load, as the original does", () => {
  const log = same(UNITS.API13, apiPage([], "null"), (w, d) => d.step("Initialize()", () => call(w, "Initialize", "")));
  // At load (opener.logWindow) and again in the call (window.opener.API_1484_11).
  assert.equal(log.filter((l) => l === "threw TypeError").length, 2);
});
