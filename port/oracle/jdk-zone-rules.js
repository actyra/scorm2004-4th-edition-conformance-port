// Records the UTC offsets java.util.TimeZone gives, on this Java 8 runtime, for the zones the port carries
// offsets for (src/java/ZoneOffsets.ts, generated from this record by scripts/gen-zone-offsets.ts), over
// 1970-01-01T00:00Z to 2100-01-01T00:00Z.
//
//   node --experimental-strip-types oracle/run-oracle.ts zoneRules - oracle/jdk-zone-rules.json
//
// The offsets are TimeZone.getOffset(long), which SimpleDateFormat's calendar uses (ZoneInfo over the
// runtime's lib/tzdb.dat). Where they change is found with java.time's ZoneRules.nextTransition, which reads
// the same tzdb.dat, and is then checked against TimeZone itself, so the record never trusts ZoneRules:
//  - at each transition t, getOffset(t - 1) must be the offset before and getOffset(t) the one after (a
//    transition that leaves the offset unchanged, a change of DST savings only, is dropped);
//  - every 3 hours from start to end, getOffset must equal the recorded segment's offset.
// A disagreement throws. The zones: the oracle's pinned America/New_York; Australia/Sydney (southern
// hemisphere: DST across the new year); Asia/Kolkata (a half-hour offset, no DST); Europe/London (an offset
// of zero in winter); UTC.
var System = Java.type("java.lang.System");
var TimeZone = Java.type("java.util.TimeZone");
var ZoneId = Java.type("java.time.ZoneId");
var Instant = Java.type("java.time.Instant");
var Files = Java.type("java.nio.file.Files");
var Paths = Java.type("java.nio.file.Paths");
var JString = Java.type("java.lang.String");

var ZONES = ["America/New_York", "Australia/Sydney", "Asia/Kolkata", "Europe/London", "UTC"];
var START = 0;
var END = 4102444800000; // 2100-01-01T00:00:00Z
var STEP = 3 * 3600 * 1000;

var args = arguments;
var zones = ZONES.map(function (id) {
  var tz = TimeZone.getTimeZone(id);
  if (String(tz.getID()) !== id) throw new Error(id + ": not a zone of this runtime");
  var rules = ZoneId.of(id).getRules();
  var segs = [[START, tz.getOffset(START)]];
  var at = Instant.ofEpochMilli(START);
  for (;;) {
    var tr = rules.nextTransition(at);
    if (tr === null) break;
    var ms = tr.toEpochSecond() * 1000;
    if (ms >= END) break;
    at = tr.getInstant();
    var before = segs[segs.length - 1][1];
    if (tz.getOffset(ms - 1) !== before) throw new Error(id + ": getOffset just before " + ms + " is " + tz.getOffset(ms - 1) + ", not " + before);
    var after = tz.getOffset(ms);
    if (after !== before) segs.push([ms, after]);
  }
  var k = 0;
  for (var t = START; t < END; t += STEP) {
    while (k + 1 < segs.length && segs[k + 1][0] <= t) k++;
    if (tz.getOffset(t) !== segs[k][1]) throw new Error(id + ": getOffset(" + t + ") is " + tz.getOffset(t) + ", the record says " + segs[k][1]);
  }
  return { id: id, segments: segs };
});
var out = { generator: "jdk-zone-rules.js", jvm: String(System.getProperty("java.version")), start: START, end: END, zones: zones };
Files.write(Paths.get(args[2]), new JString(JSON.stringify(out) + "\n").getBytes("UTF-8"));
print("jdk-zone-rules: " + zones.map(function (z) { return z.id + " " + z.segments.length; }).join(", "));
System.exit(0);
