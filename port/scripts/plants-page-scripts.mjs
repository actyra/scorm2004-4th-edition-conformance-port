// Writes oracle/plants/page-scripts.json, run against test/page-scripts.test.ts: plants for the statements of
// the translated page scripts BrowserDetect.js, About.js and EmulationCode.js (D2), including the JavaScript
// semantics a translation could be tempted to "fix" (string < number, the faults kept).
// Checks that every "from" occurs exactly once in its file.
// Run from port/: node scripts/plants-page-scripts.mjs
import { readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const p = (file) => (name, from, to) => ({ name, file, from, to });
const b = p("src/pages/TestSuite/scripts/BrowserDetect.ts");
const a = p("src/pages/TestSuite/scripts/About.ts");
const e = p("src/pages/TestSuite/scripts/EmulationCode.ts");

const plants = [
  b("DetectBrowser: user agent not lower-cased", R`g.navigator.userAgent.toLowerCase();`, R`g.navigator.userAgent;`),
  b("DetectBrowser: Netscape name", R`g.browserName = "Netscape";`, R`g.browserName = "netscape";`),
  b("DetectBrowser: Netscape version from the short form", R`g.browserVersion = g.ExtractFullVersion(browser, "netscape");`, R`g.browserVersion = g.ExtractShortVersion(g.ExtractFullVersion(browser, "netscape"));`),
  b("DetectBrowser: Netscape flag not set", R`    g.Netscape = true;
`, ""),
  b("DetectBrowser: IE before Netscape", R`if (browser.indexOf("netscape") > -1) {`, R`if (browser.indexOf("netscape") > -1 && browser.indexOf("msie") < 0) {`),
  b("DetectBrowser: IE full version kept as the version", R`g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = g.fullVersion;`),
  b("DetectBrowser: fullVersion not kept", R`g.fullVersion = g.ExtractFullVersion(browser, "msie");
    g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = g.ExtractShortVersion(g.ExtractFullVersion(browser, "msie"));`),
  b("DetectBrowser: IE flag not set", R`    g.IE = true;
`, ""),
  b("DetectBrowser: Firefox name", R`g.browserName = "Mozilla Firefox";`, R`g.browserName = "Firefox";`),
  b("DetectBrowser: Firefox flag not set", R`    g.Firefox = true;
`, ""),
  b("DetectBrowser: unknown keeps null name", R`    g.browserName = "";
    g.browserVersion = "";`, R`    g.browserVersion = "";`),
  b("DetectBrowser: unknown version 0", R`    g.browserVersion = "";
  }`, R`    g.browserVersion = 0;
  }`),
  b("DetectBrowser: browserOK not kept", R`  g.browserOK = g.DetectUnsupportedBrowser();`, R`  g.DetectUnsupportedBrowser();`),
  b("DetectBrowser: called directly, not through the window", R`  g.browserOK = g.DetectUnsupportedBrowser();`, R`  g.browserOK = DetectUnsupportedBrowser(g);`),
  b("DetectBrowser: version extracted directly", R`g.browserVersion = g.ExtractShortVersion(g.fullVersion as string);`, R`g.browserVersion = ExtractShortVersion(g, g.fullVersion as string);`),
  b("Unsupported: none known is fine", R`(!g.IE && !g.Netscape && !g.Firefox) ||`, R`false ||`),
  b("Unsupported: Opera not refused", R`(g.IE && g.navigator.userAgent.indexOf("Opera") > -1) ||`, R``),
  b("Unsupported: Opera in lower case", R`indexOf("Opera")`, R`indexOf("opera")`),
  b("Unsupported: IE 6 refused", R`(g.browserVersion as number) < 6)`, R`(g.browserVersion as number) <= 6)`),
  b("Unsupported: IE versions as numbers", R`(g.IE && (g.browserVersion as number) < 6)`, R`(g.IE && Number(g.browserVersion) < 6)`),
  b("Unsupported: IE versions as strings", R`(g.IE && (g.browserVersion as number) < 6)`, R`(g.IE && String(g.browserVersion) < "6")`),
  b("Unsupported: Netscape 7 refused", R`(g.browserVersion as number) < 7)`, R`(g.browserVersion as number) <= 7)`),
  b("Unsupported: no alert", R`    g.alert("Browser not tested.");
`, ""),
  b("Unsupported: alert text", R`"Browser not tested."`, R`"Browser not supported."`),
  b("Unsupported: refused is true", R`    return false;
  } else {`, R`    return true;
  } else {`),
  b("Unsupported: fine is false", R`    return true;
  }
}`, R`    return false;
  }
}`),
  b("Short: empty gives empty", R`  let number = "0";`, R`  let number = "";`),
  b("Short: empty not checked", R`  if (version != "") {`, R`  if (true) {`),
  b("Short: three parts", R`number = numberList[0] + "." + numberList[1];`, R`number = numberList.slice(0, 3).join(".");`),
  b("Short: one part kept whole", R`    if (numberList.length > 1) {`, R`    if (numberList.length > 0) {`),
  b("Full: a pattern at index 0 found", R`  if (index > 0) {`, R`  if (index >= 0) {`),
  b("Full: starts on the pattern", R`    index += pattern.length;
`, ""),
  b("Full: stops at the first non-version character", R`      if ((character >= "0" && character <= "9") || character == ".") {
        version += character;
      }`, R`      if ((character >= "0" && character <= "9") || character == ".") {
        version += character;
      } else if (version !== "") break;`),
  b("Full: no dots", R` || character == ".") {`, R`) {`),
  b("Full: 9 left out", R`character <= "9")`, R`character < "9")`),
  b("Full: last character left out", R`    while (index <= source.length) {`, R`    while (index < source.length - 1) {`),
  b("install: a function left off the window", R`  g.ExtractFullVersion = (source, pattern) => ExtractFullVersion(g, source, pattern);
`, ""),
  b("install: Netscape starts true", R`  g.Netscape = false;`, R`  g.Netscape = true;`),
  b("install: browserName starts empty", R`  g.browserName = null;`, R`  g.browserName = "";`),
  b("install: browserVersion starts as text", R`  g.browserVersion = 0;`, R`  g.browserVersion = "0";`),
  b("install: browserOK starts false", R`  g.browserOK = null;`, R`  g.browserOK = false;`),
  b("install: fullVersion not declared", R`  g.fullVersion = 0;
`, ""),

  a("displayVersion: the SCORM version", R`  g.document.write(g.version);
}`, R`  g.document.write(g.scormVersion);
}`),
  a("displayScormVersion: nothing written", R`  g.document.write(g.scormVersion);
}`, R`}`),
  a("displayTestSuiteVersion: auditor inverted", R`  if (g.isAuditorVersion) {`, R`  if (!g.isAuditorVersion) {`),
  a("displayTestSuiteVersion: self test text", R`" (Self Test)"`, R`" (Self-Test)"`),
  a("displayCertification: the version", R`  g.document.write(g.certificationCode);`, R`  g.document.write(g.version);`),
  a("install: auditor version", R`  g.isAuditorVersion = false;`, R`  g.isAuditorVersion = true;`),
  a("install: version text", R`  g.version = "Version 1.0";`, R`  g.version = "Version 1.0.0";`),
  a("install: SCORM version text", R`"2004 4<sup>th</sup> Edition"`, R`"2004 4th Edition"`),
  a("install: certification text", R`"               unless an ADL Certification Auditor" +`, R`"               unless an ADL Certification Auditor " +`),

  e("top: always emulated", R`if (g.document.childNodes && !g.document.childNodes[0].insertAdjacentHTML) {`, R`if (g.document.childNodes) {`),
  e("top: childNodes not checked", R`if (g.document.childNodes && !g.document.childNodes[0].insertAdjacentHTML) {`, R`if (!g.document.childNodes?.[0]?.insertAdjacentHTML) {`),
  e("Element: beforeBegin on this", R`          this.parentNode.insertBefore(parsedNode, this);`, R`          this.insertBefore(parsedNode, this);`),
  e("Element: afterBegin at the end", R`          this.insertBefore(parsedNode, this.firstChild);`, R`          this.appendChild(parsedNode);`),
  e("Element: beforeEnd spelled as IE does", R`        case "BeforeEnd":`, R`        case "beforeEnd":`),
  e("Element: afterEnd before this", R`            this.parentNode.insertBefore(parsedNode, this.nextSibling);`, R`            this.parentNode.insertBefore(parsedNode, this);`),
  e("Element: afterEnd without a sibling does nothing", R`            this.parentNode.appendChild(parsedNode);`, R``),
  e("Element: falls through", R`          this.appendChild(parsedNode);
          break;`, R`          this.appendChild(parsedNode);`),
  e("HTML: no range start", R`      r.setStartBefore(this);
`, ""),
  e("HTML: text node instead of fragment", R`      const parsedHTML = r.createContextualFragment(htmlStr);`, R`      const parsedHTML = g.document.createTextNode(htmlStr);`),
  e("HTML: always afterEnd", R`      this.insertAdjacentElement(where, parsedHTML);`, R`      this.insertAdjacentElement("afterEnd", parsedHTML);`),
  e("Text: the element's document", R`      const parsedText = g.document.createTextNode(txtStr);`, R`      const parsedText = this.ownerDocument.createRange().createContextualFragment(txtStr);`),
  e("Text: not inserted", R`      this.insertAdjacentElement(where, parsedText);
    };`, R`    };`),
  e("Scroll: own offset only", R`      } while ((el = el.offsetParent));`, R`      } while ((el = null));`),
  e("Scroll: x and y swapped", R`      g.window.scrollTo(coords.x, coords.y);`, R`      g.window.scrollTo(coords.y, coords.x);`),
  e("Scroll: top only", R`        coords.y += el.offsetTop;`, R`        coords.y = el.offsetTop;`),
];

for (const pl of plants) {
  const text = readFileSync(pl.file, "utf8");
  if (text.split(pl.from).length !== 2) throw new Error(`not exactly once in ${pl.file}: ${pl.name}`);
}
const equivalent = [
  {
    name: "Unsupported: IE versions as numbers",
    reason:
      "Number(v) < 6 and v < 6 are the same: with a number on one side, < converts the other by ToPrimitive (hint number) and ToNumber, which is what Number() does, for every value browserVersion can hold. Planted, run and missed before this reason was written.",
  },
];
writeFileSync("oracle/plants/page-scripts.json", JSON.stringify({ plants: plants.filter((pl) => !equivalent.some((q) => q.name === pl.name)), equivalent }, null, 2) + "\n");
console.log(`${plants.length} plants`);
