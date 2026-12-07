/**
 * Call scenarios for org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker, for
 * oracle/call-oracle.js (the default jar list, which holds adlvalidator.jar). Each scenario has its own folder
 * ("files": true) seeded with packages, and starts by clearing CheckerStateData, the singleton the checker
 * reads its root folder and file name from.
 *
 *   node --experimental-strip-types oracle/scenarios/ims-manifest-at-root-checker.ts > oracle/scenarios/ims-manifest-at-root-checker.json
 *   npm run oracle -- call oracle/scenarios/ims-manifest-at-root-checker.json oracle/golden/ims-manifest-at-root-checker.json
 *
 * - A manifest at the root, missing, in a folder named in another case, under a name with an escaped space,
 *   with "/" for "\", and a root without its trailing separator (joined straight to "imsmanifest.xml").
 * - File names: imsmanifest.xml, a .zip in either case, another name (reported, not stopping the check).
 * - A root whose escapes decode cannot read (decode's null, reported as an XML error).
 * - A root or a file name never set (NullPointerException in the constructor), check() run twice, and run
 *   again after the manifest is written (the flags set back).
 * Every check's Result is read whole: its name, the three flags and both message lists.
 */
import type { Scenario, Step } from "./messages.ts";

const CK = "org.adl.validator.packagechecker.checks.IMSManifestAtRootChecker";
const CSD = "org.adl.validator.util.CheckerStateData";
const S = "Ljava/lang/String;";
const O = "Ljava/lang/Object;";
const R = "Lorg/adl/validator/util/Result;";
const WIN = "Windows 7";
const SEED: Record<string, string | null> = {
  "pkg/imsmanifest.xml": "<manifest/>",
  "upper/IMSMANIFEST.XML": "<manifest/>",
  "p kg/imsmanifest.xml": "<manifest/>",
  "empty/": null,
};

const clear: Step[] = [
  { static: CSD, method: "getInstance", desc: `()L${CSD.replace(/\./g, "/")};`, args: [], as: "c" },
  { call: "c", method: "clearCollection", desc: "()V", args: [] },
  { static: CSD, method: "getInstance", desc: `()L${CSD.replace(/\./g, "/")};`, args: [], as: "c" },
];
const set = (k: string, v: string): Step => ({ call: "c", method: "setObject", desc: `(${S}${O})Z`, args: [k, v] });
let n = 0;
function check(): Step[] {
  const r = `r${n++}`;
  return [
    { call: "k", method: "check", desc: `()${R}`, args: [], as: r },
    { call: r, method: "getPackageCheckerName", desc: `()${S}`, args: [] },
    { call: r, method: "isPackageCheckerPassed", desc: "()Z", args: [] },
    { call: r, method: "isTestStopped", desc: "()Z", args: [] },
    { call: r, method: "isCheckerSkipped", desc: "()Z", args: [] },
    { call: r, method: "getPackageCheckerMessages", desc: "()Ljava/util/List;", args: [] },
    { call: r, method: "getOverallStatusMessage", desc: "()Ljava/util/List;", args: [] },
  ];
}
const make: Step = { new: CK, desc: "()V", args: [], as: "k" };

const scenarios: Scenario[] = [];
const add = (name: string, root: string | null, file: string | null, twice = false): void => {
  const steps: Step[] = [...clear];
  if (root !== null) steps.push(set("rootDirectory", root));
  if (file !== null) steps.push(set("xmlFileName", file));
  steps.push(make, ...check());
  if (twice) steps.push(...check());
  scenarios.push({ name, osName: WIN, files: true, seed: SEED, steps });
};

add("at the root", "${FILES}\\pkg\\", "imsmanifest.xml");
add("a zip file", "${FILES}\\pkg\\", "course.zip");
add("a ZIP file in upper case", "${FILES}\\pkg\\", "COURSE.ZIP");
add("a .zip inside the name", "${FILES}\\pkg\\", "a.zip.xml");
add("another file name", "${FILES}\\pkg\\", "other.xml");
add("a file name in another case", "${FILES}\\pkg\\", "IMSMANIFEST.XML");
add("no manifest", "${FILES}\\empty\\", "imsmanifest.xml");
add("no manifest, another file name", "${FILES}\\empty\\", "other.xml");
add("a missing folder", "${FILES}\\nope\\", "imsmanifest.xml");
add("no trailing separator", "${FILES}\\pkg", "imsmanifest.xml");
add("slashes", "${FILES}/pkg/", "imsmanifest.xml");
add("the manifest's name in upper case", "${FILES}\\upper\\", "imsmanifest.xml");
add("an escaped space", "${FILES}\\p%20kg\\", "imsmanifest.xml");
add("a space not escaped", "${FILES}\\p kg\\", "imsmanifest.xml");
add("an escape decode cannot read", "${FILES}\\a%zz\\", "imsmanifest.xml");
add("an escape decode cannot read, another file name", "${FILES}\\a%zz\\", "other.xml");
add("a '%' before the manifest's name", "${FILES}\\pkg\\%", "imsmanifest.xml");
add("check twice", "${FILES}\\pkg\\", "other.xml", true);
add("check twice, no manifest", "${FILES}\\empty\\", "imsmanifest.xml", true);
// The manifest appears between two checks of one checker: the second check sets the flags back.
scenarios.push({
  name: "the manifest appears between checks",
  osName: WIN,
  files: true,
  seed: SEED,
  steps: [
    ...clear,
    set("rootDirectory", "${FILES}\\empty\\"),
    set("xmlFileName", "imsmanifest.xml"),
    make,
    ...check(),
    { outputStreamWriter: "${FILES}\\empty\\imsmanifest.xml", as: "w" },
    { closeWriter: "w" },
    ...check(),
  ],
});
// check() hands back the one Result it keeps: a caller marks it skipped, and the next check sets that back.
{
  const first = check();
  const firstResult = (first[0] as { as: string }).as;
  scenarios.push({
    name: "a caller marks the result skipped between checks",
    osName: WIN,
    files: true,
    seed: SEED,
    steps: [
      ...clear,
      set("rootDirectory", "${FILES}\\pkg\\"),
      set("xmlFileName", "imsmanifest.xml"),
      make,
      ...first,
      { call: firstResult, method: "setCheckerSkipped", desc: "(Z)V", args: [true] },
      { call: firstResult, method: "isCheckerSkipped", desc: "()Z", args: [] },
      ...check(),
    ],
  });
}
add("no root folder", null, "imsmanifest.xml");
add("no file name", "${FILES}\\pkg\\", null);

console.log(JSON.stringify(scenarios, null, 1));
