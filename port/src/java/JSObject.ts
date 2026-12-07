/**
 * netscape.javascript.JSObject (Java Plug-in / LiveConnect): the page an applet scripts. Abstract, with the
 * abstract surface of the class ADL compiled against (oracle/stubs/netscape/javascript/JSObject.java keeps the
 * same one for the oracle). The port has no page host yet (HANDOFF: the JSObject page host belongs with the
 * open UI approach); until it has one, the only JSObject is the replay's test double (test/lib/doubles.ts,
 * "jsobject"), which answers call() and getMember() from a scenario's table, as the oracle's double does.
 * getWindow(Applet) asks the host for the applet's page (setHostWindows); the replay answers as the oracle's
 * stub does: the page a window step gave that applet (null included), and null for any other.
 */
import type { JavaApplet } from "./applet.ts";

/** The host's page lookup: the window an applet scripts, or null. */
export type HostWindows = (applet: JavaApplet | null) => JSObject | null;

let hostWindows: HostWindows | null = null;

/** Supplies the host's page lookup for JSObject.getWindow, or withdraws it with null. */
export function setHostWindows(lookup: HostWindows | null): void {
  hostWindows = lookup;
}

export abstract class JSObject {
  static readonly $javaName: string = "netscape.javascript.JSObject";

  /**
   * getWindow(Applet): the page the applet sits in. In the oracle, the boot class path stub's table
   * (oracle/stubs/netscape/javascript/JSObject.java): the page mapped to that applet, else the stub's
   * fallback, which call scenarios leave null. Without a page host the port has no answer and refuses.
   */
  static getWindow(applet: JavaApplet | null): JSObject | null {
    if (hostWindows === null) throw new Error("JSObject.getWindow is not supported by the port without a page host (setHostWindows)");
    return hostWindows(applet);
  }

  /** call(String methodName, Object[] args): calls a page function with the elements of args. */
  abstract call(methodName: string | null, args: unknown[] | null): unknown;
  abstract eval(s: string | null): unknown;
  /** getMember(String name): a property of the page object. */
  abstract getMember(name: string | null): unknown;
  abstract setMember(name: string | null, value: unknown): void;
  abstract removeMember(name: string | null): void;
  abstract getSlot(index: number): unknown;
  abstract setSlot(index: number, value: unknown): void;
}
