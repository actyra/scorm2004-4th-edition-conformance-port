/**
 * Writes the parity document, docs/parity (index.html, its images, and parity.pdf), from what web/parity/run.ts
 * recorded in .tools/parity. Every count and verdict in it is worked out here from the recordings, the golden
 * files and the plant files; nothing is typed in by hand but the explanations.
 *
 *   node --experimental-strip-types --no-warnings web/parity/report.ts
 *
 * The PDF is 4.5 MB and differs in every byte each time it is printed, so it is printed again only when the page
 * changed (any text but its version and date line, or a screenshot), a ported flow does not match, or --pdf is
 * given; otherwise the one there is kept.
 *
 * Exits 1, after writing the document, when a ported flow does not match: the document then says so.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { Chrome, port } from "../verify/harness.ts";
import { compare, type Comparison } from "./compare.ts";
import { FLOWS } from "./drive.ts";

const IN = join(port, ".tools", "parity");
const OUT = resolve(port, "..", "docs", "parity");
const version = (JSON.parse(readFileSync(join(port, "package.json"), "utf8")) as { version: string }).version;
const java = (JSON.parse(readFileSync(join(port, "oracle", "jdk-zone-rules.json"), "utf8")) as { jvm: string }).jvm;

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = (n: number): string => n.toLocaleString("en-US");
const brief = (s: string): string => (s.length > 60 ? `${s.slice(0, 57)}... (${num(s.length)} characters)` : s);
/** A value as a person reads it: a lone surrogate or control character cannot break the page. */
const show = (s: string): string => esc(JSON.stringify(brief(s)).slice(1, -1));

/** What each flow shows, in a sentence or two. */
const ABOUT: Record<string, string> = {
  pages: "The suite's pages that have no test on them.",
  sco: "The SCO test from its first screen to its log, with the mistakes a person can make at each step on the way. The SCO follows SCORM 2004.",
  everything: "A SCO that calls the API out of turn, reads every data model element, sets each one to values SCORM 2004 allows and values it does not, and asks for every error message. After each call it also asks for the error code.",
  forms: "Step 3's three forms, where the tester enters what an LMS would provide, filled in wrongly and then rightly; then a SCO that reads those values back.",
  silent: "A SCO that never calls the API, which the suite must fail.",
  abort: "The test aborted while its SCO is running.",
  cp: "The content package test is not ported yet. Its page opens on both sides; only the original's can run.",
  lms: "The LMS test is not ported yet. Its page opens on both sides; only the original's can run.",
  manifest: "The manifest utility is not ported yet. Its page opens on both sides; only the original's can run.",
};

const flows = Object.keys(FLOWS).map((id) => {
  const dir = (side: string): string => join(IN, id, side);
  if (!existsSync(join(dir("original"), "run.json")) || !existsSync(join(dir("port"), "run.json"))) throw new Error(`${id} is not recorded: run web/parity/run.ts ${id}`);
  return { id, ...FLOWS[id], result: compare(dir("original"), dir("port")) };
});
const ported = flows.filter((f) => f.ported);
const total = (n: (r: Comparison) => number): number => ported.reduce((a, f) => a + n(f.result), 0);
const matching = ported.filter((f) => f.result.same).length;

/** The screenshots in the document, by name and content. */
function screenshots(): string {
  const dir = join(OUT, "images");
  if (!existsSync(dir)) return "";
  const names = (readdirSync(dir, { recursive: true }) as string[]).filter((n) => n.endsWith(".png")).sort();
  return names.map((n) => `${n} ${createHash("sha256").update(readFileSync(join(dir, n))).digest("hex")}`).join("\n");
}
const PDF = join(OUT, "parity.pdf");
/** The page without its version and date line, which alone does not reprint the PDF. */
const pageText = (h: string): string => h.split("\n").filter((line) => !line.includes(". Port version ")).join("\n");
const HTML = join(OUT, "index.html");
const before = { screenshots: screenshots(), pdf: existsSync(PDF) ? readFileSync(PDF) : null, page: existsSync(HTML) ? pageText(readFileSync(HTML, "utf8")) : null };
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

function image(flow: string, side: "original" | "port", name: string): string {
  const to = join(OUT, "images", flow, side);
  mkdirSync(to, { recursive: true });
  copyFileSync(join(IN, flow, side, name), join(to, name));
  return `images/${flow}/${side}/${name}`;
}

const verdict = (same: boolean, yes = "Match", no = "Different"): string => `<span class="${same ? "same" : "diff"}">${same ? yes : no}</span>`;

