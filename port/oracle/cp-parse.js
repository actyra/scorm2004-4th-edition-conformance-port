// jjs oracle of the Content Package test's parses (docs/design/cp-xml.md section 5): for each package folder,
// the three ways ADL's code parses a manifest, each recorded at the ErrorHandler boundary, then the whole
// Validator as ContentPackageTester calls it. One JSON line per package.
//
//   jjs oracle/cp-parse.js -- <suite lib dir> <corpus dir> <profile>
//
// The recorders are subclasses of ADL's own parser classes (Java.extend): each override records the call
// (kind, getMessage(), line, column, system ID, public ID) and then calls ADL's method, so ADL configures the
// parser and handles the call exactly as in the original. None of ADL's three handlers throws (their bytecode
// has no athrow): they record a message and return, and Xerces decides what happens next.
//
//  - "sax": WellformednessSaxParser.performParse(manifest), as WellformednessChecker calls it. Its superclass
//    ValidatorSaxParser parses with the JAXP SAXParserFactory, namespace-aware, not validating; the four SAX
//    checkers that follow it parse the same way.
//  - "schema": new SchemaValidationDOMParser(new SchemaHandler(manifest).createSchemaLocationList(),
//    rootDirectory).performParse(manifest), as SchemaValidationChecker calls it.
//  - "dom": new ADLDOMParser().parseForWellformedness(path, true, false), as ContentPackageTester.getDocument
//    calls it: with its own base directory + "imsmanifest.xml", the path as given, not PackageProcessor's.
//  - "validator": org.adl.validator.Validator(manifest, profile, false).validate(), every checker's result.
//
// For "sax" and "schema", rootDirectory and the manifest path are what ADL's PackageProcessor computes
// (CheckerStateData's "rootDirectory" and "xmlFileName"): it is run for them before the parses.
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
var profile = arguments[2];
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function type(n) { return java.lang.Class.forName(n, true, loader).static; }

var Validator = type("org.adl.validator.Validator");
var CheckerStateData = type("org.adl.validator.util.CheckerStateData");
var PackageProcessor = type("org.adl.validator.packagevalidator.PackageProcessor");
var SchemaHandler = type("org.adl.validator.util.processor.SchemaHandler");
var SchemaValidationDOMParser = Java.extend(type("org.adl.validator.packagechecker.parsers.SchemaValidationDOMParser"));
var WellformednessSaxParser = Java.extend(type("org.adl.validator.packagechecker.parsers.WellformednessSaxParser"));
var ADLDOMParser = Java.extend(type("org.adl.parsers.dom.ADLDOMParser"));

function str(s) { return s === null ? null : String(s); }
// One JSON line in ASCII: print writes in the JVM's default charset (Cp1252), so every character above
// U+007E is written as a JSON escape, and the reader sees the exact text whatever it decodes with.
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
function event(kind, e) { return [kind, str(e.getMessage()), e.getLineNumber(), e.getColumnNumber(), str(e.getSystemId()), str(e.getPublicId())]; }
// A recorder: an instance of the extended class whose handler methods record and then run ADL's.
function recorder(Ext, args, events) {
  var self;
  var overrides = {
    warning: function (e) { events.push(event("warning", e)); Java.super(self).warning(e); },
    error: function (e) { events.push(event("error", e)); Java.super(self).error(e); },
    fatalError: function (e) { events.push(event("fatalError", e)); Java.super(self).fatalError(e); }
  };
  self = args.length === 0 ? new Ext(overrides) : new Ext(args[0], args[1], overrides);
  return self;
}
function messages(list) {
  var out = [];
  for (var x = 0; x < list.size(); x++) out.push([list.get(x).getMessageType(), str(list.get(x).getMessageText())]);
  return out;
}
// The Java exception a step threw, if any (ADL's performParse methods catch their own), and what the step
// wrote to System.err: Xerces's default error handler prints "[Fatal Error] ..." there when ADL set none, and
// ADL prints some stack traces. Stack frames are left out (they name this script's lines); the logging
// ConsoleHandler keeps the stream it was made with, so ADL's logger lines are not captured.
function step(f) {
  var buffer = new java.io.ByteArrayOutputStream();
  var saved = java.lang.System.err;
  // The JVM's default charset both ways: Xerces's default handler wraps System.err in its own PrintWriter,
  // which encodes with it whatever the PrintStream's charset.
  java.lang.System.setErr(new java.io.PrintStream(buffer, true));
  var r;
  try {
    r = { value: f() };
  } catch (e) {
    r = { thrown: str(e.getClass ? e.getClass().getName() + ": " + e.getMessage() : e) };
  } finally {
    java.lang.System.err.flush();
    java.lang.System.setErr(saved);
  }
  r.stderr = String(buffer.toString()).split(/\r?\n/).filter(function (l) { return l !== "" && !/^\s+at /.test(l) && !/^\s*\.\.\. \d+ more$/.test(l); });
  return r;
}

