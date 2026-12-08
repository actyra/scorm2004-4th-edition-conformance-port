// Writes oracle/plants/page-scripts.json, run against test/page-scripts.test.ts: plants for the statements of
// the translated page scripts (D2): BrowserDetect.js, About.js, EmulationCode.js, API_13.js and the scripts of
// SCORTEMain.htm, SCORTETopframe.htm, aboutIntro.htm, SCOWrapper.htm, the three data-entry pages, Log.htm and
// SCORTEInstructions.htm (its plants in plants-page-scripts-instructions.mjs), main.htm and LogEditor.htm, with
// src/pages/declare.ts, including the JavaScript
// semantics a translation could be tempted to "fix" (string < number, the faults kept).
// Checks that every "from" occurs exactly once in its file.
// Run from port/: node scripts/plants-page-scripts.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { instructionsPlants } from "./plants-page-scripts-instructions.mjs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const b = p("src/pages/TestSuite/scripts/BrowserDetect.ts");
const a = p("src/pages/TestSuite/scripts/About.ts");
const e = p("src/pages/TestSuite/scripts/EmulationCode.ts");
const api = p("src/pages/TestSuite/css/API_13.ts");
const main = p("src/pages/TestSuite/scoRTE/SCORTEMain.ts");
const topf = p("src/pages/TestSuite/scoRTE/SCORTETopframe.ts");
const intro = p("src/pages/TestSuite/scoRTE/aboutIntro.ts");
const wrap = p("src/pages/TestSuite/scoRTE/SCOWrapper.ts");
// The three data-entry pages share function names, so their plants are named with the page.
const named = (page, file) => (name, from, to) => p(file)(`${page} ${name}`, from, to);
const dm = named("ADL_Data_UI", "src/pages/TestSuite/scoRTE/ADL_Data_UI.ts");
const cm = named("CommentsFromLMS_UI", "src/pages/TestSuite/scoRTE/CommentsFromLMS_UI.ts");
const ob = named("Objectives_UI", "src/pages/TestSuite/scoRTE/Objectives_UI.ts");
const lg = named("Log", "src/pages/TestSuite/Log.ts");
const dc = p("src/pages/declare.ts");
const sm = named("main", "src/pages/TestSuite/main.ts");
const le = named("LogEditor", "src/pages/TestSuite/LogEditor.ts");
// The functions with the same shape (Initialize, Terminate, Commit) are planted one by one, each in its own text.
const shaped = (fn) => [
  api(`${fn}: null accepted`, R`    result = api13.${fn}(iInParameter, false);`, R`    result = api13.${fn}(iInParameter, iInParameter === null);`),
  api(`${fn}: always accepted`, R`    result = api13.${fn}(iInParameter, false);`, R`    result = api13.${fn}(iInParameter, true);`),
  api(`${fn}: never accepted`, R`    result = api13.${fn}(iInParameter, true);`, R`    result = api13.${fn}(iInParameter, false);`),
  api(`${fn}: result not as text`, R`  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:${fn === "Commit" ? "GetLastError" : fn === "Initialize" ? "Terminate" : "GetValue"}`, R`  return result as string;
}

// @port js:TestSuite/css/API_13.js#function:${fn === "Commit" ? "GetLastError" : fn === "Initialize" ? "Terminate" : "GetValue"}`),
];

