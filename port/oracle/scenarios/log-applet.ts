/**
 * Call scenarios for org.adl.logging.LogManagerInterfaceApplet, with its inner classes PrivilegedGetPath and
 * PrivilegedSaveLog, for oracle/call-oracle.js.
 *
 *   node --experimental-strip-types oracle/scenarios/log-applet.ts > oracle/scenarios/log-applet.json
 *   npm run oracle -- call oracle/scenarios/log-applet.json oracle/golden/log-applet.json
 *
 * The page is a jsobject double (its eval("saveLog()") logged, read with calls steps). The save dialog is
 * Java's own JFileChooser with only the dialog answered from a saveAnswer step (oracle/stubs/portoracle/
 * StubChooser.java), and logged with the dialogs (dialogCalls). Every scenario pins os.name, java.version
 * and sun.os.patch.level; the save scenarios have a folder of their own with "out/" made in it, and every
 * approve names a folder there, so no path of the recording machine reaches the golden.
 * - The applet's getters: info, versions, titles; init registers it as "logInterface" and takes its window;
 *   destroy and saveLogContentNS.
 * - getPath: the test home set, unset, and under os.name Windows 98 (command.com cannot start).
 * - writeEnvInfo: supported and unsupported OS and JRE, the browser flag both ways, null browser name and
 *   version; TestSubjectData read back; an unset patch level (NullPointerException out of it).
 * - saveLog: approve with Log.htm's kind of name; a typed name ending in ".htm" (".htm" added again); cancel; the dialog's error; before saveLogContentIE (the null
 *   name: NullPointerException before the dialog); with null content and name (both made ""); content never
 *   given (FileWriter.write(null), caught, the file left made); a folder where the file would go (caught);
 *   characters past ASCII; two saves to the same file; a failing look and feel (swing.systemlaf naming no
 *   class: caught, the save goes on); no window (eval on null: NullPointerException, no dialog).
 */
import type { Scenario, Step } from "./messages.ts";

const LMIA = "org.adl.logging.LogManagerInterfaceApplet";
const TSD = "org.adl.testsuite.util.TestSubjectData";
const AL = "org.adl.testsuite.util.AppletList";
const S = "Ljava/lang/String;";
const ST = "SCORM4ED_TS10ST_HOME";
const XP = "Windows XP";
const PROPS = { "java.version": "1.8.0_491", "sun.os.patch.level": "Service Pack 3" };
const OUT = "${FILES}\\out";

const call = (method: string, desc: string, args: unknown[] = []): Step => ({ call: "a", method, desc, args });
const get0 = (method: string): Step => call(method, `()${S}`);
/** The applet made, given a page, and initialized. */
const made = (window = true): Step[] => [
  { new: LMIA, desc: "()V", args: [], as: "a" },
  { double: "jsobject", answers: [], otherwise: null, as: "page" },
  ...(window ? [{ window: "a", page: "page" } as Step] : []),
  call("init", "()V"),
];
const dialogs: Step = { dialogCalls: true };
const pageCalls: Step = { calls: "page" };
const content = (html: string | null, name: string | null): Step => call("saveLogContentIE", `(${S}${S})V`, [html, name]);
const save: Step[] = [call("saveLog", "()V"), dialogs, pageCalls];
const approve = (name: string): Step => ({ saveAnswer: [0, OUT, name] });
/** Whether the save left a file (an empty one has no text, so the file deltas do not show it). */
const madeFile = (name: string): Step[] => [
  { new: "java.io.File", desc: `(${S})V`, args: [`${OUT}\\${name}`], as: "f" },
  { call: "f", method: "exists", desc: "()Z", args: [] },
  { call: "f", method: "isDirectory", desc: "()Z", args: [] },
];

const scenarios: Scenario[] = [];
const add = (sc: Scenario): void => {
  scenarios.push(sc);
};
const saving = (name: string, steps: Step[], extra: Partial<Scenario> = {}): void => {
  add({ name: `saveLog: ${name}`, osName: XP, props: PROPS, files: true, seed: { "out/": null }, steps: [...made(), ...steps], ...extra });
};

// The getters, and what init did.
add({
  name: "getters and init",
  osName: XP,
  props: PROPS,
  steps: [
    { new: LMIA, desc: "()V", args: [], as: "a" },
    { static: AL, method: "hasApplet", desc: `(${S})Z`, args: ["logInterface"] },
    { get: "a", field: "mJsroot" },
    { get: "a", field: "mHTMLContent" },
    { get: "a", field: "mLogTime" },
    { double: "jsobject", answers: [], otherwise: null, as: "page" },
    { window: "a", page: "page" },
    call("init", "()V"),
    { static: AL, method: "getApplet", desc: `(${S})Ljava/applet/Applet;`, args: ["logInterface"] },
    { get: "a", field: "mJsroot" },
    get0("getAppletInfo"),
    get0("getSCORMVersion"),
    get0("getTestsuiteVersion"),
    get0("getJarVersion"),
    get0("getADLTitle"),
    get0("getSCORMTitle"),
    get0("getTSTitle"),
    get0("getTestLogTitle"),
    call("destroy", "()V"),
    call("saveLogContentNS", `(${S})V`, ["ignored"]),
    call("saveLogContentNS", `(${S})V`, [null]),
    content("<p>x</p>", "TestLog_1_2_0304"),
    { get: "a", field: "mHTMLContent" },
    { get: "a", field: "mLogTime" },
    content(null, null),
    { get: "a", field: "mHTMLContent" },
    { get: "a", field: "mLogTime" },
    pageCalls,
  ],
});

