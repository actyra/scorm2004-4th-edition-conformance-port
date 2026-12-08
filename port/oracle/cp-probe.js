// jjs probe of the original (docs/design/cp-xml.md section 2): ADL's org.adl.validator.Validator, as
// ContentPackageTester calls it, over package folders; prints one JSON line per package with every checker's
// result and messages, and first a line naming the JAXP SAX parser factory the applet's class path gives.
// Run with -J-verbose:class to see which Xerces classes load. Not yet a golden: every package's imscp_v1p1.xsd
// imports http://www.w3.org/2001/xml.xsd, which this run fetches from w3.org, and w3.org throttles repeated
// fetches (docs/design/cp-xml.md section 2), so the schema verdicts depend on the network until the fetch is
// pinned.
//   jjs oracle/cp-probe.js -- <suite lib dir> <packages dir> <profile> <id,id,...|all>
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
var profile = arguments[2];
var only = arguments[3];
// The CP applet's archive list (ContentPackageInstructions.htm), in its order; xalan.jar and MetadataTest.jar
// are named there but not shipped in lib/.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
// The plug-in runs an applet's code with the applet's class loader as the thread's context loader.
java.lang.Thread.currentThread().setContextClassLoader(loader);
function type(n) { return java.lang.Class.forName(n, true, loader).static; }

var f = javax.xml.parsers.SAXParserFactory.newInstance();
var src = f.getClass().getProtectionDomain().getCodeSource();
print(JSON.stringify({ saxParserFactory: String(f.getClass().getName()), from: src === null ? "the JDK" : String(new java.io.File(src.getLocation().toURI()).getName()) }));

var Validator = type("org.adl.validator.Validator");
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var i = 0; i < dirs.length; i++) {
  var id = String(dirs[i].getName());
  if (only !== "all" && only.split(",").indexOf(id) < 0) continue;
  var v = new Validator(dirs[i].getAbsolutePath() + java.io.File.separator + "imsmanifest.xml", profile, false);
  v.validate();
  var results = v.getResultCollection().getPackageResultsCollection();
  var out = { id: id, checkers: [] };
  for (var j = 0; j < results.size(); j++) {
    var r = results.get(j);
    var msgs = [];
    var m = r.getPackageCheckerMessages();
    for (var x = 0; x < m.size(); x++) msgs.push([m.get(x).getMessageType(), String(m.get(x).getMessageText())]);
    out.checkers.push({ name: String(r.getPackageCheckerName()), passed: r.isPackageCheckerPassed(), skipped: r.isCheckerSkipped(), stopped: r.isTestStopped(), messages: msgs });
  }
  print(JSON.stringify(out));
}
