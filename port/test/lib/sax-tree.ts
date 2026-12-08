/**
 * Builds, from a recorded SAX event stream (oracle/cp-content.golden.json), the tree a DOM builder makes of
 * the same calls, in the oracle's node form (oracle/cp-content.js, walk): adjacent character chunks are one
 * text node, a CDATA section one CDATA node, the prefix mappings before a start tag are its xmlns
 * attributes, an entity's boundaries an entity reference node around what it delivered. Attributes are
 * sorted by name (Xerces's NamedNodeMap keeps them so), and each is "specified" (no DTD defaults any).
 *
 * Used by test/cp-content.test.ts to check the SAX record and the raw DOM record against each other.
 */
type Node = unknown[];
type Attr = [string, string | null, string | null, string | null, string, boolean];

const XMLNS = "http://www.w3.org/2000/xmlns/";

function sortAttrs(a: Attr[]): Attr[] {
  return [...a].sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
}

export function treeFromSax(events: unknown[][]): Node {
  const doc: Node = ["#", [] as Node[]];
  const stack: Node[][] = [doc[1] as Node[]];
  let pending: [string, string][] = [];
  let doctype: Node | null = null;
  let entityDecls = "";
  let inCdata = false;
  const top = () => stack[stack.length - 1];
  const text = (kind: "T" | "C", s: string) => {
    const kids = top();
    const last = kids[kids.length - 1] as Node | undefined;
    if (last && last[0] === kind && !(kind === "C")) last[1] = (last[1] as string) + s;
    else if (last && last[0] === "C" && kind === "C" && inCdata) last[1] = (last[1] as string) + s;
    else kids.push([kind, s]);
  };
  for (const e of events) {
    const kind = e[0] as string;
    const a = e.slice(3);
    switch (kind) {
      case "startDTD":
        doctype = ["D", a[0], a[1], a[2], ""];
        (doc[1] as Node[]).push(doctype);
        break;
      case "internalEntityDecl":
        entityDecls += `<!ENTITY ${a[0]} '${a[1]}'>\n`;
        break;
      case "endDTD":
        if (doctype) doctype[4] = entityDecls;
        break;
      case "startPrefixMapping":
        pending.push([a[0] as string, a[1] as string]);
        break;
      case "startElement": {
        const [uri, local, qName, attrs] = a as [string, string, string, string[][]];
        const as: Attr[] = (attrs as string[][]).map((x) => {
          const colon = x[0].indexOf(":");
          return [x[0], x[1] === "" ? null : x[1], colon < 0 ? null : x[0].slice(0, colon), colon < 0 ? x[0] : x[0].slice(colon + 1), x[4], true];
        });
        for (const [p, u] of pending) as.push(p === "" ? ["xmlns", XMLNS, null, "xmlns", u, true] : [`xmlns:${p}`, XMLNS, "xmlns", p, u, true]);
        pending = [];
        const colon = qName.indexOf(":");
        const el: Node = ["E", qName, uri === "" ? null : uri, colon < 0 ? null : qName.slice(0, colon), local, sortAttrs(as), [] as Node[]];
        top().push(el);
        stack.push(el[6] as Node[]);
        break;
      }
      case "endElement":
        stack.pop();
        break;
      case "characters":
      case "ignorableWhitespace":
        text(inCdata ? "C" : "T", a[0] as string);
        break;
      case "startCDATA":
        inCdata = true;
        top().push(["C", ""]);
        break;
      case "endCDATA":
        inCdata = false;
        break;
      case "comment":
        top().push(["!", a[0]]);
        break;
      case "processingInstruction":
        top().push(["?", a[0], a[1]]);
        break;
      case "startEntity": {
        if (a[0] === "[dtd]") break;
        const ref: Node = ["&", a[0], [] as Node[]];
        top().push(ref);
        stack.push(ref[2] as Node[]);
        break;
      }
      case "endEntity":
        if (a[0] !== "[dtd]") stack.pop();
        break;
      default:
        break;
    }
  }
  return doc;
}

