// Which classes one WellformednessSaxParser.performParse loads (docs/design/cp-xml.md section 6, step 2), run
// with -verbose:class by scripts/sax-loaded.ts:
//   jjs -J-verbose:class oracle/sax-loaded.js -- <suite lib/> <manifest> [<manifest> ...]
// Prints "=== <n>" before the n-th parse and "=== end" after the last; the JVM's [Loaded ...] lines fall
// between them on the same stream, so each class is counted for the parse that first loaded it. The ADL
// parser class and logging are loaded before the first marker.
var lib = new java.io.File(arguments[0]);
// The CP applet's archive list (ContentPackageInstructions.htm), in its order, as oracle/cp-probe.js.
var names = ["saxon8.jar", "jdom.jar", "xercesImpl.jar", "xml-apis.jar", "xmlParserAPIs.jar", "ant.jar", "java40.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar", "ContentPackageTest.jar", "SCOTest.jar", "cmidatamodel.jar", "joda-time-1.1.jar", "jaxen-1.1.1.jar"];
var urls = [];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
var WSP = java.lang.Class.forName("org.adl.validator.packagechecker.parsers.WellformednessSaxParser", true, loader);
java.util.logging.LogManager.getLogManager().getLogger("").getHandlers();
var out = java.lang.System.out;
for (var i = 1; i < arguments.length; i++) {
  out.println("=== " + i);
  out.flush();
  WSP.newInstance().performParse(arguments[i]);
}
out.println("=== end");
out.flush();
