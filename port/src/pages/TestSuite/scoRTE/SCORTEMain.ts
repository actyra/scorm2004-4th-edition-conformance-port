// @port js:TestSuite/scoRTE/SCORTEMain.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/SCORTEMain.htm, the SCO test's frameset, translated (docs/design/
 * page-host.md D2); see ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven
 * equal to the original in test/page-scripts.test.ts.
 *
 * Block 1 holds three functions that pass the test's calls on to the frame named "instructions" (a frame is a
 * window name of its frameset's window). The frameset's onload sends that frame to SCORTEInstructions.htm.
 */

/** The window names the page's script reads. */
export interface SCORTEMainWindow {
  instructions: {
    writeLogEntry(type: unknown, msg: unknown): unknown;
    launchSCO(scoLoc: unknown): unknown;
    terminateTest(errors: unknown): unknown;
  };
  parent: { instructions: { location: { href: string } } };
  writeLogEntry(type: unknown, msg: unknown): void;
  launchSCO(scoLoc: unknown): void;
  terminateTest(errors: unknown): void;
}

// @port js:TestSuite/scoRTE/SCORTEMain.htm#function:writeLogEntry
export function writeLogEntry(g: SCORTEMainWindow, type: unknown, msg: unknown): void {
  g.instructions.writeLogEntry(type, msg);
}

// @port js:TestSuite/scoRTE/SCORTEMain.htm#function:launchSCO
export function launchSCO(g: SCORTEMainWindow, scoLoc: unknown): void {
  g.instructions.launchSCO(scoLoc);
}

// @port js:TestSuite/scoRTE/SCORTEMain.htm#function:terminateTest
export function terminateTest(g: SCORTEMainWindow, errors: unknown): void {
  g.instructions.terminateTest(errors);
}

/** Block 1, which holds only the function declarations: it puts them on the window. */
export function block1(g: SCORTEMainWindow): void {
  g.writeLogEntry = (type, msg) => writeLogEntry(g, type, msg);
  g.launchSCO = (scoLoc) => launchSCO(g, scoLoc);
  g.terminateTest = (errors) => terminateTest(g, errors);
}

// @port js:TestSuite/scoRTE/SCORTEMain.htm#handler:frameset.onload@85
export function frameset_onload_85(this: unknown, g: SCORTEMainWindow, _event: unknown): void {
  g.parent.instructions.location.href = "SCORTEInstructions.htm";
}