function steps(flow: string, r: Comparison): string {
  return r.steps
    .map((s) => {
      if (s.original === null || s.port === null) return `<section class="step"><h4>${esc(s.title)}</h4><p>${verdict(false)} Only the ${s.original === null ? "port" : "original"} reached this screen.</p></section>`;
      // The forms' windows are small, and the pictures are not: the empty part is cut off.
      const short = /^3-(comment|objective|data)/.test(s.id) ? " short" : "";
      const pixels = s.pixels === 0 ? `all ${num(s.ofPixels)} pixels the same` : s.pixels < 0 ? "pictures of different sizes" : `${num(s.pixels)} of ${num(s.ofPixels)} pixels differ`;
      const parts = [pixels, s.textSame ? "text and fields the same" : "text or fields differ", s.dialogsSame ? (s.original.dialogs.length > 0 ? "messages the same" : "") : "messages differ"].filter((p) => p !== "");
      const said = [...new Set(s.original.dialogs)].map((d) => `<li>${esc(d.replace(/^alert: /, "")).replace(/\n/g, "<br>")}</li>`).join("");
      return `<section class="step"><h4>${esc(s.title)}</h4>
<p class="did">${esc(s.action)}.</p>
<div class="pair"><figure><figcaption>Original</figcaption><img class="shot${short}" src="${image(flow, "original", s.original.image)}" alt="The original: ${esc(s.title)}"></figure><figure><figcaption>Port</figcaption><img class="shot${short}" src="${image(flow, "port", s.port.image)}" alt="The port: ${esc(s.title)}"></figure></div>
<p class="found">${verdict(s.pixels === 0 && s.textSame && s.dialogsSame)} ${esc(parts.join("; "))}.</p>${said === "" ? "" : `\n<div class="said">Messages shown on both sides:<ul>${said}</ul></div>`}
</section>`;
    })
    .join("\n");
}

/** What the suite's log says of the SCO, on each side. */
function finding(r: Comparison): string {
  const said = (side: "original" | "port"): string => {
    const texts = r.steps.map((s) => JSON.stringify(s[side]?.windows ?? ""));
    const lines = texts.flatMap((t) => [...t.matchAll(/The SCO is SCO RTE 1\.0 [A-Za-z-]+|NON-COMPLIANT Sharable Content Object/g)].map((m) => m[0]));
    return lines[lines.length - 1] ?? "";
  };
  const [o, p] = [said("original"), said("port")];
  return o === "" && p === "" ? "" : `<p>The suite's finding. Original: "${esc(o)}". Port: "${esc(p)}". ${verdict(o === p)}</p>`;
}

function files(r: Comparison): string {
  if (r.files.length === 0) return "";
  const name = (p: string): string => p.slice(p.indexOf("\\Logs\\") + 1);
  return `<h4>Files the suite wrote</h4><table><tr><th>File</th><th class="n">Original</th><th class="n">Port</th><th></th></tr>${r.files.map((f) => `<tr><td>${esc(name(f.path))}</td><td class="n">${f.original === null ? "none" : num(f.original)}</td><td class="n">${f.port === null ? "none" : num(f.port)}</td><td>${verdict(f.same)}</td></tr>`).join("")}</table>`;
}

function calls(r: Comparison): string {
  const rows = r.answers.original.map((o, i) => {
    const p = r.answers.port[i];
    const call = `${o[0][0]}(${o[0].slice(1).map((a) => `"${show(a)}"`).join(", ")})`;
    const same = JSON.stringify(o) === JSON.stringify(p);
    return `<tr><td class="n">${i + 1}</td><td>${call}</td><td>${show(o[1])}</td><td class="n">${show(o[2])}</td><td>${same ? "same" : `<span class="diff">${p === undefined ? "none" : `${show(p[1])}, ${show(p[2])}`}</span>`}</td></tr>`;
  });
  return `<table class="calls"><tr><th class="n">#</th><th>Call</th><th>Original's answer</th><th class="n">Error</th><th>Port</th></tr>${rows.join("")}</table>`;
}

