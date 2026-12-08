// Does a Java 8 SimpleDateFormat keep the default zone it was built under? Builds one under New York and one
// under Kolkata, then formats the epoch with each. On jre1.8.0_491 (2026-12-07) it printed
//   built under New York: 1969-12-31_19.00.000
//   built under Kolkata:  1970-01-01_05.30.000
// so the first kept New York after the default changed (src/java/SimpleDateFormat.ts).
//
//   jjs oracle/probes/kept-zone-probe.js
var TZ = Java.type("java.util.TimeZone");
var SDF = Java.type("java.text.SimpleDateFormat");
var D = Java.type("java.util.Date");
TZ.setDefault(TZ.getTimeZone("America/New_York"));
var a = new SDF("yyyy-MM-dd_kk.mm.ssS");
TZ.setDefault(TZ.getTimeZone("Asia/Kolkata"));
var b = new SDF("yyyy-MM-dd_kk.mm.ssS");
// DateFormat.format(Date) by name: the overload ADL compiled against.
print("built under New York: " + a["format(java.util.Date)"](new D(0)));
print("built under Kolkata:  " + b["format(java.util.Date)"](new D(0)));
print(java.lang.System.getProperty("java.version"));
