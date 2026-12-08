// @port js:TestSuite/css/API_13.js
import { declare } from "../../declare.ts";
/**
 * ADL's TestSuite/css/API_13.js, translated function by function (docs/design/page-host.md D2); see
 * scripts/BrowserDetect.ts for how a page script's window and top level are translated. Proven equal to the
 * original in test/page-scripts.test.ts.
 *
 * The SCO's API_1484_11 functions: each finds the test's API object on the opener (findAPI ignores its argument
 * and returns window.opener.API_1484_11), tells it whether the call's arguments were acceptable, and returns its
 * result's toString(). JavaScript's loose comparisons are kept (`name == ""` holds for 0 and false too; a
 * number's `length` is undefined, so `!= 0`), and so is `toString()` on the result, which throws on a null one:
 * only GetValue turns null into "".
 */

/** What the scripts call a result: anything with toString, as LiveConnect hands back Java strings. */
type Result = { toString(): string };

/** The test's API object (SCORTEDriver on the opener), as these functions call it. */
export interface API13Driver {
  Initialize(param: unknown, ok: boolean): unknown;
  Terminate(param: unknown, ok: boolean): unknown;
  GetValue(name: unknown, ok: boolean): unknown;
  SetValue(name: unknown, value: unknown, ok: boolean): unknown;
  Commit(param: unknown, ok: boolean): unknown;
  GetLastError(): unknown;
  GetErrorString(code: unknown, ok: boolean): unknown;
  GetDiagnostic(code: unknown, ok: boolean): unknown;
  doWriteLogEntry(id: string, type: number, text: string): unknown;
}

/** The window names API_13.js reads and writes. */
export interface API13Window {
  opener: { logWindow: unknown; API_1484_11: API13Driver };
  window: { opener: { API_1484_11: API13Driver } };
  _FAILED: number;
  logWindow: unknown;
  mCalledOnce: boolean;
  Initialize(iInParameter?: unknown): string;
  Terminate(iInParameter?: unknown): string;
  GetValue(name?: unknown): string;
  SetValue(name?: unknown, value?: unknown): string;
  Commit(iInParameter?: unknown): string;
  GetLastError(): string;
  GetErrorString(errCode?: unknown): string;
  GetDiagnostic(error?: unknown): string;
  findAPI(win?: unknown): API13Driver;
  version12APISCO(): string;
  version12APICP(): string;
}

/** The length test the scripts make of a parameter, by JavaScript's rules (`!=` on whatever `length` is). */
const lengthOf = (p: unknown): unknown => (p as { length?: unknown }).length;

// @port js:TestSuite/css/API_13.js#function:Initialize
export function Initialize(g: API13Window, iInParameter: unknown): string {
  let result: unknown = "";
  const api13 = g.findAPI(g.window);

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) != 0)) {
    result = api13.Initialize(iInParameter, false);
  } else {
    result = api13.Initialize(iInParameter, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:Terminate
export function Terminate(g: API13Window, iInParameter: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown = "";

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) != 0)) {
    result = api13.Terminate(iInParameter, false);
  } else {
    result = api13.Terminate(iInParameter, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:GetValue
export function GetValue(g: API13Window, name: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown = "";

  // Fail if no parameter received
  if (name == null || (name as string) == "") {
    // CALL GetValue
    result = api13.GetValue(name, false);
  } else {
    // CALL GetValue
    result = api13.GetValue(name, true);
  }

  // Needed for Netscape
  if (result == null) {
    result = "";
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:SetValue
export function SetValue(g: API13Window, name: unknown, value: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown;

  // Ensures a literal string - specifically for the case where the SCO
  // uses a string object to create the value to be set
  if (value != null) {
    value = (value as Result).toString();
  }

  // Fail if anything other than two parameters received
  if (name == null || value == null) {
    // CALL SetValue with boolean set to false
    result = api13.SetValue(name, value, false);
  } else {
    // CALL SetValue with boolean set to true
    result = api13.SetValue(name, value, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:Commit
export function Commit(g: API13Window, iInParameter: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown = "";

  // Fail if: No parameter, OR if the parameter is anything other than
  // an empty string
  if (iInParameter == null || (iInParameter != null && lengthOf(iInParameter) != 0)) {
    result = api13.Commit(iInParameter, false);
  } else {
    result = api13.Commit(iInParameter, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:GetLastError
export function GetLastError(g: API13Window): string {
  const api13 = g.findAPI(g.window);

  // CALL GetLastError
  const result = api13.GetLastError();

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:GetErrorString
export function GetErrorString(g: API13Window, errCode: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown;

  // Fail if no parameter received
  if (errCode == null) {
    // CALL GetErrorString and fail
    result = api13.GetErrorString(errCode, false);
  } else {
    // CALL GetErrorString and accept parameter
    result = api13.GetErrorString(errCode, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:GetDiagnostic
export function GetDiagnostic(g: API13Window, error: unknown): string {
  const api13 = g.findAPI(g.window);
  let result: unknown;

  // Fail if no parameter received
  if (error == null) {
    // CALL GetDiagnostic and fail
    result = api13.GetDiagnostic(error, false);
  } else {
    // CALL GetDiagnostic and accept parameter
    result = api13.GetDiagnostic(error, true);
  }

  return (result as Result).toString();
}

// @port js:TestSuite/css/API_13.js#function:findAPI
export function findAPI(g: API13Window, _win: unknown): API13Driver {
  // The original assigns window.opener to its parameter and reads the API from it.
  const win = g.window.opener;
  return win.API_1484_11;
}

// @port js:TestSuite/css/API_13.js#function:version12APISCO
export function version12APISCO(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", g._FAILED, "The Test Suite detected a SCO that is " + "using SCORM Version 1.2 API Methods");
  }
  return result.toString();
}

// @port js:TestSuite/css/API_13.js#function:version12APICP
export function version12APICP(g: API13Window): string {
  const api = g.findAPI(g.window);
  const result = "";
  if (!g.mCalledOnce) {
    g.mCalledOnce = true;
    api.doWriteLogEntry("0", g._FAILED, "The Test Suite detected a SCO that is " + "using SCORM Version 1.2 API Methods");
  }
  return result.toString();
}

// @port js:TestSuite/css/API_13.js#toplevel#0
export function install(g: API13Window): void {
  // The script's declarations, made before its statements: logWindow's reads an opener that may be missing.
  declare(g, "_FAILED", "logWindow", "mCalledOnce");
  g.Initialize = (iInParameter) => Initialize(g, iInParameter);
  g.Terminate = (iInParameter) => Terminate(g, iInParameter);
  g.GetValue = (name) => GetValue(g, name);
  g.SetValue = (name, value) => SetValue(g, name, value);
  g.Commit = (iInParameter) => Commit(g, iInParameter);
  g.GetLastError = () => GetLastError(g);
  g.GetErrorString = (errCode) => GetErrorString(g, errCode);
  g.GetDiagnostic = (error) => GetDiagnostic(g, error);
  g.findAPI = (win) => findAPI(g, win);
  g.version12APISCO = () => version12APISCO(g);
  g.version12APICP = () => version12APICP(g);
  // define the log message type constants
  // _FAILED is the only one used in this file
  g._FAILED = 3; //  3 = compliance check failure
  g.logWindow = g.opener.logWindow;
  g.mCalledOnce = false;
}
