// @port js:TestSuite/LogEditor.htm
/**
 * The JavaScript of ADL's TestSuite/LogEditor.htm, translated (docs/design/page-host.md D2); see
 * scripts/BrowserDetect.ts for how a page's window is translated. Proven equal to the original in
 * test/page-scripts.test.ts.
 *
 * The "Add Comments to Log" window that Log.htm's editLog opens. Its button sends the text box's text to the
 * opener's writeLogEntry as a type 6 entry (a tester's comment) and closes the window. The two branches, for
 * IE and for the rest, do the same thing: window.opener and opener are one property of one window. The text is
 * sent as the box holds it, with the white space the page's markup puts in the box before the tester types.
 */

interface Opener {
  writeLogEntry(type: unknown, msg: unknown): unknown;
}

/** The window names the page's script reads, and the function it declares. */
export interface LogEditorWindow {
  navigator: { appVersion: string };
  document: { forms: { logInput: { value: string } }[] };
  window: { opener: Opener; close(): unknown };
  opener: Opener;
  sendToLog(): void;
}

// @port js:TestSuite/LogEditor.htm#function:sendToLog
export function sendToLog(g: LogEditorWindow): void {
  let data = "";

  if (g.navigator.appVersion.indexOf("MSIE") != -1) {
    data += g.document.forms[0].logInput.value;
    g.window.opener.writeLogEntry("6", data);
    g.window.close();
  } else {
    data += g.document.forms[0].logInput.value;
    g.opener.writeLogEntry("6", data);
    g.window.close();
  }
}

/** Block 1: the function it declares. */
export function block1(g: LogEditorWindow): void {
  g.sendToLog = () => sendToLog(g);
}

// @port js:TestSuite/LogEditor.htm#handler:input.onclick@67
export function input_onclick_67(this: unknown, g: LogEditorWindow, _event: unknown): void {
  g.sendToLog();
}
