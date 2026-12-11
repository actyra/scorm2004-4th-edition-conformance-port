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
import { ZONE_OFFSETS } from "../../src/java/ZoneOffsets.ts";
import { AppletList } from "../../src/org/adl/testsuite/util/AppletList.ts";
import "../../src/org/adl/logging/LogManagerInterfaceApplet.ts";
import "../../src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";
import { MemoryFileSystem } from "../../test/lib/memory-fs.ts";
import { APPLET_METHODS } from "./applet-methods.ts";
import { DISK_CHANNEL, diskKey, indexedDbStore, SCO_FOLDERS, type DiskChange, type DiskRecord, type DiskStore } from "./disk-store.ts";

export { DISK_CHANNEL, SCO_FOLDERS };
import { fromJs, invokeJava } from "./liveconnect.ts";

/**
 * The zone Java takes from a host in this one, whose clock is so many minutes behind UTC now: the zone itself
 * when Java knows it, and otherwise, as TimeZone.setDefaultZone does with getSystemGMTOffsetID, a custom zone
 * at that offset.
 */
export function javaZone(id: string | undefined, behind: number): string {
  if (id !== undefined && ZONE_OFFSETS.has(id)) return id;
  if (behind === 0) return "GMT";
  const m = Math.abs(behind);
  return `GMT${behind > 0 ? "-" : "+"}${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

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

/**
 * The suite's own files the ported applets read from its home on the disk (D8), each as the site serves it
 * (the installer put them under SUITE_HOME): LogFileGenerator.copyRequiredFiles copies TestSuite\\images and
 * TestSuite\\xsl into each new log folder's util folder. test/disk-seed.test.ts requires each folder's list to
 * be the installer's (legacy/extracted).
 */
export const SEEDED: readonly string[] = [
  "TestSuite/images/adl_tm_small.jpg",
  "TestSuite/images/smallcheck.gif",
  "TestSuite/images/smallinfo.gif",
  "TestSuite/images/smallstop.gif",
  "TestSuite/images/smallwarning.gif",
  "TestSuite/images/smallxuser.gif",
  "TestSuite/xsl/LogMessageTranslaterDetailed.xsl",
  "TestSuite/xsl/LogMessageTranslaterSummary.xsl",
];

/** The disk path of a seeded site file: under SUITE_HOME, with Windows separators. */
export function seededPath(sitePath: string): string {
  return SUITE_HOME + "\\" + sitePath.split("/").join("\\");
}

/**
 * The default way to read a file of the site for seeding: fetched from the site's root, which is the JVM
 * window's path before "/TestSuite/" (the JVM is made in one of ADL's pages). Null, and no seeding, where the
 * JVM is not in such a page (the unit tests).
 */
function siteFetcher(): ((sitePath: string) => Promise<Uint8Array | null>) | null {
  const path = typeof location === "undefined" ? "" : location.pathname;
  const at = path.indexOf("/TestSuite/");
  if (at < 0 || typeof fetch === "undefined") return null;
  const root = path.slice(0, at + 1);
  return (sitePath) => fetch(root + sitePath).then(async (res) => (res.ok ? new Uint8Array(await res.arrayBuffer()) : null));
}

/** Where today's browser says a picked file is: an <input type="file">'s value is "C:\\fakepath\\<name>" (D9). */
export const PICKED = "C:\\fakepath";

/**
 * The site path (after the site's root) at which the worker serves a file of the disk (D8, D9): "disk/", the
 * drive letter, then each folder and the name, each percent-encoded, so a relative link in a served page
 * resolves to its neighbour on the disk. Null for a path that is not a drive path ("C:\\...").
 */
export function diskSitePath(path: string): string | null {
  const m = /^([A-Za-z]):\\(.*)$/.exec(path);
  if (m === null) return null;
  const names = m[2].split("\\").filter((n) => n !== "");
  return ["disk", m[1].toUpperCase(), ...names].map((n, i) => (i < 2 ? n : encodeURIComponent(n))).join("/");
}

/** The drive path a disk site path names (diskSitePath's inverse), or null when it names none. */
export function diskPathOf(sitePath: string): string | null {
  const m = /^disk\/([A-Za-z])\/(.+)$/.exec(sitePath);
  if (m === null) return null;
  let names: string[];
  try {
    names = m[2].split("/").map((n) => decodeURIComponent(n));
  } catch {
    return null; // a malformed escape names no file
  }
  if (names.some((n) => n === "" || n === "." || n === ".." || n.includes("\\"))) return null;
  return `${m[1].toUpperCase()}:\\${names.join("\\")}`;
}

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
  /** Where the disk is kept between windows (D8): IndexedDB in a browser, none (null) where there is none. */
  store: DiskStore | null;
  /** Reads a file of the site, for seeding the disk with the suite's own files (SEEDED); null when it cannot. */
  siteFile(sitePath: string): Promise<Uint8Array | null>;
  /**
   * Calls back when the kept disk has new files from another page (D9: the SCO folders page), so the JVM reads
   * the store again; null for none. In a browser, a BroadcastChannel named DISK_CHANNEL.
   */
  diskNews: ((onNews: () => void) => void) | null;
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

/** Whether a path, spelled as on disk, is in DOWNLOADS. */
function inDownloads(path: string): boolean {
  return path.toUpperCase().startsWith(DOWNLOADS.toUpperCase() + "\\");
}

/**
 * The JVM's disk: in memory; a file written in DOWNLOADS is handed to the host when it is closed (D8), and every
 * other change is written through to the store, if there is one: a folder made, a file closed after writing
 * (createNew and openForAppend write through openForWrite and close), a file deleted. Files in DOWNLOADS are not
 * kept: they were handed to the browser.
 *
 * restore() puts the store's records on the disk quietly (nothing saved again, nothing downloaded), and leaves
 * as they are the paths this JVM has already changed or opened for writing (`touched`): the JVM made in a page
 * restores after it starts, and what it did first wins.
 */
class HostDisk extends MemoryFileSystem {
  private readonly writing = new Map<number, string>();
  private readonly onDownload: (path: string, bytes: Uint8Array) => void;
  private store: DiskStore | null = null;
  private quiet = false;
  /** The keys (diskKey) of the paths this JVM changed or opened for writing. */
  readonly touched = new Set<string>();
  constructor(onDownload: (path: string, bytes: Uint8Array) => void) {
    super(["C:\\", "C:\\ADL", DOWNLOADS], SUITE_HOME);
    this.onDownload = onDownload;
  }
  keepIn(store: DiskStore | null): void {
    this.store = store;
  }
  private changed(given: DiskChange): void {
    if (this.quiet) return;
    // The drive letter in capitals, as Windows spells it (the disk keeps a drive letter as it was given).
    const change = { ...given, path: given.path.replace(/^[a-z]:/, (d) => d.toUpperCase()) };
    this.touched.add(diskKey(change.path));
    if (this.store !== null && !inDownloads(change.path)) this.store.save(change);
  }
  override createDirectory(path: string): boolean {
    const made = super.createDirectory(path);
    if (made) this.changed({ kind: "dir", path: this.spelled(path)! });
    return made;
  }
  override openForWrite(path: string): { handle: number } | { reason: string } {
    const r = super.openForWrite(path);
    if ("handle" in r) {
      this.writing.set(r.handle, path);
      if (!this.quiet) this.touched.add(diskKey(this.spelled(path)!));
    }
    return r;
  }
  override close(handle: number): void {
    super.close(handle);
    const path = this.writing.get(handle);
    if (path === undefined) return;
    this.writing.delete(handle);
    if (this.quiet) return;
    const spelled = this.spelled(path)!;
    const bytes = this.files.get(spelled)!;
    this.changed({ kind: "file", path: spelled, bytes: bytes.slice() });
    if (inDownloads(spelled)) this.onDownload(spelled, bytes.slice());
  }
  override deleteFile(path: string): boolean {
    const spelled = this.spelled(path);
    const gone = super.deleteFile(path);
    if (gone) this.changed({ kind: "delete", path: spelled! });
    return gone;
  }
  /** Makes the folders a path's file needs, quietly or not as the disk is at the time. */
  makeFolders(path: string): void {
    const m = /^([A-Za-z]:)\\(.+)\\[^\\]+$/.exec(path);
    if (m === null) throw new Error(`page host: not a file path in a folder: ${path}`);
    let folder = m[1];
    for (const name of m[2].split("\\")) {
      folder += "\\" + name;
      if (this.attributes(folder) === null && !this.createDirectory(folder)) throw new Error(`page host: cannot make the folder ${folder}`);
    }
  }
  /** Puts a file on the disk with its folders, as the JVM writes one. */
  putFile(path: string, bytes: Uint8Array): void {
    this.makeFolders(path);
    const opened = this.openForWrite(path);
    if (!("handle" in opened)) throw new Error(`page host: cannot write ${path}: ${opened.reason}`);
    this.write(opened.handle, bytes);
    this.close(opened.handle);
  }
  /**
   * Puts the store's records on the disk, quietly: folders first, shortest path first (so each keeps its
   * spelling), then files. A record this JVM has touched, or in DOWNLOADS, is left out; one the disk will
   * not take (a path it does not model) is reported on the console and left out. Returns how many were put.
   */
  restore(records: DiskRecord[]): number {
    let put = 0;
    const order = [...records].sort((a, b) => (a.kind === b.kind ? a.path.length - b.path.length : a.kind === "dir" ? -1 : 1));
    this.quiet = true;
    try {
      for (const rec of order) {
        if (this.touched.has(diskKey(rec.path)) || inDownloads(rec.path)) continue;
        try {
          if (rec.kind === "dir") {
            if (this.attributes(rec.path) === null) {
              this.makeFolders(rec.path + "\\x");
              put++;
            }
          } else {
            this.putFile(rec.path, rec.bytes);
            put++;
          }
        } catch (e) {
          console.warn(`page host: ${rec.kind} ${rec.path} not restored: ${String(e)}`);
        }
      }
    } finally {
      this.quiet = false;
    }
    return put;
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
  /** Puts a file on the disk, making its folders (D9: a file the tester picked, at PICKED\\<name>). */
  placeFile(path: string, bytes: Uint8Array): void;
  /** Resolves when the suite's own files (SEEDED) and the store's files are on the disk (D8). */
  readonly restored: Promise<void>;
  /** Resolves when every change so far is written to the store (D8); at once when there is no store. */
  saved(): Promise<void>;
  /**
   * The disk path a stage frame should load for a picked file (D9): the one file in SCO_FOLDERS with the same
   * name and the same bytes, so its relative links resolve; the picked path itself when there is none, or
   * when more than one folder holds such a file (which of them the tester meant cannot be told); null when
   * the picked path names no file on the disk.
   */
  servedPathOf(picked: string): string | null;
  /** Reads the kept disk again, as on DISK_CHANNEL's news; resolves when its files are on the disk. */
  refresh(): Promise<void>;
  /** A file of the disk: its bytes, or null when the disk has no such file. */
  readFile(path: string): Uint8Array | null;
  /** The site path at which the worker serves a disk path (diskSitePath), for a page's host script. */
  diskSitePath(path: string): string | null;
  /** What the worker serves at a site path "disk/...": the file's bytes, or null (D8, D9). */
  serveDisk(sitePath: string): Uint8Array | null;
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
  // D8: the disk is kept in the store, and the store's files come back into this JVM's disk once read.
  const store = host.store !== undefined ? host.store : typeof indexedDB === "undefined" ? null : indexedDbStore(indexedDB);
  disk.keepIn(store);
  const kept =
    store === null
      ? Promise.resolve()
      : store.load().then(
          (records) => void disk.restore(records),
          (e: unknown) => console.warn(`page host: the kept disk was not read: ${String(e)}`),
        );
  // The suite's own files, as the installer left them under its home: put on the disk quietly (not kept in the
  // store, as they are the site's), and never over a path the JVM wrote first. A file the site will not give is
  // reported and left out: the applet that reads it then finds it missing, as on a damaged install.
  const siteFile = host.siteFile ?? siteFetcher();
  const seedRecord = async (read: (sitePath: string) => Promise<Uint8Array | null>, sitePath: string): Promise<DiskRecord | null> => {
    let bytes: Uint8Array | null;
    try {
      bytes = await read(sitePath);
    } catch (e) {
      console.warn(`page host: ${sitePath} not seeded: ${String(e)}`);
      return null;
    }
    if (bytes === null) {
      console.warn(`page host: ${sitePath} not seeded: the site did not give it`);
      return null;
    }
    return { key: diskKey(seededPath(sitePath)), path: seededPath(sitePath), kind: "file", bytes };
  };
  const seeded =
    siteFile === null
      ? Promise.resolve()
      : Promise.all(SEEDED.map((sitePath) => seedRecord(siteFile, sitePath))).then((records) => void disk.restore(records.filter((rec) => rec !== null)));
  const restored = Promise.all([kept, seeded]).then(() => undefined);
  // D9: new files kept by the SCO folders page come into this JVM's disk, the way restore brings them.
  let refreshing: Promise<void> = restored;
  const refresh = (): Promise<void> => {
    if (store === null) return refreshing;
    refreshing = refreshing.then(() =>
      store.load().then(
        (records) => void disk.restore(records),
        (e: unknown) => console.warn(`page host: the kept disk was not read again: ${String(e)}`),
      ),
    );
    return refreshing;
  };
  const diskNews =
    host.diskNews !== undefined
      ? host.diskNews
      : typeof BroadcastChannel === "undefined" || typeof window === "undefined"
        ? null
        : (onNews: () => void): void => {
            new BroadcastChannel(DISK_CHANNEL).onmessage = onNews;
          };
  if (diskNews !== null) diskNews(() => void refresh());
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
  setHostZone(javaZone(Intl.DateTimeFormat().resolvedOptions().timeZone, new Date().getTimezoneOffset()));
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
    restored,
    saved() {
      return store === null ? Promise.resolve() : store.idle();
    },
    refresh,
    servedPathOf(picked) {
      const bytes = this.readFile(picked);
      if (bytes === null) return null;
      const name = picked.slice(picked.lastIndexOf("\\") + 1).toUpperCase();
      const under = SCO_FOLDERS.toUpperCase() + "\\";
      const same: string[] = [];
      for (const [path, b] of disk.files) {
        if (!path.toUpperCase().startsWith(under) || path.slice(path.lastIndexOf("\\") + 1).toUpperCase() !== name) continue;
        if (b.length === bytes.length && b.every((x, i) => x === bytes[i])) same.push(path);
      }
      return same.length === 1 ? same[0] : picked;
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
    placeFile(path, bytes) {
      disk.putFile(path, bytes);
    },
    readFile(path) {
      try {
        if (disk.attributes(path) !== "file") return null;
        const opened = disk.openForRead(path);
        if (!("handle" in opened)) return null;
        const parts: Uint8Array[] = [];
        for (let got = disk.read(opened.handle, 65536); got.length > 0; got = disk.read(opened.handle, 65536)) parts.push(got);
        disk.close(opened.handle);
        const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) {
          out.set(p, at);
          at += p.length;
        }
        return out;
      } catch {
        return null; // a path the disk refuses to model (a server path, a wildcard) is no file to serve
      }
    },
    diskSitePath(path) {
      return diskSitePath(path);
    },
    serveDisk(sitePath) {
      const path = diskPathOf(sitePath);
      return path === null ? null : this.readFile(path);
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
