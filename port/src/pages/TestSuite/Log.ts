// @port js:TestSuite/Log.htm
import { declare } from "../declare.ts";
/**
 * The JavaScript of ADL's TestSuite/Log.htm, translated (docs/design/page-host.md D2); see
 * scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original in
 * test/page-scripts.test.ts.
 *
 * The log window of the SCO and Content Package tests. Its onload detects the browser and, 100 ms later by a
 * timer given the text "displayInterface();", finds the log applet (LogManagerInterfaceApplet, the outer
 * object outside IE, the inner one in IE), writes the log's title from it, and has it write the environment.
 * The applet then calls writeLogEntry for each line. Blocks 1 and 2 are scripts/EmulationCode.js and
 * scripts/BrowserDetect.js.
 *
 * The original's faults are kept:
 *  - displayInterface declares its own logTitleText, so the window's stays undefined and setUp() ends its text
 *    with "undefined";
 *  - writeLogEntry looks for the "4th" mark with String.prototype.search, which takes its text as a regular
 *    expression ("." matching any character), and compares type with `==`;
 *  - saveLog's default name joins the hour and the minutes unpadded (10:05 gives "105").
 * `new Date()` is the window's Date, as a browser's script finds it.
 */

/** The log applet, as the page's script calls it (src/org/adl/logging/LogManagerInterfaceApplet.ts). */
interface LogApplet {
  getPath(): string | null;
  getADLTitle(): string | null;
  getSCORMTitle(): string | null;
  getTSTitle(): string | null;
  getTestLogTitle(): string | null;
  writeEnvInfo(version: unknown, name: unknown, ok: unknown): void;
  saveLogContentIE(content: string | null, name: string | null): void;
  saveLog(): void;
}

/** The page's elements the script reaches by id: the applets, the log's div, the buttons' row. */
interface PageElement extends LogApplet {
  insertAdjacentHTML(where: string, html: string): void;
  insertAdjacentText(where: string, text: string): void;
  scrollIntoView(alignToTop: boolean): void;
  innerHTML: string;
  style: { visibility: string };
}

/** The window names the page's script reads and writes. */
export interface LogWindow {
  document: { getElementById(id: string): PageElement };
  window: { setTimeout(code: string, delay: number): unknown; open(url: unknown, name: string, features: string): unknown };
  Date: new () => { getHours(): number; getMinutes(): number; getMonth(): number; getDate(): number };
  IE: boolean;
  browserVersion: unknown;
  browserName: unknown;
  browserOK: unknown;
  DetectBrowser(): void;
  DetectUnsupportedBrowser(): unknown;
  testlog: string | null | undefined;
  logTitleText: string | undefined;
  currPath: string | null | undefined;
  navTempText: string;
  htmlcontent: string | undefined;
  appObj: LogApplet | undefined;
  _INFO: number;
  _WARNING: number;
  adl: string | null;
  scorm: string | null;
  testsuite: string | null;
  displayInterface(): void;
  initializeTest(): void;
  writeLogEntry(type: unknown, msg: string): void;
  saveLog(): void;
  readInLog(): void;
  setUp(): void;
  editLog(): void;
  legendLog(): void;
  doSaveLog(): void;
}

