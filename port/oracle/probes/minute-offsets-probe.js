// Since when does every zone's offset hold whole minutes? Calendar.get(SECOND) depends on the default zone
// only through an offset that is not whole minutes (src/java/calendar.ts JavaCalendar.get).
// For every java.util.TimeZone id, reads TimeZone.getOffset (the offset GregorianCalendar uses) at each of
// the zone's java.time transitions and at one instant before them all, and reports the latest instant at
// which any such offset still held, and any zone whose raw offset today is not whole minutes.
//
//   jjs -J-Duser.timezone=UTC oracle/probes/minute-offsets-probe.js
//
// On jre1.8.0_491 (2026-12-07): "zones: 632, non-minute offset segments: 158" and the latest end
// 63593070000 (Africa/Monrovia, -2670000 ms, -0:44:30, from 1919-03-01 to 1972-01-07T00:44:30Z); no raw
// offset that is not whole minutes. Custom zones ("GMT+hh:mm") are whole minutes by their form.
var TimeZone = Java.type("java.util.TimeZone");
var ZoneId = Java.type("java.time.ZoneId");
var ids = TimeZone.getAvailableIDs();
var latest = null;
var latestId = null;
var count = 0;
for (var i = 0; i < ids.length; i++) {
  var id = String(ids[i]);
  var tz = TimeZone.getTimeZone(id);
  var rules;
  try {
    rules = ZoneId.of(id, ZoneId.SHORT_IDS).getRules();
  } catch (e) {
    print("no java.time rules: " + id);
    continue;
  }
  var ts = rules.getTransitions();
  var points = [];
  for (var j = 0; j < ts.size(); j++) points.push(ts.get(j).toEpochSecond() * 1000);
  points.push(-1e15);
  for (var k = 0; k < points.length; k++) {
    var t = points[k];
    var off = tz.getOffset(t);
    if (off % 60000 !== 0) {
      count++;
      // The offset holds from t until the zone's next transition.
      var end = k + 1 < points.length - 1 ? points[k + 1] : t;
      if (latest === null || end > latest) latestId = id + " " + off + " ms from " + new java.util.Date(t) + " to " + new java.util.Date(end);
      if (latest === null || end > latest) latest = end;
    }
  }
  if (tz.getRawOffset() % 60000 !== 0) print("current raw offset not whole minutes: " + id + " " + tz.getRawOffset());
}
print("zones: " + ids.length + ", non-minute offset segments: " + count);
print("latest end of a non-minute offset: " + latest + " (" + latestId + ")");
