/**
 * java.util.GregorianCalendar, the part ADL uses: DateTimeValidator.validate builds
 * `new GregorianCalendar(year, month, 1)` and reads `getActualMaximum(Calendar.DAY_OF_MONTH)`, the number of
 * days in that month. validate only gets there for years 1970 to 2038 and months 0 to 11; jdk-oracle case
 * "calendarMax" checks every one of those 828 pairs against Java 8, plus month and day overflow and
 * century years.
 *
 * Like Java's default (lenient) calendar, a month or day outside its range carries into the next field:
 * month 12 is January of the next year, day 0 is the last day of the month before. The time of day and
 * the zone do not change the day count, so they are not modelled. The constructor still reads the default
 * zone, as Java 8's does: GregorianCalendar(int, int, int) runs Calendar(), whose first instruction is
 * TimeZone.getDefaultRef() (javap -c -p of the 1.8.0_491 rt.jar). The first such read writes the zone into
 * user.timezone, which Joda's DateTimeZone initializer reads if it runs later (src/java/TimeZone.ts).
 *
 * Refused (thrown as "not supported by the port"): any other field, and dates before 1583. Java's
 * GregorianCalendar is a hybrid that uses Julian rules before 15 October 1582, and no ADL path reaches
 * those years.
 */
import { hostCurrentTimeMillis } from "./Date.ts";
import { JavaTimeZone } from "./TimeZone.ts";

/**
 * java.util.Calendar.getInstance() and get(int), the part SCORTETester uses: launchSCO reads
 * `Calendar.getInstance().get(13)`, the second of the minute, now, in the default zone.
 *
 * Java 8's getInstance() (javap -c -p of the 1.8.0_491 rt.jar) reads the default zone first
 * (TimeZone.getDefault(), which derives it, and writes user.timezone, if nothing did before), then the
 * default FORMAT locale, and builds the calendar through CalendarProviderImpl, which sets the instant to
 * System.currentTimeMillis(). The port's default locale is always en_US (src/java/Locale.ts), which gives a
 * GregorianCalendar; the Buddhist and Japanese calendars (th_TH, ja_JP_JP) cannot be reached. The clock is
 * the host's (src/java/Date.ts setHostClock).
 *
 * get(SECOND) is the second of the local time: the instant plus the zone's offset at that instant, floored
 * to seconds, modulo 60. A zone moves the second only through an offset that is not whole minutes, and in
 * Java 8's tzdata none holds after 1972-01-07T00:44:30Z, when Africa/Monrovia left -0:44:30
 * (oracle/probes/minute-offsets-probe.js, all 632 ids). So from that instant on, any zone gives the second
 * of the UTC time. Before it, the port refuses Monrovia, whose offset is the one that is not whole minutes,
 * and an instant before 1970 in any zone but a custom one (JavaTimeZone.getOffset). Checked by jdk-oracle
 * case "calendarSecond" against Java 8: five zones and two custom ones around the epoch, a second, a minute,
 * their offset changes, the cutoff and the carried range's end, custom zones before the epoch (where the
 * second is floored), and four other zones from the cutoff on. Any other field is refused.
 */
/** 1972-01-07T00:44:30Z: from here on, every zone's offset in Java 8's tzdata is whole minutes. */
const WHOLE_MINUTE_OFFSETS_FROM = 63593070000n;

export class JavaCalendar {
  static readonly $javaName: string = "java.util.Calendar";
  /** Calendar.SECOND. */
  static readonly SECOND = 13;

  private readonly zone: JavaTimeZone;
  private readonly time: bigint;

  private constructor(zone: JavaTimeZone, time: bigint) {
    this.zone = zone;
    this.time = time;
  }

  /** Calendar.getInstance(): the default zone, then the host's clock. */
  static getInstance(): JavaCalendar {
    const zone = JavaTimeZone.getDefault();
    return new JavaCalendar(zone, hostCurrentTimeMillis());
  }

  /** get(int): only SECOND. */
  get(field: number): number {
    if (field !== JavaCalendar.SECOND) throw new Error(`Calendar.get(${field}): only SECOND is supported by the port`);
    // A whole-minute offset never moves the second, so the answer is the UTC time's. From the cutoff on every
    // zone's offset is one (test/jdk-shim.test.ts checks them all); before it Monrovia's was not, and getOffset
    // refuses an instant it does not carry.
    if (this.time < WHOLE_MINUTE_OFFSETS_FROM && this.zone.getOffset(this.time) % 60000 !== 0) throw new Error(`Calendar.get(SECOND) is not supported by the port for ${this.zone.getID()} at ${this.time}: its offset is not whole minutes`);
    const seconds = this.time >= 0n ? this.time / 1000n : -((-this.time + 999n) / 1000n); // floor
    return Number(((seconds % 60n) + 60n) % 60n);
  }
}

export class JavaGregorianCalendar {
  /** Calendar.DAY_OF_MONTH. */
  static readonly DAY_OF_MONTH = 5;

  private readonly year: number;
  private readonly month: number;

  constructor(year: number, month: number, day: number) {
    JavaTimeZone.getDefaultRef(); // Calendar(): super(TimeZone.getDefaultRef(), ...)
    const d = new Date(0);
    d.setUTCFullYear(year, month, day);
    const y = d.getUTCFullYear();
    if (!(y >= 1583)) throw new Error(`GregorianCalendar(${year}, ${month}, ${day}): dates before 1583 are not supported by the port`);
    this.year = y;
    this.month = d.getUTCMonth();
  }

  getActualMaximum(field: number): number {
    if (field !== JavaGregorianCalendar.DAY_OF_MONTH) throw new Error(`GregorianCalendar.getActualMaximum(${field}): only DAY_OF_MONTH is supported by the port`);
    const d = new Date(0);
    d.setUTCFullYear(this.year, this.month + 1, 0); // day 0 of the next month: the last day of this one
    return d.getUTCDate();
  }
}
