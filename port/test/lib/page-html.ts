/**
 * The script pieces of an ADL page, cut as ledger/generate.ts cuts them, so the oracle (test/lib/page-double.ts)
 * runs exactly the text a ledger member names:
 *  - block N: the N-th <script> element of the page, counting those with src (whose text is the named file);
 *  - handler:<tag>.<attr>@<line>: an inline on* attribute or javascript: href outside the script blocks, with
 *    the attributes of its tag, for the element double the handler runs on.
 */

/** The page's <script> elements in order: a src one gives its src, an inline one its code. */
export function scriptBlocks(text: string): ({ block: number; src: string } | { block: number; code: string })[] {
  const out: ({ block: number; src: string } | { block: number; code: string })[] = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let m: RegExpExecArray | null;
  let block = 0;
  while ((m = re.exec(text)) !== null) {
    block++;
    const src = /\bsrc\s*=\s*"([^"]*)"/i.exec(m[1]);
    out.push(src !== null ? { block, src: src[1] } : { block, code: m[2] });
  }
  return out;
}

/** The code of one inline block. */
export function blockCode(text: string, block: number): string {
  const b = scriptBlocks(text).find((x) => x.block === block);
  if (b === undefined || !("code" in b)) throw new Error(`no inline script block ${block}`);
  return b.code;
}

/** The character references ADL's attributes use, decoded; any other "&name;" is an error, not guessed at. */
function decode(v: string): string {
  return v.replace(/&(#\d+|#x[\da-f]+|\w+);/gi, (all, ref: string) => {
    if (ref[0] === "#") return String.fromCodePoint(ref[1] === "x" || ref[1] === "X" ? parseInt(ref.slice(2), 16) : parseInt(ref.slice(1), 10));
    const named: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " " };
    const c = named[ref.toLowerCase()];
    if (c === undefined) throw new Error(`an attribute holds ${all}, which page-html.ts does not decode`);
    return c;
  });
}

function lineOf(text: string, index: number): number {
  let n = 1;
  for (let i = 0; i < index; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

/** A handler's code (the attribute's value, unquoted, without "javascript:") and its tag's attributes. */
export function handler(text: string, key: string): { code: string; attributes: Record<string, string> } {
  const want = /^handler:([\w:-]+)\.(\w+)@(\d+)$/.exec(key);
  if (want === null) throw new Error(`not a handler key: ${key}`);
  const spans: [number, number][] = [];
  const sre = /<script\b[^>]*>[\s\S]*?<\/script\s*>/gi;
  let s: RegExpExecArray | null;
  while ((s = sre.exec(text)) !== null) spans.push([s.index, s.index + s[0].length]);
  const tagRe = /<([a-zA-Z][\w:-]*)\b[^>]*?>/g;
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(text)) !== null) {
    const at = m.index;
    if (spans.some(([a, b]) => at >= a && at < b) || m[1].toLowerCase() !== want[1]) continue;
    const a = /\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)|\s(href)\s*=\s*("\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi;
    let h: RegExpExecArray | null;
    while ((h = a.exec(m[0])) !== null) {
      if ((h[1] ?? h[3]).toLowerCase() !== want[2] || lineOf(text, m.index + h.index) !== Number(want[3])) continue;
      // An attribute's value as a browser reads it: unquoted, character references decoded. A javascript: href
      // runs what follows the scheme; in an on* attribute "javascript:" is a statement label, kept.
      const raw = decode((h[2] ?? h[4]).replace(/^["']|["']$/g, ""));
      const code = h[3] !== undefined ? raw.replace(/^\s*javascript:/i, "") : raw;
      const attributes: Record<string, string> = {};
      for (const x of m[0].matchAll(/\s([\w:-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/g)) attributes[x[1].toLowerCase()] = decode(x[2].replace(/^["']|["']$/g, ""));
      return { code, attributes };
    }
  }
  throw new Error(`no ${key}`);
}
