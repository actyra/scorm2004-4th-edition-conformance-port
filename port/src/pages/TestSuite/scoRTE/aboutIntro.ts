// @port js:TestSuite/scoRTE/aboutIntro.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/aboutIntro.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts. Block 1 is ../scripts/About.js; blocks 2 and 3 write the suite's and SCORM's
 * versions into the page as it is parsed; the link opens the Compliance Matrix in a new window.
 */

/** The window names the page's scripts read. */
export interface AboutIntroWindow {
  displayTestSuiteVersion(): unknown;
  displayScormVersion(): unknown;
  window: { open(url: unknown): unknown };
}

// @port js:TestSuite/scoRTE/aboutIntro.htm#toplevel#2
export function block2(g: AboutIntroWindow): void {
  g.displayTestSuiteVersion();
}

// @port js:TestSuite/scoRTE/aboutIntro.htm#toplevel#3
export function block3(g: AboutIntroWindow): void {
  g.displayScormVersion();
}

// @port js:TestSuite/scoRTE/aboutIntro.htm#handler:a.onclick@172
export function a_onclick_172(this: { href: unknown }, g: AboutIntroWindow, _event: unknown): boolean {
  g.window.open(this.href);
  return false;
}
