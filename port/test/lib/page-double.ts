/**
 * D2's oracle (docs/design/page-host.md): ADL's page JavaScript and its translation (port/src/pages/) run over
 * the same page double, and what each does to the page must be equal.
 *
 * A double is a window: a plain object holding the page's objects (navigator, document, elements, alert, ...),
 * each behind a recording proxy. Every property read and write on a page object, and every call of a page
 * function, is written to the log in order, with the values shown by showValue. The original runs in a
 * node:vm context made from that object, so its top-level declarations land on it as a browser's land on
 * window; the translation's install() writes the same names onto another double built from the same page.
 *
 * What is compared (test/page-scripts.test.ts), for each step a scenario takes:
 *  - the log of page reads, writes and calls;
 *  - the step's return value, or the name of the error it threw;
 *  - the script globals afterwards: every name the scripts put on the window, sorted, with its value.
 *
 * Reads and writes of the script globals are not logged one by one: V8 reports a declaration as a set, a
 * descriptor lookup and a define, in an order that is the engine's and not ADL's. The snapshot after each step
 * shows their effect instead.
 */
import vm from "node:vm";

/** Shows a value in the log: primitives by type and value, page objects by name, others by kind. */
type Shower = (v: unknown) => string;

/** One page: its objects by window name. A function is a page function (alert); an object a page object. */
export type PageSpec = Record<string, unknown>;

export class PageDouble {
  readonly log: string[] = [];
  /** The window: the page's objects behind recorders, then whatever the scripts put on it. */
  readonly window: Record<string, unknown> = {};
  private readonly pageNames: Set<string>;
  private readonly proxies = new WeakMap<object, object>();
  private readonly names = new WeakMap<object, string>();
  /** The window, and in node:vm the context's global proxy, which a script reaches as `window` or `this`. */
  private readonly windows = new Set<unknown>();

  /** `named`: page objects to name before any is reached (a page's elements, "#id"), so each keeps its name. */
  constructor(page: PageSpec, named: [string, object][] = []) {
    for (const [n, o] of named) this.wrap(n, o);
    // A browser's window always has a document; a page that gives none gets an empty one.
    for (const [k, v] of Object.entries({ document: {}, ...page })) this.window[k] = this.wrap(k, v);
    // window.window is the window, as in a browser; it is left out of the snapshot.
    this.window.window = this.window;
    this.windows.add(this.window);
    this.pageNames = new Set(Object.keys(this.window));
  }

  /** A value as the log shows it. */
  readonly show: Shower = (v) => this.showAt(v, 0);

  /**
   * A value at a depth: primitives by type and value; page objects by name; script objects (an API object a
   * script made with `new`, an object literal) by their own properties, two levels deep.
   */
  private showAt(v: unknown, depth: number): string {
    if (v === null) return "null";
    if (typeof v === "string") return JSON.stringify(v);
    if (typeof v === "number" || typeof v === "boolean" || typeof v === "undefined") return `${typeof v}:${String(v)}`;
    if (typeof v === "object" || typeof v === "function") {
      if (this.windows.has(v)) return "<window>";
      const name = this.names.get(v);
      if (name !== undefined) return `<${name}>`;
      if (typeof v === "function") return "function";
      if (Array.isArray(v)) return `array[${v.map((x) => this.showAt(x, depth + 1)).join(", ")}]`;
      if (depth >= 2) return "object";
      return `{${Object.keys(v)
        .map((k) => `${k}: ${this.showAt((v as Record<string, unknown>)[k], depth + 1)}`)
        .join(", ")}}`;
    }
    return typeof v;
  }

