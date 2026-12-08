/**
 * The page host's JVM (docs/design/page-host.md, D4): one per session, made on the session's first top-level
 * window by the bundle (scripts/build-port-bundle.ts, site/port/jvm.js) and found there by every page's host
 * script (web/host/page.ts). It is the one realm in which the port's classes run, so their static state
 * (AppletList, TestSubjectData, the loggers) is shared by every frame and window, as the plug-in's one JVM
 * shared it.
 *
 * It installs the port's host seams for the browser (D7, D8, D10): the page an applet scripts is the window of
 * the document holding its element; the disk is in memory with Windows paths; cmd.exe echoes the suite's
 * home; the machine is HOST_PROPERTIES's; threads run on timers; the clock is the browser's; a Swing message
 * box is drawn on the JVM's page (H6); System.exit ends the JVM (H7); a save dialog approves the offered name
 * in DOWNLOADS, and a file closed there is downloaded (H2).
 *
 * Every applet class ADL's pages name that the port has translated is imported here
 * (test/page-host-applets.test.ts): a page's element naming one that is not gets "not ported".
 *
 * A page calls an applet through its element as through the plug-in's LiveConnect (D6): the element answers the
 * class's public methods (web/host/applet-methods.ts), and a call is made by web/host/liveconnect.ts.
 */
import { JavaApplet, type JavaComponent } from "../../src/java/applet.ts";
import { classForName, javaClassOf } from "../../src/java/classes.ts";
import { setHostClock } from "../../src/java/Date.ts";
import { setHostFileSystem } from "../../src/java/io.ts";
import { JSObject, setHostWindows } from "../../src/java/JSObject.ts";
import { setHostExec } from "../../src/java/process.ts";
import { setHostMessageDialog, setHostSaveDialog, type SaveDialogAnswer } from "../../src/java/swing.ts";
import { setHostExit, setSystemProperty } from "../../src/java/system.ts";
import { setHostSchedule, setHostSleep } from "../../src/java/threads.ts";
import { setHostZone } from "../../src/java/TimeZone.ts";
import { AppletList } from "../../src/org/adl/testsuite/util/AppletList.ts";
import "../../src/org/adl/logging/LogManagerInterfaceApplet.ts";
import "../../src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";
import { MemoryFileSystem } from "../../test/lib/memory-fs.ts";
import { APPLET_METHODS } from "./applet-methods.ts";
import { fromJs, invokeJava } from "./liveconnect.ts";

/** Where the installer put the suite, under the readme's recommended root (page-host.md D8). */
export const SUITE_HOME = "C:\\ADL\\SCORM_2004_4th_Ed_TS_V1.0_ST";

/**
 * The machine the JVM reports (page-host.md D8): the newest one ADL's readme supports, Windows XP SP3 with
 * Java 6 update 7 (the port's reference profile is Java 6), and the working directory the suite's home.
 * SupportVerifier shows the first three in the log's environment lines; the look and feel then defaults to
 * the Windows one, which the port accepts and draws nothing for.
 */
export const HOST_PROPERTIES: Readonly<Record<string, string>> = {
  "os.name": "Windows XP",
  "sun.os.patch.level": "Service Pack 3",
  "java.version": "1.6.0_07",
  "user.dir": SUITE_HOME,
};

/** The folder the host's save dialog approves (H2): a file closed in it is downloaded. */
export const DOWNLOADS = "C:\\Downloads";

/** An applet the port can make: a no-argument factory, init(), and the lifecycle methods it overrides. */
interface AppletInstance extends JavaApplet {
  init(): void;
  /** Applet.start(), stop() and destroy() do nothing in Java: a class that does not override one has none. */
  start?(): void;
  stop?(): void;
  destroy?(): void;
}
type AppletFactory = { new$(): AppletInstance };

/** The applets whose start() also waits until "logInterface" is registered: theirs spins until it is (page-host.md D5). */
const STARTS_AFTER_LOG = new Set(["org.adl.testsuite.rte.sco.SCORTEDriver", "org.adl.testsuite.contentpackage.ContentPackageDriver"]);

/** A name a person can type in a save dialog's file name box and approve (src/java/swing.ts showSaveDialog). */
function isPlainFileName(name: string): boolean {
  return !/[\\/:]/.test(name) && name !== "" && name !== "." && name !== "..";
}

/** What the host shows and does at the JVM's edges; createJvm's defaults draw on and download from a browser page. */
export interface JvmHost {
  /** A Swing message box: the parent's class (or null), the message, the title, JOptionPane's type. */
  messageDialog(parentClass: string | null, message: string, title: string | null, messageType: number): void;
  /** A file the JVM closed in DOWNLOADS: its path and bytes. */
  download(path: string, bytes: Uint8Array): void;
}

/** JOptionPane's message types as the box's heading names them (the Swing box draws an icon instead). */
const MESSAGE_KINDS: Readonly<Record<number, string>> = { 0: "Error", 1: "Information", 2: "Warning", 3: "Question" };

/**
 * The default message box (H6): a box over the JVM's page with the title, the kind, the message and OK. It
 * is not modal to the applet, which carries on, as it carries on after a person presses OK in Swing's.
 */
