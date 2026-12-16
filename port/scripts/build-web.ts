/**
 * Builds port/site/, what GitHub Pages serves: the ADL SCORM 2004 4th Edition Test Suite Version 1.0 (Self Test)
 * as its installer laid it out, its pages unchanged. The user interface is the original's, 100%
 * (docs/design/translation-conventions.md, section 7), so nothing ADL wrote is edited, restyled or reordered.
 *
 *   site/TestSuite/, css/, images/   the installer's web folders, byte for byte
 *                                    (legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/)
 *   site/<other>                     every other installed file a carried page or stylesheet references
 *                                    (the applet jars in lib/, ...), byte for byte
 *   site/<a path spelled otherwise>  the original ran on Windows, whose file names ignore case: a page that links
 *                                    to lmsrte/ found the folder LMSRTE/. GitHub Pages does not ignore case, so
 *                                    each reference that names a carried file in another case gets an identical
 *                                    copy at that spelling, and a folder spelled otherwise is mirrored whole
 *                                    (all listed in site/case-copies.txt)
 *   site/index.html                  Actyra's launch and disclaimer page; opens the original front page on request
 *   site/disclaimer.html             the port's independence, licensing and liability notice
 *   site/sco-folders.html            the port's own SCO folders page (docs/design/page-host.md D9), not one of
 *                                    ADL's: it puts a SCO's folder on the page host's disk; with its script,
 *                                    site/port/sco-folders.js
 *   site/NOTICE.txt, LICENSE.txt, third-party/   the repository's notices and the third-party licenses,
 *                                    byte for byte (NOTICE, section 3)
 *   site/version.txt, .nojekyll, files.txt (every served path in exact case)
 *
 * The suite's tests run in Java applets, which today's browsers do not load; the pages show as the original
 * shows them, and a test starts working here when the port's page host replaces its applet.
 *
 * Fails if a served file differs from its original (SHA-256); if a reference cannot be found in any case and is
 * not one of the original's own dead references (KNOWN_MISSING, each checked to be missing from the installer
 * too); or if any reference of any served page, resolved from where it is served, does not name a served path
 * with exactly that case. Usage: node --experimental-strip-types --no-warnings scripts/build-web.ts
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPortBundle } from "./build-port-bundle.ts";

const port = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(port, "..", "legacy", "extracted", "PrimaryVolumePath", "ADL", "SCORM_2004_4th_Ed_TS_V1.0_ST");
const site = join(port, "site");
const version: string = JSON.parse(readFileSync(join(port, "package.json"), "utf8")).version;
// Keep Actyra's notice separate from the original ADL pages.
const disclaimer = readFileSync(join(port, "..", "DISCLAIMER.md"), "utf8");
const escapeNotice = (text: string): string => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const disclaimerBody = disclaimer.trim().split(/\r?\n\r?\n/).slice(1).map(p => "<p>" + escapeNotice(p) + "</p>").join("\n");
const disclaimerPage = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Independence, licensing and disclaimer</title><style>body{font:16px/1.6 system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem}a{color:inherit}</style></head><body><main><h1>Independence, licensing and disclaimer</h1>${disclaimerBody}<p><a href="NOTICE.txt">Notices and licenses</a> · <a href="./">Test suite home</a></p></main></body></html>`;
const WEB_FOLDERS = ["TestSuite", "css", "images"];

/** References the original makes to files its installer does not have: left dead, as in the original. */
const KNOWN_MISSING = new Set<string>([
  // TestSuite/Certification.htm links css/Certification.css; no stylesheet of that name is installed anywhere.
  "TestSuite/css/Certification.css",
  // The applets' archive lists name these two jars, but the installer's lib/ has neither (17 jars, these absent).
  "lib/MetadataTest.jar",
  "lib/xalan.jar",
]);

const toPosix = (p: string): string => p.split(sep).join("/");
function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const sha = (b: Buffer): string => createHash("sha256").update(b).digest("hex");
/** Runs a file operation again while Windows holds the file (an antivirus scan of a jar just written: EBUSY/EPERM). */
function retry<T>(op: () => T): T {
  for (let i = 0; ; i++) {
    try {
      return op();
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (i >= 20 || (code !== "EBUSY" && code !== "EPERM")) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
    }
  }
}

/** Every installed file, by its path from the install folder in lower case. */
const installed = new Map<string, string>();
for (const f of walk(SRC)) installed.set(toPosix(relative(SRC, f)).toLowerCase(), toPosix(relative(SRC, f)));