// @port js:TestSuite/Log.htm#function:displayInterface
export function displayInterface(g: LogWindow): void {
  if (!g.IE) {
    g.appObj = g.document.getElementById("NNlogInterface");
  } else {
    g.appObj = g.document.getElementById("logInterface");
  }

  //Gets the path to construct the img src attribute in write msg
  g.currPath = g.appObj.getPath();

  g.adl = g.appObj.getADLTitle();
  g.scorm = g.appObj.getSCORMTitle();
  g.testsuite = g.appObj.getTSTitle();
  g.testlog = g.appObj.getTestLogTitle();

  // The original declares this name again here: the window's logTitleText is left undefined.
  let logTitleText = '      <table width="500">\n';
  logTitleText = logTitleText + "         <tr>\n";
  logTitleText += '            <td class="ADLTitle">\n';
  logTitleText += g.adl;
  logTitleText += "            </td>\n";
  logTitleText += "         </tr>\n";
  logTitleText += "         <tr>\n";
  logTitleText += '            <td class="logTitle">\n';
  logTitleText += g.scorm;
  logTitleText += "            </td>\n";
  logTitleText += "         </tr>\n";
  logTitleText += "         <tr>\n";
  logTitleText += '            <td class="logTitle">\n';
  logTitleText += g.testsuite;
  logTitleText += "            </td>\n";
  logTitleText += "         </tr>\n";
  logTitleText += "         <tr>\n";
  logTitleText += '            <td class="logTitle">\n';
  logTitleText += g.testlog;
  logTitleText += "            </td>\n";
  logTitleText += "         </tr>\n";
  logTitleText += "      </table>\n";
  logTitleText += "      <br />\n";

  g.document.getElementById("logText").insertAdjacentHTML("BeforeEnd", logTitleText);

  // Write Environment Information to the Screen
  g.appObj.writeEnvInfo(g.browserVersion, g.browserName, g.browserOK);
}

// @port js:TestSuite/Log.htm#function:initializeTest
export function initializeTest(g: LogWindow): void {
  //Alerts the user if the browser isn't supported.
  g.DetectBrowser();
  g.browserOK = g.DetectUnsupportedBrowser();
  g.window.setTimeout("displayInterface();", 100);
}

// @port js:TestSuite/Log.htm#function:writeLogEntry
export function writeLogEntry(g: LogWindow, type: unknown, msg: string): void {
  let displayMsg = '<table width="600"><tr>';
  const logtext_elem = g.document.getElementById("logText");
  let needsPrinted = true;

  if (msg.search("4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;/sup&gt;") != -1) {
    msg = msg.replace(/4&lt;sup style=&quot;font-size:0.8em;&quot;&gt;th&lt;\/sup&gt;/g, "4<sup>th</sup>");
  }

  if (type == 6) {
    const bar = "<hr />";
    displayMsg += '<td>    <div id="defaultOther">&nbsp;&nbsp;&nbsp;';
    logtext_elem.insertAdjacentHTML("BeforeEnd", displayMsg);
    logtext_elem.insertAdjacentHTML("BeforeEnd", bar);
    logtext_elem.insertAdjacentText("BeforeEnd", msg);
    logtext_elem.insertAdjacentHTML("BeforeEnd", bar);
    logtext_elem.insertAdjacentHTML("BeforeEnd", "</div></td></tr></table>\n");
    needsPrinted = false;
  } else if (msg == "<hr />") {
    logtext_elem.insertAdjacentHTML("BeforeEnd", "<br />" + msg + "<br />");
    needsPrinted = false;
  }

  if (needsPrinted) {
    displayMsg += msg + "</tr></table>\n";
    logtext_elem.insertAdjacentHTML("BeforeEnd", displayMsg);
  }

  //have to hide the applet while scrolling to avoid image refresh problems
  g.document.getElementById("logbuttons").style.visibility = "hidden";
  logtext_elem.scrollIntoView(false);
  g.document.getElementById("logbuttons").style.visibility = "visible";
}

// @port js:TestSuite/Log.htm#function:saveLog
export function saveLog(g: LogWindow): void {
  const currentTime = new g.Date();
  const hour = currentTime.getHours();
  const min = currentTime.getMinutes();
  let month = currentTime.getMonth();
  // add one to the Month - JavaScript Months start 0 - Jan, 1 - Feb.
  month = month + 1;
  const date = currentTime.getDate();

  // Build Default file name: Example - TestLog_7_12_1059.htm
  const time = "TestLog_" + month + "_" + date + "_" + hour + min;

  g.readInLog();

  (g.appObj as LogApplet).saveLogContentIE(g.htmlcontent as string, time);
}

