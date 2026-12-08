// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/CommentsFromLMS_UI.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts.
 *
 * The window SCORTEInstructions.htm opens to collect comments from the LMS: each add checks the timestamp with
 * the opener's validateDateTime and adds "[1c]<comment>[2l]<location>[3t]<timestamp>[EOC]"; "Done" hands the
 * collection to the opener. Block 1 is ../scripts/EmulationCode.js. The alert's text, which names a time
 * interval's form for a field that holds a date and time, is the original's.
 */

/** A form control, as the scripts use it. */
interface Control {
  value: string;
}

/** The window names the page's script reads and writes. */
export interface CommentsFromLMSUIWindow {
  document: { getElementById(id: string): Control };
  window: { opener: { validateDateTime(value: unknown): unknown; commentsFromLMS: string; doneAddingComments(): unknown } };
  alert(message: string): void;
  myCommentsFromLMS: string;
  addToCollectionOfLMSComments(): void;
  clearForm(): void;
  done(): void;
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#function:addToCollectionOfLMSComments
export function addToCollectionOfLMSComments(g: CommentsFromLMSUIWindow): void {
  // The original also sets an unused errMsg.
  let errors = 0;

  let iTimestamp: unknown = 0;
  iTimestamp = g.document.getElementById("timestamp").value;

  if (g.window.opener.validateDateTime(iTimestamp)) {
    g.myCommentsFromLMS += "[1c]" + g.document.getElementById("comment").value;
    g.myCommentsFromLMS += "[2l]" + g.document.getElementById("location").value;
    g.myCommentsFromLMS += "[3t]" + g.document.getElementById("timestamp").value;
    g.myCommentsFromLMS += "[EOC]";
  } else {
    g.alert("Date Time must be a Valid TimeInterval of the " + "form P[yY][mM][dD][T[hH][mM][s[.s]S]\n");
    errors++;
  }

  if (!errors) {
    g.clearForm();
  }
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#function:clearForm
export function clearForm(g: CommentsFromLMSUIWindow): void {
  g.document.getElementById("comment").value = "";
  g.document.getElementById("location").value = "";
  g.document.getElementById("timestamp").value = "";
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#function:done
export function done(g: CommentsFromLMSUIWindow): void {
  g.window.opener.commentsFromLMS = g.myCommentsFromLMS;
  g.window.opener.doneAddingComments();
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#toplevel#2
export function block2(g: CommentsFromLMSUIWindow): void {
  g.addToCollectionOfLMSComments = () => addToCollectionOfLMSComments(g);
  g.clearForm = () => clearForm(g);
  g.done = () => done(g);
  g.myCommentsFromLMS = "";
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#handler:input.onclick@171
export function input_onclick_171(this: unknown, g: CommentsFromLMSUIWindow, _event: unknown): void {
  g.addToCollectionOfLMSComments();
}

// @port js:TestSuite/scoRTE/CommentsFromLMS_UI.htm#handler:input.onclick@177
export function input_onclick_177(this: unknown, g: CommentsFromLMSUIWindow, _event: unknown): void {
  g.done();
}
