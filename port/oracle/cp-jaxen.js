// What JDOM's XPath (Jaxen 1.1.1) selects, and what JDOM's Element gives and removes, as ADL's
// SchematronValidationDOMParser uses them (docs/design/cp-xml.md section 6, step 5), run by scripts/cp-jaxen-golden.ts:
//   jjs oracle/cp-jaxen.js -- <suite lib/> <cases file>
// The cases file: { documents: { <name>: <xml> }, cases: [...] }. JSON lines, one per case:
//   { id, document, from?, expr }        { id, nodes: [<path, or "type value">, ...] } or
//                                        { id, thrown: [[class, message], [class, message] of the cause], at: "newInstance" | "selectNodes" }
//   { id, document, from, attribute: [name, uri?] }   { id, value: string | null }
//   { id, document, from, remove: [name, uri] }       { id, removed: boolean, left: [<path and name>, ...] }
//   { id, document, from, set: string | null }        { id, value: string } or { id, thrown, at: "setValue" }
//   { id, document, from, parent: true }              { id, value: <path> | null }
// Before them { chars: { start: [first, last, ...], name: [...] } }: the chars Jaxen takes for a name, of all 65,536.
// A path is the place in each content list from the document down, "/0/3", with "@name" for an attribute. "from" is such a
// path: the context node, the document when not given. Every case has its document parsed for itself.
var lib = new java.io.File(arguments[0]);
// The CP applet's archive list, in its order, as oracle/cp-jdom.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function load(n) { return java.lang.Class.forName(n, true, loader); }
var SAXBuilder = load("org.jdom.input.SAXBuilder").static;
var XPath = load("org.jdom.xpath.XPath").static;
var Namespace = load("org.jdom.Namespace").static;
var Attribute = load("org.jdom.Attribute");
var Document = load("org.jdom.Document");
var Element = load("org.jdom.Element");
var Content = load("org.jdom.Content");
var JDOMException = load("org.jdom.JDOMException");

var BACKSLASH_U = String.fromCharCode(92) + "u";
function emit(o) {
  print(JSON.stringify(o).replace(/[^ -~]/g, function (c) { return BACKSLASH_U + ("000" + c.charCodeAt(0).toString(16)).slice(-4); }));
}
function pathOf(n) {
  if (Attribute.isInstance(n)) return pathOf(n.getParent()) + "@" + n.getQualifiedName();
  if (Document.isInstance(n)) return "";
  var p = n.getParent();
  return pathOf(p) + "/" + p.getContent().indexOf(n);
}
function at(doc, path) {
  var n = doc;
  if (path !== undefined) path.split("/").slice(1).forEach(function (i) { n = n.getContent().get(Number(i)); });
  return n;
}
function thrown(e, where) {
  if (!(e instanceof java.lang.Throwable)) throw e;
  var out = [];
  // Jaxen's own exception has the saxpath package's as its cause, with the same message; nothing here asks for it.
  for (var t = e; t !== null; t = JDOMException.isInstance(t) ? t.getCause() : null) out.push([String(t.getClass().getName()), t.getMessage() === null ? null : String(t.getMessage())]);
  return { thrown: out, at: where };
}
var Verifier = load("org.jaxen.saxpath.base.Verifier");
function ranges(name) {
  var m = Verifier.getDeclaredMethod(name, java.lang.Character.TYPE);
  m.setAccessible(true);
  var out = [];
  for (var c = 0, was = false; c <= 65536; c++) {
    var is = c < 65536 && m.invoke(null, java.lang.Character.valueOf(java.lang.Character.toChars(c)[0]));
    if (is !== was) out.push(is ? c : c - 1);
    was = is;
  }
  return out;
}
emit({ chars: { start: ranges("isXMLNCNameStartCharacter"), name: ranges("isXMLNCNameCharacter") } });
var given = JSON.parse(new java.lang.String(java.nio.file.Files.readAllBytes(new java.io.File(arguments[1]).toPath()), "UTF-8"));
given.cases.forEach(function (c) {
  var builder = new SAXBuilder();
  builder.setReuseParser(false);
  var doc = builder["build(java.io.InputStream)"](new java.io.ByteArrayInputStream(new java.lang.String(given.documents[c.document]).getBytes("UTF-8")));
  var from = at(doc, c.from);
  var r;
  if (c.expr !== undefined) {
    var x = null;
    try {
      x = XPath.newInstance(c.expr);
      for (var p in given.namespaces) x["addNamespace(java.lang.String,java.lang.String)"](p, given.namespaces[p]);
    } catch (e) { r = thrown(e, "newInstance"); }
    if (x !== null) {
      try {
        var nodes = [];
        for (var i = x.selectNodes(from).iterator(); i.hasNext();) { var n = i.next(); nodes.push(Content.isInstance(n) || Attribute.isInstance(n) || Document.isInstance(n) ? pathOf(n) : typeof n + " " + (n === 0 && 1 / n < 0 ? "-0" : String(n))); }
        r = { nodes: nodes };
      } catch (e) { r = thrown(e, "selectNodes"); }
    }
  } else if (c.attribute !== undefined) {
    var v = c.attribute.length === 1 ? from["getAttributeValue(java.lang.String)"](c.attribute[0]) : from["getAttributeValue(java.lang.String,org.jdom.Namespace)"](c.attribute[0], Namespace["getNamespace(java.lang.String,java.lang.String)"](c.attribute[1] === "http://www.w3.org/XML/1998/namespace" ? "xml" : "q", c.attribute[1]));
    r = { value: v === null ? null : String(v) };
  } else if (c.set !== undefined) {
    var a = from["getAttribute(java.lang.String)"]("identifier");
    try { r = { value: String(a.setValue(c.set).getValue()) }; } catch (e) { r = thrown(e, "setValue"); }
  } else if (c.parent !== undefined) {
    var p1 = from.getParentElement();
    r = { value: p1 === null ? null : pathOf(p1) };
  } else {
    var removed = from["removeChildren(java.lang.String,org.jdom.Namespace)"](c.remove[0], Namespace["getNamespace(java.lang.String)"](c.remove[1]));
    var left = [];
    for (var j = from.getContent().iterator(); j.hasNext();) { var q = j.next(); left.push(pathOf(q) + (Element.isInstance(q) ? " " + q.getQualifiedName() : "")); }
    r = { removed: removed, left: left };
  }
  var out = { id: c.id };
  for (var key in r) out[key] = r[key];
  emit(out);
});
