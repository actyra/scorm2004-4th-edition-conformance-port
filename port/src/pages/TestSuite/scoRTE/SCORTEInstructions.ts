// @port js:TestSuite/scoRTE/SCORTEInstructions.htm
import { declare } from "../../declare.ts";
/**
 * The JavaScript of ADL's TestSuite/scoRTE/SCORTEInstructions.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts.
 *
 * The SCO test's instructions frame: its four steps take the SCO's identity, the list of SCOs and the
 * initialization data, then start the test through the SCORTEDriver applet (the outer object outside IE, the
 * inner one in IE), which calls back launchSCO, writeLogEntry, terminateTest and loadComplete. Blocks 1 and 2 are
 * ../scripts/EmulationCode.js and ../scripts/BrowserDetect.js.
 *
 * Kept as the original has them:
 *  - launchSCO and fixString set scoToTest and stringHolder without declaring them, so they land on the window;
 *  - the timers are given text ("API_1484_11.setIsBrowserNetscape(Netscape)", the endTest calls), which a
 *    browser runs later in the window's scope;
 *  - the numeric checks compare the fields' text with numbers, and isNaN converts it, so "" passes as 0;
 *  - `new Date` is the window's Date;
 *  - only the first "," of a SCO's address becomes "|" on the way to the driver, and only the first "|" comes
 *    back as ",";
 *  - endTest closes scoWin without asking whether a SCO was launched.
 */

/** The SCORTEDriver applet, as the page's script calls it (src/org/adl/testsuite/rte/sco/SCORTEDriver.ts). */
interface Driver {
  setIsBrowserNetscape(netscape: unknown): void;
  abortSCOTest(): void;
  checkDurationType(value: unknown): unknown;
  checkTimeSpanType(value: unknown): unknown;
  setTestIDInfo(date: unknown, name: unknown, version: unknown, vendor: unknown): void;
  startTest(...args: unknown[]): void;
  endTest(a: boolean, b: boolean, c: boolean): void;
  doWriteLogEntry(log: unknown, type: unknown, msg: unknown): void;
  doFileOutput(path: unknown, list: unknown): void;
  doFileInput(path: unknown): string;
}

/** An element the script reaches by id, with the members it uses. */
interface PageElement {
  value: string;
  disabled: boolean;
  readOnly: boolean;
  wrap: string;
  innerHTML: string;
  style: { visibility: string };
  scrollIntoView(): void;
}

/** A window window.open gave. */
interface OpenedWindow {
  close(): void;
}

/** The window names the page's script reads and writes. */
export interface SCORTEInstructionsWindow {
  document: { getElementById(id: string): PageElement };
  top: { frames: unknown[] };
  window: {
    open(url: string, name?: string, features?: string): OpenedWindow;
    setTimeout(code: string, delay: number): unknown;
    focus(): void;
  };
  Date: new () => { toLocaleString(): string };
  alert(message: string): void;
  confirm(message: string): unknown;
  IE: boolean;
  Netscape: boolean;
  DetectBrowser(): void;
  logWindow: unknown;
  scoWin: OpenedWindow | null;
  testComplete: boolean;
  API_1484_11: Driver | null;
  timeoutValue: unknown;
  scoLocation: string;
  scoAddToList: string;
  scoList: string;
  scosLaunched: number;
  listOfSCOs_STR: string;
  currentSCO: number;
  totalNumberOfSCOs: number;
  scoArray: string[];
  isTestAborted: boolean;
  totalError: unknown;
  finishedCalled: boolean;
  studentid: string;
  studentname: string;
  credit: string;
  mode: string;
  launchdata: string;
  commentsFromLMS: string;
  objectivesData: string;
  datamapData: string;
  commentswin: OpenedWindow | string;
  objectivewin: OpenedWindow | string;
  datamapwin: OpenedWindow | string;
  scaledscore: string;
  maxtimeallowed: string;
  timelimitaction: string;
  completionthreshold: string;
  multipleSCOFirstSCO: string;
  _INFO: string;
  _WARNING: string;
  _PASSED: string;
  _FAILED: string;
  _TERMINATE: string;
  _COMPLIANT: string;
  _OTHER: string;
  _HEADER: string;
  _BOTH: string;
  _DLOG: string;
  _SLOG: string;
  scoToTest: unknown;
  stringHolder: string[];
  initializeTest(): void;
  beginTest(): void;
  launchSCO(scoLoc: unknown, errors: unknown): void;
  fixString(tmpSCOLoc: unknown): string;
  abortTest(): void;
  unloadTest(): void;
  validateInput(): boolean;
  validateStep3Data(): boolean;
  validateDateTime(checkTime: unknown): boolean;
  startTest(): void;
  setupInitializationData(): void;
  terminateTest(errors: unknown): void;
  showCheck(): void;
  endTest(reportCompliance: unknown): void;
  writeLogEntry(log: unknown, type: unknown, msg: unknown): void;
  confirmQuit(): string | undefined;
  addComments1(): void;
  addObjectiveData1(): void;
  addDataMap1(): void;
  doneAddingComments(): void;
  loadComplete(): void;
  doneAddingObjective(): void;
  doneAddingDataMap(): void;
  step1(): void;
  step2(): void;
  step3(): void;
  step4(): void;
  buildList(): void;
  createArray(): void;
  saveTheList(): void;
  loadTheList(path: unknown): void;
}

