// @port java:org.adl.datamodels.datatypes.DateTimeValidator
// Translated from port/decompiled/vineflower/cmidatamodel/org/adl/datamodels/datatypes/DateTimeValidator.java.
// CFR's text folds two index advances into conditions that the bytecode does not have (javap -c: `iinc 3, 2`
// at offset 589 runs before mIncludeSubSecs is read): after the seconds the index always moves past them,
// and in the offset's minutes it moves before the comparison. Vineflower's text has both as the bytecode
// does; CFR's order made "2005-10-08T12:34:56" invalid without sub-seconds, which the golden refutes.
// implements java.io.Serializable: a marker interface with no members.
//
// The only ADL class that calls Joda (docs/design/joda-slice.md section 1). compare parses both strings with
// ISODateTimeFormat.dateTimeParser() in the default zone (user.timezone, read by DateTimeZone at its first
// use) and rebuilds each from its fields with a zero millisecond, so the zone changes the outcome where a
// local time falls in a gap (the rebuild throws IllegalFieldValueException, caught here: false).
//
// validate is the original's hand-written scan, kept statement for statement, quirks included:
// - once the hour is read, the index moves past the seconds whether or not the minutes or seconds
//   were there, and with mIncludeSubSecs false the sub-seconds are not read, so a "." there is a bad zone;
// - a character other than '.' after the seconds sets 406 without ending the scan, so the zone part is
//   still read; the offset's minutes set 406 without ending it either.
// The six *_BOUND constants are javac compile-time constants: the class file keeps them, and the
// bytecode of validate uses the literals (59, 23, 11, 1970, 2038), as the decompiled text shows.
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, javaCharAt, javaSubstring, parseJavaInt } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { JavaGregorianCalendar } from "../../../../java/calendar.ts";
import { registerClass } from "../../../../java/classes.ts";
import { DateTime, ISODateTimeFormat } from "../../../joda/time/cycle.ts";