const plants = [
  b("DetectBrowser: user agent not lower-cased", R`g.navigator.userAgent.toLowerCase();`, R`g.navigator.userAgent;`),
  b("DetectBrowser: Netscape name", R`g.browserName = "Netscape";`, R`g.browserName = "netscape";`),
  b("DetectBrowser: Netscape version from the short form", R`g.browserVersion = g.ExtractFullVersion(browser, "netscape");`, R`g.browserVersion = g.ExtractShortVersion(g.ExtractFullVersion(browser, "netscape"));`),
  b("DetectBrowser: Netscape flag not set", R`    g.Netscape = true;
`, ""),
  b("DetectBrowser: IE before Netscape", R`if (browser.indexOf("netscape") > -1) {`, R`if (browser.indexOf("netscape") > -1 && browser.indexOf("msie") < 0) {`),
  b("DetectBrowser: IE full version kept as the version", R`g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = g.fullVersion;`),
  b("DetectBrowser: fullVersion not kept", R`g.fullVersion = g.ExtractFullVersion(browser, "msie");
    g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = g.ExtractShortVersion(g.ExtractFullVersion(browser, "msie"));`),
  b("DetectBrowser: IE flag not set", R`    g.IE = true;
`, ""),
  b("DetectBrowser: Firefox name", R`g.browserName = "Mozilla Firefox";`, R`g.browserName = "Firefox";`),
  b("DetectBrowser: Firefox flag not set", R`    g.Firefox = true;
`, ""),
  b("DetectBrowser: unknown keeps null name", R`    g.browserName = "";
    g.browserVersion = "";`, R`    g.browserVersion = "";`),
  b("DetectBrowser: unknown version 0", R`    g.browserVersion = "";
  }`, R`    g.browserVersion = 0;
  }`),
  b("DetectBrowser: browserOK not kept", R`  g.browserOK = g.DetectUnsupportedBrowser();`, R`  g.DetectUnsupportedBrowser();`),
  b("DetectBrowser: called directly, not through the window", R`  g.browserOK = g.DetectUnsupportedBrowser();`, R`  g.browserOK = DetectUnsupportedBrowser(g);`),
  b("DetectBrowser: version extracted directly", R`g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = ExtractShortVersion(g, g.fullVersion as string);`),
  b("Unsupported: none known is fine", R`(!g.IE && !g.Netscape && !g.Firefox) ||`, R`false ||`),
  b("Unsupported: Opera not refused", R`(g.IE && g.navigator.userAgent.indexOf("Opera") > -1) ||`, R``),
  b("Unsupported: Opera in lower case", R`indexOf("Opera")`, R`indexOf("opera")`),
  b("Unsupported: IE 6 refused", R`(g.browserVersion as number) < 6)`, R`(g.browserVersion as number) <= 6)`),
  b("Unsupported: IE versions as numbers", R`(g.IE && (g.browserVersion as number) < 6)`, R`(g.IE && Number(g.browserVersion) < 6)`),
  b("Unsupported: IE versions as strings", R`(g.IE && (g.browserVersion as number) < 6)`, R`(g.IE && String(g.browserVersion) < "6")`),
  b("Unsupported: Netscape 7 refused", R`(g.browserVersion as number) < 7)`, R`(g.browserVersion as number) <= 7)`),
  b("Unsupported: no alert", R`    g.alert("Browser not tested.");
`, ""),
  b("Unsupported: alert text", R`"Browser not tested."`, R`"Browser not supported."`),
  b("Unsupported: refused is true", R`    return false;
  } else {`, R`    return true;
  } else {`),
  b("Unsupported: fine is false", R`    return true;
  }
}`, R`    return false;
  }
}`),
  b("Short: empty gives empty", R`  let number = "0";`, R`  let number = "";`),
  b("Short: empty not checked", R`  if (version != "") {`, R`  if (true) {`),
  b("Short: three parts", R`number = numberList[0] + "." + numberList[1];`, R`number = numberList.slice(0, 3).join(".");`),
  b("Short: one part kept whole", R`    if (numberList.length > 1) {`, R`    if (numberList.length > 0) {`),
  b("Full: a pattern at index 0 found", R`  if (index > 0) {`, R`  if (index >= 0) {`),
  b("Full: starts on the pattern", R`    index += pattern.length;
`, ""),
  b("Full: stops at the first non-version character", R`      if ((character >= "0" && character <= "9") || character == ".") {
        version += character;
      }`, R`      if ((character >= "0" && character <= "9") || character == ".") {
        version += character;
      } else if (version !== "") break;`),
  b("Full: no dots", R` || character == ".") {`, R`) {`),
  b("Full: 9 left out", R`character <= "9")`, R`character < "9")`),
  b("Full: last character left out", R`    while (index <= source.length) {`, R`    while (index < source.length - 1) {`),
  b("install: a function left off the window", R`  g.ExtractFullVersion = (source, pattern) => ExtractFullVersion(g, source, pattern);
`, ""),
  b("install: Netscape starts true", R`  g.Netscape = false;`, R`  g.Netscape = true;`),
  b("install: browserName starts empty", R`  g.browserName = null;`, R`  g.browserName = "";`),
  b("install: browserVersion starts as text", R`  g.browserVersion = 0;`, R`  g.browserVersion = "0";`),
  b("install: browserOK starts false", R`  g.browserOK = null;`, R`  g.browserOK = false;`),
  b("install: fullVersion not declared", R`  g.fullVersion = 0;
`, ""),

  a("displayVersion: the SCORM version", R`  g.document.write(g.version);
}`, R`  g.document.write(g.scormVersion);
}`),
  a("displayScormVersion: nothing written", R`  g.document.write(g.scormVersion);
}`, R`}`),
  a("displayTestSuiteVersion: auditor inverted", R`  if (g.isAuditorVersion) {`, R`  if (!g.isAuditorVersion) {`),
  a("displayTestSuiteVersion: self test text", R`" (Self Test)"`, R`" (Self-Test)"`),
  a("displayCertification: the version", R`  g.document.write(g.certificationCode);`, R`  g.document.write(g.version);`),
  a("install: auditor version", R`  g.isAuditorVersion = false;`, R`  g.isAuditorVersion = true;`),
  a("install: version text", R`  g.version = "Version 1.0";`, R`  g.version = "Version 1.0.0";`),
  a("install: SCORM version text", R`"2004 4<sup>th</sup> Edition"`, R`"2004 4th Edition"`),
  a("install: certification text", R`"               unless an ADL Certification Auditor" +`, R`"               unless an ADL Certification Auditor " +`),

  e("top: always emulated", R`if (g.document.childNodes && !g.document.childNodes[0].insertAdjacentHTML) {`, R`if (g.document.childNodes) {`),
  e("top: childNodes not checked", R`if (g.document.childNodes && !g.document.childNodes[0].insertAdjacentHTML) {`, R`if (!g.document.childNodes?.[0]?.insertAdjacentHTML) {`),
  e("Element: beforeBegin on this", R`          this.parentNode.insertBefore(parsedNode, this);`, R`          this.insertBefore(parsedNode, this);`),
  e("Element: afterBegin at the end", R`          this.insertBefore(parsedNode, this.firstChild);`, R`          this.appendChild(parsedNode);`),
  e("Element: beforeEnd spelled as IE does", R`        case "BeforeEnd":`, R`        case "beforeEnd":`),
  e("Element: afterEnd before this", R`            this.parentNode.insertBefore(parsedNode, this.nextSibling);`, R`            this.parentNode.insertBefore(parsedNode, this);`),
  e("Element: afterEnd without a sibling does nothing", R`            this.parentNode.appendChild(parsedNode);`, R``),
  e("Element: falls through", R`          this.appendChild(parsedNode);
          break;`, R`          this.appendChild(parsedNode);`),
  e("HTML: no range start", R`      r.setStartBefore(this);
`, ""),
  e("HTML: text node instead of fragment", R`      const parsedHTML = r.createContextualFragment(htmlStr);`, R`      const parsedHTML = g.document.createTextNode(htmlStr);`),
  e("HTML: always afterEnd", R`      this.insertAdjacentElement(where, parsedHTML);`, R`      this.insertAdjacentElement("afterEnd", parsedHTML);`),
  e("Text: the element's document", R`      const parsedText = g.document.createTextNode(txtStr);`, R`      const parsedText = this.ownerDocument.createRange().createContextualFragment(txtStr);`),
  e("Text: not inserted", R`      this.insertAdjacentElement(where, parsedText);
    };`, R`    };`),
  e("Scroll: own offset only", R`      } while ((el = el.offsetParent));`, R`      } while ((el = null));`),
  e("Scroll: x and y swapped", R`      g.window.scrollTo(coords.x, coords.y);`, R`      g.window.scrollTo(coords.y, coords.x);`),
  e("Scroll: top only", R`        coords.y += el.offsetTop;`, R`        coords.y = el.offsetTop;`),

  ...shaped("Initialize"),
  ...shaped("Terminate"),
  ...shaped("Commit"),
  api("Initialize: length tested strictly", R`export function Initialize(g: API13Window, iInParameter: unknown): string {
  let result: unknown = "";
  const api13 = g.findAPI(g.window);

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) != 0)) {`, R`export function Initialize(g: API13Window, iInParameter: unknown): string {
  let result: unknown = "";
  const api13 = g.findAPI(g.window);

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) !== 0)) {`),
  api("Initialize: only strings tested", R`export function Initialize(g: API13Window, iInParameter: unknown): string {
  let result: unknown = "";
  const api13 = g.findAPI(g.window);

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) != 0)) {`, R`export function Initialize(g: API13Window, iInParameter: unknown): string {
  let result: unknown = "";
  const api13 = g.findAPI(g.window);

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && iInParameter !== "")) {`),
  api("lengthOf: the value, not its length", R`const lengthOf = (p: unknown): unknown => (p as { length?: unknown }).length;`, R`const lengthOf = (p: unknown): unknown => p;`),
  api("GetValue: only null refused", R`  if (name == null || (name as string) == "") {`, R`  if (name == null) {`),
  api("GetValue: \"\" compared strictly", R`  if (name == null || (name as string) == "") {`, R`  if (name == null || name === "") {`),
  api("GetValue: refused accepted", R`    result = api13.GetValue(name, false);`, R`    result = api13.GetValue(name, true);`),
  api("GetValue: accepted refused", R`    result = api13.GetValue(name, true);`, R`    result = api13.GetValue(name, false);`),
  api("GetValue: null kept", R`  if (result == null) {
    result = "";
  }`, R``),
  api("GetValue: null as \"null\"", R`  if (result == null) {
    result = "";
  }`, R`  if (result == null) {
    result = "null";
  }`),
  api("SetValue: the value object passed", R`    value = (value as Result).toString();`, R`    value = value;`),
  api("SetValue: String() for the value", R`    value = (value as Result).toString();`, R`    value = String(value);`),
  api("SetValue: name not needed", R`  if (name == null || value == null) {`, R`  if (value == null) {`),
  api("SetValue: value not needed", R`  if (name == null || value == null) {`, R`  if (name == null) {`),
  api("SetValue: refused accepted", R`    result = api13.SetValue(name, value, false);`, R`    result = api13.SetValue(name, value, true);`),
  api("SetValue: name and value swapped", R`    result = api13.SetValue(name, value, true);`, R`    result = api13.SetValue(value, name, true);`),
  api("SetValue: result as given", R`  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:Commit`, R`  return result as string;
}

// @port js:TestSuite/css/API_13.js#function:Commit`),
  api("GetLastError: result as given", R`  const result = api13.GetLastError();

  return (result as Result).toString();`, R`  const result = api13.GetLastError();

  return result as string;`),
  api("GetErrorString: always accepted", R`    result = api13.GetErrorString(errCode, false);`, R`    result = api13.GetErrorString(errCode, true);`),
  api("GetErrorString: refused for \"\"", R`  if (errCode == null) {`, R`  if (errCode == null || errCode === "") {`),
  api("GetErrorString: result as given", R`  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:GetDiagnostic`, R`  return result as string;
}

// @port js:TestSuite/css/API_13.js#function:GetDiagnostic`),
  api("GetDiagnostic: never accepted", R`    result = api13.GetDiagnostic(error, true);`, R`    result = api13.GetDiagnostic(error, false);`),
  api("GetDiagnostic: undefined accepted", R`  if (error == null) {`, R`  if (error === null) {`),
  api("GetDiagnostic: result as given", R`  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:findAPI`, R`  return result as string;
}

// @port js:TestSuite/css/API_13.js#function:findAPI`),
  api("findAPI: the opener read at load", R`  const win = g.window.opener;`, R`  const win = g.opener;`),
  api("findAPI: on the window", R`  return win.API_1484_11;`, R`  return (g as unknown as { API_1484_11: API13Driver }).API_1484_11 ?? win.API_1484_11;`),
  api("SCO: logged every time", R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {`, R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (true) {`),
  api("SCO: flag not set", R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;`, R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {`),
  api("SCO: logged as passed", R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", g._FAILED,`, R`export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", 1,`),
  api("CP: logged every time", R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {`, R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (true) {`),
  api("CP: flag not set", R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;`, R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {`),
  api("CP: another text", R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", g._FAILED, "The Test Suite detected a SCO that is " + "using SCORM Version 1.2 API Methods");`, R`export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", g._FAILED, "The Test Suite detected a SCO that is " + "using SCORM 1.2 API Methods");`),
  api("install: findAPI not on the window", R`  g.findAPI = (win) => findAPI(g, win);
`, ""),
  api("install: _FAILED 2", R`  g._FAILED = 3;`, R`  g._FAILED = 2;`),
  api("install: logWindow not read", R`  g.logWindow = g.opener.logWindow;`, R`  g.logWindow = null;`),
  api("install: already called once", R`  g.mCalledOnce = false;`, R`  g.mCalledOnce = true;`),

  main("writeLogEntry: arguments swapped", R`  g.instructions.writeLogEntry(type, msg);`, R`  g.instructions.writeLogEntry(msg, type);`),
  main("writeLogEntry: result returned", R`export function writeLogEntry(g: SCORTEMainWindow, type: unknown, msg: unknown): void {
  g.instructions.writeLogEntry(type, msg);`, R`export function writeLogEntry(g: SCORTEMainWindow, type: unknown, msg: unknown): void {
  return g.instructions.writeLogEntry(type, msg) as void;`),
  main("launchSCO: not passed on", R`  g.instructions.launchSCO(scoLoc);`, R``),
  main("terminateTest: passed to launchSCO", R`  g.instructions.terminateTest(errors);`, R`  g.instructions.launchSCO(errors);`),
  main("block1: terminateTest left off", R`  g.terminateTest = (errors) => terminateTest(g, errors);
`, ""),
  main("onload: another page", R`= "SCORTEInstructions.htm";`, R`= "SCORTEinstructions.htm";`),
  main("onload: this frame", R`  g.parent.instructions.location.href = "SCORTEInstructions.htm";`, R`  g.instructions.location.href = "SCORTEInstructions.htm";`),

  topf("onclick: navigation not cancelled", R`  g.window.open(this.href);
  return false;`, R`  g.window.open(this.href);
  return true;`),
  topf("onclick: nothing opened", R`  g.window.open(this.href);
  return false;`, R`  return false;`),

  intro("block2: the SCORM version", R`  g.displayTestSuiteVersion();`, R`  g.displayScormVersion();`),
  intro("block3: nothing written", R`  g.displayScormVersion();
}`, R`}`),
  intro("aboutIntro onclick: navigation not cancelled", R`  return false;`, R`  return undefined as unknown as boolean;`),

  wrap("launchSCO: no 2004 object", R`  g.API_1484_11 = new g.APIObject2004();
`, ""),
  wrap("launchSCO: the 2004 object as the 1.2 one", R`  g.API = new g.APIObject12();`, R`  g.API = new g.APIObject2004() as unknown as APIObject12Shape;`),
  wrap("launchSCO: 1.2 object made first", R`  g.API_1484_11 = new g.APIObject2004();

  // JavaScript API object defined
  g.API = new g.APIObject12();`, R`  g.API = new g.APIObject12();

  // JavaScript API object defined
  g.API_1484_11 = new g.APIObject2004();`),
  wrap("launchSCO: version from the second character", R`g.navigator.appVersion.charAt(0) == "5"`, R`g.navigator.appVersion.charAt(1) == "5"`),
  wrap("launchSCO: undefined opener taken as none (5.x)", R`    if (g.top.opener != null) {`, R`    if (g.top.opener !== null) {`),
  wrap("launchSCO: every backslash replaced", R`g.top.opener.scoToTest.replace("\\", "/")`, R`g.top.opener.scoToTest.split("\\").join("/")`),
  wrap("launchSCO: no file scheme", R`"file://" + g.top.opener.scoToTest`, R`"file:" + g.top.opener.scoToTest`),
  wrap("launchSCO: stage href, not location (5.x)", R`        g.parent.frames.stagearea.location = "file://"`, R`        (g.parent.frames.stagearea.location as { href: string }).href = "file://"`),
  wrap("launchSCO: no-SCO alert text (5.x)", R`      } else {
        g.alert("There is no SCO selected to test");
      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  } else {`, R`      } else {
        g.alert("There is no SCO selected");
      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  } else {`),
  wrap("launchSCO: no-opener alert left out (5.x)", R`    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  } else {`, R`    }
  } else {`),
  wrap("launchSCO: undefined opener goes on (IE)", R`typeof g.top.opener != "undefined" && `, R``),
  wrap("launchSCO: an opener with no page goes on (IE)", R` && (g.top.opener as { location: { href: string } }).location.href != ""`, R``),
  wrap("launchSCO: no SCO goes on (IE)", R`      if ((g.top.opener as { scoToTest: string }).scoToTest != "") {`, R`      if (true) {`),
  wrap("launchSCO: stage through frames (IE)", R`        g.stagearea.location.href = (g.top.opener as { scoToTest: string }).scoToTest;`, R`        (g.parent.frames.stagearea.location as { href: unknown }).href = (g.top.opener as { scoToTest: string }).scoToTest;`),
  wrap("launchSCO: IE also gets a file URL", R`        g.stagearea.location.href = (g.top.opener as { scoToTest: string }).scoToTest;`, R`        g.stagearea.location.href = "file://" + (g.top.opener as { scoToTest: string }).scoToTest;`),
  wrap("launchSCO: IE no-SCO alert left out", R`      } else {
        g.alert("There is no SCO selected to test");
      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  }
  return;`, R`      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  }
  return;`),
  wrap("launchSCO: IE no-opener alert text", R`    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  }
  return;`, R`    } else {
      g.alert("This page must be launched from the SCO RTE Instructions Page!");
    }
  }
  return;`),
  wrap("2004: Initialize is Terminate", R`  this.Initialize = g.Initialize;`, R`  this.Initialize = g.Terminate;`),
  wrap("2004: no GetDiagnostic", R`  this.GetDiagnostic = g.GetDiagnostic;
`, ""),
  wrap("2004: version 1.1", R`  this.version = "1.0";`, R`  this.version = "1.1";`),
  wrap("12: LMSInitialize is the CP's", R`  this.LMSInitialize = g.version12APISCO;`, R`  this.LMSInitialize = (g as unknown as { version12APICP: unknown }).version12APICP;`),
  wrap("12: no LMSFinish", R`  this.LMSFinish = g.version12APISCO;
`, ""),
  wrap("12: LMSCommit left off", R`  this.LMSCommit = g.version12APISCO;
`, ""),
  wrap("block2: the 2004 constructor fills nothing", R`    APIObject2004.call(this, g);`, R``),
  wrap("onload: nothing launched", R`  g.launchSCO();
}`, R`}`),

  dm("add: read from the write field", R`const mapread = g.document.getElementById("datamap_read").value;`, R`const mapread = g.document.getElementById("datamap_write").value;`),
  dm("add: identifier not required", R`  if (identifier == "") {
    errors++;
    errMsg += "The DataMap Identifier is required\n";
  }`, R``),
  dm("add: read not required", R`  if (mapread == "") {`, R`  if (false) {`),
  dm("add: write not required", R`  if (mapwrite == "") {`, R`  if (false) {`),
  dm("add: one message line lost", R`    errMsg += "The Read Shared Data must be set to true or false \n";`, R``),
  dm("add: no alert", R`    g.alert(errMsg);`, R``),
  dm("add: collected even with errors", R`  if (errors != 0) {
    g.alert(errMsg);
  } else {`, R`  if (errors != 0) {
    g.alert(errMsg);
  }
  {`),
  dm("add: read and write swapped", R`"[6a]" + mapread + "<>" + mapwrite`, R`"[6a]" + mapwrite + "<>" + mapread`),
  dm("add: no end mark", R`    g.myDataMap += "[EODM]";
`, ""),
  dm("add: form kept", R`  if (!errors) {
    g.clearForm();
  }`, R``),
  dm("add: form cleared on errors", R`  if (!errors) {
    g.clearForm();
  }`, R`  g.clearForm();`),
  dm("clearForm: write kept", R`  g.document.getElementById("datamap_write").value = "";
`, ""),
  dm("done: not handed over", R`  g.window.opener.datamapData = g.myDataMap;
`, ""),
  dm("done: opener not told", R`  g.window.opener.doneAddingDataMap();
`, ""),
  dm("block2: starts with text", R`  g.myDataMap = "";`, R`  g.myDataMap = " ";`),
  dm("Set: does Done", R`export function input_onclick_192(this: unknown, g: ADLDataUIWindow, _event: unknown): void {
  g.addToCollectionOfMaps();`, R`export function input_onclick_192(this: unknown, g: ADLDataUIWindow, _event: unknown): void {
  g.done();`),
  dm("Done: does nothing", R`export function input_onclick_198(this: unknown, g: ADLDataUIWindow, _event: unknown): void {
  g.done();`, R`export function input_onclick_198(this: unknown, g: ADLDataUIWindow, _event: unknown): void {`),

  cm("add: the comment as the time stamp", R`  iTimestamp = g.document.getElementById("timestamp").value;`, R`  iTimestamp = g.document.getElementById("comment").value;`),
  cm("add: not validated", R`  if (g.window.opener.validateDateTime(iTimestamp)) {`, R`  if (true) {`),
  cm("add: validation inverted", R`  if (g.window.opener.validateDateTime(iTimestamp)) {`, R`  if (!g.window.opener.validateDateTime(iTimestamp)) {`),
  cm("add: location mark", R`"[2l]"`, R`"[2L]"`),
  cm("add: time stamp from the kept value", R`    g.myCommentsFromLMS += "[3t]" + g.document.getElementById("timestamp").value;`, R`    g.myCommentsFromLMS += "[3t]" + String(iTimestamp);`),
  cm("add: no alert", R`    g.alert("Date Time must be a Valid TimeInterval of the " + "form P[yY][mM][dD][T[hH][mM][s[.s]S]\n");`, R``),
  cm("add: alert without the line end", R`[s[.s]S]\n");`, R`[s[.s]S]");`),
  cm("add: no error counted", R`    errors++;
  }

  if (!errors) {`, R`  }

  if (!errors) {`),
  cm("clearForm: location kept", R`  g.document.getElementById("location").value = "";
`, ""),
  cm("done: opener not told", R`  g.window.opener.doneAddingComments();
`, ""),
  cm("Add: does Done", R`export function input_onclick_171(this: unknown, g: CommentsFromLMSUIWindow, _event: unknown): void {
  g.addToCollectionOfLMSComments();`, R`export function input_onclick_171(this: unknown, g: CommentsFromLMSUIWindow, _event: unknown): void {
  g.done();`),

  ob("add: identifier not required", R`  if (identifier == "") {`, R`  if (false) {`),
  ob("add: score from the identifier", R`const scaled_score = g.document.getElementById("obj_scaled_score").value;`, R`const scaled_score = g.document.getElementById("obj_id").value;`),
  ob("add: score as a number", R`const scaled_score = g.document.getElementById("obj_scaled_score").value;`, R`const scaled_score = Number(g.document.getElementById("obj_scaled_score").value) as unknown as string;`),
  ob("add: -1 refused", R`(scaled_score as unknown as number) < -1.0`, R`(scaled_score as unknown as number) <= -1.0`),
  ob("add: 1 refused", R`(scaled_score as unknown as number) > 1.0`, R`(scaled_score as unknown as number) >= 1.0`),
  ob("add: NaN let through", R` || isNaN(scaled_score as unknown as number) != false`, R``),
  ob("add: empty refused", R`isNaN(scaled_score as unknown as number) != false`, R`(isNaN(scaled_score as unknown as number) || scaled_score.trim() === "") != false`),
  ob("add: no alert", R`    g.alert(errMsg);`, R``),
  ob("add: score mark", R`"[5c]"`, R`"[5s]"`),
  ob("add: status not read", R`    const success_status = g.document.getElementById("obj_success_status").value;`, R`    const success_status = "";`),
  ob("add: no end mark", R`    g.myObjectives += "[EOO]";
`, ""),
  ob("add: form kept", R`  if (!errors) {
    g.clearForm();
  }`, R``),
  ob("clearForm: status kept", R`  g.document.getElementById("obj_success_status").value = "";
`, ""),
  ob("done: not handed over", R`  g.window.opener.objectivesData = g.myObjectives;
`, ""),
  ob("Done: does nothing", R`export function input_onclick_200(this: unknown, g: ObjectivesUIWindow, _event: unknown): void {
  g.done();`, R`export function input_onclick_200(this: unknown, g: ObjectivesUIWindow, _event: unknown): void {`),

  api("install: logWindow not declared first", R`  declare(g, "_FAILED", "logWindow", "mCalledOnce");`, R`  declare(g, "_FAILED", "mCalledOnce");`),
  dc("declare: a declared name reset", R`  for (const name of names) if (!(name in g)) (g as Record<string, unknown>)[name] = undefined;`, R`  for (const name of names) (g as Record<string, unknown>)[name] = undefined;`),

  lg("displayInterface: IE's applet outside IE", R`  if (!g.IE) {`, R`  if (g.IE) {`),
  lg("displayInterface: path not kept", R`  g.currPath = g.appObj.getPath();`, R`  g.appObj.getPath();`),
  lg("displayInterface: ADL title from the SCORM one", R`  g.adl = g.appObj.getADLTitle();`, R`  g.adl = g.appObj.getSCORMTitle();`),
  lg("displayInterface: log title not read", R`  g.testlog = g.appObj.getTestLogTitle();`, R`  g.testlog = null;`),
  lg("displayInterface: the window's title text set", R`  g.document.getElementById("logText").insertAdjacentHTML("BeforeEnd", logTitleText);`, R`  g.document.getElementById("logText").insertAdjacentHTML("BeforeEnd", logTitleText);
  g.logTitleText = logTitleText;`),
  lg("displayInterface: a title line lost", R`  logTitleText += g.testsuite;
`, ""),
  lg("displayInterface: environment arguments swapped", R`writeEnvInfo(g.browserVersion, g.browserName, g.browserOK)`, R`writeEnvInfo(g.browserName, g.browserVersion, g.browserOK)`),
  lg("initializeTest: support not asked again", R`  g.browserOK = g.DetectUnsupportedBrowser();
`, ""),
  lg("initializeTest: the timer given a function", R`  g.window.setTimeout("displayInterface();", 100);`, R`  g.window.setTimeout((() => g.displayInterface()) as unknown as string, 100);`),
  lg("initializeTest: no delay", R`  g.window.setTimeout("displayInterface();", 100);`, R`  g.window.setTimeout("displayInterface();", 0);`),
  lg("writeLogEntry: the 4th mark as plain text", R`  if (msg.search("4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;/sup&gt;") != -1) {`, R`  if (msg.includes("4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;/sup&gt;")) {`),
  lg("writeLogEntry: only the first 4th mark", "&lt;\\/sup&gt;/g, \"4<sup>th</sup>\");", "&lt;\\/sup&gt;/, \"4<sup>th</sup>\");"),
  lg("writeLogEntry: type compared strictly", R`  if (type == 6) {`, R`  if (type === 6) {`),
  lg("writeLogEntry: separator text as HTML", R`    logtext_elem.insertAdjacentText("BeforeEnd", msg);`, R`    logtext_elem.insertAdjacentHTML("BeforeEnd", msg);`),
  lg("writeLogEntry: rule not special", R`  } else if (msg == "<hr />") {`, R`  } else if (false) {`),
  lg("writeLogEntry: rule without breaks", R`"<br />" + msg + "<br />"`, R`msg`),
  lg("writeLogEntry: separator printed again", "\"</div></td></tr></table>\\n\");\n    needsPrinted = false;", "\"</div></td></tr></table>\\n\");"),
  lg("writeLogEntry: line not closed", "    displayMsg += msg + \"</tr></table>\\n\";", R`    displayMsg += msg;`),
  lg("writeLogEntry: buttons left hidden", R`  g.document.getElementById("logbuttons").style.visibility = "visible";
`, ""),
  lg("writeLogEntry: scrolled to the top", R`  logtext_elem.scrollIntoView(false);`, R`  logtext_elem.scrollIntoView(true);`),
  lg("saveLog: the machine's clock", R`  const currentTime = new g.Date();`, R`  const currentTime = new Date();`),
  lg("saveLog: month from zero", R`  month = month + 1;
`, ""),
  lg("saveLog: minutes padded", R`+ hour + min;`, R`+ hour + String(min).padStart(2, "0");`),
  lg("saveLog: log not read", R`  g.readInLog();

`, ""),
  lg("saveLog: name with its extension", R`.saveLogContentIE(g.htmlcontent as string, time);`, R`.saveLogContentIE(g.htmlcontent as string, time + ".htm");`),
  lg("readInLog: the log's own text lost", R`  g.htmlcontent += g.document.getElementById("logText").innerHTML;
`, ""),
  lg("readInLog: body line trimmed", "  g.htmlcontent += \"   <body>\\n \";", "  g.htmlcontent += \"   <body>\\n\";"),
  lg("setUp: the window's title text left out", R`  g.navTempText += g.logTitleText as string;
`, ""),
  lg("setUp: added to what was there", "  g.navTempText = \"<html>\\n\";", "  g.navTempText += \"<html>\\n\";"),
  lg("editLog: no scroll bars", R`"HEIGHT=375,WIDTH=600,scrollbars=yes"`, R`"HEIGHT=375,WIDTH=600"`),
  lg("legendLog: features without the space", R`"height=325, width=420"`, R`"height=325,width=420"`),
  lg("doSaveLog: does nothing", R`  (g.appObj as LogApplet).saveLog();
`, ""),
  lg("block3: appObj not declared", R`"htmlcontent", "appObj", "_INFO"`, R`"htmlcontent", "_INFO"`),
  lg("block3: adl not declared", R`  declare(g, "adl", "scorm",`, R`  declare(g, "scorm",`),
  lg("block3: navTempText not emptied", R`  g.navTempText = "";
  g._INFO`, R`  g._INFO`),
  lg("block3: warning constant", R`  g._WARNING = 1;`, R`  g._WARNING = 2;`),
  lg("block3: displayInterface not installed", R`  g.displayInterface = () => displayInterface(g);
`, ""),
  lg("onload: does nothing", R`export function body_onload_355(this: unknown, g: LogWindow, _event: unknown): void {
  g.initializeTest();`, R`export function body_onload_355(this: unknown, g: LogWindow, _event: unknown): void {`),
  lg("legend link: not cancelled", R`  return false;
}`, R`  return true;
}`),
  lg("legend link: the page's own name, not the link's", R`  g.window.open(this.href, "LogLegend"`, R`  g.window.open("LogLegend.htm", "LogLegend"`),
  sm("block2: the certification instead", "  g.displayTestSuiteVersion();", "  g.displayCertification();"),
  sm("block3: nothing written", "  g.displayCertification();\n}", "}"),
  sm("About: not opened", "export function a_onclick_70(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);", "export function a_onclick_70(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {"),
  sm("About: not cancelled", "export function a_onclick_70(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);\n  return false;", "export function a_onclick_70(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);\n  return true;"),
  sm("Compliance Matrix: a fixed name", "export function a_onclick_77(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);", "export function a_onclick_77(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(\"ComplianceMatrix.htm\");"),
  sm("Compliance Matrix: not cancelled", "export function a_onclick_77(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);\n  return false;", "export function a_onclick_77(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {\n  g.window.open(this.href);\n  return undefined as unknown as boolean;"),
  le("the IE test inverted", "indexOf(\"MSIE\") != -1", "indexOf(\"MSIE\") == -1"),
  le("IE: the text not taken", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();"),
  le("IE: the text trimmed", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value.trim();\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();"),
  le("IE: another type", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"5\", data);\n    g.window.close();"),
  le("IE: not closed", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);"),
  le("IE: closed before sending", "    data += g.document.forms[0].logInput.value;\n    g.window.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.window.close();\n    g.window.opener.writeLogEntry(\"6\", data);"),
  le("others: the text not taken", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    g.opener.writeLogEntry(\"6\", data);\n    g.window.close();"),
  le("others: another type", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(6, data);\n    g.window.close();"),
  le("others: not closed", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(\"6\", data);"),
  le("others: closed before sending", "    data += g.document.forms[0].logInput.value;\n    g.opener.writeLogEntry(\"6\", data);\n    g.window.close();", "    data += g.document.forms[0].logInput.value;\n    g.window.close();\n    g.opener.writeLogEntry(\"6\", data);"),
  le("block1: sendToLog not declared", "  g.sendToLog = () => sendToLog(g);", ""),
  le("button: nothing sent", "  g.sendToLog();\n}", "}"),
  ...instructionsPlants,
];

for (const pl of plants) {
  const text = readFileSync(pl.file, "utf8");
  if (text.split(pl.from).length !== 2) throw new Error(`not exactly once in ${pl.file}: ${pl.name}`);
}
const equivalent = [
  {
    name: "LogEditor the IE test inverted",
    reason:
      "LogEditor.htm's two branches differ only in window.opener against opener, one property of one object (the window is the page's global object), and both then read the same box, send the same entry and close the window. Planted, run and missed before this reason was written.",
  },
  {
    name: "launchSCO: 1.2 object made first",
    reason:
      "APIObject2004 and APIObject12 read only script globals (API_13.js's functions) and write only the object new made, so no page object is touched between the two statements and their order cannot show on the page; only enumerating the window's own properties would, which no ADL script does. Planted, run and missed before this reason was written.",
  },
  {
    name: "12: LMSInitialize is the CP's",
    reason:
      "version12APISCO and version12APICP have the same body and share mCalledOnce (API_13.js), so an LMSInitialize that calls either does the same. Planted, run and missed before this reason was written.",
  },
  {
    name: "findAPI: the opener read at load",
    reason:
      "g.opener and g.window.opener are one property of one object: the window is the page's global object, as window.opener and opener are in a browser. Planted, run and missed before this reason was written.",
  },
  {
    name: "Unsupported: IE versions as numbers",
    reason:
      "Number(v) < 6 and v < 6 are the same: with a number on one side, < converts the other by ToPrimitive (hint number) and ToNumber, which is what Number() does, for every value browserVersion can hold. Planted, run and missed before this reason was written.",
  },
];
writeFileSync("oracle/plants/page-scripts.json", JSON.stringify({ plants: plants.filter((pl) => !equivalent.some((q) => q.name === pl.name)), equivalent }, null, 2) + "\n");
console.log(`${plants.length} plants`);
