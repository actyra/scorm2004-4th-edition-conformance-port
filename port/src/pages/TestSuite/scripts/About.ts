// @port js:TestSuite/scripts/About.js
/**
 * ADL's TestSuite/scripts/About.js, translated function by function (docs/design/page-host.md D2); see
 * BrowserDetect.ts for how a page script's window and top level are translated. Proven equal to the original
 * in test/page-scripts.test.ts.
 */

/** The window names About.js reads and writes. */
export interface AboutWindow {
  document: { write(text: string): void };
  isAuditorVersion: boolean;
  version: string;
  scormVersion: string;
  certificationCode: string;
  displayVersion(): void;
  displayScormVersion(): void;
  displayTestSuiteVersion(): void;
  displayCertification(): void;
}

// @port js:TestSuite/scripts/About.js#function:displayVersion
export function displayVersion(g: AboutWindow): void {
  g.document.write(g.version);
}

// @port js:TestSuite/scripts/About.js#function:displayScormVersion
export function displayScormVersion(g: AboutWindow): void {
  g.document.write(g.scormVersion);
}

// @port js:TestSuite/scripts/About.js#function:displayTestSuiteVersion
export function displayTestSuiteVersion(g: AboutWindow): void {
  if (g.isAuditorVersion) {
    g.document.write(g.version + " (Auditor Test)");
  } else {
    g.document.write(g.version + " (Self Test)");
  }
}

// @port js:TestSuite/scripts/About.js#function:displayCertification
export function displayCertification(g: AboutWindow): void {
  g.document.write(g.certificationCode);
}

// @port js:TestSuite/scripts/About.js#toplevel#0
export function install(g: AboutWindow): void {
  g.displayVersion = () => displayVersion(g);
  g.displayScormVersion = () => displayScormVersion(g);
  g.displayTestSuiteVersion = () => displayTestSuiteVersion(g);
  g.displayCertification = () => displayCertification(g);
  //global variables
  g.isAuditorVersion = false;
  g.version = "Version 1.0";
  g.scormVersion = "2004 4<sup>th</sup> Edition";
  g.certificationCode =
    "<center>" +
    "   <table border='1' cellspacing='3' width='550px'>" +
    "      <tr >" +
    "         <td id='tableColor'>" +
    "             <p>Certification Note: Successful outcome of this" +
    "               test does not constitute ADL Certification " +
    "               unless an ADL Certification Auditor" +
    "               conducted the test.</p>" +
    "         </td>" +
    "      </tr>" +
    "   </table>" +
    "</center>";
}