/** The classes with no screen: what Java 8 was recorded doing (oracle/golden), and the faults planted to show a check fails. */
const goldens = readdirSync(join(port, "oracle", "golden")).map((f) => {
  const j = JSON.parse(readFileSync(join(port, "oracle", "golden", f), "utf8")) as { scenarios?: unknown[]; cases?: unknown[] };
  const plantFile = join(port, "oracle", "plants", f);
  const plants = existsSync(plantFile) ? (JSON.parse(readFileSync(plantFile, "utf8")) as { plants: unknown[] }).plants.length : null;
  return { name: f.replace(/\.json$/, ""), recorded: (j.scenarios ?? j.cases ?? []).length, plants };
});
/** The manifests parsed whole (test/cp-sax-parse.test.ts), and the faults planted in that check. */
const corpus = (JSON.parse(readFileSync(join(port, "oracle", "cp-content.golden.json"), "utf8")) as { inputs: { sax: { events: unknown[] } }[] }).inputs;
const corpusEvents = corpus.reduce((n, i) => n + i.sax.events.length, 0);
const corpusPlants = (JSON.parse(readFileSync(join(port, "oracle", "plants", "cp-sax-parse.json"), "utf8")) as { plants: unknown[] }).plants.length;
const jdk = JSON.parse(readFileSync(join(port, "oracle", "jdk-golden.json"), "utf8")) as unknown[] | { results: unknown[] };
const jdkCases = (Array.isArray(jdk) ? jdk : jdk.results).length;

const css = `
@page { size: Letter landscape; margin: 12mm; }
body { font: 14px/1.5 Arial, Helvetica, sans-serif; color: #1c2333; max-width: 1180px; margin: 0 auto; padding: 24px; }
h1 { font-size: 26px; margin: 0 0 4px; } h2 { font-size: 20px; margin: 36px 0 8px; border-bottom: 2px solid #373a52; padding-bottom: 4px; } h3 { font-size: 16px; margin: 24px 0 6px; } h4 { font-size: 14px; margin: 18px 0 2px; }
p { margin: 6px 0; max-width: 900px; } li { margin: 3px 0; max-width: 880px; }
table { border-collapse: collapse; margin: 10px 0; width: 100%; } th, td { text-align: left; padding: 4px 8px; border-bottom: 1px solid #d5d8e0; vertical-align: top; } th { background: #373a52; color: #fff; font-weight: bold; } .n { text-align: right; white-space: nowrap; }
.same { color: #14632b; font-weight: bold; } .diff { color: #a31515; font-weight: bold; }
.did { color: #4a5164; } .found { font-size: 13px; } .said { font-size: 13px; color: #4a5164; }
.step { break-inside: avoid; margin-bottom: 18px; } .pair { display: flex; gap: 12px; } figure { flex: 1; margin: 6px 0; min-width: 0; } figcaption { font-weight: bold; font-size: 12px; }
.shot { width: 100%; display: block; border: 1px solid #9aa0b0; } .shot.short { aspect-ratio: 640 / 120; object-fit: cover; object-position: top left; }
.calls { font-size: 11px; table-layout: fixed; } .calls td { overflow-wrap: anywhere; padding: 2px 6px; } .calls th:nth-child(1) { width: 34px; } .calls th:nth-child(2) { width: 38%; } .calls th:nth-child(4) { width: 46px; } .calls th:nth-child(5) { width: 14%; }
.cols { columns: 3; font-size: 12px; padding-left: 18px; } code { font-size: 12px; }
footer { margin-top: 40px; border-top: 1px solid #9aa0b0; padding-top: 10px; font-size: 13px; }
tr { break-inside: avoid; } h2, h3, h4 { break-after: avoid; } @media print { h2[id] { break-before: page; } }
`;

const chrome = await Chrome.launch("parity-report");
const browser = ((await chrome.send("Browser.getVersion")) as { product: string }).product.replace("Headless", "").replace("/", " ");
const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

const answered = ported.filter((f) => f.result.answers.total > 0);
const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>SCORM 2004 4th Edition Test Suite: the original and the port, side by side</title>
<style>${css}</style>
</head>
<body>
<h1>The original and the port, side by side</h1>
<p>ADL SCORM 2004 4th Edition Test Suite, Version 1.0 (Self Test). Port version ${esc(version)}. ${esc(today)}. The PDF of this page is made again when anything on it but this line changes, so it can name an earlier version and date.</p>

<h2>Result</h2>
<p><b>${matching === ported.length ? `Every part ported so far matches the original in everything compared.` : `${ported.length - matching} of the ${ported.length} ported parts compared do not match the original.`}</b> ${num(total((r) => r.steps.length))} screens, ${num(total((r) => r.answers.total))} SCORM calls made by a running SCO and ${num(total((r) => r.files.length))} files the suite wrote were compared. The content package test, the LMS test and the manifest utility are not ported yet, so the port cannot run them.</p>
<table>
<tr><th>Part</th><th class="n">Screens the same</th><th class="n">SCORM calls the same</th><th class="n">Files the same</th><th>Result</th></tr>
${flows
  .map((f) => {
    const r = f.result;
    const good = r.steps.filter((s) => s.pixels === 0 && s.textSame && s.dialogsSame).length;
    const of = (a: number, b: number): string => (b === 0 ? "" : `${num(a)} of ${num(b)}`);
    return `<tr><td><a href="#${f.id}">${esc(f.title)}</a></td><td class="n">${of(good, r.steps.length)}</td><td class="n">${of(r.answers.same, r.answers.total)}</td><td class="n">${of(r.files.filter((x) => x.same).length, r.files.length)}</td><td>${f.ported ? verdict(r.same) : `<span class="diff">Not ported yet</span>`}</td></tr>`;
  })
  .join("\n")}
