// jjs probe for scripts/joda-loaded.ts: runs the original DateTimeValidator.validate and compare over a
// corpus of ISO 8601 strings, so the JVM's -verbose:class output shows which org.joda classes the original
// loads, and prints the default zone Joda chose.
// Usage: jjs joda-probe.js -- <suite lib dir>
var lib = new java.io.File(arguments[0]);
var urls = [];
var names = ["cmidatamodel.jar", "joda-time-1.1.jar", "debug.jar", "util.jar", "testsuiteutil.jar"];
for (var k = 0; k < names.length; k++) urls.push(new java.io.File(lib, names[k]).toURI().toURL());
var loader = new java.net.URLClassLoader(Java.to(urls, "java.net.URL[]"));
function type(n) { return java.lang.Class.forName(n, true, loader).static; }

var DTV = type("org.adl.datamodels.datatypes.DateTimeValidator");
var v = new DTV(true);
// Every form ISODateTimeFormat.dateTimeParser accepts (calendar, week and ordinal dates; reduced
// precision; fractions; offsets), invalid strings, and local times that fall in a DST gap or overlap in
// America/New_York (2005-04-03T02:30, 2005-10-30T01:30).
var s = [
  "2005", "2005-07", "2005-07-04", "2005-07-04T12", "2005-07-04T12:30", "2005-07-04T12:30:45",
  "2005-07-04T12:30:45.1", "2005-07-04T12:30:45.12", "2005-07-04T12:30:45.123", "2005-07-04T12:30:45Z",
  "2005-07-04T12:30:45+05:30", "2005-07-04T12:30:45-05", "2005-07-04T12:30:45.12-08:00", "2005-07-04T12:30:45+0530",
  "2005-W27-1", "2005-W27", "2005-185", "2005-185T10:00", "20050704", "20050704T123045", "2005-07-04T24:00",
  "2005-04-03T02:30:00", "2005-10-30T01:30:00", "2005-02-29", "2004-02-29", "2005-13-01", "x", "", "2005-07-04T",
  "1969-12-31T23:59:59", "2038-01-19T03:14:07Z", "2005-07-04T12:30:45,5", "-2005", "+2005", "2005-07-04 12:30"
];
var n = 0;
for (var i = 0; i < s.length; i++) {
  v.validate(s[i]);
  for (var j = 0; j < s.length; j++) { v.compare(s[i], s[j], null); n++; }
}
// The default zone is read by reflection and printed through Objects.toString (DateTimeZone.toString is its
// ID): linking DateTimeZone as a Nashorn static class would load its nested classes (DateTimeZone$Stub),
// which Joda itself never loads here.
var zone = java.lang.Class.forName("org.joda.time.DateTimeZone", true, loader).getMethod("getDefault").invoke(null);
print("PROBE compares=" + n + " user.timezone=" + java.lang.System.getProperty("user.timezone") + " joda.default=" + java.util.Objects.toString(zone));
