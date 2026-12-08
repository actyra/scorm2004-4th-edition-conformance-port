/**
 * What the page-scripts oracle cannot see. It runs the original and the translation in the same double, so a
 * name a browser resolves on something the double lacks reads the same undefined on both sides, and they agree
 * while the translation is wrong. An inline handler's bare names resolve on the element, then its form (a
 * control by name or id, or a form member such as submit), then the document (open, write, location, a form
 * by name), and only then on the window; and IE puts every element with an id on the window too.
 *
 * So for every handler of the suite's pages this lists the bare names that match a member of the document, a
 * form or a control, or an id or name in the page's markup, and requires each to have been looked at by hand
 * (REVIEWED). It also pins the document members the pages' code reads, against what test/lib/page-model.ts
 * provides. A new page whose handler or script reaches something else fails here until it is decided.
 *
 * Scope: the TestSuite pages. The LMS test packages' resources (in the zips) are not scanned yet.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { handler, scriptBlocks } from "./lib/page-html.ts";
import { pageModel } from "./lib/page-model.ts";

const SUITE = new URL("../../legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/", import.meta.url);
const LEDGER = new URL("../ledger/ledger.json", import.meta.url);

const KEYWORDS = new Set(
  "break case catch continue default delete do else false finally for function if in instanceof new null return switch this throw true try typeof var void while with undefined".split(" "),
);
// Members of the document, a form and a form control or link, as IE 6/7 and Firefox 2/3 had them.
const NODE = "nodeName nodeType nodeValue parentNode childNodes firstChild lastChild previousSibling nextSibling attributes ownerDocument appendChild removeChild insertBefore replaceChild cloneNode hasChildNodes normalize".split(" ");
const ELEMENT = "id className style title lang dir tagName innerHTML innerText outerHTML offsetLeft offsetTop offsetWidth offsetHeight offsetParent scrollLeft scrollTop getAttribute setAttribute removeAttribute getElementsByTagName children all contains focus blur click scrollIntoView".split(" ");
const SCOPE = new Set([
  ...NODE,
  ...ELEMENT,
  // the document
  ..."open close write writeln clear location URL domain referrer cookie lastModified readyState forms images links anchors applets embeds plugins scripts styleSheets frames body documentElement getElementById getElementsByName createElement createTextNode createRange createEvent elementFromPoint execCommand queryCommandEnabled queryCommandState queryCommandValue selection getSelection activeElement bgColor fgColor linkColor alinkColor vlinkColor charset characterSet defaultCharset compatMode designMode parentWindow defaultView implementation captureEvents releaseEvents height width hasFocus".split(" "),
  // a form
  ..."action method target name elements length submit reset encoding enctype acceptCharset".split(" "),
  // a control or link
  ..."value defaultValue form type checked defaultChecked disabled readOnly size maxLength src alt accessKey tabIndex select selectedIndex options text href protocol host hostname pathname search hash port".split(" "),
]);

/**
 * The hits, each looked at. Each of these is an <input id="X" onclick="X()"> on a page that declares
 * function X(): neither the element nor the document has a member X, and a declared global shadows the
 * element IE puts on the window under its id, so the call reaches the page's function in a browser as in the
 * double.
 */
const REVIEWED: Record<string, string> = {
  "TestSuite/LMSRTE/LMSControls.htm#handler:input.onclick@211 retry": "the page's function retry(); the input has the id retry",
  "TestSuite/LMSRTE/LMSControls.htm#handler:input.onclick@212 save": "the page's function save(); the input has the id save",
  "TestSuite/LMSRTE/LMSControls.htm#handler:input.onclick@213 abort": "the page's function abort(); the input has the id abort",
  "TestSuite/LMSRTE/LoadData.htm#handler:input.onclick@202 newTest": "the page's function newTest(); the input has the id newTest",
};

/** The document members the pages read, and those test/lib/page-model.ts does not give yet. */
const DOCUMENT_READS = ["forms", "getElementById"];
const MODEL_LACKS = new Set(["forms"]); // CPImportStep.htm and LogEditor.htm: add to the model when they are translated

function code(text: string): string {
  // Strings and comments out, so their words are not taken for names.
  return text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, " ");
}

export function bareNames(src: string): string[] {
  const out = new Set<string>();
  // A name not after a dot, and not a label ("javascript:" in an on* attribute is one).
  for (const m of code(src).matchAll(/(?<![.\w$])([A-Za-z_$][\w$]*)(?![\w$])(?!\s*:(?!=))/g)) if (!KEYWORDS.has(m[1])) out.add(m[1]);
  return [...out];
}

interface Entry {
  id: string;
  kind: string;
  members: { key: string }[];
}

function pages(): { path: string; text: string; handlers: string[] }[] {
  const ledger = JSON.parse(readFileSync(LEDGER, "utf8")) as Entry[] | Record<string, unknown>;
  const all = (Array.isArray(ledger) ? ledger : Object.values(ledger).find(Array.isArray)) as Entry[];
  return all
    .filter((e) => e.kind === "js-file" && e.id.startsWith("js:TestSuite/") && /\.html?$/.test(e.id))
    .map((e) => {
      const path = e.id.slice(3);
      return { path, text: readFileSync(new URL(path, SUITE), "latin1"), handlers: e.members.filter((m) => m.key.startsWith("handler:")).map((m) => m.key) };
    });
}

test("the scan finds what it is meant to: a member, a control's name, a label left out", () => {
  assert.deepEqual(bareNames('javascript:submit(); close(); window.close(); f(myField.value, "write")'), ["submit", "close", "window", "f", "myField"]);
});

test("every handler name a browser resolves before the window has been looked at", () => {
  const hits: string[] = [];
  let handlers = 0;
  for (const p of pages()) {
    // Every id and name in the markup: a control by name (with(form)), a form by name (with(document)), and
    // in IE any element by id or name on the window.
    const marked = new Set([...p.text.matchAll(/\s(?:id|name)\s*=\s*["']?([A-Za-z_$][\w$]*)/gi)].map((m) => m[1]));
    for (const key of p.handlers) {
      handlers++;
      for (const n of bareNames(handler(p.text, key).code)) if (SCOPE.has(n) || marked.has(n)) hits.push(`${p.path}#${key} ${n}`);
    }
  }
  assert.ok(handlers > 100, `the scan read the suite's handlers (${handlers})`);
  assert.deepEqual(hits.sort(), Object.keys(REVIEWED).sort());
});

test("the document members the pages read are the ones the page model gives, or are listed as lacking", () => {
  const reads = new Set<string>();
  for (const p of pages()) {
    const model = pageModel(p.text).document;
    const texts = [...scriptBlocks(p.text).flatMap((b) => ("code" in b ? [b.code] : [])), ...p.handlers.map((k) => handler(p.text, k).code)];
    for (const t of texts)
      for (const m of code(t).matchAll(/\bdocument\.([A-Za-z_$][\w$]*)/g)) {
        reads.add(m[1]);
        assert.ok(m[1] in model || MODEL_LACKS.has(m[1]), `${p.path} reads document.${m[1]}, which the page model does not give`);
      }
  }
  assert.deepEqual([...reads].sort(), DOCUMENT_READS);
});
