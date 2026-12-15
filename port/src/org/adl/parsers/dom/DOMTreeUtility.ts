// @port java:org.adl.parsers.dom.DOMTreeUtility
// Translated from port/decompiled/cfr/adlvalidator/org/adl/parsers/dom/DOMTreeUtility.java (Vineflower agrees apart from
// local names and layout). What ADL's Content Package test asks of a manifest's tree: a child by its local name, a
// text, an attribute, and whether a node belongs to the SCORM application profile.
//
// Kept as the original has them:
// - Names are compared without regard to case (getNode, getNodes, getAttribute), though XML's are not.
// - getAttribute cleans up the value in the tree itself, but only when asked for "default" or for "identifiier",
//   misspelled, so never for an identifier. getAttributeValue spells it right, and cleans up what it returns.
// - getNodes tests for a null node after it has used it: null is a NullPointerException, where getNode gives null.
// - getNodeValue trims each text and CDATA section before it joins them, so "a <!-- --> b" is "ab".
// - isSCORMAppProfileNode takes a node with no namespace by its parent's, and one whose parent has none either is a
//   NullPointerException. So is isAppropriateElement's attribute with no namespace on an element with none.
import { registerClass } from "../../../../java/classes.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import type { W3CAttr, W3CNode } from "../../../../java/dom.ts";
import { Logger, sourceOf } from "../../../../java/logging.ts";
import { JavaVector, deref, javaTrim } from "../../../../java/runtime.ts";
import { decodeHandler } from "../../util/decode/decodeHandler.ts";

const at = sourceOf("org.adl.parsers.dom.DOMTreeUtility");
const LOGGER = "org.adl.util.debug.validator";

export class DOMTreeUtility {
  static readonly $javaName: string = "org.adl.parsers.dom.DOMTreeUtility";

  // @port java:org.adl.parsers.dom.DOMTreeUtility#IMSCP_NAMESPACE:Ljava/lang/String;
  static readonly IMSCP_NAMESPACE: string = "http://www.imsglobal.org/xsd/imscp_v1p1";
  // @port java:org.adl.parsers.dom.DOMTreeUtility#ADLCP_NAMESPACE:Ljava/lang/String;
  static readonly ADLCP_NAMESPACE: string = "http://www.adlnet.org/xsd/adlcp_v1p3";
  // @port java:org.adl.parsers.dom.DOMTreeUtility#ADLSEQ_NAMESPACE:Ljava/lang/String;
  static readonly ADLSEQ_NAMESPACE: string = "http://www.adlnet.org/xsd/adlseq_v1p3";
  // @port java:org.adl.parsers.dom.DOMTreeUtility#ADLNAV_NAMESPACE:Ljava/lang/String;
  static readonly ADLNAV_NAMESPACE: string = "http://www.adlnet.org/xsd/adlnav_v1p3";
  // @port java:org.adl.parsers.dom.DOMTreeUtility#IMSSS_NAMESPACE:Ljava/lang/String;
  static readonly IMSSS_NAMESPACE: string = "http://www.imsglobal.org/xsd/imsss";
  // @port java:org.adl.parsers.dom.DOMTreeUtility#IEEE_LOM_NAMESPACE:Ljava/lang/String;
  static readonly IEEE_LOM_NAMESPACE: string = "http://ltsc.ieee.org/xsd/LOM";

