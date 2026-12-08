// Which classes ADL's SAX parse loads (docs/design/cp-xml.md section 6, step 2), run with -verbose:class by
// scripts/sax-loaded.ts:
//   jjs -J-verbose:class [-J-Xverify:none] oracle/sax-loaded.js -- <suite lib/> <corpus>
// For each input folder of the corpus, in name order (as oracle/cp-content.js): the path PackageProcessor
// makes, then "=== <id>", WellformednessSaxParser.performParse on that path, "--- <id>". The JVM's
// [Loaded ...] lines fall on the same stream, so a class loaded between an input's two markers was first
// loaded by that input's parse; one loaded anywhere else was not loaded by a parse.
var lib = new java.io.File(arguments[0]);
var root = new java.io.File(arguments[1]);
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
function load(n) { return java.lang.Class.forName(n, true, loader); }
var WSP = load("org.adl.validator.packagechecker.parsers.WellformednessSaxParser");
var CheckerStateData = load("org.adl.validator.util.CheckerStateData").static;
var PackageProcessor = load("org.adl.validator.packagevalidator.PackageProcessor").static;
java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();
var out = java.lang.System.out;
var dirs = root.listFiles();
java.util.Arrays.sort(dirs);
for (var i = 0; i < dirs.length; i++) {
  if (!dirs[i].isDirectory()) continue;
  var id = String(dirs[i].getName());
  var csd = CheckerStateData.getInstance();
  csd.setObject("fileName", dirs[i].getAbsolutePath() + java.io.File.separator + "imsmanifest.xml");
  new PackageProcessor().processPackage();
  var manifest = String(csd.getObjectValue("rootDirectory")) + String(csd.getObjectValue("xmlFileName"));
  out.println("=== " + id);
  out.flush();
  try {
    WSP.newInstance().performParse(manifest);
  } catch (e) {
    // WF-13's empty file: the parse throws; the classes it loaded on the way are still counted.
  }
  out.println("--- " + id);
  out.flush();
}
out.println("=== end");
out.flush();
