// Puts the plants for the JDK shims SCORTETester needs into two files, replacing any plant of the same name:
// - oracle/plants/jdk-shim.json (run against test/jdk-shim.test.ts): System.currentTimeMillis and
//   Calendar.getInstance().get(SECOND) (src/java/system.ts, src/java/calendar.ts; jdk-oracle case
//   "calendarSecond"). The plant written for the old refusal of currentTimeMillis is removed: its anchor is gone.
// - oracle/plants/threads-sleep.json (run against test/threads-sleep.test.ts): Thread.sleep's host contract
//   (src/java/threads.ts).
//   node scripts/plants-scorte-shims.mjs
//   npm run -s plant -- test/jdk-shim.test.ts oracle/plants/jdk-shim.json
//   npm run -s plant -- test/threads-sleep.test.ts oracle/plants/threads-sleep.json
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const R = String.raw;
const sys = (name, from, to) => ({ name, file: "src/java/system.ts", from, to });
const cal = (name, from, to) => ({ name, file: "src/java/calendar.ts", from, to });
const thr = (name, from, to) => ({ name, file: "src/java/threads.ts", from, to });

const jdk = [
  sys("shim currentTimeMillis: the wall clock, not the host's", R`    return hostCurrentTimeMillis();`, R`    return BigInt(Date.now());`),
  sys("shim currentTimeMillis: read once and kept", R`  currentTimeMillis(): bigint {
    return hostCurrentTimeMillis();`, R`  currentTimeMillis(): bigint {
    return ((this as unknown as { kept?: bigint }).kept ??= hostCurrentTimeMillis());`),
  cal("shim Calendar: the clock read before the zone", R`    const zone = JavaTimeZone.getDefault();
    return new JavaCalendar(zone, hostCurrentTimeMillis());`, R`    const time = hostCurrentTimeMillis();
    return new JavaCalendar(JavaTimeZone.getDefault(), time);`),
  cal("shim Calendar: the zone not read", R`    const zone = JavaTimeZone.getDefault();`, R`    const zone = null as unknown as JavaTimeZone;`),
  cal("shim Calendar: the zone's offsets never checked", R`    if (this.time < WHOLE_MINUTE_OFFSETS_FROM) this.zone.getOffset(this.time);`, ""),
  cal("shim Calendar: the zone's offsets checked at every instant", R`    if (this.time < WHOLE_MINUTE_OFFSETS_FROM) this.zone.getOffset(this.time);`, R`    this.zone.getOffset(this.time);`),
  cal("shim Calendar: the cutoff a minute late", R`const WHOLE_MINUTE_OFFSETS_FROM = 63593070000n;`, R`const WHOLE_MINUTE_OFFSETS_FROM = 63593130000n;`),
  cal("shim Calendar: the cutoff one millisecond late", R`    if (this.time < WHOLE_MINUTE_OFFSETS_FROM)`, R`    if (this.time <= WHOLE_MINUTE_OFFSETS_FROM)`),
  cal("shim Calendar: the second of the millisecond count", R`    const seconds = this.time >= 0n ? this.time / 1000n : -((-this.time + 999n) / 1000n); // floor`, R`    const seconds = this.time;`),
  cal("shim Calendar: truncated, not floored, before the epoch", R`    const seconds = this.time >= 0n ? this.time / 1000n : -((-this.time + 999n) / 1000n); // floor`, R`    const seconds = this.time / 1000n;`),
  cal("shim Calendar: floored one second low on whole seconds", R`-((-this.time + 999n) / 1000n)`, R`-((-this.time + 1000n) / 1000n)`),
  cal("shim Calendar: a negative remainder kept", R`    return Number(((seconds % 60n) + 60n) % 60n);`, R`    return Number(seconds % 60n);`),
  cal("shim Calendar: another field answered as SECOND", R`    if (field !== JavaCalendar.SECOND) throw new Error(`, R`    if (field !== JavaCalendar.SECOND && field !== 12) throw new Error(`),
];

const sleep = [
  thr("shim sleep: the rest run at once, not at the wake", R`    hostSleep(millis, () => {
      if (woken) throw new Error(`, R`    this.schedule(resume);
    hostSleep(millis, () => {
      if (woken) throw new Error(`),
  thr("shim sleep: the wake runs the rest itself, not through the schedule", R`      woken = true;
      this.schedule(resume);`, R`      woken = true;
      this.runAs(resume);`),
  thr("shim sleep: the rest run as the main thread", R`      woken = true;
      this.schedule(resume);`, R`      woken = true;
      hostSchedule!(resume);`),
  thr("shim sleep: a second wake allowed", R`      if (woken) throw new Error(`, R`      if (woken && !woken) throw new Error(`),
  thr("shim sleep: the time not passed on", R`    hostSleep(millis, () => {`, R`    hostSleep(0n, () => {`),
  thr("shim sleep: the main thread allowed to sleep", R`  if (current === null) throw new Error("Thread.sleep outside`, R`  if (current === null) return;
  if (current === null) throw new Error("Thread.sleep outside`),
  thr("shim sleep: a negative time allowed", R`  if (millis < 0n) throw new Error(`, R`  if (millis < -1n) throw new Error(`),
  thr("shim sleep: no host sleep ignored", R`    if (hostSleep === null) throw new Error(`, R`    if (hostSleep === null) return;
    if (hostSleep === null) throw new Error(`),
];

function put(f, plants, removed = []) {
  const j = existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : { plants: [] };
  const mine = new Set([...plants.map((x) => x.name), ...removed]);
  j.plants = [...j.plants.filter((x) => !mine.has(x.name)), ...plants];
  if (j.equivalent !== undefined) j.equivalent = j.equivalent.filter((x) => !mine.has(x.name));
  writeFileSync(f, JSON.stringify(j, null, 2) + "\n");
  console.log(f, "plants", j.plants.length, "of which this script's", plants.length);
}
put("oracle/plants/jdk-shim.json", jdk, ["System.currentTimeMillis answering with the wall clock instead of refusing"]);
put("oracle/plants/threads-sleep.json", sleep);
