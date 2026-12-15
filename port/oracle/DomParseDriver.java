// ADL's DOM parse over the corpus, and the calls ADL's classes make on the Document: the target JVM of
// scripts/dom-touched.ts (docs/design/cp-xml.md section 6, step 3). Compiled with --release 8, run on Java 8:
//   java -cp <build> DomParseDriver <suite lib/> <corpus>
// For each input folder of the corpus, in name order: new ADLDOMParser().parseForWellformedness(path, true, false),
// as ContentPackageTester.getDocument calls it, which also prunes the tree; then the same parse by a DOMParser set up
// as ADLDOMParser's, whose tree is not pruned. On both Documents it calls every member of org.w3c.dom and
// org.apache.xerces that ledger/jdk-surface.json lists for ADL's classes (test/dom-touched.test.ts holds it to that
// list: only test:cp units have any), on every node the member applies to, the changes after the reads: so a member
// ADL calls only where the corpus does not lead is traced too. DOMParser.setProperty, which only ADL's schema
// validation calls (step 7), is called on a parser of its own.
// ADL's classes are reached by reflection, as in SaxParseDriver.java; org.w3c.dom is the JDK's, as it is for ADL.
import java.io.File;
import java.io.FileReader;
import java.lang.reflect.Method;
import java.net.URL;
import java.net.URLClassLoader;
import java.util.Arrays;
import org.w3c.dom.Attr;
import org.w3c.dom.Document;
import org.w3c.dom.NamedNodeMap;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;
import org.xml.sax.ErrorHandler;
import org.xml.sax.InputSource;
import org.xml.sax.helpers.DefaultHandler;

public class DomParseDriver {
  /** TextImpl's isIgnorableWhitespace, the one Xerces method ADL calls on a node. */
  private static Class<?> textImpl;
  private static Method isIgnorableWhitespace;

  private static void read(Node n) throws Exception {
    n.getNodeType();
    if (textImpl.isInstance(n)) isIgnorableWhitespace.invoke(n);
    n.getNodeName();
    n.getNodeValue();
    n.getLocalName();
    n.getNamespaceURI();
    n.getParentNode();
    NamedNodeMap as = n.getAttributes();
    if (as != null) {
      for (int i = 0; i < as.getLength(); i++) {
        Attr a = (Attr) as.item(i);
        a.getNodeType();
        a.getLocalName();
        a.getNamespaceURI();
        a.getValue();
        a.getNodeValue();
        a.getOwnerElement().getNamespaceURI();
      }
      as.getNamedItem("xml:base");
      as.getNamedItem("identifier");
    }
    NodeList kids = n.getChildNodes();
    for (int i = 0; i < kids.getLength(); i++) read(kids.item(i));
  }

  private static void change(Node n) throws Exception {
    NamedNodeMap as = n.getAttributes();
    if (as != null) {
      for (int i = 0; i < as.getLength(); i++) {
        Attr a = (Attr) as.item(i);
        a.setValue(a.getValue() + "/");
        a.getValue();
      }
      if (as.getNamedItem("xml:base") != null) as.removeNamedItem("xml:base");
      if (as.getNamedItem("identifier") != null) as.removeNamedItem("identifier");
    }
    NodeList kids = n.getChildNodes();
    for (int i = 0; i < kids.getLength(); i++) change(kids.item(i));
  }

  /** What pruneTree takes out: attributes by namespace and local name, and children, here every one of both. */
  private static void remove(Node n) throws Exception {
    NamedNodeMap as = n.getAttributes();
    if (as != null && n.getNodeType() == 1) {
      while (as.getLength() > 0) {
        Attr a = (Attr) as.item(0);
        as.removeNamedItemNS(a.getNamespaceURI(), a.getLocalName());
      }
    }
    NodeList kids = n.getChildNodes();
    while (kids.getLength() > 0 && n.getNodeType() == 1) {
      remove(kids.item(0));
      n.removeChild(kids.item(0));
    }
  }

  private static void use(Document doc) throws Exception {
    if (doc == null) return;
    read(doc);
    change(doc);
    read(doc);
    remove(doc.getDocumentElement());
    read(doc);
  }

  public static void main(String[] args) throws Exception {
    File lib = new File(args[0]);
    File root = new File(args[1]);
    // The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
    String[] names = {"saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"};
    URL[] urls = new URL[names.length];
    for (int i = 0; i < names.length; i++) urls[i] = new File(lib, names[i]).toURI().toURL();
    ClassLoader loader = new URLClassLoader(urls);
    Thread.currentThread().setContextClassLoader(loader);
    Class<?> parser = Class.forName("org.adl.parsers.dom.ADLDOMParser", true, loader);
    Method parse = parser.getMethod("parseForWellformedness", String.class, boolean.class, boolean.class);
    Method getDocument = parser.getMethod("getDocument");
    textImpl = Class.forName("org.apache.xerces.dom.TextImpl", true, loader);
    isIgnorableWhitespace = textImpl.getMethod("isIgnorableWhitespace");
    Class<?> raw = Class.forName("org.apache.xerces.parsers.DOMParser", true, loader);
    Method setFeature = raw.getMethod("setFeature", String.class, boolean.class);
    Method setProperty = raw.getMethod("setProperty", String.class, Object.class);
    Method setErrorHandler = raw.getMethod("setErrorHandler", ErrorHandler.class);
    Method rawParse = raw.getMethod("parse", InputSource.class);
    Method rawDocument = raw.getMethod("getDocument");
    setProperty.invoke(raw.newInstance(), "http://apache.org/xml/properties/schema/external-schemaLocation", "urn:a a.xsd");
    java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();
    File[] dirs = root.listFiles();
    Arrays.sort(dirs);
    for (File d : dirs) {
      if (!d.isDirectory()) continue;
      Object p = parser.newInstance();
      try {
        parse.invoke(p, d.getAbsolutePath() + File.separator + "imsmanifest.xml", true, false);
      } catch (java.lang.reflect.InvocationTargetException e) {
        // An exception out of the parse (cp-parse.golden.json dom.thrown): the methods it ran are still recorded.
      }
      use((Document) getDocument.invoke(p));
      Object q = raw.newInstance();
      setFeature.invoke(q, "http://xml.org/sax/features/validation", false);
      setFeature.invoke(q, "http://xml.org/sax/features/namespaces", true);
      setFeature.invoke(q, "http://apache.org/xml/features/continue-after-fatal-error", false);
      // Returns from every report, as ADL's handler does; DefaultHandler's own fatalError throws.
      setErrorHandler.invoke(q, new DefaultHandler() {
        public void fatalError(org.xml.sax.SAXParseException e) {}
      });
      try (FileReader in = new FileReader(new File(d, "imsmanifest.xml"))) {
        rawParse.invoke(q, new InputSource(in));
      } catch (java.lang.reflect.InvocationTargetException e) {
        continue; // as above
      }
      use((Document) rawDocument.invoke(q));
    }
  }
}
