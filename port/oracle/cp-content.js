// The Content Package content oracle (docs/design/cp-xml.md section 5), run by scripts/cp-content-golden.ts:
//   jjs oracle/cp-content.js -- <suite lib/> <corpus folder>
// One JSON line per package folder (sorted by name). oracle/cp-parse.js records the errors of ADL's parses;
// this records what they deliver, which a well-formed manifest makes and the error record does not show:
//
//  - "sax": every call WellformednessSaxParser.performParse(path) delivers to its handler, in order, each
//    with the Locator's line and column at that moment. The recorder is a Java.extend subclass of ADL's
//    class, so the parse is ADL's own (its FileHandler, its JAXP factory, namespace-aware, not validating);
//    each handler method records the call and then runs ADL's (DefaultHandler's, where ADL has none). The
//    same object is set on ADL's parser as its LexicalHandler and DeclHandler (through the protected field
//    mParser, read by reflection), so comments, CDATA sections, entity boundaries, the DTD and its
//    declarations are recorded too.
//  - "dom": the Document of new ADLDOMParser().parseForWellformedness(path, true, false), as
//    ContentPackageTester.getDocument gets it, walked whole: every node, every attribute in the
//    NamedNodeMap's order with its "specified" flag. ADLDOMParser prunes it in place first (pruneTree:
//    whitespace-only text, comments and extension elements go), so this is the tree ADL's code reads.
//  - "raw": the Document Xerces builds before that pruning: a DOMParser set up as ADLDOMParser's
//    configureParser sets its own when not validating (validation off, namespaces on,
//    continue-after-fatal-error off), given the InputSource ADL's FileHandler makes of the same path, with
//    an ErrorHandler that records each call and returns (as ADLDOMParser's does).
//
// Paths as cp-parse.js gives them: "sax" PackageProcessor's (CheckerStateData), "dom" the path as given.
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function load(n) { return java.lang.Class.forName(n, true, loader); }

var CheckerStateData = load("org.adl.validator.util.CheckerStateData").static;
var PackageProcessor = load("org.adl.validator.packagevalidator.PackageProcessor").static;
var ValidatorSaxParserClass = load("org.adl.validator.packagechecker.parsers.ValidatorSaxParser");
var WellformednessSaxParser = Java.extend(load("org.adl.validator.packagechecker.parsers.WellformednessSaxParser").static, load("org.xml.sax.ext.LexicalHandler").static, load("org.xml.sax.ext.DeclHandler").static);
var ADLDOMParser = load("org.adl.parsers.dom.ADLDOMParser").static;
var DOMParser = load("org.apache.xerces.parsers.DOMParser").static;
var FileHandler = load("org.adl.validator.util.processor.FileHandler").static;
var ErrorHandler = load("org.xml.sax.ErrorHandler").static;
var mParserField = ValidatorSaxParserClass.getDeclaredField("mParser");
mParserField.setAccessible(true);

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

