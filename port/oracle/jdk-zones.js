/*
 * Oracle: records the Java 8 runtime's time-zone ids and their default display names, the JDK data Joda's
 * DateTimeZone.forTimeZone reads (docs/design/joda-slice.md section 15).
 *
 *   node --experimental-strip-types oracle/run-oracle.ts zones - oracle/jdk-zones.json
 *
 * For every id of TimeZone.getAvailableIDs(), in the runtime's order: TimeZone.getTimeZone(id).getDisplayName(),
 * which is getDisplayName(false, TimeZone.LONG, Locale.getDefault()); run-oracle.ts pins the default Locale to
 * en_US. No ADL or Joda class is involved. scripts/jdk-zone-names.ts derives the port's table from this record.
 */
load(__DIR__ + "jjs/wellformed.js");

var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JString = Java.type("java.lang.String");
var System = Java.type("java.lang.System");
var TimeZone = Java.type("java.util.TimeZone");
var Locale = Java.type("java.util.Locale");
var args = arguments;

if (String(Locale.getDefault().toString()) !== "en_US") throw new Error("default Locale is " + Locale.getDefault() + ", not en_US");

var zones = [];
Java.from(TimeZone.getAvailableIDs()).forEach(function (id) {
  var tz = TimeZone.getTimeZone(id);
  if (String(tz.getID()) !== String(id)) throw new Error("getTimeZone(" + id + ").getID() is " + tz.getID());
  zones.push([String(id), String(tz.getDisplayName())]);
});
Files.write(Paths.get(args[2]), new JString(wellFormedJson(JSON.stringify({ generator: "jdk-zones.js", jvm: String(System.getProperty("java.version")), zones: zones })) + "\n").getBytes("UTF-8"));
print("jdk-zones: " + zones.length + " zones");
System.exit(0);