function pageMessageDialog(parentClass: string | null, message: string, title: string | null, messageType: number): void {
  void parentClass;
  const doc = globalThis.document;
  const box = doc.createElement("div");
  box.setAttribute("role", "alertdialog");
  box.style.cssText = "position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:2147483647;min-width:320px;max-width:600px;background:#ece9d8;border:1px solid #0a246a;font:12px Tahoma,Arial,sans-serif;color:#000;box-shadow:2px 2px 6px rgba(0,0,0,.4)";
  const bar = doc.createElement("div");
  bar.style.cssText = "background:#0a246a;color:#fff;font-weight:bold;padding:3px 6px";
  bar.textContent = title ?? "";
  const body = doc.createElement("div");
  body.style.cssText = "padding:12px;white-space:pre-wrap";
  const kind = MESSAGE_KINDS[messageType];
  body.textContent = (kind === undefined ? "" : `${kind}: `) + message;
  const ok = doc.createElement("button");
  ok.textContent = "OK";
  ok.style.cssText = "margin:0 auto 10px;display:block;min-width:75px";
  ok.addEventListener("click", () => box.remove());
  box.append(bar, body, ok);
  doc.body.append(box);
  ok.focus();
}

/** The default download: the bytes as a file the browser saves, named as the JVM named it. */
function pageDownload(path: string, bytes: Uint8Array): void {
  const doc = globalThis.document;
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/octet-stream" }));
  const a = doc.createElement("a");
  a.href = url;
  a.download = path.substring(path.lastIndexOf("\\") + 1);
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** The JVM's disk: in memory, and a file written in DOWNLOADS is handed to the host when it is closed. */
class HostDisk extends MemoryFileSystem {
  private readonly writing = new Map<number, string>();
  private readonly onDownload: (path: string, bytes: Uint8Array) => void;
  constructor(onDownload: (path: string, bytes: Uint8Array) => void) {
    super(["C:\\", "C:\\ADL", DOWNLOADS], SUITE_HOME);
    this.onDownload = onDownload;
  }
  override openForWrite(path: string): { handle: number } | { reason: string } {
    const r = super.openForWrite(path);
    if ("handle" in r && path.toUpperCase().startsWith(DOWNLOADS.toUpperCase() + "\\")) this.writing.set(r.handle, path);
    return r;
  }
  override close(handle: number): void {
    super.close(handle);
    const path = this.writing.get(handle);
    if (path === undefined) return;
    this.writing.delete(handle);
    for (const [p, bytes] of this.files) if (p.toUpperCase() === path.toUpperCase()) this.onDownload(p, bytes.slice());
  }
}

/** A JSObject that is a real window (page-host.md D7). Spike: strings, booleans, numbers and null pass as they are. */
class WindowJSObject extends JSObject {
  private readonly win: Window & Record<string, unknown>;
  constructor(win: Window & Record<string, unknown>) {
    super();
    this.win = win;
  }
  call(methodName: string | null, args: unknown[] | null): unknown {
    const f = this.win[methodName ?? "null"];
    if (typeof f !== "function") throw new Error(`JSObject.call: ${String(methodName)} is not a function of the page`);
    return (f as (...a: unknown[]) => unknown).apply(this.win, args ?? []);
  }
  // JSObject.eval is LiveConnect's "run this in the page" (netscape.javascript.JSObject); the strings are the
  // ported applets' own (SCORTEDriver.start's "loadComplete()", LogManagerInterfaceApplet's "saveLog()"), never
  // user input, and they run in ADL's own page as they did under the plug-in.
  eval(s: string | null): unknown {
    return (this.win as unknown as { eval(code: string): unknown }).eval(s ?? "null");
  }
  getMember(name: string | null): unknown {
    return this.win[name ?? "null"];
  }
  setMember(name: string | null, value: unknown): void {
    this.win[name ?? "null"] = value;
  }
  removeMember(name: string | null): void {
    delete this.win[name ?? "null"];
  }
  getSlot(index: number): unknown {
    return (this.win as unknown as unknown[])[index];
  }
  setSlot(index: number, value: unknown): void {
    (this.win as unknown as unknown[])[index] = value;
  }
}

/** What a page's host script asks of the JVM. */
export interface Jvm {
  /** Makes the applet a page's element names and runs init(); start() follows when it may (D5). */
  createApplet(javaName: string, win: Window): AppletInstance;
  /** The Java names of the methods an applet's element answers (D6). */
  methodNames(javaName: string): string[];
  /** A page's call of an applet's method, with the page's values, as the plug-in made it (D6). */
  call(applet: AppletInstance, javaName: string, name: string, args: unknown[]): unknown;
  /** Says a page's document is parsed: its applets may start (D5). */
  parsed(win: Window): void;
  /** The applets made so far, by class name and in order, for the checks. */
  readonly made: { javaName: string; applet: AppletInstance; started: boolean }[];
  /** Calls stop() and destroy() of the applets a page held, when it is left (D5). */
  leave(win: Window): void;
  /** The files handed to the host's download, in order, for the checks. */
  readonly downloads: { path: string; bytes: number }[];
  /** The message boxes shown, in order, for the checks: [parent class, message, title, type]. */
  readonly messages: [string | null, string, string | null, number][];
  /** The status System.exit was called with, or null while the JVM runs (H7). */
  readonly exitStatus: number | null;
}

export function createJvm(host: Partial<JvmHost> = {}): Jvm {
  const windowOf = new Map<JavaApplet, Window>();
  const made: { javaName: string; applet: AppletInstance; started: boolean; win: Window }[] = [];
  const downloads: { path: string; bytes: number }[] = [];
  const messages: [string | null, string, string | null, number][] = [];
  let exitStatus: number | null = null;
  setHostWindows((applet) => {
    const win = applet === null ? undefined : windowOf.get(applet);
    return win === undefined ? null : new WindowJSObject(win as Window & Record<string, unknown>);
  });
  // The working directory is the suite's home (HOST_PROPERTIES user.dir): under the plug-in it was the
  // browser's, which no ADL page shows.
  const download = host.download ?? pageDownload;
  const disk = new HostDisk((path, bytes) => {
    downloads.push({ path, bytes: bytes.length });
    download(path, bytes);
  });
  setHostFileSystem(disk);
  setHostExec((command) => {
    const m = /^cmd\.exe \/c echo %([^%]*)%$/.exec(command);
    if (m === null) return null;
    return m[1].toUpperCase() === "SCORM4ED_TS10ST_HOME" ? { stdout: `${SUITE_HOME}\r\n` } : { stdout: `%${m[1]}%\r\n` };
  });
  for (const [k, v] of Object.entries(HOST_PROPERTIES)) setSystemProperty(k, v);
  const messageDialog = host.messageDialog ?? pageMessageDialog;
  setHostMessageDialog((parent: JavaComponent | null, message, title, messageType) => {
    const parentClass = parent === null ? null : (javaClassOf(parent) ?? null);
    messages.push([parentClass, message, title, messageType]);
    messageDialog(parentClass, message, title, messageType);
  });
  // H2: the person approves the name ADL offers, in DOWNLOADS; a name that is not a plain file name (none, or
  // the empty one saveLogContentIE makes of null) cannot be approved in Swing's dialog, so it is cancelled.
  setHostSaveDialog((_parent, offered): SaveDialogAnswer => {
    if (offered === null || !isPlainFileName(offered)) return { option: 1 };
    return { option: 0, directory: DOWNLOADS, name: offered };
  });
  // H7: System.exit ends the plug-in's JVM, and every applet with it. The page's JVM stops and destroys its
  // applets, keeps the status, and does not return (the port's System.exit refuses a host that returns).
  setHostExit((status) => {
    exitStatus = status;
    for (const m of made) {
      m.applet.stop?.();
      m.applet.destroy?.();
    }
    throw new Error(`System.exit(${status}): the JVM has ended`);
  });
  setHostClock(() => BigInt(Date.now()));
  setHostZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  setHostSchedule((task) => void setTimeout(task, 0));
  setHostSleep((millis, wake) => void setTimeout(wake, Number(millis)));

  // An applet starts once its document is parsed (the plug-in started it on the applet's own thread, seconds
  // after the page parsed: SCORTEDriver.start() calls the page's loadComplete(), which needs the page's button
  // "continue1", parsed after the applet's element), and, for the drivers, once "logInterface" is registered.
  const parsedWindows = new Set<Window>();
  const startReady = (): void => {
    for (const m of made) {
      if (m.started || !parsedWindows.has(m.win)) continue;
      if (STARTS_AFTER_LOG.has(m.javaName) && !AppletList.hasApplet("logInterface")) continue;
      m.started = true;
      m.applet.start?.();
    }
  };
  return {
    made,
    downloads,
    messages,
    get exitStatus() {
      return exitStatus;
    },
    createApplet(javaName, win) {
      if (exitStatus !== null) throw new Error(`page host: the JVM ended with System.exit(${exitStatus})`);
      const cls = classForName(javaName) as unknown as AppletFactory | undefined;
      if (cls === undefined) throw new Error(`page host: ${javaName} is not ported`);
      const applet: AppletInstance = cls.new$();
      windowOf.set(applet, win);
      const entry = { javaName, applet, started: false, win };
      made.push(entry);
      applet.init();
      startReady();
      return applet;
    },
    methodNames(javaName) {
      return [...new Set((APPLET_METHODS[javaName] ?? []).map((m) => m.name))];
    },
    call(applet, javaName, name, args) {
      const methods = APPLET_METHODS[javaName];
      if (methods === undefined) throw new Error(`page host: ${javaName} has no method table (scripts/applet-methods.ts)`);
      return invokeJava(methods, javaName, applet, name, args.map(fromJs));
    },
    parsed(win) {
      parsedWindows.add(win);
      startReady();
    },
    leave(win) {
      for (const m of made) {
        if (m.win !== win) continue;
        m.applet.stop?.();
        m.applet.destroy?.();
      }
      parsedWindows.delete(win);
    },
  };
}