</table>

<h2>How it was compared</h2>
<p>The original is ADL's own Java, unmodified, running in Java ${esc(java)}. The port is the TypeScript that replaces it. Both sides show ADL's own pages in the same browser (${esc(browser)}), and a program takes both through the same clicks and typing. The pages are served as ADL wrote them, with one addition: the script tags that stand in for the Java plug-in. So any difference on a screen comes from the one thing that differs: the Java, or the port of it.</p>
<p>At each step the program compares:</p>
<ul>
<li>the screenshot, pixel by pixel;</li>
<li>the text of every frame and window, and what is in every field, whether or not it is on the visible part of the screen;</li>
<li>every message box;</li>
<li>each answer the SCO gets from the SCORM API, and the error code after it;</li>
<li>every file the suite writes, byte by byte, the test's logs among them.</li>
</ul>
<p>Both sides are given the same clock and the same description of the computer, as those are printed in the logs. To show the comparison can fail, the port was run with one thing broken on purpose at a time (a value, an error code, a word in the log, the names in a list, a color); each was reported as a difference.</p>

<h3>What this does not show</h3>
<ul>
<li><b>The port's stand-in for the plug-in.</b> The code that joins the pages to the Java, or to the port of it, is the port's own and is the same on both sides. A fault in that code shows on both sides alike, so this comparison cannot find it; other checks cover it. What it does differently from the plug-in and Internet Explorer is listed next.</li>
<li><b>Internet Explorer.</b> The original's pages were made for Internet Explorer with the Java plug-in. Here both sides are shown in Chrome, so this says nothing about how Internet Explorer drew them. That is also why the suite says "Browser not tested." on both sides.</li>
<li><b>The plug-in's side of the page.</b> How the plug-in turned a page's values into Java's is the same assumption on both sides. Six unusual cases, such as a SCO calling <code>Initialize()</code> with nothing in the parentheses, are still to be recorded from Internet Explorer.</li>
<li><b>The order of a <code>_children</code> list.</b> ADL's suite shuffles the names at random each time it is asked, so the original does not match itself. The names are compared; their order is not.</li>
<li><b>Java's own windows.</b> The suite's windows for saving a log or a list of SCOs were Java's, not a page's, and a browser has none like them: the port downloads the file. They are not compared here.</li>
</ul>

<h3>Where the port differs from the original on purpose</h3>
<p>The suite was installed on a computer and opened from its disk. The port is a web site, where some of that is not possible. The full list, with the reasons, is in section 5 of <code>docs/design/page-host.md</code>.</p>
<ul>
<li><b>The name of a SCO's file.</b> A browser does not tell a page which folder a chosen file is in. It says <code>C:\\fakepath\\</code> and the file's name, so the log shows that on both sides here. A browser that gives the file's real path would show that instead.</li>
<li><b>Files.</b> A page cannot read or write the computer's disk. The port keeps the suite's files and logs in the browser, and the log's links and pictures come from there.</li>
<li><b>The log's own page.</b> Internet Explorer turned a log file into a page itself. Chrome no longer can, so the port does it. Here the original's log was turned into a page by Microsoft's own component (MSXML 3.0).</li>
<li><b>Java's message boxes.</b> The port draws them on the page, and the test goes on without waiting for OK.</li>
<li><b>Closing.</b> Java outlived the page it was started from; the port's stand-in lasts as long as the page. Where the suite ended Java, the port stops its own stand-in and the pages stay open.</li>
</ul>

<h3>Found while making this document, and fixed</h3>
<ul>
<li>The SCO test could not start on a computer outside five time zones. Fixed in 0.119.0.</li>
<li>The icons in the on-screen log were broken pictures. Fixed in 0.120.0. This one was on both sides of the comparison, which share the page: it was seen by looking at the screenshots.</li>
<li>When the suite's Java fails on a badly formed element name, the error text a SCO sees lacked the name's first part, <code>java.lang.</code> Fixed in 0.121.0.</li>
</ul>

