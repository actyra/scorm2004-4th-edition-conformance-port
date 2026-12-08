// The log view's oracle (scripts/log-view-golden.ts): each log XML transformed by the stylesheet its
// xml-stylesheet instruction names, with the JDK's own XSLT processor (XSLTC), named explicitly so that no
// TransformerFactory found through services (saxon8.jar's, XSLT 2.0) is used. No ADL jar is on the class path.
// Writes one JSON object: the JVM, the factory, and for each case its output or the error.
//   jjs oracle/log-view-oracle.js -- <xsl dir> <cases.json> <out.json>
var Files = java.nio.file.Files;
var Paths = java.nio.file.Paths;
var StandardCharsets = java.nio.charset.StandardCharsets;
function readText(p) { return new java.lang.String(Files.readAllBytes(Paths.get(p)), StandardCharsets.UTF_8); }

var xslDir = arguments[0];
var cases = JSON.parse(String(readText(arguments[1])));
var factoryName = "com.sun.org.apache.xalan.internal.xsltc.trax.TransformerFactoryImpl";
var factory = javax.xml.transform.TransformerFactory.newInstance(factoryName, null);
var templates = {};
function templatesFor(href) {
  var name = href.replace(/^util\//, "");
  if (!(name in templates)) {
    templates[name] = factory.newTemplates(new javax.xml.transform.stream.StreamSource(new java.io.File(xslDir, name)));
  }
  return templates[name];
}

var out = [];
for (var i = 0; i < cases.length; i++) {
  var c = cases[i];
  var m = /<\?xml-stylesheet[^?]*href="([^"]*)"/.exec(c.xml);
  try {
    if (m === null) throw new Error("no xml-stylesheet instruction");
    var t = templatesFor(m[1]).newTransformer();
    var w = new java.io.StringWriter();
    // The bytes as the suite's log writers put them on the disk: OutputStreamWriter "UTF-16" (FE FF, big-endian).
    var bytes = new java.lang.String(c.xml).getBytes("UTF-16");
    t.transform(new javax.xml.transform.stream.StreamSource(new java.io.ByteArrayInputStream(bytes)), new javax.xml.transform.stream.StreamResult(w));
    out.push({ from: c.from, html: String(w.toString()) });
  } catch (e) {
    out.push({ from: c.from, error: String(e) });
  }
}
var result = { jvm: String(java.lang.System.getProperty("java.version")), factory: String(factory.getClass().getName()), results: out };
Files.write(Paths.get(arguments[2]), new java.lang.String(JSON.stringify(result)).getBytes(StandardCharsets.UTF_8));
