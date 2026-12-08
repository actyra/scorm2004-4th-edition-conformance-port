/*
 * Oracle: the Java 8 plug-in's own LiveConnect method call (docs/design/page-host.md, D6). Records what
 * sun.plugin2.liveconnect.JavaClass.invoke does with a call a page makes on an applet: which method it picks
 * (by name, then by name in lower case; by argument count, then by conversion cost), how it converts each
 * argument to the method's parameter type, and the error it throws when no method fits.
 *
 *   npm run oracle -- liveconnect oracle/scenarios/liveconnect.json oracle/golden/liveconnect.json
 *
 * The converter is the plug-in's: LiveConnectSupport$PerAppletInfo$DefaultConversionDelegate (plugin.jar of
 * the recording JRE, which run-oracle.ts puts on the class path with deploy.jar), the one conversion delegate
 * an applet has unless it registers its own (no ADL class does). Its outer PerAppletInfo is not needed by the
 * conversions: it is given as null. The Bridge here passes each conversionCost and convert to it, as
 * PerAppletInfo did with one delegate registered.
 *
 * The arguments are Java values, as the browser side hands them over (ArgumentHelper's tags): {"t": "String"},
 * "Boolean", "Integer", "Double" (v as text, Double.parseDouble: "NaN", "-0", "Infinity" have no JSON number),
 * "null", and "JSObject" (portoracle.PageObject, whose toString() is the page's String(value), given as
 * "text"). Which Java value a browser makes of a JavaScript value is not recorded here (D6's open list).
 *
 * The class called is portoracle.LiveConnectProbe; each method answers what it was given. A record is
 * {"type": <the result's Java class, or "void", or null>, "value": <its text>} or {"threw": <class>, "message"}.
 */
load(__DIR__ + "jjs/wellformed.js");

var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JString = Java.type("java.lang.String");
var System = Java.type("java.lang.System");
var Locale = Java.type("java.util.Locale");
var JClass = Java.type("java.lang.Class");
var JDouble = Java.type("java.lang.Double");
var JInteger = Java.type("java.lang.Integer");
var JBoolean = Java.type("java.lang.Boolean");
var Void = Java.type("java.lang.Void");
var Bridge = Java.type("com.sun.java.browser.plugin2.liveconnect.v1.Bridge");
var Result = Java.type("com.sun.java.browser.plugin2.liveconnect.v1.Result");
var JavaClass = Java.type("sun.plugin2.liveconnect.JavaClass");
var Probe = Java.type("portoracle.LiveConnectProbe");
var PageObject = Java.type("portoracle.PageObject");
var args = arguments;

// NumberFormat.getNumberInstance() reads the default locale (a number's text, D6).
if (String(Locale.getDefault().toString()) !== "en_US") throw new Error("default Locale is " + Locale.getDefault() + ", not en_US");

var dcdClass = JClass.forName("sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo$DefaultConversionDelegate");
var ctor = dcdClass.getDeclaredConstructor(JClass.forName("sun.plugin2.main.client.LiveConnectSupport$PerAppletInfo"));
ctor.setAccessible(true);
var delegate = ctor.newInstance(null);
var ObjectArray = Java.type("java.lang.Object[]");

var BridgeImpl = Java.extend(Bridge, {
  register: function () {
    throw new Error("register: not used");
  },
  unregister: function () {
    throw new Error("unregister: not used");
  },
  conversionCost: function (value, type) {
    return delegate.conversionCost(value, type);
  },
  convert: function (value, type) {
    // PerAppletInfo.convert: the first delegate that converts it; none left is inconvertible.
    var out = new ObjectArray(1);
    if (delegate.convert(value, type, out)) return out[0];
    throw new java.lang.IllegalArgumentException("Object " + value + " can not be converted to " + type);
  },
});

function javaArg(a) {
  switch (a.t) {
    case "null":
      return null;
    case "String":
      return new JString(a.v);
    case "Boolean":
      return a.v ? JBoolean.TRUE : JBoolean.FALSE;
    case "Integer":
      return JInteger.valueOf(a.v);
    case "Double":
      return JDouble.valueOf(JDouble.parseDouble(a.v));
    case "JSObject":
      return new PageObject(a.text);
  }
  throw new Error("javaArg: " + JSON.stringify(a));
}

var scenarios = JSON.parse(new JString(Files.readAllBytes(Paths.get(args[1])), "UTF-8"));
var out = [];
scenarios.scenarios.forEach(function (sc) {
  var records = [];
  var jc = new JavaClass(Probe.class, new BridgeImpl());
  var probe = new Probe();
  sc.calls.forEach(function (c) {
    var jargs = new ObjectArray(c.args.length);
    for (var i = 0; i < c.args.length; i++) jargs[i] = javaArg(c.args[i]);
    var res = new (Java.type("com.sun.java.browser.plugin2.liveconnect.v1.Result[]"))(1);
    try {
      jc.invoke(c.method, probe, jargs, false, false, res);
      var v = res[0].value();
      if (v === null) records.push({ type: null, value: null });
      else if (v === Void.TYPE) records.push({ type: "void", value: null });
      else records.push({ type: String(v.getClass().getName()), value: String(v.toString()) });
    } catch (e) {
      var t = e instanceof java.lang.Throwable ? e : null;
      if (t === null) throw e;
      records.push({ threw: String(t.getClass().getName()), message: t.getMessage() === null ? null : String(t.getMessage()) });
    }
  });
  out.push({ name: sc.name, records: records });
});

Files.write(Paths.get(args[2]), new JString(wellFormedJson(JSON.stringify({ generator: "liveconnect-oracle.js", jvm: String(System.getProperty("java.version")), scenarios: out })) + "\n").getBytes("UTF-8"));
print("liveconnect: " + out.length + " scenarios");
System.exit(0);