// The root logger's ConsoleHandler is made on first use and keeps the System.err of that moment: make it now,
// so ADL's logger lines never land in a step's captured stream.
java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();

// "all", or one half alone ("validator-only", "parsers-only"): the golden script runs each half alone too and
// requires the same records, so neither half changes what the other reports.
var mode = arguments[3] || "all";
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var i = 0; i < dirs.length; i++) {
  if (!dirs[i].isDirectory()) continue;
  var id = String(dirs[i].getName());
  var given = dirs[i].getAbsolutePath() + java.io.File.separator + "imsmanifest.xml";
  var out = { id: id };
  var r;

  // First the Validator, as ContentPackageTester runs it. It can throw (an empty manifest:
  // IllegalArgumentException from ValidatorSaxParser): recorded, with the results of the checkers that ran.
  if (mode !== "parsers-only") {
    var v = new Validator(given, profile, false);
    r = step(function () { v.validate(); return true; });
    out.validator = { thrown: r.thrown || null, stderr: r.stderr, checkers: [] };
    var results = v.getResultCollection().getPackageResultsCollection();
    for (var j = 0; j < results.size(); j++) {
      var res = results.get(j);
      out.validator.checkers.push({ name: str(res.getPackageCheckerName()), passed: res.isPackageCheckerPassed(), skipped: res.isCheckerSkipped(), stopped: res.isTestStopped(), messages: messages(res.getPackageCheckerMessages()), overall: messages(res.getOverallStatusMessage()) });
    }
  }
  if (mode === "validator-only") {
    emit(out);
    continue;
  }

  // What PackageProcessor makes of the file name, as the Validator gives it.
  var csd = CheckerStateData.getInstance();
  csd.setObject("fileName", given);
  new PackageProcessor().processPackage();
  var rootDirectory = str(csd.getObjectValue("rootDirectory"));
  var xmlFileName = str(csd.getObjectValue("xmlFileName"));
  var manifest = rootDirectory + xmlFileName;
  out.paths = { rootDirectory: rootDirectory, xmlFileName: xmlFileName };

  var saxEvents = [];
  var sax = recorder(WellformednessSaxParser, [], saxEvents);
  r = step(function () { return sax.performParse(manifest); });
  out.sax = { result: r.value === undefined ? null : r.value, thrown: r.thrown || null, stderr: r.stderr, events: saxEvents, messages: messages(sax.getParseMessages()) };

  // SchemaHandler finds the schemaLocation pairs with its own SAX parse; if that throws, so would
  // SchemaValidationChecker, before it makes the parser.
  var schemaEvents = [];
  var loc = step(function () { return str(new SchemaHandler(manifest).createSchemaLocationList()); });
  out.schema = { schemaLocation: loc.thrown ? null : loc.value, locationThrown: loc.thrown || null, locationStderr: loc.stderr, result: null, thrown: null, stderr: [], events: schemaEvents, messages: [] };
  if (!loc.thrown) {
    var schema = recorder(SchemaValidationDOMParser, [loc.value, rootDirectory], schemaEvents);
    r = step(function () { return schema.performParse(manifest); });
    out.schema.result = r.value === undefined ? null : r.value;
    out.schema.thrown = r.thrown || null;
    out.schema.stderr = r.stderr;
    out.schema.messages = messages(schema.getParseMessages());
  }

  var domEvents = [];
  var dom = recorder(ADLDOMParser, [], domEvents);
  r = step(function () { dom.parseForWellformedness(given, true, false); return true; });
  out.dom = { thrown: r.thrown || null, stderr: r.stderr, wellformed: dom.getIsWellformed(), validToSchema: dom.getIsValidToSchema(), document: dom.getDocument() !== null, events: domEvents };
  emit(out);
}
