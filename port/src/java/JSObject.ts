/**
 * netscape.javascript.JSObject (Java Plug-in / LiveConnect): the page an applet scripts. Abstract, with the
 * abstract surface of the class ADL compiled against (oracle/stubs/netscape/javascript/JSObject.java keeps the
 * same one for the oracle). The port has no page host yet (HANDOFF: the JSObject page host belongs with the
 * open UI approach); until it has one, the only JSObject is the replay's test double (test/lib/doubles.ts,
 * "jsobject"), which answers call() and getMember() from a scenario's table, as the oracle's double does.
 * getWindow(Applet) is not here: no translated class calls it yet.
 */
export abstract class JSObject {
  static readonly $javaName: string = "netscape.javascript.JSObject";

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
