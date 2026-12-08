// @port js:TestSuite/scoRTE/SCORTETopframe.htm
/**
 * The JavaScript of ADL's TestSuite/scoRTE/SCORTETopframe.htm, translated (docs/design/page-host.md D2); see
 * ../scripts/BrowserDetect.ts for how a page's window is translated. Proven equal to the original in
 * test/page-scripts.test.ts. Its one handler opens the "About this Test" link in a new window and cancels the
 * link's own navigation.
 */

/** The window names the handler reads. */
export interface SCORTETopframeWindow {
  window: { open(url: unknown): unknown };
}

// @port js:TestSuite/scoRTE/SCORTETopframe.htm#handler:a.onclick@91
export function a_onclick_91(this: { href: unknown }, g: SCORTETopframeWindow, _event: unknown): boolean {
  g.window.open(this.href);
  return false;
}