// @port js:TestSuite/Log.htm#function:readInLog
export function readInLog(g: LogWindow): void {
  g.htmlcontent = "<html>\n";
  g.htmlcontent += "   <head>\n";
  g.htmlcontent += '      <meta http-equiv="expires" content="Tue, 20 Aug 1999 01:00:00 GMT">\n';
  g.htmlcontent += '      <meta http-equiv="Pragma" content="no-cache">\n\n';
  g.htmlcontent += "      <title>Test Log</title>\n";
  g.htmlcontent += "      <style>\n";
  g.htmlcontent += "         table.logTitle\n";
  g.htmlcontent += "         {\n";
  g.htmlcontent += "            font-size: 12px;\n";
  g.htmlcontent += "            font-family :  Arial, Helvetica, sans-serif;\n";
  g.htmlcontent += "            color: Purple;\n";
  g.htmlcontent += "            text-align: center;\n";
  g.htmlcontent += "         }\n";
  g.htmlcontent += "      </style>\n";
  g.htmlcontent += "   </head>\n\n";
  g.htmlcontent += "   <body>\n ";
  g.htmlcontent += g.document.getElementById("logText").innerHTML;
  g.htmlcontent += "   </body>\n</html>";
}

// @port js:TestSuite/Log.htm#function:setUp
export function setUp(g: LogWindow): void {
  g.navTempText = "<html>\n";
  g.navTempText += "   <head>\n";
  g.navTempText += '      <meta http-equiv="expires" content="Tue, 20 Aug 1999 01:00:00 GMT">\n';
  g.navTempText += '      <meta http-equiv="Pragma" content="no-cache">\n\n';
  g.navTempText += "      <title>Test Log</title>\n";
  g.navTempText += "      <style>\n";
  g.navTempText += "         table.logTitle\n";
  g.navTempText += "         {\n";
  g.navTempText += "            font-size: 12px;\n";
  g.navTempText += "            font-family :  Arial, Helvetica, sans-serif;\n";
  g.navTempText += "            color: Purple;\n";
  g.navTempText += "            text-align: center;\n";
  g.navTempText += "         }\n";
  g.navTempText += "      </style>\n";
  g.navTempText += "   </head>\n\n";
  g.navTempText += "   <body>\n ";
  // The window's logTitleText, never set (displayInterface writes its own): "undefined".
  g.navTempText += g.logTitleText as string;
}

// @port js:TestSuite/Log.htm#function:editLog
export function editLog(g: LogWindow): void {
  // The original keeps the opened window in a local it never reads.
  g.window.open("LogEditor.htm", "LogEditor", "HEIGHT=375,WIDTH=600,scrollbars=yes");
}

// @port js:TestSuite/Log.htm#function:legendLog
export function legendLog(g: LogWindow): void {
  g.window.open("LogLegend.htm", "LogLegend", "height=325, width=420");
}

// @port js:TestSuite/Log.htm#function:doSaveLog
export function doSaveLog(g: LogWindow): void {
  (g.appObj as LogApplet).saveLog();
}

// @port js:TestSuite/Log.htm#toplevel#3
export function block3(g: LogWindow): void {
  // The block's declarations; browserOK, declared by BrowserDetect.js, keeps its value.
  declare(g, "adl", "scorm", "testsuite", "testlog", "logTitleText", "currPath", "browserOK", "navTempText", "htmlcontent", "appObj", "_INFO", "_WARNING");
  g.displayInterface = () => displayInterface(g);
  g.initializeTest = () => initializeTest(g);
  g.writeLogEntry = (type, msg) => writeLogEntry(g, type, msg);
  g.saveLog = () => saveLog(g);
  g.readInLog = () => readInLog(g);
  g.setUp = () => setUp(g);
  g.editLog = () => editLog(g);
  g.legendLog = () => legendLog(g);
  g.doSaveLog = () => doSaveLog(g);
  // Variable used to hold the contents of the Log for Netscape browsers
  g.navTempText = "";
  g._INFO = 0; //  0 = informational (diagnostic, trace, etc.)
  g._WARNING = 1; //  1 = warning
}

// @port js:TestSuite/Log.htm#handler:body.onload@355
export function body_onload_355(this: unknown, g: LogWindow, _event: unknown): void {
  g.initializeTest();
}

// @port js:TestSuite/Log.htm#handler:a.onclick@404
export function a_onclick_404(this: { href: unknown }, g: LogWindow, _event: unknown): boolean {
  g.window.open(this.href, "LogLegend", "height=325,width=420");
  return false;
}
