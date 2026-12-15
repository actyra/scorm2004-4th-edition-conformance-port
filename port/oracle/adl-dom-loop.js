// jjs probe for an endless loop of the original's: ADLDOMParser.pruneTree never ends when a DTD gives an attribute
// outside the SCORM profile a default value (docs/design/cp-xml.md section 6, step 3). Each parse gets a thread of its
// own and 5 seconds. test/adl-dom-parser.test.ts shows that the port keeps the loop.
// Usage: jjs adl-dom-loop.js -- <suite lib dir> <folder for the three manifests>
// Recorded on Java 1.8.0_491, 2026-12-16:
//   no default: ended
//   a default: still running after 5 s
//   a default, the attribute given: still running after 5 s
var lib = new java.io.File(arguments[0]);
var urls = ["xercesImpl.jar", "xml-apis.jar", "debug.jar", "util.jar", "adlvalidator.jar", "testsuiteutil.jar"].map(function (n) { return new java.io.File(lib, n).toURI().toURL(); });
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
java.lang.Thread.currentThread().setContextClassLoader(loader);
java.util.logging.LogManager.getLogManager().reset();
var P = java.lang.Class.forName("org.adl.parsers.dom.ADLDOMParser", true, loader).static;
var folder = arguments[1];
function run(name, text) {
  var f = java.nio.file.Paths.get(folder, name.replace(/[^a-z]/g, "") + ".xml");
  java.nio.file.Files.write(f, text.getBytes());
  var t = new java.lang.Thread(function () { new P().parseForWellformedness(f.toString(), true, false); });
  t.setDaemon(true); t.setContextClassLoader(loader); t.start(); t.join(5000);
  print(name + ": " + (t.isAlive() ? "still running after 5 s" : "ended"));
  if (t.isAlive()) print("  " + Java.from(t.getStackTrace()).filter(function (e) { return String(e).indexOf("adl") >= 0; }).slice(0, 2).join(" < "));
}
var NS = "http://www.imsglobal.org/xsd/imscp_v1p1";
run("no default", "<m xmlns='" + NS + "' xmlns:x='urn:x' x:a='1'/>");
run("a default", "<!DOCTYPE m [<!ATTLIST m x:a CDATA '1'>]><m xmlns='" + NS + "' xmlns:x='urn:x'/>");
run("a default, the attribute given", "<!DOCTYPE m [<!ATTLIST m x:a CDATA '1'>]><m xmlns='" + NS + "' xmlns:x='urn:x' x:a='2'/>");
java.lang.System.exit(0);
