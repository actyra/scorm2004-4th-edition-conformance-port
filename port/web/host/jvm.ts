/**
 * The page host's JVM (docs/design/page-host.md, D4): one per session, made on the session's first top-level
 * window by the bundle (scripts/build-port-bundle.ts, site/port/jvm.js) and found there by every page's host
 * script (web/host/page.ts). It is the one realm in which the port's classes run, so their static state
 * (AppletList, TestSubjectData, the loggers) is shared by every frame and window, as the plug-in's one JVM
 * shared it.
 *
 * It installs the port's host seams for the browser (D7, D8): the page an applet scripts is the window of
 * the document holding its element; the disk is in memory with Windows paths; cmd.exe echoes the suite's
 * home; os.name is Windows XP; threads run on timers; the clock is the browser's.
 *
 * SPIKE (2026-12-08): the log window's applet, org.adl.logging.LogManagerInterfaceApplet, is not ported yet.
 * Until it is, LOG_STAND_IN answers for it: it registers "logInterface" as the original's init() does and
 * answers Log.htm's getters with empty strings. It is not a translation and is replaced by the ported class.
 */
import { JavaApplet } from "../../src/java/applet.ts";
import { classForName } from "../../src/java/classes.ts";
import { setHostClock } from "../../src/java/Date.ts";
import { setHostFileSystem } from "../../src/java/io.ts";
import { JSObject, setHostWindows } from "../../src/java/JSObject.ts";
import { setHostExec } from "../../src/java/process.ts";
import { setSystemProperty } from "../../src/java/system.ts";
import { setHostSchedule, setHostSleep } from "../../src/java/threads.ts";
import { setHostZone } from "../../src/java/TimeZone.ts";
import { AppletList } from "../../src/org/adl/testsuite/util/AppletList.ts";
import "../../src/org/adl/testsuite/rte/sco/SCORTEDriver.ts";
import { MemoryFileSystem } from "../../test/lib/memory-fs.ts";

/** Where the installer put the suite, under the readme's recommended root (page-host.md D8). */
export const SUITE_HOME = "C:\\ADL\\SCORM_2004_4th_Ed_TS_V1.0_ST";

/** An applet the port can make: its class has a no-argument factory and the lifecycle methods. */
interface AppletInstance extends JavaApplet {
  init(): void;
  start(): void;
  stop?(): void;
  destroy?(): void;
}
type AppletFactory = { new$(): AppletInstance };

/** The applets whose start() also waits until "logInterface" is registered: theirs spins until it is (page-host.md D5). */
const STARTS_AFTER_LOG = new Set(["org.adl.testsuite.rte.sco.SCORTEDriver", "org.adl.testsuite.contentpackage.ContentPackageDriver"]);

/** SPIKE: stands in for org.adl.logging.LogManagerInterfaceApplet until it is ported (see the header). */
class LogStandIn extends JavaApplet {
  init(): void {
    AppletList.register("logInterface", this);
  }
  start(): void {}
  getPath(): string {
    return "";
  }
  getADLTitle(): string {
    return "";
  }
  getSCORMTitle(): string {
    return "";
  }
  getTSTitle(): string {
    return "";
  }
  getTestLogTitle(): string {
    return "";
  }
  writeEnvInfo(): void {}
  saveLogContentIE(): void {}
  saveLog(): void {}
}
const LOG_STAND_IN = "org.adl.logging.LogManagerInterfaceApplet";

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
  /** Says a page's document is parsed: its applets may start (D5). */
  parsed(win: Window): void;
  /** The applets made so far, by class name and in order, for the checks. */
  readonly made: { javaName: string; applet: AppletInstance; started: boolean }[];
  /** Calls stop() and destroy() of the applets a page held, when it is left (D5). */
  leave(win: Window): void;
}

export function createJvm(): Jvm {
  const windowOf = new Map<JavaApplet, Window>();
  const made: { javaName: string; applet: AppletInstance; started: boolean; win: Window }[] = [];
  setHostWindows((applet) => {
    const win = applet === null ? undefined : windowOf.get(applet);
    return win === undefined ? null : new WindowJSObject(win as Window & Record<string, unknown>);
  });
  // SPIKE: the working directory is the suite's home until the full host settles it (D8): under the plug-in it
  // was the browser's, which no ADL page shows.
  const disk = new MemoryFileSystem(["C:\\", "C:\\ADL"], SUITE_HOME);
  setHostFileSystem(disk);
  setHostExec((command) => {
    const m = /^cmd\.exe \/c echo %([^%]*)%$/.exec(command);
    if (m === null) return null;
    return m[1].toUpperCase() === "SCORM4ED_TS10ST_HOME" ? { stdout: `${SUITE_HOME}\r\n` } : { stdout: `%${m[1]}%\r\n` };
  });
  setSystemProperty("os.name", "Windows XP");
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
      m.applet.start();
    }
  };
  return {
    made,
    createApplet(javaName, win) {
      const cls = javaName === LOG_STAND_IN ? null : (classForName(javaName) as unknown as AppletFactory | undefined);
      if (cls === undefined) throw new Error(`page host: ${javaName} is not ported`);
      const applet: AppletInstance = cls === null ? new LogStandIn() : cls.new$();
      windowOf.set(applet, win);
      const entry = { javaName, applet, started: false, win };
      made.push(entry);
      applet.init();
      startReady();
      return applet;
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
