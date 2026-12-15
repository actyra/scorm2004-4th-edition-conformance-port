// The Document Xerces's DOMParser builds under settings ADL does not use, and what ADL's own ADLDOMParser gives besides
// its Document (docs/design/cp-xml.md section 5), run by
// scripts/cp-dom-golden.ts:
//   jjs oracle/cp-dom.js -- <suite lib/> <corpus folder> <settings file> [<input id> <setting id>]
// One JSON line per package folder (sorted by name): { id, adl, parses: { <setting id>: { thrown, events, tree } } }.
// adl: new ADLDOMParser().parseForWellformedness(path, true, false), as ContentPackageTester.getDocument calls it, then
// { schemaLocExists, schemaLocation, extensionsFound, namespaces, messages }, the messages those it logged. The
// parser is set up as oracle/cp-content.js's "raw", then given the setting's features; the walk is the same. The
// settings file holds [{ id, features: { <feature>: true | false } }, ...]. With an input and a setting named, only
// that parse runs.
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function load(n) { return java.lang.Class.forName(n, true, loader); }

var DOMParser = load("org.apache.xerces.parsers.DOMParser").static;
var FileHandler = load("org.adl.validator.util.processor.FileHandler").static;
var ErrorHandler = load("org.xml.sax.ErrorHandler").static;
var ADLDOMParser = load("org.adl.parsers.dom.ADLDOMParser").static;
var Messages = load("org.adl.logging.DetailedLogMessageCollection").static;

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

// A DOM node as an array: [type, ...]. Elements and entity references carry their children.
function walk(n) {
  var t = n.getNodeType();
  var kids = function () { var out = []; for (var c = n.getFirstChild(); c !== null; c = c.getNextSibling()) out.push(walk(c)); return out; };
  switch (t) {
    case 1: {
      var as = [];
      var m = n.getAttributes();
      for (var i = 0; i < m.getLength(); i++) {
        var a = m.item(i);
        as.push([str(a.getNodeName()), str(a.getNamespaceURI()), str(a.getPrefix()), str(a.getLocalName()), str(a.getNodeValue()), a.getSpecified()]);
      }
      return ["E", str(n.getNodeName()), str(n.getNamespaceURI()), str(n.getPrefix()), str(n.getLocalName()), as, kids()];
    }
    case 3: return ["T", str(n.getNodeValue())];
    case 4: return ["C", str(n.getNodeValue())];
    case 5: return ["&", str(n.getNodeName()), kids()];
    case 7: return ["?", str(n.getNodeName()), str(n.getNodeValue())];
    case 8: return ["!", str(n.getNodeValue())];
    case 9: return ["#", kids()];
    case 10: return ["D", str(n.getNodeName()), str(n.getPublicId()), str(n.getSystemId()), str(n.getInternalSubset())];
    default: return ["?" + t, str(n.getNodeName())];
  }
}

// The Java exception a step threw, if any (ADL's methods catch their own).
function step(f) {
  try {
    return { value: f() };
  } catch (e) {
    return { thrown: str(e.getClass ? e.getClass().getName() + ": " + e.getMessage() : e) };
  }
}

java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();
var settings = JSON.parse(String(new java.lang.String(java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(arguments[2])), "UTF-8")));
var onlyInput = arguments.length > 3 ? String(arguments[3]) : null;
var onlySetting = arguments.length > 4 ? String(arguments[4]) : null;
function parse(given, features) {
  var parser = new DOMParser();
  parser.setFeature("http://xml.org/sax/features/validation", false);
  parser.setFeature("http://xml.org/sax/features/namespaces", true);
  parser.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
  Object.keys(features).forEach(function (f) { parser.setFeature(f, features[f]); });
  var events = [];
  var record = function (kind) { return function (e) { events.push([kind, str(e.getMessage()), e.getLineNumber(), e.getColumnNumber()]); }; };
  parser.setErrorHandler(new ErrorHandler({ warning: record("warning"), error: record("error"), fatalError: record("fatalError") }));
  var source = new FileHandler().setupFileSource(given);
  // Named, as in oracle/cp-content.js: the source is null for an empty file.
  var r = step(function () { parser["parse(org.xml.sax.InputSource)"](source); return true; });
  var doc = parser.getDocument();
  return { thrown: r.thrown || null, events: events, tree: doc === null ? null : walk(doc) };
}
function adl(given) {
  var log = Messages.getInstance();
  while (log.getSize() > 0) log.getMessage();
  var parser = new ADLDOMParser();
  // An exception out of it is in cp-parse.golden.json ("dom"); what it had gathered by then is still read.
  step(function () { parser["parseForWellformedness(java.lang.String,boolean,boolean)"](given, true, false); return true; });
  var messages = [];
  while (log.getSize() > 0) { var m = log.getMessage(); messages.push([m.getMessageType(), str(m.getMessageText())]); }
  return { schemaLocExists: parser.getSchemaLocExists(), schemaLocation: str(parser.getSchemaLocation()), extensionsFound: parser.isExtensionsFound(), namespaces: Java.from(parser.getDeclaredNamespaces()).map(str), messages: messages };
}
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var i = 0; i < dirs.length; i++) {
  if (!dirs[i].isDirectory() || (onlyInput !== null && String(dirs[i].getName()) !== onlyInput)) continue;
  var given = dirs[i].getAbsolutePath() + java.io.File.separator + "imsmanifest.xml";
  var out = { id: String(dirs[i].getName()), adl: adl(given), parses: {} };
  settings.forEach(function (s) { if (onlySetting === null || s.id === onlySetting) out.parses[s.id] = parse(given, s.features); });
  emit(out);
}
