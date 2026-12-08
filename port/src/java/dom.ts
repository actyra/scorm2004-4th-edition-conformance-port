/**
 * org.w3c.dom.Node, as far as the translated classes use it: MetadataData stores one and hands it back, and
 * never calls it. A marker type only; the DOM a parser builds comes with the parser classes.
 */
export interface W3CNode {
  readonly $w3cNode: true;
}