/**
 * The references of a page or stylesheet that name a file of the site: relative URLs, without query or anchor,
 * a backslash read as "/" (as browsers read it in an http URL). Text inside <script> blocks is not markup and is
 * skipped (LMSRTE/LoadData.htm builds an href in a string there). An applet's archive jars are resolved against
 * its java_codebase or codebase param; the codebase attribute names the Java plug-in's download and data the
 * applet's class folder, neither a file of the suite.
 */
function references(rel: string, raw: string): string[] {
  const out: string[] = [];
  const text = raw.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, "");
  const add = (u: string): void => {
    const v = u.trim().replaceAll("\\", "/").replace(/[?#].*$/, "");
    if (v === "" || /^[a-z][a-z0-9+.-]*:/i.test(v) || v.startsWith("//") || v.startsWith("/")) return;
    out.push(v);
  };
  if (/\.(htm|html|xsl|xml)$/i.test(rel)) {
    for (const m of text.matchAll(/\s(?:src|href|background)\s*=\s*(["'])([^"']*)\1/gi)) add(m[2]);
    // Each outermost <object> or <applet>: its jars under the first java_codebase/codebase param inside it.
    for (const m of text.matchAll(/<(object|applet)\b[\s\S]*?<\/\1\s*>/gi)) {
      const tag = m[0];
      const baseParam = /<param\b[^>]*\bname\s*=\s*(["'])(?:java_codebase|codebase)\1[^>]*\bvalue\s*=\s*(["'])([^"']*)\2/i.exec(tag);
      const base = baseParam === null ? "" : baseParam[3].trim().replaceAll("\\", "/");
      const jars = new Set<string>();
      for (const a of tag.matchAll(/\sarchive\s*=\s*(["'])([^"']*)\1/gi)) for (const j of a[2].split(",")) jars.add(j.trim());
      for (const a of tag.matchAll(/<param\b[^>]*\bname\s*=\s*(["'])(?:archive|cache_archive)\1[^>]*\bvalue\s*=\s*(["'])([^"']*)\2/gi)) for (const j of a[3].split(",")) jars.add(j.trim());
      for (const j of jars) if (j !== "") add(base === "" ? j : base.replace(/\/?$/, "/") + j);
    }
  }
  if (/\.(htm|html|css)$/i.test(rel)) for (const m of text.matchAll(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi)) add(m[2]);
  return out;
}

retry(() => rmSync(site, { recursive: true, force: true, maxRetries: 10 }));
mkdirSync(site, { recursive: true });

/** Files carried, by their spelling in the install folder. */
const carried = new Set<string>();
const queue: string[] = [];
const carry = (rel: string): void => {
  if (carried.has(rel)) return;
  carried.add(rel);
  queue.push(rel);
};
for (const folder of WEB_FOLDERS) for (const f of walk(join(SRC, folder))) carry(toPosix(relative(SRC, f)));

const caseCopies = new Map<string, string>(); // spelling used -> installed spelling
const missing = new Map<string, string[]>(); // unresolved -> referring files
while (queue.length > 0) {
  const rel = queue.shift()!;
  if (!/\.(htm|html|css|xsl|xml)$/i.test(rel)) continue;
  const text = readFileSync(join(SRC, rel), "latin1");
  for (const ref of references(rel, text)) {
    let target: string;
    try {
      target = posix.normalize(posix.join(posix.dirname(rel), decodeURIComponent(ref)));
    } catch {
      target = posix.normalize(posix.join(posix.dirname(rel), ref));
    }
    if (target.startsWith("..")) {
      (missing.get(target) ?? missing.set(target, []).get(target)!).push(rel);
      continue;
    }
    const found = installed.get(target.toLowerCase());
    if (found === undefined) {
      (missing.get(target) ?? missing.set(target, []).get(target)!).push(rel);
      continue;
    }
    carry(found);
    if (found !== target) caseCopies.set(target, found);
  }
}

const problems: string[] = [];
for (const [target, from] of [...missing].sort()) {
  if (KNOWN_MISSING.has(target)) continue;
  problems.push(`${target}: referenced by ${[...new Set(from)].join(", ")}, not in the installer in any case`);
}
for (const k of KNOWN_MISSING) if (!missing.has(k)) problems.push(`KNOWN_MISSING lists ${k}, which is no longer referenced or now found`);

// The site as a map, served path -> installed file, planned before anything is written so that it can be checked
// with exact case on any machine (this one's NTFS ignores case, as the original's did; GitHub Pages does not).
const plan = new Map<string, string>();
for (const rel of carried) plan.set(rel, rel);
for (const [used, found] of caseCopies) if (!plan.has(used)) plan.set(used, found);
// A folder spelled otherwise (main.htm's lmsrte/ for LMSRTE/) was the same folder on Windows: the page found
// there loads its frames, scripts and stylesheets beside it. So the whole folder is mirrored at that spelling.
const folderAliases = new Map<string, string>(); // alias folder -> installed folder
for (const [used, found] of caseCopies) {
  const u = posix.dirname(used).split("/");
  const f = posix.dirname(found).split("/");
  const i = u.findIndex((s, k) => s !== f[k]);
  if (i >= 0) folderAliases.set(u.slice(0, i + 1).join("/"), f.slice(0, i + 1).join("/"));
}
for (const [alias, real] of [...folderAliases].sort()) {
  for (const [path, from] of [...plan]) if (path.startsWith(real + "/") && !plan.has(alias + path.slice(real.length))) plan.set(alias + path.slice(real.length), from);
}
// Every reference of every served page, resolved from where the page is served, must name a served path exactly.
const knownMissingLower = new Set([...KNOWN_MISSING].map((k) => k.toLowerCase()));
for (const [path, from] of plan) {
  if (!/\.(htm|html|css|xsl|xml)$/i.test(from)) continue;
  for (const ref of references(from, readFileSync(join(SRC, from), "latin1"))) {
    let target: string;
    try {
      target = posix.normalize(posix.join(posix.dirname(path), decodeURIComponent(ref)));
    } catch {
      target = posix.normalize(posix.join(posix.dirname(path), ref));
    }
    if (plan.has(target) || knownMissingLower.has(target.toLowerCase())) continue;
    problems.push(`${path} (served copy of ${from}) refers to ${ref}, which the site does not serve at ${target}`);
  }
}
// Two served paths that differ only in case are one file on a case-blind disk: they must hold the same bytes.
const byLower = new Map<string, string>();
for (const [path, from] of plan) {
  const other = byLower.get(path.toLowerCase());
  if (other !== undefined && sha(readFileSync(join(SRC, other))) !== sha(readFileSync(join(SRC, from)))) problems.push(`${path} and a path differing only in case would hold different files`);
  byLower.set(path.toLowerCase(), from);
}
for (const [path, from] of [...plan].sort()) {
  const to = join(site, path);
  mkdirSync(dirname(to), { recursive: true });
  if (!existsSync(to)) retry(() => copyFileSync(join(SRC, from), to));
  if (sha(retry(() => readFileSync(to))) !== sha(readFileSync(join(SRC, from)))) problems.push(`${path}: the served copy differs from the original ${from}`);
}

writeFileSync(
  join(site, "index.html"),
  `<!DOCTYPE html>
<html lang="en" data-version="${version}">
<head>
<meta charset="utf-8">
<title>SCORM 2004 4th Edition Test Suite | Actyra</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:48rem;margin:2rem auto;padding:0 1rem}button{font:inherit;padding:.7rem 1.2rem;cursor:pointer}a{color:inherit}</style>
</head>
<body>
<main><h1>SCORM 2004 4th Edition Test Suite</h1>
<h2>Independence, licensing and disclaimer</h2>
${disclaimerBody}
<p><a href="NOTICE.txt">Notices and licenses</a> · <a href="disclaimer.html">Full disclaimer</a> · <a href="sco-folders.html">SCO folders utility</a></p>
<p><button type="button" id="launch-suite">Open test suite</button></p>
<p id="launch-status" role="status"></p>
<noscript>JavaScript is required to initialize the browser-based test suite.</noscript>
<p>v${version}</p></main>
<script>
// The page host's service worker (docs/design/page-host.md, D3) must control the suite's pages before they
// load, so it is registered here first; then the browser goes on to the page the installer's shortcut opened.
// Without service workers, or if the worker does not take control in 10 s, the pages show as without Java.
document.getElementById("launch-suite").addEventListener("click", function () {
  this.disabled = true;
  document.getElementById("launch-status").textContent = "Initializing the test suite…";
  var gone = false;
  function go() { if (!gone) { gone = true; location.replace("TestSuite/main.htm"); } }
  if (!("serviceWorker" in navigator)) { go(); return; }
  setTimeout(go, 10000);
  if (navigator.serviceWorker.controller) { go(); return; }
  navigator.serviceWorker.addEventListener("controllerchange", go);
  navigator.serviceWorker.register("sw.js").catch(go);
});
</script>
</body>
</html>
`,
);
// The port's own SCO folders page (docs/design/page-host.md D9): its script is site/port/sco-folders.js.
writeFileSync(
  join(site, "sco-folders.html"),
  `<!DOCTYPE html>
<html lang="en" data-version="${version}">
<head>
<meta charset="utf-8">
<title>SCO folders - SCORM 2004 4th Edition Test Suite port</title>
<style>
body { font: 14px/1.5 Arial, sans-serif; margin: 2em; max-width: 46em; color: #111; }
code { font-size: 13px; }
#status[data-state="failed"] { color: #a00; }
</style>
</head>
<body>
<h1>SCO folders</h1>
<p>This page is the port's own, not part of ADL's Test Suite. A SCO made of more than one file needs its
neighbours on the disk the suite's pages see. Choose the SCO's folder here; it is kept in this browser at
<code>C:\\SCOs\\&lt;folder&gt;</code>.</p>
<p>Then, in the SCO Run-Time Environment test, choose the SCO's launch file from that folder as usual. The
test serves it from its folder on the disk, so its scripts, styles and pictures load.</p>
<p><label for="folder">Folder:</label> <input type="file" id="folder" webkitdirectory multiple></p>
<p id="status" role="status" data-state="loading"></p>
<h2>On the disk</h2>
<ul id="folders"></ul>
<p><a id="suite" href="./">On to the Test Suite</a> (through the site's root, which starts the page host)</p>
<p>Independent self-test, provided as is, without warranties. Use at your own risk. <a href="disclaimer.html">Full disclaimer and licensing</a>.</p>
<p>v${version} &middot; <a href="NOTICE.txt">Notices and licenses</a></p>
<script src="port/sco-folders.js"></script>
</body>
</html>
`,
);
writeFileSync(join(site, "disclaimer.html"), disclaimerPage);
// The page host (docs/design/page-host.md): the port's classes as one script, each page's host script, the worker.
const bundle = buildPortBundle(site);
// The notices and licenses (NOTICE, section 3): the site serves ADL's jars, and port/jvm.js holds the port's
// translations of Joda-Time (Apache License 2.0), so they go with it, byte for byte.
const NOTICES: [string, string][] = [
  ["NOTICE.txt", "NOTICE"],
  ["LICENSE.txt", "LICENSE"],
  ["third-party/joda-time-1.1/LICENSE.txt", "third-party/joda-time-1.1/LICENSE.txt"],
  ["third-party/joda-time-1.1/NOTICE.txt", "third-party/joda-time-1.1/NOTICE.txt"],
  ["third-party/xerces-j-2.1.0/LICENSE.txt", "third-party/xerces-j-2.1.0/LICENSE"],
  ["third-party/jdom-1.1/LICENSE.txt", "third-party/jdom-1.1/LICENSE.txt"],
  ["third-party/jaxen-1.1.1/LICENSE.txt", "third-party/jaxen-1.1.1/LICENSE.txt"],
];
for (const [to, from] of NOTICES) {
  mkdirSync(dirname(join(site, to)), { recursive: true });
  copyFileSync(join(port, "..", from), join(site, to));
}
console.log(`build-web: page host built: ${bundle.modules} modules in port/jvm.js${bundle.restored.length ? `; imports TypeScript dropped, put back: ${bundle.restored.join("; ")}` : ""}`);
writeFileSync(join(site, "version.txt"), version + "\n");
const copies = [...plan].filter(([p, f]) => p !== f).sort();
writeFileSync(join(site, "case-copies.txt"), copies.map(([p, f]) => `${p} <- ${f}`).join("\n") + (copies.length ? "\n" : ""));
writeFileSync(join(site, ".nojekyll"), "");
// Every served path in exact case (what the Pages artifact holds on Linux), for web/verify/site-e2e.ts: on a
// case-blind disk two spellings are one directory entry, so the listing cannot be read back from the disk.
const served = [...plan.keys(), "index.html", "version.txt", "case-copies.txt", ".nojekyll", "files.txt", "sw.js", "port/jvm.js", "port/host.js", "sco-folders.html", "disclaimer.html", "port/sco-folders.js", "port/log-view.js", ...NOTICES.map(([to]) => to)].sort();
writeFileSync(join(site, "files.txt"), served.join("\n") + "\n");

if (problems.length) {
  console.error("build-web: FAILED\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log(`build-web: site/ built, version ${version}: ${carried.size} installed files served byte for byte, ${copies.length} more copies at the other spellings the pages use (${folderAliases.size} folders mirrored), ${missing.size} dead references kept as in the original`);
