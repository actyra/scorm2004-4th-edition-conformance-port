// The plants of src/pages/TestSuite/scoRTE/SCORTEInstructions.ts, for scripts/plants-page-scripts.mjs: each
// statement's plausible wrong translation, and the original's faults a translation could be tempted to fix.
const R = String.raw;
const si = (name, from, to) => ({ name: `Instructions ${name}`, file: "src/pages/TestSuite/scoRTE/SCORTEInstructions.ts", from, to });
const click = (line, call) =>
  si(`input ${line}: does nothing`, R`export function input_onclick_${line}(this: unknown, g: G, _event: unknown): void {
  ${call}`, R`export function input_onclick_${line}(this: unknown, g: G, _event: unknown): void {`);

export const instructionsPlants = [
  si("initializeTest: wrap set outside IE", R`  if (g.IE) {
    g.document.getElementById("ListOfSCOs").wrap = "off";`, R`  if (!g.IE) {
    g.document.getElementById("ListOfSCOs").wrap = "off";`),
  si("initializeTest: wrap value", R`.wrap = "off";`, R`.wrap = "soft";`),
  si("initializeTest: test not begun", R`  g.DetectBrowser();
  g.beginTest();`, R`  g.DetectBrowser();`),
  si("beginTest: IE's driver outside IE", R`  if (!g.IE) {
    g.API_1484_11 = g.document.getElementById("NNAPIImplementation")`, R`  if (g.IE) {
    g.API_1484_11 = g.document.getElementById("NNAPIImplementation")`),
  si("beginTest: the timer given a function", R`g.window.setTimeout("API_1484_11.setIsBrowserNetscape(Netscape)", 20);`, R`g.window.setTimeout((() => g.API_1484_11?.setIsBrowserNetscape(g.Netscape)) as unknown as string, 20);`),
  si("beginTest: timer delay", R`"API_1484_11.setIsBrowserNetscape(Netscape)", 20);`, R`"API_1484_11.setIsBrowserNetscape(Netscape)", 0);`),
  si("beginTest: log frame not read again", R`  // Initialize the logWindow
  g.logWindow = g.top.frames[2];
`, ""),
  si("beginTest: vendor kept", R`  g.document.getElementById("pvname").value = "";`, ""),
  si("beginTest: test marked complete", R`  g.testComplete = false;
}`, R`  g.testComplete = true;
}`),

  si("launchSCO: count not kept", R`  g.scosLaunched++;`, ""),
  si("launchSCO: the first SCO terminates", R`if (g.scosLaunched > 1)`, R`if (g.scosLaunched >= 1)`),
  si("launchSCO: errors not passed", R`    g.terminateTest(errors);`, R`    g.terminateTest("0");`),
  si("launchSCO: scoToTest not on the window", R`  g.scoToTest = scoLoc;
`, ""),
  si("launchSCO: log", R`g.writeLogEntry(g._BOTH, g._INFO, "Attempting to Launch SCO "`, R`g.writeLogEntry(g._DLOG, g._INFO, "Attempting to Launch SCO "`),
  si("launchSCO: finished flag kept", R`  g.finishedCalled = false;

  if (g.scoWin == null) {`, R`
  if (g.scoWin == null) {`),
  si("launchSCO: no loading message", R`    g.writeLogEntry(g._SLOG, g._INFO, "Loading the Sharable Content Object");
`, ""),
  si("launchSCO: the next window not opened", R`    g.scoWin = g.window.open("SCOWrapper.htm");
  }
}`, R`  }
}`),

  si("fixString: split on slashes", R`g.stringHolder = tmp.split("\\");`, R`g.stringHolder = tmp.split("/");`),
  si("fixString: scheme", R`const tmp1 = "file:\\\\/";`, R`const tmp1 = "file:///";`),
  si("fixString: separator", R`const tmp2 = "/\\";`, R`const tmp2 = "/";`),
  si("fixString: the last part separated too", R`if (i != size - 1)`, R`if (i != size)`),

  si("abortTest: not flagged", R`  g.isTestAborted = true;
`, ""),
  si("abortTest: stop icon hidden", R`g.document.getElementById("status_fail_4").style.visibility = "visible";`, R`g.document.getElementById("status_fail_4").style.visibility = "hidden";`),
  si("abortTest: Launch SCO left enabled", R`  g.document.getElementById("begin").disabled = true;
  g.document.getElementById("comment1").disabled = true;`, R`  g.document.getElementById("comment1").disabled = true;`),
  si("abortTest: data map left enabled", R`  g.document.getElementById("datamap1").disabled = true;

  g.writeLogEntry(g._BOTH, g._TERMINATE`, R`
  g.writeLogEntry(g._BOTH, g._TERMINATE`),
  si("abortTest: one message", R`  g.writeLogEntry(g._BOTH, g._TERMINATE, "NON-COMPLIANT Sharable Content Object");
`, ""),
  si("abortTest: driver not told", R`  // Report to the driver that the SCO has been aborted
  api(g).abortSCOTest();`, R`  // Report to the driver that the SCO has been aborted`),
  si("abortTest: SCO window left open", R`    g.scoWin.close();
`, ""),
  si("abortTest: errors", R`  g.terminateTest("1");`, R`  g.terminateTest("0");`),
  si("unloadTest: aborts after an abort", R`  if (g.isTestAborted == false) {`, R`  if (true) {`),

  si("validateInput: time-out as a number", R`  g.timeoutValue = g.document.getElementById("inittimeout").value;`, R`  g.timeoutValue = Number(g.document.getElementById("inittimeout").value);`),
  si("validateInput: not-a-number let through", R`  if (isNaN(g.timeoutValue as number) != false) {`, R`  if (false) {`),
  si("validateInput: negative let through", R`    if ((g.timeoutValue as number) < 0) {`, R`    if ((g.timeoutValue as number) < -1) {`),
  si("validateInput: list not required", R`  if (g.scoAddToList == "") {`, R`  if (false) {`),
  si("validateInput: no alert", R`    errMsg += "There are no SCOs listed to test.\n";
    errors++;
  }

  if (errors != 0) {
    g.alert(errMsg);`, R`    errMsg += "There are no SCOs listed to test.\n";
    errors++;
  }

  if (errors != 0) {`),
  si("validateInput: an empty list not counted", R`    errMsg += "There are no SCOs listed to test.\n";
    errors++;`, R`    errMsg += "There are no SCOs listed to test.\n";`),

  si("validateStep3Data: a score not a number passes", R`  if (isNaN(iScaledScore) != false) {`, R`  if (false) {`),
  si("validateStep3Data: score below -1", R`iScaledScore < -1.0`, R`iScaledScore < -2.0`),
  si("validateStep3Data: score above 1", R`iScaledScore > 1.0`, R`iScaledScore > 2.0`),
  si("validateStep3Data: duration not checked", R`  if (iMaxTimeAllowed != "" && api(g).checkDurationType(iMaxTimeAllowed) != true) {`, R`  if (false) {`),
  si("validateStep3Data: an empty duration checked", R`  if (iMaxTimeAllowed != "" && api(g).checkDurationType(iMaxTimeAllowed) != true) {`, R`  if (api(g).checkDurationType(iMaxTimeAllowed) != true) {`),
  si("validateStep3Data: a threshold not a number passes", R`  if (isNaN(iCompletionThreshold) != false) {`, R`  if (false) {`),
  si("validateStep3Data: threshold below 0", R`iCompletionThreshold < 0.0`, R`iCompletionThreshold < -1.0`),
  si("validateStep3Data: threshold above 1", R`iCompletionThreshold > 1.0`, R`iCompletionThreshold > 2.0`),
  si("validateStep3Data: no alert", R`      errMsg += "Completion Threshold must be a numeric value " + "between 0.0 and 1.0\n";
      errors++;
    }
  }

  if (errors != 0) {
    g.alert(errMsg);`, R`      errMsg += "Completion Threshold must be a numeric value " + "between 0.0 and 1.0\n";
      errors++;
    }
  }

  if (errors != 0) {`),
  si("validateDateTime: an empty time checked", R`  if (checkTime != "" && api(g).checkTimeSpanType(checkTime) != true) {`, R`  if (api(g).checkTimeSpanType(checkTime) != true) {`),
  si("validateDateTime: inverted", R`  if (checkTime != "" && api(g).checkTimeSpanType(checkTime) != true) {`, R`  if (checkTime != "" && api(g).checkTimeSpanType(checkTime) == true) {`),

  si("startTest: Launch SCO left enabled", R`  g.document.getElementById("begin").disabled = true;
  g.document.getElementById("end").disabled = false;`, R`  g.document.getElementById("end").disabled = false;`),
  si("startTest: the machine's clock", R`  const cDate = new g.Date();`, R`  const cDate = new Date();`),
  si("startTest: vendor not sent", R`    g.document.getElementById("pvname").value,
  );`, R`    "",
  );`),
  si("startTest: data not set up", R`  g.setupInitializationData();
`, ""),
  si("startTest: started when every SCO is done", R`  if (!(g.currentSCO == g.totalNumberOfSCOs)) {`, R`  if (true) {`),
  si("startTest: every comma a bar", R`line = g.scoArray[i].replace(",", "|");`, R`line = g.scoArray[i].replace(/,/g, "|");`),
  si("startTest: carriage return kept", R`        line = line.replace("\r", "");
`, ""),
  si("startTest: blank entries sent", R`      if (g.scoArray[i] != "") {
        line`, R`      if (true) {
        line`),
  si("startTest: learner id and name swapped", R`      g.studentid,
      g.studentname,`, R`      g.studentname,
      g.studentid,`),
  si("startTest: data map not sent", R`      g.datamapData,
`, ""),

  si("setupInitializationData: learner id always taken", R`  if (g.document.getElementById("f_studentid").value != "") {`, R`  if (true) {`),
  si("setupInitializationData: name not read", R`    g.studentname = g.document.getElementById("f_studentname").value;`, R`    g.studentname = "Joe Student";`),
  si("setupInitializationData: credit not read", R`    g.credit = g.document.getElementById("f_creditflag").value;`, R`    g.credit = "credit";`),
  si("setupInitializationData: launch data not read", R`    g.launchdata = g.document.getElementById("f_launchdata").value;`, R`    g.launchdata = "";`),
  si("setupInitializationData: time limit action not read", R`  if (g.document.getElementById("f_timelimitaction").value != "") {`, R`  if (false) {`),
  si("setupInitializationData: threshold not read", R`    g.completionthreshold = g.document.getElementById("f_completionthreshold").value;`, R`    g.completionthreshold = "";`),

  si("terminateTest: not complete", R`  g.testComplete = true;
  g.totalError = errors;`, R`  g.totalError = errors;`),
  si("terminateTest: errors not kept", R`  g.totalError = errors;`, R`  g.totalError = "0";`),
  si("terminateTest: finished not marked", R`  g.finishedCalled = true;
  g.window.focus();`, R`  g.window.focus();`),
  si("terminateTest: no focus", R`  g.window.focus();
`, ""),
  si("showCheck: check hidden", R`g.document.getElementById("status_ok_4").style.visibility = "visible";`, R`g.document.getElementById("status_ok_4").style.visibility = "hidden";`),
  si("showCheck: stop icon left", R`  g.document.getElementById("status_fail_4").style.visibility = "hidden";
`, ""),

  si("endTest: compared strictly", R`  if (reportCompliance == true) {`, R`  if (reportCompliance === true) {`),
  si("endTest: compliance arguments", R`"API_1484_11.endTest(true, false, true)"`, R`"API_1484_11.endTest(true, true, true)"`),
  si("endTest: SCO window left open", R`  (g.scoWin as OpenedWindow).close();
`, ""),
  si("endTest: count not advanced", R`  g.currentSCO++;
`, ""),
  si("endTest: never the last", R`  if (g.currentSCO == g.totalNumberOfSCOs) {
    g.document.getElementById("finish").disabled = true;`, R`  if (false) {
    g.document.getElementById("finish").disabled = true;`),
  si("endTest: step 3 not disabled at the end", R`    g.document.getElementById("row_step_3").disabled = true;
`, ""),
  si("endTest: the check shown unfinished, last", R`    if (g.finishedCalled) {
      g.showCheck();
    }
  } else {`, R`    if (true) {
      g.showCheck();
    }
  } else {`),
  si("endTest: step 3 not run", R`    g.step3();
`, ""),
  si("endTest: the check shown unfinished, next", R`    if (g.finishedCalled) {
      g.showCheck();
    }
  }
}`, R`    if (true) {
      g.showCheck();
    }
  }
}`),
  si("writeLogEntry: arguments", R`api(g).doWriteLogEntry(log, type, msg);`, R`api(g).doWriteLogEntry(type, log, msg);`),
  si("confirmQuit: always", R`  if (g.testComplete == false) {`, R`  if (true) {`),
  si("confirmQuit: message", R`"page, \nthe test will be terminated`, R`"page, the test will be terminated`),

  si("addComments1: window not kept", R`  g.commentswin = g.window.open(`, R`  g.window.open(`),
  si("addObjectiveData1: window name", R`"Objectives_UI.htm", "ObjectiveData"`, R`"Objectives_UI.htm", "Objectives"`),
  si("addDataMap1: features", R`"ADL_Data_UI.htm", "DataMap", "HEIGHT=185,WIDTH=425"`, R`"ADL_Data_UI.htm", "DataMap", "HEIGHT=185"`),
  si("doneAddingComments: window left open", R`  (g.commentswin as OpenedWindow).close();`, ""),
  si("doneAddingObjective: button left enabled", R`  g.document.getElementById("objective1").disabled = true;
  (g.objectivewin`, R`  (g.objectivewin`),
  si("doneAddingDataMap: window left open", R`  (g.datamapwin as OpenedWindow).close();`, ""),
  si("loadComplete: Continue stays disabled", R`  g.document.getElementById("continue1").disabled = false;`, R`  g.document.getElementById("continue1").disabled = true;`),

  si("step1: list hidden", R`  g.document.getElementById("ListOfSCOs").style.visibility = "visible";
`, ""),
  si("step1: title editable", R`  g.document.getElementById("pname").readOnly = true;
`, ""),
  si("step1: not scrolled", R`  g.document.getElementById("row_step_2").scrollIntoView();
`, ""),
  si("step2: straggler ignored", R`  if (g.document.getElementById("fileLoc").value != "") {
    g.buildList();`, R`  if (false) {
    g.buildList();`),
  si("step2: list not rebuilt", R`  g.createArray();

  if (g.validateInput() == true) {`, R`
  if (g.validateInput() == true) {`),
  si("step2: stop icon kept", R`    g.document.getElementById("status_fail_2").style.visibility = "hidden";
`, ""),
  si("step2: time-out editable", R`    g.document.getElementById("inittimeout").readOnly = true;
`, ""),
  si("step2: stop icon not shown", R`    g.document.getElementById("status_fail_2").style.visibility = "visible";
`, ""),
  si("step3: first-SCO flag not cleared", R`      g.multipleSCOFirstSCO = "false";
`, ""),
  si("step3: Launch SCO enabled the first time", R`    if (g.multipleSCOFirstSCO == "true") {`, R`    if (false) {`),
  si("step3: credit editable", R`    g.document.getElementById("f_creditflag").disabled = true;
`, ""),
  si("step3: stop icon not shown", R`    g.document.getElementById("status_fail_3").style.visibility = "visible";
`, ""),
  si("step4: learner id kept", R`  // Re-initialize all data for the next SCO
  g.studentid = "User01";`, R`  // Re-initialize all data for the next SCO`),
  si("step4: time limit action emptied", R`  g.timelimitaction = "continue,no message";
  g.completionthreshold = "";

  g.document.getElementById("f_studentid").value = "";`, R`  g.timelimitaction = "";
  g.completionthreshold = "";

  g.document.getElementById("f_studentid").value = "";`),
  si("step4: credit field emptied", R`g.document.getElementById("f_creditflag").value = "credit";`, R`g.document.getElementById("f_creditflag").value = "";`),
  si("step4: Continue left disabled", R`  g.document.getElementById("continue3").disabled = false;
`, ""),
  si("step4: comments kept", R`  g.commentsFromLMS = "";
  g.objectivesData = "";
  g.datamapData = "";
  g.scaledscore`, R`  g.objectivesData = "";
  g.datamapData = "";
  g.scaledscore`),

  si("buildList: an empty entry added", R`  if (entry != "") {`, R`  if (true) {`),
  si("buildList: only names ending .txt loaded", R`    if (entry.lastIndexOf(".txt", entry.length) == entry.length - 4) {`, R`    if (entry.endsWith(".txt")) {`),
  si("buildList: no line end", R`      g.document.getElementById("ListOfSCOs").value += "\n";
    }
    // reset`, R`    }
    // reset`),
  si("buildList: file box kept", R`    g.document.getElementById("scoLocDiv").innerHTML = "<input size ='40' type='file' id='fileLoc' name='fileLoc' />";
  }
}`, R`  }
}`),
  si("createArray: the old list kept", R`  g.scoArray = new Array<string>();

  for`, R`
  for`),
  si("createArray: lines of a carriage return kept", R`tempArray[i].indexOf("\r") != 0 && `, ""),
  si("createArray: holes left", R`g.scoArray[i - offset] = tempArray[i];`, R`g.scoArray[i] = tempArray[i];`),
  si("createArray: count not kept", R`  g.totalNumberOfSCOs = g.scoArray.length;
`, ""),
  si("saveTheList: list not rebuilt", R`  g.createArray();
  let i = 0;`, R`  let i = 0;`),
  si("saveTheList: not confirmed", R`    if (g.confirm("This action will create or overwrite the file:\n" + path)) {`, R`    if (true) {`),
  si("saveTheList: only names ending .txt", R`path.lastIndexOf(".txt", path.length) == path.length - 4`, R`path.endsWith(".txt")`),
  si("saveTheList: every comma a bar", R`str += g.scoArray[i].replace(",", "|");`, R`str += g.scoArray[i].replace(/,/g, "|");`),
  si("saveTheList: no trailing comma", R`        str += ",";
`, ""),
  si("saveTheList: the wrong alert", R`    if (g.scoArray.length > 0) {
      g.alert('Choose`, R`    if (false) {
      g.alert('Choose`),
  si("saveTheList: file box kept", R`
  // reset the file input box
  g.document.getElementById("scoLocDiv").innerHTML = "<input size ='40' type='file' id='fileLoc' name='fileLoc' />";
}`, R`
}`),
  si("loadTheList: blank entries added", R`    if (tempArray[i] != "") {`, R`    if (true) {`),
  si("loadTheList: every bar a comma", R`tmpStr = tmpStr.replace("|", ",");`, R`tmpStr = tmpStr.replace(/\|/g, ",");`),
  si("loadTheList: split on bars", R`const tempArray = str.split(",");`, R`const tempArray = str.split("|");`),

  si("block3: logWindow not declared", R`    "logWindow",
    "scoWin",`, R`    "scoWin",`),
  si("block3: log frame", R`  g.logWindow = g.top.frames[2];
  g.scoWin = null;`, R`  g.logWindow = g.top.frames[1];
  g.scoWin = null;`),
  si("block3: time-out default as text", R`  g.timeoutValue = 0;`, R`  g.timeoutValue = "0";`),
  si("block3: credit default", R`  g.credit = "credit";
  g.mode = "normal";
  g.launchdata = "";

  g.commentsFromLMS`, R`  g.credit = "no-credit";
  g.mode = "normal";
  g.launchdata = "";

  g.commentsFromLMS`),
  si("block3: first-SCO flag", R`  g.multipleSCOFirstSCO = "true";`, R`  g.multipleSCOFirstSCO = "false";`),
  si("block3: terminate constant", R`  g._TERMINATE = "4";`, R`  g._TERMINATE = "3";`),
  si("block3: summary log constant", R`  g._SLOG = "2";`, R`  g._SLOG = "1";`),
  si("block3: total error as a number", R`  g.totalError = "0";`, R`  g.totalError = 0;`),

  si("onload: does nothing", R`export function body_onload_1155(this: unknown, g: G, _event: unknown): void {
  g.initializeTest();`, R`export function body_onload_1155(this: unknown, g: G, _event: unknown): void {`),
  si("onunload: does nothing", R`export function body_onunload_1155(this: unknown, g: G, _event: unknown): void {
  g.unloadTest();`, R`export function body_onunload_1155(this: unknown, g: G, _event: unknown): void {`),
  si("About link: not cancelled", R`  return false;
}`, R`  return true;
}`),
  si("About link: a target added", R`.open(this.href);`, R`.open(this.href, "_blank");`),
  si("Clear The List: the box kept", R`  g.document.getElementById("ListOfSCOs").value = "";
  g.scoArray.length = 0;`, R`  g.scoArray.length = 0;`),
  si("Clear The List: the script's list kept", R`  g.scoArray.length = 0;
`, ""),
  click("1306", "g.step1();"),
  click("1375", "g.buildList();"),
  click("1408", "g.saveTheList();"),
  click("1427", "g.step2();"),
  click("1526", "g.addComments1();"),
  click("1564", "g.addObjectiveData1();"),
  click("1579", "g.addDataMap1();"),
  click("1651", "g.step3();"),
  click("1694", "g.startTest();"),
  click("1697", "g.endTest(true);"),
  click("1706", "g.abortTest();"),
  si("Complete Test: without compliance", R`  g.endTest(true);`, R`  g.endTest(false);`),
];