  // @port java:org.adl.parsers.dom.DOMTreeUtility#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): DOMTreeUtility {
    const o = new DOMTreeUtility();
    o.init$();
    return o;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#getNode(Lorg/w3c/dom/Node;Ljava/lang/String;)Lorg/w3c/dom/Node;
  static getNode(node: W3CNode | null, string: string | null): W3CNode | null {
    let node2: W3CNode | null = null;
    if (node !== null) {
      Logger.getLogger(LOGGER).entering("DOMTreeUtility", "getNode()");
      Logger.getLogger(LOGGER).info("Parent Node: " + node.getLocalName(), at("getNode"));
      Logger.getLogger(LOGGER).info("Node being searched for: " + string, at("getNode"));
      const nodeList = node.getChildNodes();
      if (nodeList !== null) {
        for (let i = 0; i < nodeList.getLength(); ++i) {
          const node3 = nodeList.item(i)!;
          const string2 = node3.getLocalName();
          Logger.getLogger(LOGGER).info("Child #" + i + ": " + string2, at("getNode"));
          if (string2 !== null && javaEqualsIgnoreCase(string2, string)) {
            node2 = node3;
            break;
          }
        }
      }
    }
    return node2;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#getNodes(Lorg/w3c/dom/Node;Ljava/lang/String;)Ljava/util/Vector;
  static getNodes(node: W3CNode | null, string: string | null): JavaVector<W3CNode> {
    Logger.getLogger(LOGGER).entering("DOMTreeUtility", "getNodes()");
    Logger.getLogger(LOGGER).info("Parent Node: " + deref(node).getLocalName(), at("getNodes"));
    Logger.getLogger(LOGGER).info("Node being searched for: " + string, at("getNodes"));
    const vector = new JavaVector<W3CNode>();
    const nodeList = node!.getChildNodes();
    if (nodeList !== null) {
      const n = nodeList.getLength();
      for (let i = 0; i < n; ++i) {
        const node2 = nodeList.item(i)!;
        const string2 = node2.getLocalName();
        if (string2 !== null && javaEqualsIgnoreCase(string2, string)) {
          vector.add(node2);
        }
      }
    }
    return vector;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#getNodeValue(Lorg/w3c/dom/Node;)Ljava/lang/String;
  static getNodeValue(node: W3CNode | null): string {
    let string = "";
    if (node !== null) {
      const nodeList = node.getChildNodes()!;
      const n = nodeList.getLength();
      for (let i = 0; i < n; ++i) {
        if (nodeList.item(i)!.getNodeType() === 3 || nodeList.item(i)!.getNodeType() === 4) {
          string = string + javaTrim(nodeList.item(i)!.getNodeValue()!);
        }
      }
    }
    return string;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#getAttribute(Lorg/w3c/dom/Node;Ljava/lang/String;)Lorg/w3c/dom/Attr;
  static getAttribute(node: W3CNode | null, string: string | null): W3CAttr | null {
    let attr: W3CAttr | null = null;
    if (node !== null) {
      Logger.getLogger(LOGGER).entering("DOMTreeUtility", "getAttribute()");
      Logger.getLogger(LOGGER).info("Parent Node: " + node.getLocalName(), at("getAttribute"));
      Logger.getLogger(LOGGER).info("Node being searched for: " + string, at("getAttribute"));
      const namedNodeMap = deref(node.getAttributes());
      const n = namedNodeMap.getLength();
      for (let i = 0; i < n; ++i) {
        const attr2 = namedNodeMap.item(i) as W3CAttr;
        const string2 = attr2.getLocalName();
        if (javaEqualsIgnoreCase(string2, string)) {
          attr = attr2;
          if (string === "identifiier" || string === "default") {
            attr.setValue(decodeHandler.processWhitespace(attr.getValue()));
          }
          break;
        }
      }
    }
    return attr;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#removeAttribute(Lorg/w3c/dom/Node;Ljava/lang/String;)V
  static removeAttribute(node: W3CNode | null, string: string | null): void {
    const namedNodeMap = deref(node).getAttributes();
    deref(namedNodeMap).removeNamedItem(string);
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#getAttributeValue(Lorg/w3c/dom/Node;Ljava/lang/String;)Ljava/lang/String;
  static getAttributeValue(node: W3CNode | null, string: string | null): string | null {
    if (node !== null) {
      Logger.getLogger(LOGGER).entering("DOMTreeUtility", "getAttributeValue()");
      Logger.getLogger(LOGGER).info("Parent Node: " + node.getLocalName(), at("getAttributeValue"));
      Logger.getLogger(LOGGER).info("Node being searched for: " + string, at("getAttributeValue"));
    }
    let string2: string | null = "";
    const attr = DOMTreeUtility.getAttribute(node, string);
    if (attr !== null) {
      string2 = attr.getValue();
      if (string === "identifier" || string === "default") {
        string2 = decodeHandler.processWhitespace(string2);
      }
    }
    return string2;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#isAppropriateElement(Lorg/w3c/dom/Node;Ljava/lang/String;Ljava/lang/String;)Z
  static isAppropriateElement(node: W3CNode | null, string: string | null, string2: string | null): boolean {
    Logger.getLogger(LOGGER).entering("DOMTreeUtility", "isAppropriateElement()");
    Logger.getLogger(LOGGER).finest("Input Parent Node: " + deref(node).getLocalName(), at("isAppropriateElement"));
    Logger.getLogger(LOGGER).finest("Input Node being searched for: " + string, at("isAppropriateElement"));
    Logger.getLogger(LOGGER).finest("Input Namespace of node being searched for: " + string2, at("isAppropriateElement"));
    let bl = false;
    if (node!.getNodeType() === 2) {
      if (node!.getNamespaceURI() === null) {
        const string3 = deref((node as W3CAttr).getOwnerElement()).getNamespaceURI();
        if (deref(node!.getLocalName()) === string && deref(string3) === string2) {
          bl = true;
        }
      } else if (deref(node!.getLocalName()) === string && node!.getNamespaceURI() === string2) {
        bl = true;
      }
    } else if (deref(node!.getLocalName()) === string && deref(node!.getNamespaceURI()) === string2) {
      bl = true;
    }
    return bl;
  }

  // @port java:org.adl.parsers.dom.DOMTreeUtility#isSCORMAppProfileNode(Lorg/w3c/dom/Node;Lorg/w3c/dom/Node;)Z
  static isSCORMAppProfileNode(node: W3CNode | null, node2: W3CNode | null): boolean {
    Logger.getLogger(LOGGER).entering("DOMTreeUtility", "isSCORMAppProfileNode");
    Logger.getLogger(LOGGER).finest("Input Current Node: " + deref(node).getLocalName(), at("isSCORMAppProfileNode"));
    Logger.getLogger(LOGGER).finest("Input Parent Node: " + deref(node2).getLocalName(), at("isSCORMAppProfileNode"));
    let bl = false;
    const string = node!.getNamespaceURI();
    if (string === null) {
      const string2 = deref(node2!.getNamespaceURI());
      if (string2 === DOMTreeUtility.ADLCP_NAMESPACE || string2 === DOMTreeUtility.IMSCP_NAMESPACE || string2 === DOMTreeUtility.ADLNAV_NAMESPACE || string2 === DOMTreeUtility.IEEE_LOM_NAMESPACE || string2 === DOMTreeUtility.ADLSEQ_NAMESPACE || string2 === "http://www.w3.org/XML/1998/namespace" || string2 === "http://www.w3.org/2001/XMLSchema-instance" || string2 === "http://www.w3.org/2000/xmlns/" || string2 === DOMTreeUtility.IMSSS_NAMESPACE) {
        bl = true;
      }
    } else if (string === DOMTreeUtility.ADLCP_NAMESPACE || string === DOMTreeUtility.IMSCP_NAMESPACE || string === DOMTreeUtility.IEEE_LOM_NAMESPACE || string === DOMTreeUtility.ADLNAV_NAMESPACE || string === DOMTreeUtility.ADLSEQ_NAMESPACE || string === "http://www.w3.org/XML/1998/namespace" || string === "http://www.w3.org/2001/XMLSchema-instance" || string === "http://www.w3.org/2000/xmlns/" || string === DOMTreeUtility.IMSSS_NAMESPACE) {
      bl = true;
    }
    return bl;
  }
}

registerClass(DOMTreeUtility);
