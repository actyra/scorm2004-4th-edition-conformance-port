/**
 * Rebuilds ../NOTICE. ADL's license text is copied from the original readme page
 * (legacy/extracted/.../TestSuite/CTS_Readme/licenseCopyright.html) by stripping markup only:
 * tags removed, character entities decoded, runs of spaces and blank lines collapsed. No words are changed.
 *
 *   node --experimental-strip-types tools/make-notice.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const page = new URL(
  "legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/TestSuite/CTS_Readme/licenseCopyright.html",
  root,
);

function htmlToText(html: string): string {
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<head[\s\S]*?<\/head>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|li|tr|table)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d)))
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
  return body
    .split(/\r?\n/)
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter((l) => l !== "")
    .join("\n");
}

const license = htmlToText(readFileSync(page, "latin1"));
const rule = "-".repeat(100);

const notice = `NOTICE

This repository contains two kinds of material under different terms.

1. Material written for this project: everything outside legacy/, including the TypeScript port in
   port/, the ledger, the tests, the oracle scripts and the documentation. Copyright (c) 2026 Actyra.
   Released under the MIT License (see LICENSE).

   The port reproduces the behavior and the messages of the ADL SCORM 2004 4th Edition Test Suite
   Version 1.0 (Self Test). It was written by reading the original's Java classes (decompiled from the
   jars in legacy/) and its JavaScript pages, and is checked against them by the oracle scripts in
   port/oracle/. The message texts it reproduces, and the recorded outputs in port/oracle/, come from the
   original software.

2. The original ADL software in legacy/: the installer, its administrative image in legacy/extracted/
   and the LMS test content packages. These are unmodified copies. ADL's terms for them are reproduced
   below, copied from the original readme page licenseCopyright.html (markup removed, words unchanged).
   The third-party jars in legacy/extracted/.../lib/ keep their own licenses.

The ADL Initiative has been formally sunset ("The ADL Initiative has been formally sunset.",
https://adlnet.github.io/dodireference/). These files are kept so the original remains available for
verification and preservation. See legacy/README.md.

${rule}
ADL readme, "Licenses and Copyrights" (legacy/extracted/PrimaryVolumePath/ADL/SCORM_2004_4th_Ed_TS_V1.0_ST/
TestSuite/CTS_Readme/licenseCopyright.html)
${rule}

${license}
`;

writeFileSync(new URL("NOTICE", root), notice);
console.log(`NOTICE written (${notice.length} chars)`);