type G = SCORTEInstructionsWindow;

/** The script's own reference to the driver: a call on null fails as the original's does. */
const api = (g: G): Driver => g.API_1484_11 as Driver;

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:initializeTest
export function initializeTest(g: G): void {
  g.DetectBrowser();
  g.beginTest();

  if (g.IE) {
    g.document.getElementById("ListOfSCOs").wrap = "off";
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:beginTest
export function beginTest(g: G): void {
  if (!g.IE) {
    g.API_1484_11 = g.document.getElementById("NNAPIImplementation") as unknown as Driver;
  } else {
    g.API_1484_11 = g.document.getElementById("APIImplementation") as unknown as Driver;
  }

  g.window.setTimeout("API_1484_11.setIsBrowserNetscape(Netscape)", 20);

  // Initialize the logWindow
  g.logWindow = g.top.frames[2];

  // initialize the sco name, sco version and
  // vendor name in the Instructions form
  g.document.getElementById("pname").value = "";
  g.document.getElementById("pversion").value = "";
  g.document.getElementById("pvname").value = "";

  g.testComplete = false;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:launchSCO
export function launchSCO(g: G, scoLoc: unknown, errors: unknown): void {
  g.scosLaunched++;

  if (g.scosLaunched > 1) {
    g.terminateTest(errors);
  }

  g.scoToTest = scoLoc;

  g.writeLogEntry(g._BOTH, g._INFO, "Attempting to Launch SCO " + (g.scoToTest as string));

  g.finishedCalled = false;

  if (g.scoWin == null) {
    g.scoWin = g.window.open("SCOWrapper.htm");
  } else {
    g.writeLogEntry(g._SLOG, g._INFO, "Loading the Sharable Content Object");

    g.scoWin = g.window.open("SCOWrapper.htm");
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:fixString
export function fixString(g: G, tmpSCOLoc: unknown): string {
  // The original's String object.
  const tmp = new String(tmpSCOLoc);
  g.stringHolder = tmp.split("\\");
  const tmp1 = "file:\\\\/";
  const tmp2 = "/\\";
  let newLocation = tmp1;
  const size = g.stringHolder.length;

  for (let i = 0; i < g.stringHolder.length; i++) {
    if (i != size - 1) {
      newLocation += g.stringHolder[i] + tmp2;
    } else {
      newLocation += g.stringHolder[i];
    }
  }

  return newLocation;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:abortTest
export function abortTest(g: G): void {
  g.isTestAborted = true;

  g.document.getElementById("status_fail_4").style.visibility = "visible";

  g.document.getElementById("finish").disabled = true;
  g.document.getElementById("end").disabled = true;
  g.document.getElementById("begin").disabled = true;
  g.document.getElementById("comment1").disabled = true;
  g.document.getElementById("objective1").disabled = true;
  g.document.getElementById("datamap1").disabled = true;

  g.writeLogEntry(g._BOTH, g._TERMINATE, "SCO Test has been aborted");
  g.writeLogEntry(g._BOTH, g._TERMINATE, "NON-COMPLIANT Sharable Content Object");

  // Report to the driver that the SCO has been aborted
  api(g).abortSCOTest();
  // Close the SCO window - if it's open
  if (g.scoWin != null) {
    g.scoWin.close();
  }
  g.terminateTest("1");
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:unloadTest
export function unloadTest(g: G): void {
  if (g.isTestAborted == false) {
    api(g).abortSCOTest();
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:validateInput
export function validateInput(g: G): boolean {
  // is LMS Initialize timeout value numeric greater than zero?
  let errMsg = "The following errors were encountered:\n";
  let errors = 0;

  // set the timeoutValue
  g.timeoutValue = g.document.getElementById("inittimeout").value;

  // Check to see if the timeoutValue is a number
  if (isNaN(g.timeoutValue as number) != false) {
    errMsg += "You must enter a numeric Initialize Timeout " + "value between 0 and 999.\n";
    errors++;
  } else {
    // Now check to see if the timeoutValue is a number that is
    // greater than 0
    if ((g.timeoutValue as number) < 0) {
      errMsg += "The Initialize Timeout value must be between " + "0 and 999.\n";
      errors++;
    }
  }

  // scoLocation = document.getElementById("fileLoc").value;
  g.scoAddToList = g.document.getElementById("ListOfSCOs").value;

  // If Multi-Test, ensure 'Add to List' box has an entry
  if (g.scoAddToList == "") {
    errMsg += "There are no SCOs listed to test.\n";
    errors++;
  }

  if (errors != 0) {
    g.alert(errMsg);
    return false;
  } else {
    return true;
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:validateStep3Data
export function validateStep3Data(g: G): boolean {
  // validate user input from Step 3 of 4
  let errMsg = "The following errors were encountered:\n";
  let errors = 0;

  // Check cmi.scaled_passing_score
  const iScaledScore = g.document.getElementById("f_scaledscore").value as unknown as number;

  // Check to see if the iScaledScore is a number
  if (isNaN(iScaledScore) != false) {
    errMsg += "Scaled Passing Score must be a numeric value between " + "-1.0 and 1.0\n";
    errors++;
  } else {
    // Verify Range (-1.0 to 1.0 is valid for cmi.scaled_passing_score)
    if (iScaledScore < -1.0 || iScaledScore > 1.0) {
      errMsg += "Scaled Passing Score must be a numeric value " + "between -1.0 and 1.0\n";
      errors++;
    }
  }

  // Check cmi.max_time_allowed
  const iMaxTimeAllowed = g.document.getElementById("f_maxtimeallowed").value;

  // Check to see if the iMaxTimeAllowed is a valid timeInterval by
  // calling SCORTEDriver which calls the Data Model Duration Validator
  if (iMaxTimeAllowed != "" && api(g).checkDurationType(iMaxTimeAllowed) != true) {
    errMsg += "Max Time Allowed must be a Valid TimeInterval of the " + "form P[yY][mM][dD][T[hH][mM][s[.s]S]\n";
    errors++;
  }

  // Check cmi.completion_threshold
  const iCompletionThreshold = g.document.getElementById("f_completionthreshold").value as unknown as number;

  // Check to see if the iCompletionThreshold is a number
  if (isNaN(iCompletionThreshold) != false) {
    errMsg += "Completion Threshold must be a numeric value between " + "0.0 and 1.0\n";
    errors++;
  } else {
    // Verify Range (0.0 to 1.0 is valid for cmi.completion_threshold)
    if (iCompletionThreshold < 0.0 || iCompletionThreshold > 1.0) {
      errMsg += "Completion Threshold must be a numeric value " + "between 0.0 and 1.0\n";
      errors++;
    }
  }

  if (errors != 0) {
    g.alert(errMsg);
    return false;
  } else {
    return true;
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:validateDateTime
export function validateDateTime(g: G, checkTime: unknown): boolean {
  // Check to see if checkTime is a valid time by calling SCORTEDriver
  // which calls the Data Model Date Time Validator
  if (checkTime != "" && api(g).checkTimeSpanType(checkTime) != true) {
    return false;
  } else {
    return true;
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:startTest
export function startTest(g: G): void {
  g.document.getElementById("begin").disabled = true;
  g.document.getElementById("end").disabled = false;

  const cDate = new g.Date();

  api(g).setTestIDInfo(
    cDate.toLocaleString(),
    g.document.getElementById("pname").value,
    g.document.getElementById("pversion").value,
    g.document.getElementById("pvname").value,
  );
  g.setupInitializationData();

  if (!(g.currentSCO == g.totalNumberOfSCOs)) {
    let i = 0;
    let list = "";
    let line = "";
    for (i = 0; i < g.scoArray.length; i++) {
      if (g.scoArray[i] != "") {
        line = g.scoArray[i].replace(",", "|");
        line = line.replace("\r", "");
        line = line.replace("\n", "");
        list += line + ",";
      }
    }

    api(g).startTest(
      list,
      g.timeoutValue,
      g.studentid,
      g.studentname,
      g.credit,
      g.mode,
      g.launchdata,
      g.commentsFromLMS,
      g.objectivesData,
      g.datamapData,
      g.scaledscore,
      g.maxtimeallowed,
      g.timelimitaction,
      g.completionthreshold,
    );
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:setupInitializationData
export function setupInitializationData(g: G): void {
  if (g.document.getElementById("f_studentid").value != "") {
    g.studentid = g.document.getElementById("f_studentid").value;
  }

  if (g.document.getElementById("f_studentname").value != "") {
    g.studentname = g.document.getElementById("f_studentname").value;
  }

  if (g.document.getElementById("f_creditflag").value != "") {
    g.credit = g.document.getElementById("f_creditflag").value;
  }

  if (g.document.getElementById("f_lessonmodeflag").value != "") {
    g.mode = g.document.getElementById("f_lessonmodeflag").value;
  }

  if (g.document.getElementById("f_launchdata").value != "") {
    g.launchdata = g.document.getElementById("f_launchdata").value;
  }
  if (g.document.getElementById("f_scaledscore").value != "") {
    g.scaledscore = g.document.getElementById("f_scaledscore").value;
  }

  if (g.document.getElementById("f_maxtimeallowed").value != "") {
    g.maxtimeallowed = g.document.getElementById("f_maxtimeallowed").value;
  }

  if (g.document.getElementById("f_timelimitaction").value != "") {
    g.timelimitaction = g.document.getElementById("f_timelimitaction").value;
  }
  if (g.document.getElementById("f_completionthreshold").value != "") {
    g.completionthreshold = g.document.getElementById("f_completionthreshold").value;
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:terminateTest
export function terminateTest(g: G, errors: unknown): void {
  g.testComplete = true;
  g.totalError = errors;
  g.finishedCalled = true;
  g.window.focus();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:showCheck
export function showCheck(g: G): void {
  g.document.getElementById("finish").disabled = true;
  g.document.getElementById("status_ok_4").style.visibility = "visible";
  g.document.getElementById("status_fail_4").style.visibility = "hidden";
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:endTest
export function endTest(g: G, reportCompliance: unknown): void {
  if (reportCompliance == true) {
    g.window.setTimeout("API_1484_11.endTest(true, false, true)", 100);
  } else {
    g.window.setTimeout("API_1484_11.endTest(false, false, false)", 100);
  }

  (g.scoWin as OpenedWindow).close();

  g.currentSCO++;

  if (g.currentSCO == g.totalNumberOfSCOs) {
    g.document.getElementById("finish").disabled = true;
    g.document.getElementById("end").disabled = true;
    g.document.getElementById("row_step_3").disabled = true;

    if (g.finishedCalled) {
      g.showCheck();
    }
  } else {
    g.step3();
    g.document.getElementById("begin").disabled = true;
    g.document.getElementById("finish").disabled = true;
    g.document.getElementById("end").disabled = true;

    if (g.finishedCalled) {
      g.showCheck();
    }
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:writeLogEntry
export function writeLogEntry(g: G, log: unknown, type: unknown, msg: unknown): void {
  api(g).doWriteLogEntry(log, type, msg);
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:confirmQuit
export function confirmQuit(g: G): string | undefined {
  if (g.testComplete == false) {
    const msg = "The test is not complete.  If you leave this " + "page, \nthe test will be terminated and you will " + "lose the test log.";
    return msg;
  }
  return undefined;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:addComments1
export function addComments1(g: G): void {
  g.commentswin = g.window.open("CommentsFromLMS_UI.htm", "CommentsLMS", "HEIGHT=185,WIDTH=425");
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:addObjectiveData1
export function addObjectiveData1(g: G): void {
  g.objectivewin = g.window.open("Objectives_UI.htm", "ObjectiveData", "HEIGHT=185,WIDTH=425");
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:addDataMap1
export function addDataMap1(g: G): void {
  g.datamapwin = g.window.open("ADL_Data_UI.htm", "DataMap", "HEIGHT=185,WIDTH=425");
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:doneAddingComments
export function doneAddingComments(g: G): void {
  g.document.getElementById("comment1").disabled = true;
  (g.commentswin as OpenedWindow).close();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:loadComplete
export function loadComplete(g: G): void {
  g.document.getElementById("continue1").disabled = false;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:doneAddingObjective
export function doneAddingObjective(g: G): void {
  g.document.getElementById("objective1").disabled = true;
  (g.objectivewin as OpenedWindow).close();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:doneAddingDataMap
export function doneAddingDataMap(g: G): void {
  g.document.getElementById("datamap1").disabled = true;
  (g.datamapwin as OpenedWindow).close();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:step1
export function step1(g: G): void {
  g.document.getElementById("saveList").style.visibility = "visible";
  g.document.getElementById("clearList").style.visibility = "visible";

  g.document.getElementById("ListOfSCOs").style.visibility = "visible";
  g.document.getElementById("status_ok_1").style.visibility = "visible";
  g.document.getElementById("row_step_2").style.visibility = "visible";
  g.document.getElementById("continue1").disabled = true;
  g.document.getElementById("pname").readOnly = true;
  g.document.getElementById("pversion").readOnly = true;
  g.document.getElementById("pvname").readOnly = true;
  g.document.getElementById("row_step_2").scrollIntoView();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:step2
export function step2(g: G): void {
  if (g.document.getElementById("fileLoc").value != "") {
    g.buildList(); // to catch any straggler left in the input box
  }
  g.createArray();

  if (g.validateInput() == true) {
    g.document.getElementById("status_ok_2").style.visibility = "visible";
    g.document.getElementById("row_step_3").style.visibility = "visible";
    g.document.getElementById("status_fail_2").style.visibility = "hidden";

    g.document.getElementById("clearList").disabled = true;
    g.document.getElementById("inittimeout").disabled = true;
    g.document.getElementById("continue2").disabled = true;
    g.document.getElementById("inittimeout").readOnly = true;
    g.document.getElementById("addToList").disabled = true;
    g.document.getElementById("ListOfSCOs").disabled = true;
    g.document.getElementById("row_step_3").scrollIntoView();
  } else {
    g.document.getElementById("status_fail_2").style.visibility = "visible";
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:step3
export function step3(g: G): void {
  if (g.validateStep3Data() == true) {
    g.document.getElementById("status_fail_3").style.visibility = "hidden";
    g.document.getElementById("status_ok_3").style.visibility = "visible";
    g.document.getElementById("row_step_4").style.visibility = "visible";
    g.document.getElementById("f_studentid").readOnly = true;
    g.document.getElementById("f_studentname").readOnly = true;
    g.document.getElementById("f_creditflag").disabled = true;
    g.document.getElementById("f_lessonmodeflag").disabled = true;
    g.document.getElementById("f_launchdata").readOnly = true;
    g.document.getElementById("comment1").disabled = true;
    g.document.getElementById("objective1").disabled = true;
    g.document.getElementById("datamap1").disabled = true;
    g.document.getElementById("f_scaledscore").readOnly = true;
    g.document.getElementById("f_maxtimeallowed").readOnly = true;
    g.document.getElementById("f_timelimitaction").disabled = true;
    g.document.getElementById("f_completionthreshold").readOnly = true;
    g.document.getElementById("continue3").disabled = true;
    g.document.getElementById("row_step_4").scrollIntoView();
    g.document.getElementById("end").disabled = true;

    if (g.multipleSCOFirstSCO == "true") {
      g.multipleSCOFirstSCO = "false";
    } else {
      g.document.getElementById("begin").disabled = false;
    }
  } else {
    g.document.getElementById("status_fail_3").style.visibility = "visible";
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:step4
export function step4(g: G): void {
  g.document.getElementById("f_studentid").readOnly = false;
  g.document.getElementById("f_studentname").readOnly = false;
  g.document.getElementById("f_creditflag").disabled = false;
  g.document.getElementById("f_lessonmodeflag").disabled = false;
  g.document.getElementById("f_launchdata").readOnly = false;
  g.document.getElementById("f_scaledscore").readOnly = false;
  g.document.getElementById("f_maxtimeallowed").readOnly = false;
  g.document.getElementById("f_timelimitaction").disabled = false;
  g.document.getElementById("f_completionthreshold").readOnly = false;
  g.document.getElementById("continue3").disabled = false;
  g.document.getElementById("comment1").disabled = false;
  g.document.getElementById("objective1").disabled = false;
  g.document.getElementById("datamap1").disabled = false;
  g.document.getElementById("end").disabled = true;
  g.document.getElementById("row_step_3").scrollIntoView();

  // Re-initialize all data for the next SCO
  g.studentid = "User01";
  g.studentname = "Joe Student";
  g.credit = "credit";
  g.mode = "normal";
  g.launchdata = "";
  g.commentsFromLMS = "";
  g.objectivesData = "";
  g.datamapData = "";
  g.scaledscore = "";
  g.maxtimeallowed = "";
  g.timelimitaction = "continue,no message";
  g.completionthreshold = "";

  g.document.getElementById("f_studentid").value = "";
  g.document.getElementById("f_studentname").value = "";
  g.document.getElementById("f_creditflag").value = "credit";
  g.document.getElementById("f_lessonmodeflag").value = "normal";
  g.document.getElementById("f_launchdata").value = "";
  g.document.getElementById("f_scaledscore").value = "";
  g.document.getElementById("f_maxtimeallowed").value = "";
  g.document.getElementById("f_timelimitaction").value = "continue,no message";
  g.document.getElementById("f_completionthreshold").value = "";
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:buildList
export function buildList(g: G): void {
  // If SCO Location is blank
  const entry = g.document.getElementById("fileLoc").value;

  if (entry != "") {
    // if entry is a txt file call the load function for it.
    if (entry.lastIndexOf(".txt", entry.length) == entry.length - 4) {
      g.loadTheList(entry);
    } // if we were to verify .htm or .html scos we would do it here
    else {
      // add the entry into the textArea box
      g.document.getElementById("ListOfSCOs").value += entry;
      // prepare for the next line
      g.document.getElementById("ListOfSCOs").value += "\n";
    }
    // reset the file input box
    g.document.getElementById("scoLocDiv").innerHTML = "<input size ='40' type='file' id='fileLoc' name='fileLoc' />";
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:createArray
export function createArray(g: G): void {
  let i = 0;
  let offset = 0;

  const scoBox = g.document.getElementById("ListOfSCOs").value;

  const tempArray = scoBox.split("\n");

  // empty the scoArray
  g.scoArray = new Array<string>();

  for (i = 0; i < tempArray.length; i += 1) {
    if (tempArray[i].indexOf("\r") != 0 && tempArray[i].indexOf("\n") != 0 && tempArray[i] != "") {
      // add it to the scoArray
      g.scoArray[i - offset] = tempArray[i];
    } else {
      // it's blank so dont add this to the final array and fix the index offset
      offset += 1;
    }
  }

  g.totalNumberOfSCOs = g.scoArray.length;

  // The original then builds a numbered copy of the list in a local it never reads.
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:saveTheList
export function saveTheList(g: G): void {
  g.createArray();
  let i = 0;
  let str = "";
  const path = g.document.getElementById("fileLoc").value;

  if (g.scoArray.length > 0 && path.lastIndexOf(".txt", path.length) == path.length - 4) {
    if (g.confirm("This action will create or overwrite the file:\n" + path)) {
      for (i = 0; i < g.scoArray.length; i += 1) {
        str += g.scoArray[i].replace(",", "|");
        str += ",";
      }

      // interface to the applet and send the String ',' delimited string(URIs)
      api(g).doFileOutput(path, str);
    }
  } else {
    if (g.scoArray.length > 0) {
      g.alert('Choose a .txt file for saving to by entering the full path in the \n"SCO Address or Filename" section or by using the "Browse" button.');
    } else {
      // the list to save is empty
      g.alert("You must select at least one SCO to save a .txt file.");
    }
  }
  // reset the file input box
  g.document.getElementById("scoLocDiv").innerHTML = "<input size ='40' type='file' id='fileLoc' name='fileLoc' />";
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#function:loadTheList
export function loadTheList(g: G, path: unknown): void {
  const str = api(g).doFileInput(path);
  const tempArray = str.split(",");

  for (let i = 0; i < tempArray.length; i++) {
    if (tempArray[i] != "") {
      let tmpStr = tempArray[i] + ""; // this '+ ""' monkey business is for ff compatibility.
      tmpStr = tmpStr.replace("|", ",");
      g.document.getElementById("ListOfSCOs").value += tmpStr;
      // prepare for the next line
      g.document.getElementById("ListOfSCOs").value += "\n";
    }
  }
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#toplevel#3
export function block3(g: G): void {
  declare(
    g,
    "logWindow",
    "scoWin",
    "testComplete",
    "API_1484_11",
    "timeoutValue",
    "scoLocation",
    "scoAddToList",
    "scoList",
    "scosLaunched",
    "listOfSCOs_STR",
    "currentSCO",
    "totalNumberOfSCOs",
    "scoArray",
    "isTestAborted",
    "totalError",
    "finishedCalled",
    "studentid",
    "studentname",
    "credit",
    "mode",
    "launchdata",
    "commentsFromLMS",
    "objectivesData",
    "datamapData",
    "commentswin",
    "objectivewin",
    "datamapwin",
    "scaledscore",
    "maxtimeallowed",
    "timelimitaction",
    "completionthreshold",
    "multipleSCOFirstSCO",
    "_INFO",
    "_WARNING",
    "_PASSED",
    "_FAILED",
    "_TERMINATE",
    "_COMPLIANT",
    "_OTHER",
    "_HEADER",
    "_BOTH",
    "_DLOG",
    "_SLOG",
  );
  g.initializeTest = () => initializeTest(g);
  g.beginTest = () => beginTest(g);
  g.launchSCO = (scoLoc, errors) => launchSCO(g, scoLoc, errors);
  g.fixString = (tmpSCOLoc) => fixString(g, tmpSCOLoc);
  g.abortTest = () => abortTest(g);
  g.unloadTest = () => unloadTest(g);
  g.validateInput = () => validateInput(g);
  g.validateStep3Data = () => validateStep3Data(g);
  g.validateDateTime = (checkTime) => validateDateTime(g, checkTime);
  g.startTest = () => startTest(g);
  g.setupInitializationData = () => setupInitializationData(g);
  g.terminateTest = (errors) => terminateTest(g, errors);
  g.showCheck = () => showCheck(g);
  g.endTest = (reportCompliance) => endTest(g, reportCompliance);
  g.writeLogEntry = (log, type, msg) => writeLogEntry(g, log, type, msg);
  g.confirmQuit = () => confirmQuit(g);
  g.addComments1 = () => addComments1(g);
  g.addObjectiveData1 = () => addObjectiveData1(g);
  g.addDataMap1 = () => addDataMap1(g);
  g.doneAddingComments = () => doneAddingComments(g);
  g.loadComplete = () => loadComplete(g);
  g.doneAddingObjective = () => doneAddingObjective(g);
  g.doneAddingDataMap = () => doneAddingDataMap(g);
  g.step1 = () => step1(g);
  g.step2 = () => step2(g);
  g.step3 = () => step3(g);
  g.step4 = () => step4(g);
  g.buildList = () => buildList(g);
  g.createArray = () => createArray(g);
  g.saveTheList = () => saveTheList(g);
  g.loadTheList = (path) => loadTheList(g, path);

  g.logWindow = g.top.frames[2];
  g.scoWin = null;

  // variable to indicate if the test is complete
  g.testComplete = false;

  // variable that holds the reference to the Test Suite API
  g.API_1484_11 = null;

  // variable used to hold the time out period
  g.timeoutValue = 0;

  // variable used to hold the SCO Location
  g.scoLocation = "";

  // variable used to hold the Add to List Filename(s)
  g.scoAddToList = "";

  // variable used to hold the list of SCOs being tested
  g.scoList = "";

  // variable used to indicate the number of SCOs launched
  g.scosLaunched = 0;

  g.listOfSCOs_STR = "";
  g.currentSCO = 0;
  g.totalNumberOfSCOs = 0;

  g.scoArray = new Array<string>();

  g.isTestAborted = false;
  g.totalError = "0";

  g.finishedCalled = false;

  g.studentid = "User01";
  g.studentname = "Joe Student";
  g.credit = "credit";
  g.mode = "normal";
  g.launchdata = "";

  g.commentsFromLMS = "";
  g.objectivesData = "";
  g.datamapData = "";

  g.commentswin = "";
  g.objectivewin = "";
  g.datamapwin = "";
  g.scaledscore = "";
  g.maxtimeallowed = "";
  g.timelimitaction = "continue,no message";
  g.completionthreshold = "";

  // indicates whether it's the first SCO of a multi-SCO test.
  g.multipleSCOFirstSCO = "true";

  // define the log message type constants
  g._INFO = "0"; //  0 = informational (diagnostic, trace, etc.)
  g._WARNING = "1"; //  1 = warning
  g._PASSED = "2"; //  2 = compliance check passed
  g._FAILED = "3"; //  3 = compliance check failure
  g._TERMINATE = "4"; //  4 = test suite termination due to
  //      noncompliance or error
  g._COMPLIANT = "5"; //  5 = subject is found to be compliant
  g._OTHER = "9"; //  other
  g._HEADER = "10";

  // constants for which log to write to
  g._BOTH = "0";
  g._DLOG = "1";
  g._SLOG = "2";
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:body.onload@1155
export function body_onload_1155(this: unknown, g: G, _event: unknown): void {
  g.initializeTest();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:body.onunload@1155
export function body_onunload_1155(this: unknown, g: G, _event: unknown): void {
  g.unloadTest();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:a.onclick@1231
export function a_onclick_1231(this: { href: unknown }, g: G, _event: unknown): boolean {
  (g.window as unknown as { open(url: unknown): unknown }).open(this.href);
  return false;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1306
export function input_onclick_1306(this: unknown, g: G, _event: unknown): void {
  g.step1();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1375
export function input_onclick_1375(this: unknown, g: G, _event: unknown): void {
  g.buildList();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1408
export function input_onclick_1408(this: unknown, g: G, _event: unknown): void {
  g.saveTheList();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1414
export function input_onclick_1414(this: unknown, g: G, _event: unknown): void {
  g.document.getElementById("ListOfSCOs").value = "";
  g.scoArray.length = 0;
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1427
export function input_onclick_1427(this: unknown, g: G, _event: unknown): void {
  g.step2();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1526
export function input_onclick_1526(this: unknown, g: G, _event: unknown): void {
  g.addComments1();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1564
export function input_onclick_1564(this: unknown, g: G, _event: unknown): void {
  g.addObjectiveData1();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1579
export function input_onclick_1579(this: unknown, g: G, _event: unknown): void {
  g.addDataMap1();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1651
export function input_onclick_1651(this: unknown, g: G, _event: unknown): void {
  g.step3();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1694
export function input_onclick_1694(this: unknown, g: G, _event: unknown): void {
  g.startTest();
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1697
export function input_onclick_1697(this: unknown, g: G, _event: unknown): void {
  g.endTest(true);
}

// @port js:TestSuite/scoRTE/SCORTEInstructions.htm#handler:input.onclick@1706
export function input_onclick_1706(this: unknown, g: G, _event: unknown): void {
  g.abortTest();
}