  /** The recorder of a page object or function, made once per object, named by where it was first reached. */
  wrap<T>(name: string, v: T): T {
    if ((typeof v !== "object" && typeof v !== "function") || v === null) return v;
    const known = this.proxies.get(v as object);
    if (known !== undefined) return known as T;
    const log = this.log;
    const show = this.show;
    const proxy = new Proxy(v as object, {
      get: (t, k, r) => {
        const value: unknown = Reflect.get(t, k, r);
        if (typeof k === "symbol") return value;
        const wrapped = this.wrap(`${name}.${k}`, value);
        log.push(`get ${name}.${k} = ${show(wrapped)}`);
        return wrapped;
      },
      set: (t, k, value, r) => {
        if (typeof k !== "symbol") log.push(`set ${name}.${k} = ${show(value)}`);
        return Reflect.set(t, k, value, r);
      },
      apply: (t, self, args) => {
        // A bare call of a window function (`alert(m)`) has no receiver; the translation's `g.alert(m)` has the
        // window. A browser gives a function called without one the window, so the two are shown alike.
        const on = self === undefined || this.windows.has(self) ? "" : ` on ${show(self)}`;
        log.push(`call ${name}(${args.map((a) => show(a)).join(", ")})${on}`);
        const result: unknown = Reflect.apply(t as (...a: unknown[]) => unknown, self, args);
        const wrapped = this.wrap(`${name}()`, result);
        log.push(`return ${name} ${show(wrapped)}`);
        return wrapped;
      },
      // `new Date()` on a page constructor: logged as a call is, and what it makes is a page object.
      construct: (t, args, newTarget) => {
        log.push(`new ${name}(${args.map((a) => show(a)).join(", ")})`);
        const made: object = Reflect.construct(t as new (...a: unknown[]) => object, args, (newTarget === proxy ? t : newTarget) as new (...a: unknown[]) => object);
        const wrapped = this.wrap(`new ${name}`, made);
        log.push(`made ${name} ${show(wrapped)}`);
        return wrapped;
      },
    });
    this.proxies.set(v as object, proxy);
    this.names.set(proxy, name);
    return proxy as T;
  }

  /** Takes another object as the window: node:vm gives a script the context's global proxy for it. */
  alsoWindow(w: unknown): void {
    this.windows.add(w);
  }

  /** The script globals: every name on the window that the page did not bring, sorted, with its value. */
  globals(): string[] {
    return Object.keys(this.window)
      .filter((k) => !this.pageNames.has(k))
      .sort()
      .map((k) => `${k} = ${this.show(this.window[k])}`);
  }

  /** Takes a step: logs its name, then its value or its error's name, then the script globals. */
  step(what: string, act: () => unknown): void {
    this.log.push(`step ${what}`);
    try {
      this.log.push(`value ${this.show(act())}`);
    } catch (e) {
      this.log.push(`threw ${e instanceof Error || (typeof e === "object" && e !== null && "name" in e) ? String((e as { name: unknown }).name) : this.show(e)}`);
    }
    for (const g of this.globals()) this.log.push(`  ${g}`);
  }
}

/** Runs ADL's script text on a double, as a page's <script> runs it: in the window's scope, not strict. */
export function runOriginal(double: PageDouble, source: string, filename: string): void {
  const context = vm.isContext(double.window) ? double.window : vm.createContext(double.window);
  double.alsoWindow(vm.runInContext("this", context));
  try {
    vm.runInContext(source, context, { filename });
  } finally {
    // `var name;` with no value, or a declaration whose script threw before reaching it, makes the name on
    // node:vm's global but not on the object it was made from, where a browser's window has it: the names the
    // script's global has and the window lacks are put on it, undefined.
    for (const k of vm.runInContext("Object.keys(this)", context) as string[]) if (!(k in double.window)) double.window[k] = undefined;
  }
}

/**
 * Runs an inline handler's code as a browser of the suite's era runs it: a function of `event` whose scope is the
 * element, then its form, then the document, then the window, called on the element. node:vm code is sloppy, so
 * `with` gives that chain.
 */
export function runOriginalHandler(double: PageDouble, code: string, element: unknown, form: unknown, event: unknown): unknown {
  const context = vm.isContext(double.window) ? double.window : vm.createContext(double.window);
  double.alsoWindow(vm.runInContext("this", context));
  const make = vm.runInContext(
    `(function (__form) { return function (event) { with (document) { with (__form || {}) { with (this) {\n${code}\n} } } }; })`,
    context,
  ) as (form: unknown) => (this: unknown, event: unknown) => unknown;
  return make(form).call(element, event);
}