export class DateTimeValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.DateTimeValidator";

  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#SECOND_UPPER_BOUND:I
  private static readonly SECOND_UPPER_BOUND: number = 59;
  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#MIN_UPPER_BOUND:I
  private static readonly MIN_UPPER_BOUND: number = 59;
  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#HOUR_UPPER_BOUND:I
  private static readonly HOUR_UPPER_BOUND: number = 23;
  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#MONTH_UPPER_BOUND:I
  private static readonly MONTH_UPPER_BOUND: number = 11;
  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#YEAR_LOWER_BOUND:I
  private static readonly YEAR_LOWER_BOUND: number = 1970;
  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#YEAR_UPPER_BOUND:I
  private static readonly YEAR_UPPER_BOUND: number = 2038;

  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#mIncludeSubSecs:Z
  private mIncludeSubSecs: boolean = false;

  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#<init>(Z)V
  protected init$Z(bl: boolean): void {
    super.init$();
    this.mIncludeSubSecs = true;
    this.mIncludeSubSecs = bl;
  }
  static new$Z(bl: boolean): DateTimeValidator {
    const o = new DateTimeValidator();
    o.init$Z(bl);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    const dateTimeFormatter = ISODateTimeFormat.dateTimeParser();
    try {
      let dateTime = dateTimeFormatter.parseDateTime(string);
      dateTime = DateTime.new$IIIIIII(dateTime.getYear(), dateTime.getMonthOfYear(), dateTime.getDayOfMonth(), dateTime.getHourOfDay(), dateTime.getMinuteOfHour(), dateTime.getSecondOfMinute(), 0);
      let dateTime2 = dateTimeFormatter.parseDateTime(string2);
      dateTime2 = DateTime.new$IIIIIII(dateTime2.getYear(), dateTime2.getMonthOfYear(), dateTime2.getDayOfMonth(), dateTime2.getHourOfDay(), dateTime2.getMinuteOfHour(), dateTime2.getSecondOfMinute(), 0);
      bl = dateTime.equals(dateTime2);
    } catch ($e) {
      caught($e, "Exception");
      bl = false;
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.DateTimeValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    let n2 = -1;
    let bl = false;
    let n3 = 0;
    let n4 = 0;
    let n5 = 0;
    let n6 = 0;
    if (string === null) {
      n = 9001;
      bl = true;
    }
    if (!bl) {
      n6 = string!.length;
      if (n6 < 4) {
        n = 406;
        return n;
      }
      try {
        n3 = parseJavaInt(javaSubstring(string!, 0, 4));
        if (n3 < 1970 || n3 > 2038) {
          n = 406;
          return n;
        }
      } catch ($e) {
        caught($e, "Exception");
        n = 406;
        bl = true;
      }
      if (!bl) {
        if ((n2 += 5) !== string!.length) {
          if (javaCharAt(string!, n2) === "-") {
            ++n2;
            n4 = 0;
            try {
              n4 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
              if (--n4 < 0 || n4 > 11) {
                n = 406;
                bl = true;
              }
            } catch ($e) {
              caught($e, "Exception");
              n = 406;
              bl = true;
            }
          } else {
            n = 406;
            bl = true;
          }
        } else {
          n = 0;
          bl = true;
        }
      }
      if (!bl && (n2 += 2) !== string!.length) {
        if (javaCharAt(string!, n2) === "-") {
          ++n2;
          try {
            n5 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
            const gregorianCalendar = new JavaGregorianCalendar(n3, n4, 1);
            const n7 = gregorianCalendar.getActualMaximum(5);
            if (n5 < 1 || n5 > n7) {
              n = 406;
              bl = true;
            } else if ((n2 += 2) === string!.length) {
              bl = true;
            } else if (javaCharAt(string!, n2) !== "T") {
              n = 406;
              bl = true;
            }
          } catch ($e) {
            caught($e, "Exception");
            n = 406;
            bl = true;
          }
        } else {
          n = 406;
          bl = true;
        }
      }
    }
    if (!bl && (n2 = string!.indexOf("T")) !== -1) {
      ++n2;
      let n8 = -1;
      try {
        n8 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
        if (n8 < 0 || n8 > 23) {
          n = 406;
          bl = true;
        }
      } catch ($e) {
        caught($e, "Exception");
        n = 406;
        bl = true;
      }
      if (!bl) {
        if ((n2 += 2) !== string!.length) {
          if (javaCharAt(string!, n2) === ":") {
            ++n2;
            let n9 = -1;
            try {
              n9 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
              if (n9 < 0 || n9 > 59) {
                n = 406;
                bl = true;
              }
            } catch ($e) {
              caught($e, "Exception");
              n = 406;
              bl = true;
            }
          } else {
            n = 406;
            bl = true;
          }
        } else {
          bl = true;
        }
        if (!bl) {
          if ((n2 += 2) !== string!.length) {
            if (javaCharAt(string!, n2) === ":") {
              ++n2;
              let n10 = -1;
              try {
                n10 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
                if (n10 < 0 || n10 > 59) {
                  n = 406;
                  bl = true;
                }
              } catch ($e) {
                caught($e, "Exception");
                n = 406;
                bl = true;
              }
            } else {
              n = 406;
              bl = true;
            }
          } else {
            bl = true;
          }
        }
        n2 += 2;
        let n11 = -1;
        if (!bl && this.mIncludeSubSecs && n2 !== string!.length) {
          if (javaCharAt(string!, n2) === ".") {
            n11 = ++n2;
            let n12 = 0;
            while (n11 < string!.length && javaCharAt(string!, n11) !== "Z" && javaCharAt(string!, n11) !== "z" && javaCharAt(string!, n11) !== "+" && javaCharAt(string!, n11) !== "-") {
              ++n11;
              ++n12;
            }
            if (n12 === 0 || n12 > 2) {
              n = 406;
              bl = true;
            } else {
              try {
                parseJavaInt(javaSubstring(string!, n2, n11));
                n2 = n11;
              } catch ($e) {
                caught($e, "Exception");
                n = 406;
                bl = true;
              }
            }
          } else {
            n = 406;
          }
        }
        if (!bl && n2 < string!.length) {
          if (javaCharAt(string!, n2) === "Z" || javaCharAt(string!, n2) === "z") {
            if (n2 !== string!.length - 1) {
              n = 406;
              bl = true;
            }
            n2 = -1;
          } else if (javaCharAt(string!, n2) === "-" || javaCharAt(string!, n2) === "+") {
            ++n2;
          } else {
            n = 406;
            bl = true;
            n2 = -1;
          }
          if (n2 !== -1) {
            if (string!.length >= n2 + 2) {
              n8 = -1;
              try {
                n8 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
                if (n8 < 0 || n8 > 23) {
                  n = 406;
                  bl = true;
                }
              } catch ($e) {
                caught($e, "Exception");
                n = 406;
                bl = true;
              }
            } else {
              n = 406;
              bl = true;
            }
            if (!bl && (n2 += 2) !== string!.length) {
              if (javaCharAt(string!, n2) === ":") {
                ++n2;
                let n13 = -1;
                try {
                  n13 = parseJavaInt(javaSubstring(string!, n2, n2 + 2));
                  n2 += 2;
                  if (n13 < 0 || n13 > 59 || n2 !== string!.length) {
                    n = 406;
                  }
                } catch ($e) {
                  caught($e, "Exception");
                  n = 406;
                }
              } else {
                n = 406;
              }
            }
          }
        }
      }
    }
    return n;
  }
}

registerClass(DateTimeValidator);
