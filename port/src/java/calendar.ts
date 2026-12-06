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
import { JavaTimeZone } from "./TimeZone.ts";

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
