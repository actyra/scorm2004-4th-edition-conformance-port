/**
 * A DOM tree as the Content Package oracles walk it (oracle/cp-content.js, oracle/cp-dom.js), for the tests that compare
 * a translated parser's Document with the original's.
 */
import type { W3CAttr, W3CDocumentType, W3CNode } from "../../src/java/dom.ts";
import { AttrNSImpl } from "../../src/org/apache/xerces/dom/AttrNSImpl.ts";
import { ElementNSImpl } from "../../src/org/apache/xerces/dom/ElementNSImpl.ts";
import type { DomNode } from "../../scripts/cp-content-golden.ts";

/**
 * getPrefix(), which nothing in the suite calls, so it is not translated: what AttrNSImpl and ElementNSImpl give, the
 * name's part before its first colon; NodeImpl gives null. The node's name has been read before, as it reads it.
 */
function prefix(n: W3CNode): string | null {
  if (!(n instanceof AttrNSImpl) && !(n instanceof ElementNSImpl)) return null;
  const name = n.getNodeName()!;
  const colon = name.indexOf(":");
  return colon < 0 ? null : name.slice(0, colon);
}
/** getInternalSubset(), not translated either: DocumentTypeImpl's field, filled in by the getters read before it. */
const internalSubset = (n: W3CDocumentType): string | null => (n as unknown as { internalSubset: string | null }).internalSubset;

/** A node as oracle/cp-content.js walks it. */
export function walk(n: W3CNode): DomNode {
  const kids = (): DomNode[] => {
    const out: DomNode[] = [];
    for (let c = n.getFirstChild(); c !== null; c = c.getNextSibling()) out.push(walk(c));
    return out;
  };
  switch (n.getNodeType()) {
    case 1: {
      const m = n.getAttributes()!;
      const as: unknown[] = [];
      for (let i = 0; i < m.getLength(); i++) {
        const a = m.item(i) as W3CAttr;
        as.push([a.getNodeName(), a.getNamespaceURI(), prefix(a), a.getLocalName(), a.getNodeValue(), a.getSpecified()]);
      }
      return ["E", n.getNodeName(), n.getNamespaceURI(), prefix(n), n.getLocalName(), as, kids()];
    }
    case 3: return ["T", n.getNodeValue()];
    case 4: return ["C", n.getNodeValue()];
    case 5: return ["&", n.getNodeName(), kids()];
    case 7: return ["?", n.getNodeName(), n.getNodeValue()];
    case 8: return ["!", n.getNodeValue()];
    case 9: return ["#", kids()];
    case 10: {
      const d = n as W3CDocumentType;
      return ["D", d.getNodeName(), d.getPublicId(), d.getSystemId(), internalSubset(d)];
    }
    default: return ["?" + n.getNodeType(), n.getNodeName()];
  }
}

/** Where two trees first part, for the message. */
export function parting(got: unknown, want: unknown, path = ""): string | null {
  if (Array.isArray(got) && Array.isArray(want)) {
    for (let i = 0; i < Math.max(got.length, want.length); i++) {
      const d = parting(got[i], want[i], `${path}/${i}`);
      if (d !== null) return d;
    }
    return null;
  }
  return got === want ? null : `${path}: got ${JSON.stringify(got)?.slice(0, 160)}, want ${JSON.stringify(want)?.slice(0, 160)}`;
}
