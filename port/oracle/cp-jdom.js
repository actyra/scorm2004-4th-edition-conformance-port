// What JDOM's SAXBuilder builds, or throws, for a manifest (docs/design/cp-xml.md section 6, step 4), run by
// scripts/cp-jdom-golden.ts:
//   jjs oracle/cp-jdom.js -- <suite lib/> <corpus folder> <cases file> <working folder> [<input id>]
// The builder is set up and called as ADL's ManifestRootElementChecker and SchematronValidationDOMParser do: new
// SAXBuilder(), setReuseParser(false), build(InputStream); one builder for every document here. JSON lines:
//   { kind: "chars", tables: { <name>: [first, last, first, last, ...] } }  the chars, of all 65,536, a predicate accepts
//   { kind: "case" | "input", id, tree | thrown }                          each case, then each corpus folder's manifest
// The working folder is user.dir for the parses: the stream has no system ID, so relative ones are resolved there.
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function load(n) { return java.lang.Class.forName(n, true, loader); }

var SAXBuilder = load("org.jdom.input.SAXBuilder").static;
var Verifier = load("org.jdom.Verifier").static;
var XMLChar = load("org.apache.xerces.util.XMLChar").static;
var JDOMException = load("org.jdom.JDOMException");
var SAXException = load("org.xml.sax.SAXException");

function str(s) { return s === null || s === undefined ? null : String(s); }
// One JSON line in ASCII, as cp-parse.js: every character above U+007E as a JSON escape.
var BACKSLASH_U = String.fromCharCode(92) + "u";
function emit(o) {
  var s = JSON.stringify(o);
  var parts = [];
  for (var k = 0; k < s.length; k++) {
    var c = s.charCodeAt(k);
    parts.push(c < 127 ? s.charAt(k) : BACKSLASH_U + ("000" + c.toString(16)).slice(-4));
  }
  print(parts.join(""));
}

// A JDOM node as an array: [type, ...]. A Document and an Element carry their content.
function walk(n) {
  var type = String(n.getClass().getName());
  var kids = function () { var out = []; var it = n.getContent().iterator(); while (it.hasNext()) out.push(walk(it.next())); return out; };
  var ns = function (x) { return [str(x.getPrefix()), str(x.getURI())]; };
  switch (type) {
    case "org.jdom.Document": return ["#", str(n.getBaseURI()), kids()];
    case "org.jdom.Element": {
      var more = [];
      for (var i = n.getAdditionalNamespaces().iterator(); i.hasNext();) more.push(ns(i.next()));
      var as = [];
      for (var j = n.getAttributes().iterator(); j.hasNext();) {
        var a = j.next();
        as.push([str(a.getName()), ns(a.getNamespace()), str(a.getValue()), a.getAttributeType()]);
      }
      return ["E", str(n.getName()), ns(n.getNamespace()), more, as, kids()];
    }
    case "org.jdom.Text": return ["T", str(n.getText())];
    case "org.jdom.CDATA": return ["C", str(n.getText())];
    case "org.jdom.Comment": return ["!", str(n.getText())];
    case "org.jdom.ProcessingInstruction": return ["?", str(n.getTarget()), str(n.getData())];
    case "org.jdom.DocType": return ["D", str(n.getElementName()), str(n.getPublicID()), str(n.getSystemID()), str(n.getInternalSubset())];
    case "org.jdom.EntityRef": return ["&", str(n.getName()), str(n.getPublicID()), str(n.getSystemID())];
    default: throw new Error("a node of class " + type);
  }
}
// An exception as [class, getMessage()], then the one it was made for, and so on.
function chain(e) {
  var out = [];
  for (var t = e; t !== null && t !== undefined; ) {
    out.push([str(t.getClass().getName()), str(t.getMessage())]);
    t = JDOMException.isInstance(t) ? t.getCause() : SAXException.isInstance(t) ? t.getException() : null;
  }
  return out;
}
var builder = new SAXBuilder();
builder.setReuseParser(false);
// On a thread of its own, so that a parse that never ends is named and stops the recording.
function build(id, stream) {
  var out = null;
  var other = null;
  var t = new java.lang.Thread(function () {
    try {
      out = { tree: walk(builder["build(java.io.InputStream)"](stream)) };
    } catch (e) {
      if (e instanceof java.lang.Throwable) out = { thrown: chain(e) };
      else other = e;
    }
  });
  t.setContextClassLoader(loader);
  t.setDaemon(true);
  t.start();
  t.join(20000);
  if (other !== null) throw other;
  if (out === null) {
    java.lang.System.err.println("no end after 20 s: " + id);
    java.lang.Runtime.getRuntime().halt(1);
  }
  return out;
}

// The predicates are static methods of (char) or (int); Nashorn converts a one-char string and a number.
function table(test) {
  var out = [];
  var open = false;
  for (var c = 0; c < 65536; c++) {
    var yes = test(c);
    if (yes !== open) out.push(yes ? c : c - 1);
    open = yes;
  }
  if (open) out.push(65535);
  return out;
}
var ch = function (name) { return function (c) { return Verifier[name](String.fromCharCode(c)); }; };
var cases = JSON.parse(String(new java.lang.String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(arguments[2])), "UTF-8")));
var only = arguments.length > 4 ? String(arguments[4]) : null;
if (only === null) {
  emit({
    kind: "chars",
    tables: {
      "Verifier.isXMLNameStartCharacter": table(ch("isXMLNameStartCharacter")),
      "Verifier.isXMLNameCharacter": table(ch("isXMLNameCharacter")),
      "Verifier.isXMLDigit": table(ch("isXMLDigit")),
      "Verifier.isXMLPublicIDCharacter": table(ch("isXMLPublicIDCharacter")),
      "Verifier.isXMLCharacter": table(function (c) { return Verifier.isXMLCharacter(c); }),
      "XMLChar.isNameStart": table(function (c) { return XMLChar.isNameStart(c); }),
      "XMLChar.isName": table(function (c) { return XMLChar.isName(c); }),
      "XMLChar.isPubid": table(function (c) { return XMLChar.isPubid(c); }),
      "XMLChar.isValid": table(function (c) { return XMLChar.isValid(c); }),
      "Verifier.checkNamespaceURI refuses": table(function (c) { return Verifier.checkNamespaceURI(String.fromCharCode(c)) !== null; })
    }
  });
}
java.lang.System.setProperty("user.dir", arguments[3]);
for (var n = 0; n < cases.length; n++) {
  if (only !== null && cases[n].id !== only) continue;
  var r = build(cases[n].id, new java.io.ByteArrayInputStream(java.util.Base64.getDecoder().decode(cases[n].bytes)));
  emit(r.tree ? { kind: "case", id: cases[n].id, tree: r.tree } : { kind: "case", id: cases[n].id, thrown: r.thrown });
}
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var d = 0; d < dirs.length; d++) {
  var id = String(dirs[d].getName());
  if (!dirs[d].isDirectory() || dirs[d].equals(new java.io.File(arguments[3])) || (only !== null && id !== only)) continue;
  var q = build(id, new java.io.FileInputStream(new java.io.File(dirs[d], "imsmanifest.xml")));
  emit(q.tree ? { kind: "input", id: id, tree: q.tree } : { kind: "input", id: id, thrown: q.thrown });
}
