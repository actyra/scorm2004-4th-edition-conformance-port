// @port js:TestSuite/scoRTE/SCOWrapper.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/SCOWrapper.htm, the window the SCO under test runs in, translated
 * (docs/design/page-host.md D2); see ../scripts/BrowserDetect.ts for how a page's window and top level are
 * translated. Proven equal to the original in test/page-scripts.test.ts.
 *
 * Block 1 is ../css/API_13.js. Block 2's launchSCO, run by the frameset's onload, makes the window's API_1484_11
 * (SCORM 2004) and API (SCORM 1.2) objects, which the SCO finds, and loads the SCO the opener names into the stage
 * frame. APIObject2004 and APIObject12 are constructors: `new` makes the object and they fill it, so the window
 * holds them as functions that can be called with `new`.
 *
 * The original's faults are kept: a browser whose appVersion starts with "5" (Netscape 6, and every browser of
 * today) is sent to a file: URL made by replacing only the first backslash of the path; and the SCORM 1.2 object
 * answers every call with version12APISCO, whichever test opened it.
 */

/** The API object a SCORM 2004 SCO calls. */
export interface APIObject2004Shape {
  Initialize: unknown;
  Terminate: unknown;
  GetValue: unknown;
  SetValue: unknown;
  Commit: unknown;
  GetLastError: unknown;
  GetErrorString: unknown;
  GetDiagnostic: unknown;
  version: string;
}

/** The API object a SCORM 1.2 SCO calls. */
export interface APIObject12Shape {
  LMSInitialize: unknown;
  LMSFinish: unknown;
  LMSGetValue: unknown;
  LMSSetValue: unknown;
  LMSCommit: unknown;
  LMSGetLastError: unknown;
  LMSGetErrorString: unknown;
  LMSGetDiagnostic: unknown;
}

/** The window names the page's script reads and writes (API_13.js's functions among them). */
export interface SCOWrapperWindow {
  navigator: { appVersion: string };
  top: { opener: { scoToTest: string; location: { href: string } } | null | undefined };
  parent: { frames: { stagearea: { location: unknown } } };
  stagearea: { location: { href: unknown } };
  alert(message: string): void;
  API_1484_11: APIObject2004Shape;
  API: APIObject12Shape;
  Initialize: unknown;
  Terminate: unknown;
  GetValue: unknown;
  SetValue: unknown;
  Commit: unknown;
  GetLastError: unknown;
  GetErrorString: unknown;
  GetDiagnostic: unknown;
  version12APISCO: unknown;
  launchSCO(): void;
  APIObject2004: new () => APIObject2004Shape;
  APIObject12: new () => APIObject12Shape;
}

// @port js:TestSuite/scoRTE/SCOWrapper.htm#function:launchSCO
export function launchSCO(g: SCOWrapperWindow): void {
  // JavaScript API object defined
  g.API_1484_11 = new g.APIObject2004();

  // JavaScript API object defined
  g.API = new g.APIObject12();

  if (g.navigator.appVersion.charAt(0) == "5") {
    //Checks for netscape 6
    if (g.top.opener != null) {
      if (g.top.opener.scoToTest != "") {
        //netscape cannot successfully open the frame link specified
        // below
        g.parent.frames.stagearea.location = "file://" + g.top.opener.scoToTest.replace("\\", "/");
      } else {
        g.alert("There is no SCO selected to test");
      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  } else {
    // is there an opener?
    if (typeof g.top.opener != "undefined" && (g.top.opener as { location: { href: string } }).location.href != "") {
      // is there a SCO to test?
      // scoToTest is a variable that is set in SCORTEInstructions.htm

      if ((g.top.opener as { scoToTest: string }).scoToTest != "") {
        g.stagearea.location.href = (g.top.opener as { scoToTest: string }).scoToTest;
      } else {
        g.alert("There is no SCO selected to test");
      }
    } else {
      g.alert("This page must be launched from the SCO Runtime Test Instructions Page!");
    }
  }
  return;
}

// @port js:TestSuite/scoRTE/SCOWrapper.htm#function:APIObject2004
export function APIObject2004(this: APIObject2004Shape, g: SCOWrapperWindow): void {
  this.Initialize = g.Initialize;
  this.Terminate = g.Terminate;
  this.GetValue = g.GetValue;
  this.SetValue = g.SetValue;
  this.Commit = g.Commit;
  this.GetLastError = g.GetLastError;
  this.GetErrorString = g.GetErrorString;
  this.GetDiagnostic = g.GetDiagnostic;
  this.version = "1.0";
}

// @port js:TestSuite/scoRTE/SCOWrapper.htm#function:APIObject12
export function APIObject12(this: APIObject12Shape, g: SCOWrapperWindow): void {
  this.LMSInitialize = g.version12APISCO;
  this.LMSFinish = g.version12APISCO;
  this.LMSGetValue = g.version12APISCO;
  this.LMSSetValue = g.version12APISCO;
  this.LMSCommit = g.version12APISCO;
  this.LMSGetLastError = g.version12APISCO;
  this.LMSGetErrorString = g.version12APISCO;
  this.LMSGetDiagnostic = g.version12APISCO;
}

/** Block 2, which holds only the function declarations: it puts them on the window, the constructors as such. */
export function block2(g: SCOWrapperWindow): void {
  g.launchSCO = () => launchSCO(g);
  g.APIObject2004 = function (this: APIObject2004Shape): void {
    APIObject2004.call(this, g);
  } as unknown as new () => APIObject2004Shape;
  g.APIObject12 = function (this: APIObject12Shape): void {
    APIObject12.call(this, g);
  } as unknown as new () => APIObject12Shape;
}

// @port js:TestSuite/scoRTE/SCOWrapper.htm#handler:frameset.onload@172
export function frameset_onload_172(this: unknown, g: SCOWrapperWindow, _event: unknown): void {
  // The attribute reads "javascript:launchSCO();": a statement labelled "javascript".
  g.launchSCO();
}
