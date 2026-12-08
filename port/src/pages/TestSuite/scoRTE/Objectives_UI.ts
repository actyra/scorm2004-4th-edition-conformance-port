// @port js:TestSuite/scoRTE/Objectives_UI.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/Objectives_UI.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts.
 *
 * The window SCORTEInstructions.htm opens to collect objectives: each add checks the form and adds
 * "[4i]<id>[5c]<scaled score>[6u]<success status>[EOO]" to myObjectives; "Done" hands it to the opener. Block 1
 * is ../scripts/EmulationCode.js.
 *
 * The scaled score is the field's text, compared with numbers by `<` and `>` and tested by the global isNaN, as
 * JavaScript does: an empty field converts to 0 and passes, which the original lets through.
 */

/** A form control, as the scripts use it. */
interface Control {
  value: string;
}

/** The window names the page's script reads and writes. */
export interface ObjectivesUIWindow {
  document: { getElementById(id: string): Control };
  window: { opener: { objectivesData: string; doneAddingObjective(): unknown } };
  alert(message: string): void;
  myObjectives: string;
  addToCollectionOfObjectives(): void;
  clearForm(): void;
  done(): void;
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#function:addToCollectionOfObjectives
export function addToCollectionOfObjectives(g: ObjectivesUIWindow): void {
  const identifier = g.document.getElementById("obj_id").value;

  let errMsg = "The following errors were encountered:\n";
  let errors = 0;

  // Check for errors first before
  if (identifier == "") {
    errors++;
    errMsg += "The Objectives Identifier is required\n";
  }

  const scaled_score = g.document.getElementById("obj_scaled_score").value;
  if ((scaled_score as unknown as number) < -1.0 || (scaled_score as unknown as number) > 1.0 || isNaN(scaled_score as unknown as number) != false) {
    errors++;
    errMsg += "Scaled Score must be a numeric value between -1.0 and 1.0";
  }

  if (errors != 0) {
    g.alert(errMsg);
  } else {
    g.myObjectives += "[4i]" + identifier;
    g.myObjectives += "[5c]" + scaled_score;
    const success_status = g.document.getElementById("obj_success_status").value;
    g.myObjectives += "[6u]" + success_status;

    g.myObjectives += "[EOO]";
  }

  if (!errors) {
    g.clearForm();
  }
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#function:clearForm
export function clearForm(g: ObjectivesUIWindow): void {
  g.document.getElementById("obj_id").value = "";
  g.document.getElementById("obj_scaled_score").value = "";
  g.document.getElementById("obj_success_status").value = "";
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#function:done
export function done(g: ObjectivesUIWindow): void {
  g.window.opener.objectivesData = g.myObjectives;
  g.window.opener.doneAddingObjective();
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#toplevel#2
export function block2(g: ObjectivesUIWindow): void {
  g.addToCollectionOfObjectives = () => addToCollectionOfObjectives(g);
  g.clearForm = () => clearForm(g);
  g.done = () => done(g);
  g.myObjectives = "";
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#handler:input.onclick@194
export function input_onclick_194(this: unknown, g: ObjectivesUIWindow, _event: unknown): void {
  g.addToCollectionOfObjectives();
}

// @port js:TestSuite/scoRTE/Objectives_UI.htm#handler:input.onclick@200
export function input_onclick_200(this: unknown, g: ObjectivesUIWindow, _event: unknown): void {
  g.done();
}
