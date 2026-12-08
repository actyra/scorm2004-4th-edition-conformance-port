/**
 * The elements of an ADL page as its scripts find them, made from the page's own HTML for D2's oracle
 * (test/lib/page-double.ts): every tag outside the script blocks that has an id, a name or an inline handler
 * becomes a plain object with the properties a browser gives it from its attributes. A control inside a form is
 * also a property of that form, by name and by id, as a browser's form exposes its controls; the document finds
 * elements by id, and has each form under its name.
 *
 * Values are those a page starts with: an input's value attribute (or "", "on" for a checkbox or radio without
 * one), a select's selected option (or its first), a textarea's text; `checked` and `disabled` from the
 * attributes' presence. Each element has an empty `style`. Nothing else of the DOM is modelled: a script that
 * reaches for more reads undefined on both sides, and the scenario that needs it adds it.
 */

export type Element = Record<string, unknown>;

export interface PageModel {
  /** Every element, in document order, with the log name it is given ("#id", or "<tag>@line"). */
  elements: { element: Element; name: string; line: number; tag: string; form: Element | null }[];
  /** The document's part of the model: getElementById and the forms by name. */
  document: Record<string, unknown>;
  /** The element a handler (a ledger key "handler:<tag>.<attr>@<line>") is on, and its form. */
  elementOf(key: string): { element: Element; form: Element | null };
}

function lineOf(text: string, index: number): number {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

function attributesOf(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const x of tag.matchAll(/\s([\w:-]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s>]+))?/g)) out[x[1].toLowerCase()] = (x[2] ?? "").replace(/^["']|["']$/g, "");
  return out;
}

export function pageModel(text: string): PageModel {
  const spans: [number, number][] = [];
  for (const s of text.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)) spans.push([s.index, s.index + s[0].length]);
  const inScript = (i: number): boolean => spans.some(([a, b]) => i >= a && i < b);
  const elements: PageModel["elements"] = [];
  const byId = new Map<string, Element>();
  const forms: Element[] = [];
  const handlers = new Map<string, { element: Element; form: Element | null }>();
  let form: Element | null = null;
  const tagRe = /<(\/?)([a-zA-Z][\w:-]*)\b([^>]*?)>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(text)) !== null) {
    if (inScript(m.index)) continue;
    const tag = m[2].toLowerCase();
    if (m[1] === "/") {
      if (tag === "form") form = null;
      continue;
    }
    const attrs = attributesOf(" " + m[3]);
    const handlerAttrs = Object.keys(attrs).filter((a) => /^on[a-z]+$/.test(a) || (a === "href" && /^\s*javascript:/i.test(attrs[a])));
    if (attrs.id === undefined && attrs.name === undefined && handlerAttrs.length === 0 && tag !== "form") continue;
    const line = lineOf(text, m.index);
    const el: Element = { tagName: tag.toUpperCase(), style: {} };
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "class") el.className = v;
      else if (k === "checked" || k === "disabled" || k === "selected" || k === "readonly") el[k] = true;
      else if (!/^on[a-z]+$/.test(k)) el[k] = v;
    }
    if (tag === "input") {
      const type = (attrs.type ?? "text").toLowerCase();
      el.type = type;
      el.value = attrs.value ?? (type === "checkbox" || type === "radio" ? "on" : "");
      el.checked ??= false;
      el.disabled ??= false;
    } else if (tag === "select") {
      const close = text.indexOf("</select", m.index);
      const options = [...text.slice(m.index, close).matchAll(/<option\b([^>]*)>([^<]*)/gi)].map((o) => ({ attrs: attributesOf(" " + o[1]), text: o[2].trim() }));
      const chosen = options.find((o) => o.attrs.selected !== undefined) ?? options[0];
      el.value = chosen === undefined ? "" : (chosen.attrs.value ?? chosen.text);
      el.selectedIndex = chosen === undefined ? -1 : options.indexOf(chosen);
      el.disabled ??= false;
    } else if (tag === "textarea") {
      const close = text.indexOf("</textarea", m.index);
      el.value = text.slice(m.index + m[0].length, close);
      el.disabled ??= false;
    }
    if (tag === "form") {
      form = el;
      forms.push(el);
    } else if (form !== null && (tag === "input" || tag === "select" || tag === "textarea" || tag === "button")) {
      el.form = form;
      for (const key of [attrs.name, attrs.id]) if (key !== undefined && !(key in form)) form[key] = el;
    }
    if (attrs.id !== undefined && !byId.has(attrs.id)) byId.set(attrs.id, el);
    const name = attrs.id !== undefined ? `#${attrs.id}` : attrs.name !== undefined ? `${tag}[name=${attrs.name}]` : `<${tag}@${line}>`;
    elements.push({ element: el, name, line, tag, form: tag === "form" ? null : form });
    // Handlers on this tag, keyed as the ledger keys them (each attribute's own line).
    const a = /\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)|\s(href)\s*=\s*("\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi;
    let h: RegExpExecArray | null;
    while ((h = a.exec(m[0])) !== null) handlers.set(`handler:${tag}.${(h[1] ?? h[3]).toLowerCase()}@${lineOf(text, m.index + h.index)}`, { element: el, form: tag === "form" ? null : form });
  }
  const document: Record<string, unknown> = { getElementById: (id: string) => byId.get(id) ?? null };
  for (const f of forms) if (typeof f.name === "string") document[f.name] = f;
  return {
    elements,
    document,
    elementOf(key) {
      const found = handlers.get(key);
      if (found === undefined) throw new Error(`no element has ${key}`);
      return found;
    },
  };
}
