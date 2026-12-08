// @port js:TestSuite/scoRTE/ADL_Data_UI.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/ADL_Data_UI.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts.
 *
 * The window SCORTEInstructions.htm opens to collect adl.data maps: each "Set DataMap" checks the form and adds
 * "[5i]<id>[6a]<read><><write>[EODM]" to myDataMap; "Done" hands it to the opener. Block 1 is
 * ../scripts/EmulationCode.js.
 */

/** A form control, as the scripts use it. */
interface Control {
  value: string;
}

/** The window names the page's script reads and writes. */
export interface ADLDataUIWindow {
  document: { getElementById(id: string): Control };
  window: { opener: { datamapData: string; doneAddingDataMap(): unknown } };
  alert(message: string): void;
  myDataMap: string;
  addToCollectionOfMaps(): void;
  clearForm(): void;
  done(): void;
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#function:addToCollectionOfMaps
export function addToCollectionOfMaps(g: ADLDataUIWindow): void {
  const identifier = g.document.getElementById("datamap_id").value;
  const mapread = g.document.getElementById("datamap_read").value;
  const mapwrite = g.document.getElementById("datamap_write").value;
  let errMsg = "The following errors were encountered:\n";
  let errors = 0;

  // Check for errors first before
  if (identifier == "") {
    errors++;
    errMsg += "The DataMap Identifier is required\n";
  }
  if (mapread == "") {
    errors++;
    errMsg += "The Read Shared Data must be set to true or false \n";
  }
  if (mapwrite == "") {
    errors++;
    errMsg += "The Write Shared Data must be set to true or false \n";
  }

  if (errors != 0) {
    g.alert(errMsg);
  } else {
    g.myDataMap += "[5i]" + identifier;
    g.myDataMap += "[6a]" + mapread + "<>" + mapwrite;
    g.myDataMap += "[EODM]";
  }

  if (!errors) {
    g.clearForm();
  }
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#function:clearForm
export function clearForm(g: ADLDataUIWindow): void {
  g.document.getElementById("datamap_id").value = "";
  g.document.getElementById("datamap_read").value = "";
  g.document.getElementById("datamap_write").value = "";
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#function:done
export function done(g: ADLDataUIWindow): void {
  g.window.opener.datamapData = g.myDataMap;
  g.window.opener.doneAddingDataMap();
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#toplevel#2
export function block2(g: ADLDataUIWindow): void {
  g.addToCollectionOfMaps = () => addToCollectionOfMaps(g);
  g.clearForm = () => clearForm(g);
  g.done = () => done(g);
  g.myDataMap = "";
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#handler:input.onclick@192
export function input_onclick_192(this: unknown, g: ADLDataUIWindow, _event: unknown): void {
  g.addToCollectionOfMaps();
}

// @port js:TestSuite/scoRTE/ADL_Data_UI.htm#handler:input.onclick@198
export function input_onclick_198(this: unknown, g: ADLDataUIWindow, _event: unknown): void {
  g.done();
}
