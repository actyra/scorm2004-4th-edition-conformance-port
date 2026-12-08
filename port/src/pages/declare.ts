/**
 * A page script's `var name;` as a browser runs it (docs/design/page-host.md D2): before any statement of the
 * script, each name it declares is made on the window, undefined, unless the window has it already, when it keeps
 * its value. A translated block calls this first for every name its script declares, so the names exist even when
 * a statement after them throws.
 */
export function declare(g: object, ...names: string[]): void {
  for (const name of names) if (!(name in g)) (g as Record<string, unknown>)[name] = undefined;
}
