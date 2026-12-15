/**
 * A whole Xerces DOM tree as JSON text: the replay's side of call-oracle.js's tree step (domTree there), read in the
 * same order, since a deferred node takes its name, value and children from the tables when it is first asked.
 *
 * A node is [type, name, value, namespace URI, local name, flags, fields, attributes, children]. The flags are
 * NodeImpl's, so they hold whether it is read-only, specified, an ID, ignorable whitespace, normalized, and still to
 * be synchronized. The fields are those no getter in the slice gives, by the node's type; a map among them is its
 * nodes, and a document's identifiers are their names, sorted, with their element's name.
 */
import type { JavaHashtable } from "../../src/java/Hashtable.ts";
import type { W3CNamedNodeMap, W3CNode } from "../../src/java/dom.ts";

/** Each type's fields: Java's name, and the translation's where a class of the line has the same name. */
const FIELDS: Readonly<Record<number, readonly (readonly [string, string])[]>> = {
  5: [["baseURI", "baseURI$$EntityReferenceImpl"]],
  6: [["publicId", "publicId$$EntityImpl"], ["systemId", "systemId$$EntityImpl"], ["encoding", "encoding$$EntityImpl"], ["actualEncoding", "actualEncoding$$EntityImpl"], ["version", "version$$EntityImpl"], ["notationName", "notationName"], ["baseURI", "baseURI$$EntityImpl"]],
  7: [["baseURI", "baseURI$$ProcessingInstructionImpl"]],
  9: [["encoding", "encoding$$CoreDocumentImpl"], ["actualEncoding", "actualEncoding$$CoreDocumentImpl"], ["version", "version$$CoreDocumentImpl"], ["standalone", "standalone"], ["fDocumentURI", "fDocumentURI"], ["errorChecking", "errorChecking"], ["identifiers", "identifiers"]],
  10: [["publicID", "publicID"], ["systemID", "systemID"], ["internalSubset", "internalSubset"], ["entities", "entities"], ["notations", "notations"], ["elements", "elements"]],
  12: [["publicId", "publicId$$NotationImpl"], ["systemId", "systemId$$NotationImpl"], ["baseURI", "baseURI$$NotationImpl"]],
};
const MAPS: readonly string[] = ["entities", "notations", "elements"];

function nodesOf(m: W3CNamedNodeMap | null): unknown[] | null {
  if (m === null) return null;
  const out: unknown[] = [];
  for (let i = 0; i < m.getLength(); i++) out.push(dump(m.item(i)!));
  return out;
}

function dump(n: W3CNode): unknown[] {
  const type = n.getNodeType();
  const head: unknown[] = [type, n.getNodeName(), n.getNodeValue(), n.getNamespaceURI(), n.getLocalName()];
  const o = n as unknown as Record<string, unknown>;
  const attributes = nodesOf(n.getAttributes());
  const kids: unknown[] = [];
  for (let c = n.getFirstChild(); c !== null; c = c.getNextSibling()) kids.push(dump(c));
  // After the children: a deferred document type sorts its own into its maps when they are first asked for.
  const fields = (FIELDS[type] ?? []).map(([java, ts]) => {
    if (!(ts in o)) throw new Error(`replay: tree step: no field ${ts} on ${(n.constructor as { name: string }).name}`);
    const v = o[ts];
    if (MAPS.includes(java)) return nodesOf(v as W3CNamedNodeMap | null);
    if (java !== "identifiers" || v === null) return v;
    const ids: [string, string | null][] = [];
    for (const e = (v as JavaHashtable<unknown, unknown>).keys(); e.hasMoreElements(); ) {
      const k = e.nextElement() as string;
      ids.push([k, ((v as JavaHashtable<unknown, unknown>).get(k) as W3CNode).getNodeName()]);
    }
    return ids.sort((a, b) => (a[0] < b[0] ? -1 : 1));
  });
  return [...head, o.flags, fields, attributes, kids];
}

export function domTree(n: W3CNode | null): string {
  return JSON.stringify(n === null ? null : dump(n));
}
