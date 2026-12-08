// @port js:TestSuite/main.htm
/**
 * The JavaScript of ADL's TestSuite/main.htm, the suite's start page, translated (docs/design/page-host.md D2);
 * see scripts/BrowserDetect.ts for how a page's window and top level are translated. Proven equal to the
 * original in test/page-scripts.test.ts. Block 1 is scripts/About.js; blocks 2 and 3 write the suite's version
 * and the certification note into the page as it is parsed; the two links open the About page and the
 * Compliance Matrix in a new window.
 *
 * The original's fault is kept: the About link's href is "about.htm", and the file is About.htm, which a server
 * that matches names by case does not find.
 */

/** The window names the page's scripts read. */
export interface MainWindow {
  displayTestSuiteVersion(): unknown;
  displayCertification(): unknown;
  window: { open(url: unknown): unknown };
}

// @port js:TestSuite/main.htm#toplevel#2
export function block2(g: MainWindow): void {
  g.displayTestSuiteVersion();
}

// @port js:TestSuite/main.htm#toplevel#3
export function block3(g: MainWindow): void {
  g.displayCertification();
}

// @port js:TestSuite/main.htm#handler:a.onclick@70
export function a_onclick_70(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {
  g.window.open(this.href);
  return false;
}

// @port js:TestSuite/main.htm#handler:a.onclick@77
export function a_onclick_77(this: { href: unknown }, g: MainWindow, _event: unknown): boolean {
  g.window.open(this.href);
  return false;
}
