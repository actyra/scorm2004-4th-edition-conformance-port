/**
 * java.text.SimpleDateFormat, the part ADL uses: `new SimpleDateFormat("yyyy-MM-dd_kk.mm.ssS")` and
 * `format(Date)`, in LogFileGenerator.createDateTimeString and LmsLogger (ledger/jdk-surface.json; that is
 * ADL's only pattern).
 *
 * Java 8's rules for what the port carries (jdk-oracle case "format" checks them against the runtime):
 * - The constructor takes the default zone and keeps it: initializeCalendar runs
 *   `Calendar.getInstance(TimeZone.getDefault(), locale)`, and getDefault() returns a clone (javap -c -p of
 *   SimpleDateFormat.class and TimeZone.class extracted from the 1.8.0_491 rt.jar). So a later change of the
 *   default does not reach this formatter (oracle/probes/kept-zone-probe.js shows it on the JVM: built under
 *   New York, formatted after the default became Kolkata, the epoch prints 1969-12-31_19.00.000). That
 *   getInstance also reads the clock, which format() then
 *   overwrites; the oracle pins it (oracle/agent/ClockAgent.java). A null pattern is a bare
 *   NullPointerException.
 * - The locale is the default, en_US (oracle/run-oracle.ts pins it), so digits are ASCII and no grouping.
 * - `format` reads the date's millis (a null date is a bare NullPointerException), adds the zone's offset at
 *   that instant (TimeZone.getOffset, daylight saving included) and formats the wall-clock fields:
 *   y  the year; 2 letters give its last two digits, any other count pads it to that many digits;
 *   M  the month 1-12, padded to the count (3 or more letters print names: refused here);
 *   d  the day of the month; k the hour of day 1-24 (midnight is 24); m minutes; s seconds; each padded;
 *   S  the milliseconds, padded to the count: one letter prints 7 as "7" and 42 as "42", not 007 / 042, so
 *      ADL's "ssS" stamps are ambiguous (05.7 is 5.007 s, 05.70 is 5.070 s). Kept, as the original has it.
 *   Any char that is not an ASCII letter is copied.
 * Refused (thrown as "not supported by the port"): any other pattern letter, a quote, and instants outside
 * the zone offsets the port carries (src/java/ZoneOffsets.ts: 1970 to 2100). The calendar is proleptic
 * Gregorian there; Java's Julian dates before 1582 are never reached.
 */
import { JavaDate } from "./Date.ts";
import { throwJava } from "./runtime.ts";
import { JavaTimeZone } from "./TimeZone.ts";

/** One compiled piece of a pattern: a literal, or a letter repeated count times. */
type Piece = { text: string } | { letter: string; count: number };

const LETTERS = "yMdkmsS";

export class JavaSimpleDateFormat {
  static readonly $javaName: string = "java.text.SimpleDateFormat";
  private readonly pieces: readonly Piece[];
  private readonly zone: JavaTimeZone;

  private constructor(pieces: readonly Piece[], zone: JavaTimeZone) {
    this.pieces = pieces;
    this.zone = zone;
  }

  /** new SimpleDateFormat(String). */
  static new$S(pattern: string | null): JavaSimpleDateFormat {
    if (pattern === null) throwJava("NullPointerException");
    const pieces: Piece[] = [];
    for (let i = 0; i < pattern.length; ) {
      const c = pattern[i];
      if (c === "'") throw new Error(`SimpleDateFormat: quoted text in "${pattern}" is not supported by the port`);
      if (!/[A-Za-z]/.test(c)) {
        pieces.push({ text: c });
        i++;
        continue;
      }
      let n = 1;
      while (pattern[i + n] === c) n++;
      if (!LETTERS.includes(c) || (c === "M" && n >= 3)) {
        throw new Error(`SimpleDateFormat: pattern letter ${c.repeat(n)} in "${pattern}" is not supported by the port`);
      }
      pieces.push({ letter: c, count: n });
      i += n;
    }
    return new JavaSimpleDateFormat(pieces, JavaTimeZone.getDefault());
  }

  /** DateFormat.format(Date). */
  format(date: JavaDate | null): string {
    if (date === null) throwJava("NullPointerException");
    const millis = date.getTime();
    const local = new Date(Number(millis) + this.zone.getOffset(millis));
    const pad = (v: number, count: number): string => String(v).padStart(count, "0");
    let out = "";
    for (const p of this.pieces) {
      if ("text" in p) {
        out += p.text;
        continue;
      }
      const year = local.getUTCFullYear();
      switch (p.letter) {
        case "y": out += p.count === 2 ? pad(year % 100, 2) : pad(year, p.count); break;
        case "M": out += pad(local.getUTCMonth() + 1, p.count); break;
        case "d": out += pad(local.getUTCDate(), p.count); break;
        case "k": out += pad(local.getUTCHours() === 0 ? 24 : local.getUTCHours(), p.count); break;
        case "m": out += pad(local.getUTCMinutes(), p.count); break;
        case "s": out += pad(local.getUTCSeconds(), p.count); break;
        default: out += pad(local.getUTCMilliseconds(), p.count); break; // S
      }
    }
    return out;
  }
}
