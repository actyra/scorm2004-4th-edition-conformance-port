// Does it matter whether something reads Java's default zone before Joda's DateTimeZone first loads?
// (src/java/TimeZone.ts.) For every Java id in the runtime's lib/tzmappings (what Java 8 makes of a Windows
// host's zone), plus custom ids for Windows zones it does not map, runs Joda 1.1's own DateTimeZone
// initializer twice, each in a fresh class loader, with TimeZone.setDefault(TimeZone.getTimeZone(id)):
//   set:   user.timezone = id   (the default zone was read first, which wrote the property)
//   empty: user.timezone = ""   (Joda loaded first; Java 8 leaves the property empty until that read)
// and prints the ids whose two defaults differ.
//
//   jjs oracle/probes/order-probe.js -- <suite lib>/joda-time-1.1.jar "<java 8>/lib/tzmappings"
//
// On jre1.8.0_491 (2026-12-06):
//   DIFF EET: set -> EET (CachedDateTimeZone), empty -> Europe/Bucharest (CachedDateTimeZone)
//   DIFF GMT: set -> Etc/GMT (FixedDateTimeZone), empty -> UTC (FixedDateTimeZone)
//   ids 135, differing 2           (132 distinct ids from tzmappings, and the 3 custom ids)
// tzmappings maps "E. Europe" and "E. Europe Standard Time" to EET, and "Greenwich", "Greenwich Standard
// Time" and "GMT Standard Time" with map id 88,89 to GMT ("GMT Standard Time" with map id 0,1 is
// Europe/London, which does not differ). The joda-zones scenarios
// default-EET / host-EET and default-GMT / host-GMT record both routes for those two ids.
var System = Java.type("java.lang.System");
var TZ = Java.type("java.util.TimeZone");
var URLClassLoader = Java.type("java.net.URLClassLoader");
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JClass = Java.type("java.lang.Class");
var jarUrl = Paths.get(arguments[0]).toUri().toURL();
var lines = Files.readAllLines(Paths.get(arguments[1]));
var ids = {};
for (var i = 0; i < lines.size(); i++) {
  var l = String(lines.get(i)).trim();
  if (l === "" || l.charAt(0) === "#") continue;
  // "Windows key:map ids:locale:Java id:"
  var parts = l.split(":");
  if (parts.length < 4 || parts[3] === "") throw new Error("unexpected line: " + l);
  ids[parts[3]] = true;
}
["GMT-03:30", "GMT+05:45", "GMT+13:00"].forEach(function (c) { ids[c] = true; });
var urls = Java.to([jarUrl], "java.net.URL[]");
function defaultFor(property, id) {
  System.setProperty("user.timezone", property);
  TZ.setDefault(TZ.getTimeZone(id));
  var loader = new URLClassLoader(urls, null);
  var c = JClass.forName("org.joda.time.DateTimeZone", true, loader);
  var z = c.getMethod("getDefault").invoke(null);
  return String(z.getID()) + " (" + z.getClass().getSimpleName() + ")";
}
var n = 0, diff = 0, out = [];
for (var id in ids) {
  n++;
  var a = defaultFor(id, id);
  var b = defaultFor("", id);
  if (a !== b) { diff++; out.push(id + ": set -> " + a + ", empty -> " + b); }
}
out.sort().forEach(function (s) { print("DIFF " + s); });
print("ids " + n + ", differing " + diff);