// The SAX recorder. Each event is [kind, line, column, ...arguments]; line and column are the Locator's when
// the call is made (-1, -1 before setDocumentLocator).
function saxRecorder(events) {
  var self;
  var locator = null;
  function at(kind, rest) {
    var e = [kind, locator === null ? -1 : locator.getLineNumber(), locator === null ? -1 : locator.getColumnNumber()];
    for (var i = 0; i < rest.length; i++) e.push(rest[i]);
    events.push(e);
  }
  function attrs(a) {
    var out = [];
    for (var i = 0; i < a.getLength(); i++) out.push([str(a.getQName(i)), str(a.getURI(i)), str(a.getLocalName(i)), str(a.getType(i)), str(a.getValue(i))]);
    return out;
  }
  function chars(ch, start, length) { return String(new java.lang.String(ch, start, length)); }
  function err(e) { return [str(e.getMessage()), e.getLineNumber(), e.getColumnNumber()]; }
  var overrides = {
    setDocumentLocator: function (l) { locator = l; at("locator", []); Java.super(self).setDocumentLocator(l); },
    startDocument: function () { at("startDocument", []); Java.super(self).startDocument(); },
    endDocument: function () { at("endDocument", []); Java.super(self).endDocument(); },
    startPrefixMapping: function (p, u) { at("startPrefixMapping", [str(p), str(u)]); Java.super(self).startPrefixMapping(p, u); },
    endPrefixMapping: function (p) { at("endPrefixMapping", [str(p)]); Java.super(self).endPrefixMapping(p); },
    startElement: function (u, l, q, a) { at("startElement", [str(u), str(l), str(q), attrs(a)]); Java.super(self).startElement(u, l, q, a); },
    endElement: function (u, l, q) { at("endElement", [str(u), str(l), str(q)]); Java.super(self).endElement(u, l, q); },
    characters: function (ch, s, n) { at("characters", [chars(ch, s, n)]); Java.super(self).characters(ch, s, n); },
    ignorableWhitespace: function (ch, s, n) { at("ignorableWhitespace", [chars(ch, s, n)]); Java.super(self).ignorableWhitespace(ch, s, n); },
    processingInstruction: function (t, d) { at("processingInstruction", [str(t), str(d)]); Java.super(self).processingInstruction(t, d); },
    skippedEntity: function (n) { at("skippedEntity", [str(n)]); Java.super(self).skippedEntity(n); },
    notationDecl: function (n, p, s) { at("notationDecl", [str(n), str(p), str(s)]); Java.super(self).notationDecl(n, p, s); },
    unparsedEntityDecl: function (n, p, s, nn) { at("unparsedEntityDecl", [str(n), str(p), str(s), str(nn)]); Java.super(self).unparsedEntityDecl(n, p, s, nn); },
    resolveEntity: function (p, s) { at("resolveEntity", [str(p), str(s)]); return Java.super(self).resolveEntity(p, s); },
    warning: function (e) { at("warning", err(e)); Java.super(self).warning(e); },
    error: function (e) { at("error", err(e)); Java.super(self).error(e); },
    fatalError: function (e) { at("fatalError", err(e)); Java.super(self).fatalError(e); },
    // LexicalHandler and DeclHandler: interfaces, nothing of ADL's to run.
    startDTD: function (n, p, s) { at("startDTD", [str(n), str(p), str(s)]); },
    endDTD: function () { at("endDTD", []); },
    startEntity: function (n) { at("startEntity", [str(n)]); },
    endEntity: function (n) { at("endEntity", [str(n)]); },
    startCDATA: function () { at("startCDATA", []); },
    endCDATA: function () { at("endCDATA", []); },
    comment: function (ch, s, n) { at("comment", [chars(ch, s, n)]); },
    elementDecl: function (n, m) { at("elementDecl", [str(n), str(m)]); },
    attributeDecl: function (e, a, t, m, v) { at("attributeDecl", [str(e), str(a), str(t), str(m), str(v)]); },
    internalEntityDecl: function (n, v) { at("internalEntityDecl", [str(n), str(v)]); },
    externalEntityDecl: function (n, p, s) { at("externalEntityDecl", [str(n), str(p), str(s)]); }
  };
  self = new WellformednessSaxParser(overrides);
  var saxParser = mParserField.get(self);
  saxParser.setProperty("http://xml.org/sax/properties/lexical-handler", self);
  saxParser.setProperty("http://xml.org/sax/properties/declaration-handler", self);
  return self;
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
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var i = 0; i < dirs.length; i++) {
  if (!dirs[i].isDirectory()) continue;
  var given = dirs[i].getAbsolutePath() + java.io.File.separator + "imsmanifest.xml";
  var out = { id: String(dirs[i].getName()) };

  // PackageProcessor's path, as cp-parse.js gets it, for the SAX parse.
  var csd = CheckerStateData.getInstance();
  csd.setObject("fileName", given);
  new PackageProcessor().processPackage();
  var manifest = str(csd.getObjectValue("rootDirectory")) + str(csd.getObjectValue("xmlFileName"));

  var events = [];
  var sax = saxRecorder(events);
  var r = step(function () { return sax.performParse(manifest); });
  out.sax = { result: r.thrown ? null : r.value, thrown: r.thrown || null, events: events };

  var dom = new ADLDOMParser();
  r = step(function () { dom.parseForWellformedness(given, true, false); return true; });
  var doc = dom.getDocument();
  out.dom = { thrown: r.thrown || null, tree: doc === null ? null : walk(doc) };

  var raw = new DOMParser();
  raw.setFeature("http://xml.org/sax/features/validation", false);
  raw.setFeature("http://xml.org/sax/features/namespaces", true);
  raw.setFeature("http://apache.org/xml/features/continue-after-fatal-error", false);
  var rawEvents = [];
  var record = function (kind) { return function (e) { rawEvents.push([kind, str(e.getMessage()), e.getLineNumber(), e.getColumnNumber()]); }; };
  raw.setErrorHandler(new ErrorHandler({ warning: record("warning"), error: record("error"), fatalError: record("fatalError") }));
  var source = new FileHandler().setupFileSource(given);
  // parse(InputSource), as ADLDOMParser calls it, named: for an empty file the source is null, and Nashorn
  // cannot choose among DOMParser's three parse methods for a null argument.
  r = step(function () { raw["parse(org.xml.sax.InputSource)"](source); return true; });
  var rawDoc = raw.getDocument();
  out.raw = { thrown: r.thrown || null, events: rawEvents, tree: rawDoc === null ? null : walk(rawDoc) };
  emit(out);
}
