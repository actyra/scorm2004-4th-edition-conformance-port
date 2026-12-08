// @port js:TestSuite/scripts/BrowserDetect.js
/**
 * ADL's TestSuite/scripts/BrowserDetect.js, translated function by function (docs/design/page-host.md D2,
 * translation-conventions.md section 7). The site serves and runs the original; this is the same logic for the
 * ledger and for uses without a browser, proven equal to it in test/page-scripts.test.ts.
 *
 * A page's scripts share one global object, the window: each free name of the original is a property of `g`,
 * and a call of another script function goes through `g`, so it binds late, as on the page. install() is
 * the file's top level: the function declarations, then the var statements in order.
 *
 * JavaScript's own comparisons are kept: browserVersion is a string after DetectBrowser (ExtractFullVersion
 * and ExtractShortVersion return strings), compared with a number by `<`, which converts it; a cast only
 * quiets the compiler. The original's faults are kept too: ExtractFullVersion takes a pattern at index 0 as not
 * found, and gathers every digit and dot after the pattern to the end of the string, not just the version.
 */

/** The window names BrowserDetect.js reads and writes. */
export interface BrowserDetectWindow {
  navigator: { userAgent: string };
  alert(message: string): void;
  Netscape: boolean;
  IE: boolean;
  Firefox: boolean;
  browserName: string | null;
  browserVersion: string | number;
  browserOK: boolean | null;
  fullVersion: string | number;
  DetectBrowser(): void;
  DetectUnsupportedBrowser(): boolean;
  ExtractShortVersion(version: string): string;
  ExtractFullVersion(source: string, pattern: string): string;
}

// @port js:TestSuite/scripts/BrowserDetect.js#function:DetectBrowser
export function DetectBrowser(g: BrowserDetectWindow): void {
  const browser = g.navigator.userAgent.toLowerCase();

  if (browser.indexOf("netscape") > -1) {
    g.browserName = "Netscape";
    g.browserVersion = g.ExtractFullVersion(browser, "netscape");
    g.Netscape = true;
  } else if (browser.indexOf("msie") > -1) {
    g.browserName = "Internet Explorer";
    g.fullVersion = g.ExtractFullVersion(browser, "msie");
    g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);
    g.IE = true;
  } else if (browser.indexOf("firefox") > -1) {
    g.browserName = "Mozilla Firefox";
    g.browserVersion = g.ExtractFullVersion(browser, "firefox");
    g.Firefox = true;
  } else {
    g.browserName = "";
    g.browserVersion = "";
  }
  g.browserOK = g.DetectUnsupportedBrowser();
}

// @port js:TestSuite/scripts/BrowserDetect.js#function:DetectUnsupportedBrowser
export function DetectUnsupportedBrowser(g: BrowserDetectWindow): boolean {
  // see if the browser and version are supported
  if (
    (!g.IE && !g.Netscape && !g.Firefox) ||
    (g.IE && g.navigator.userAgent.indexOf("Opera") > -1) ||
    (g.IE && (g.browserVersion as number) < 6) ||
    (g.Netscape && (g.browserVersion as number) < 7)
  ) {
    g.alert("Browser not tested.");
    return false;
  } else {
    return true;
  }
}

// @port js:TestSuite/scripts/BrowserDetect.js#function:ExtractShortVersion
export function ExtractShortVersion(_g: BrowserDetectWindow, version: string): string {
  let number = "0";
  let numberList: string[] = [];

  if (version != "") {
    numberList = version.split(".");
    if (numberList.length > 1) {
      number = numberList[0] + "." + numberList[1];
    } else {
      number = numberList[0];
    }
  }
  return number;
}

// @port js:TestSuite/scripts/BrowserDetect.js#function:ExtractFullVersion
export function ExtractFullVersion(_g: BrowserDetectWindow, source: string, pattern: string): string {
  let character: string;
  let index = source.indexOf(pattern);
  let version = "";
  if (index > 0) {
    // The original sets an unused `found = false` here.
    index += pattern.length;
    while (index <= source.length) {
      character = source.substr(index, 1);
      if ((character >= "0" && character <= "9") || character == ".") {
        version += character;
      }
      index++;
    }
  }
  return version;
}

// @port js:TestSuite/scripts/BrowserDetect.js#toplevel#0
export function install(g: BrowserDetectWindow): void {
  g.DetectBrowser = () => DetectBrowser(g);
  g.DetectUnsupportedBrowser = () => DetectUnsupportedBrowser(g);
  g.ExtractShortVersion = (version) => ExtractShortVersion(g, version);
  g.ExtractFullVersion = (source, pattern) => ExtractFullVersion(g, source, pattern);
  g.Netscape = false;
  g.IE = false;
  g.Firefox = false;
  g.browserName = null;
  g.browserVersion = 0;
  g.browserOK = null;
  g.fullVersion = 0;
}