// getPath: the test home through CTSEnvironmentVariable.
add({ name: "getPath: the test home set", osName: XP, props: PROPS, steps: [...made(), get0("getPath"), get0("getPath")] });
add({ name: "getPath: the test home unset", osName: XP, props: PROPS, env: { [ST]: null }, steps: [...made(), get0("getPath")] });
// cmd's echo takes "on" as a switch and prints nothing: readLine gives null, getValue's startsWith throws
// NullPointerException, and PrivilegedGetPath's catch keeps mPath "" (the trace goes to System.err).
add({ name: "getPath: the test home is on", osName: XP, props: PROPS, env: { [ST]: "on" }, steps: [...made(), get0("getPath")] });
add({ name: "getPath: os.name Windows 98", osName: "Windows 98", props: PROPS, steps: [...made(), get0("getPath")] });

// writeEnvInfo, and TestSubjectData read back.
const subject: Step[] = [
  { static: TSD, method: "getInstance", desc: `()L${TSD.replace(/\./g, "/")};`, args: [], as: "t" },
  ...["getCurrentOS", "getCurrentJRE", "getCurrentBrowser"].map((m): Step => ({ call: "t", method: m, desc: `()${S}`, args: [] })),
  ...["getOSMsgType", "getJREMsgType", "getBrowMsgType"].map((m): Step => ({ call: "t", method: m, desc: "()I", args: [] })),
];
const env = (version: string | null, name: string | null, ok: boolean): Step => call("writeEnvInfo", `(${S}${S}Z)V`, [version, name, ok]);
const checks: Step[] = [call("verifyOSSupportBoolean", "()Z"), call("verifyJRESupportBoolean", "()Z"), get0("getCurrentOS"), get0("getCurrentJRE")];
for (const [label, os, version] of [
  ["supported OS and JRE", XP, "1.8.0_491"],
  ["unsupported OS", "Windows 95", "1.8.0_491"],
  ["unsupported JRE", XP, "1.4.2_12"],
  ["both unsupported", "windows nt", "1.3.1"],
] as const) {
  add({
    name: `writeEnvInfo: ${label}`,
    osName: os,
    props: { ...PROPS, "java.version": version },
    steps: [...made(), ...checks, ...subject, env("5.0 (Windows)", "Netscape", true), ...subject, env(null, null, false), ...subject, env("8.0", "Microsoft Internet Explorer", false), ...subject],
  });
}
add({ name: "writeEnvInfo: the patch level unset", osName: XP, props: { ...PROPS, "sun.os.patch.level": null }, steps: [...made(), ...checks, env("1", "b", true), ...subject] });

// saveLog.
saving("approve with the page's name", [content("<html><body>The log.</body></html>", "TestLog_12_8_1059"), approve("TestLog_12_8_1059"), ...save]);
saving("a typed name ending in .htm", [content("<p>log</p>", "TestLog_12_8_1100"), approve("mylog.htm"), ...save]);
saving("cancel", [content("<p>log</p>", "TestLog_12_8_1103"), { saveAnswer: [1] }, ...save]);
saving("the dialog's error", [content("<p>log</p>", "TestLog_12_8_1104"), { saveAnswer: [-1] }, ...save]);
saving("before saveLogContentIE", [...save, content("<p>later</p>", "TestLog_12_8_1105"), { saveAnswer: [1] }, ...save]);
saving("null content and name", [content(null, null), approve("blank"), ...save]);
saving("content never given", [{ set: "a", field: "mLogTime", value: "TestLog_12_8_1106" }, approve("nothing"), ...save, ...madeFile("nothing.htm")]);
saving("a folder where the file would go", [content("<p>log</p>", "TestLog_12_8_1107"), approve("taken"), ...save], { seed: { "out/": null, "out/taken.htm/": null } });
saving("characters past ASCII", [content("<p>café € 😀 中</p>\r\n", "TestLog_12_8_1108"), approve("intl"), ...save]);
saving("two saves to the same file", [content("<p>first, the longer one</p>", "TestLog_12_8_1109"), approve("same"), ...save, content("<p>second</p>", "TestLog_12_8_1110"), approve("same"), ...save]);
saving("a failing look and feel", [content("<p>log</p>", "TestLog_12_8_1111"), approve("laf"), ...save], { props: { ...PROPS, "swing.systemlaf": "portoracle.NoSuchLookAndFeel" } });
add({ name: "saveLog: no window", osName: XP, props: PROPS, files: true, seed: { "out/": null }, steps: [...made(false), content("<p>log</p>", "TestLog_12_8_1112"), call("saveLog", "()V"), dialogs, pageCalls] });

process.stdout.write(JSON.stringify(scenarios) + "\n");