${flows
  .map((f) => {
    const r = f.result;
    const counts = [`${num(r.steps.length)} screens`, r.answers.total > 0 ? `${num(r.answers.total)} SCORM calls` : "", r.files.length > 0 ? `${num(r.files.length)} files` : ""].filter((x) => x !== "").join(", ");
    return `<h2 id="${f.id}">${esc(f.title)}</h2>
<p>${esc(ABOUT[f.id])}</p>
<p>${f.ported ? `${verdict(r.same)} ${counts} compared.` : `<span class="diff">Not ported yet.</span>`}</p>
${finding(r)}
${f.ported && !r.same ? `<ul>${r.differences.map((d) => `<li>${esc(d.slice(0, 400))}</li>`).join("")}</ul>` : ""}
${steps(f.id, r)}
${files(r)}${r.answers.total > 0 ? `\n<p>The SCO's calls are listed in <a href="#calls-${f.id}">the last section</a>.</p>` : ""}`;
  })
  .join("\n\n")}

<h2>The parts with no screen</h2>
<p>Most of the suite's classes have no screen. Each is checked by calling it the way the suite does: the calls were made on ADL's Java first and what it did was recorded, and the port must do the same on every one. These run each time the port changes. A further ${num(jdkCases)} recorded results check the parts of Java itself that the suite uses.</p>
<p>The second number is how many faults have been put into the port on purpose, one at a time, to show that the check for that part fails when the part is wrong.</p>
<ul class="cols">
${goldens.map((g) => `<li>${esc(g.name)}: ${num(g.recorded)}${g.plants === null ? "" : `, ${num(g.plants)} faults`}</li>`).join("\n")}
</ul>

<h3>Reading the manifests</h3>
<p>The Content Package test starts by reading the package's <code>imsmanifest.xml</code> with the XML parser the suite ships. The original's parser and the port's each read ${num(corpus.length)} manifests: those of the 188 LMS test packages, and copies changed on purpose, most of them broken. The port's parser must report the same ${num(corpusEvents)} events in the same order, with the same text, line and column, and the same errors. ${num(corpusPlants)} faults have been put into the port to show that this check fails. The Content Package test itself is not ported yet.</p>

<h2>To make this document again</h2>
<p>On Windows, with Chrome, Java 8 and a JDK, in <code>port/</code>:</p>
<pre>npm run build:web
npm run parity            (both sides through every part, then this document)
npm run parity:plants     (show the comparison fails when the port is wrong)</pre>

<h2>The SCO's calls</h2>
<p>Each call, the original's answer, and the error code after it. "same" in the last column: the port gave the same answer and the same code.</p>
${answered.map((f) => `<h3 id="calls-${f.id}">${esc(f.title)}</h3>\n${calls(f.result)}`).join("\n")}

<footer>Actyra. hello@actyra.com, +1 (407) 222-5432, <a href="https://actyra.com">https://actyra.com</a></footer>
</body>
</html>
`;
writeFileSync(join(OUT, "index.html"), html);

const { targetId } = (await chrome.send("Target.createTarget", { url: pathToFileURL(join(OUT, "index.html")).href })) as { targetId: string };
const { sessionId } = (await chrome.send("Target.attachToTarget", { targetId, flatten: true })) as { sessionId: string };
for (let i = 0; ; i++) {
  const r = (await chrome.send("Runtime.evaluate", { expression: `document.readyState === "complete" && location.protocol === "file:" ? [...document.images].filter((i) => i.naturalWidth === 0).map((i) => i.src) : null`, returnByValue: true }, sessionId)) as { result: { value: string[] | null } };
  if (r.result.value !== null) {
    if (r.result.value.length > 0) throw new Error(`images not shown: ${r.result.value.join(", ")}`);
    break;
  }
  if (i > 100) throw new Error("the document did not load");
  await new Promise((done) => setTimeout(done, 100));
}
const keep = before.pdf !== null && before.screenshots === screenshots() && before.page === pageText(html) && matching === ported.length && !process.argv.includes("--pdf");
if (keep) writeFileSync(PDF, before.pdf!);
else {
  const { data } = (await chrome.send("Page.printToPDF", { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: `<div style="font-size:8px;width:100%;text-align:center">SCORM 2004 4th Edition Test Suite port ${version}: page <span class="pageNumber"></span> of <span class="totalPages"></span></div>` }, sessionId)) as { data: string };
  writeFileSync(PDF, Buffer.from(data, "base64"));
}
await chrome.close();
console.log(`docs/parity written: ${matching} of ${ported.length} ported parts match${keep ? "; the page did not change, so the PDF is kept" : ""}`);
process.exit(matching === ported.length ? 0 : 1);
