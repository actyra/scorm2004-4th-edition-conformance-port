// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.DateTimeZoneBuilder
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/DateTimeZoneBuilder.java (Vineflower's
// text is the same), with the nested classes the zone reader builds: DateTimeZoneBuilder$PrecalculatedZone,
// $DSTZone, $Recurrence and $OfYear. Two methods follow Vineflower's text, where CFR could not structure the
// code: PrecalculatedZone.equals, and OfYear.setDayOfMonthNext (a try whose handler loops to a leap year).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): the reading side.
// The builder's own state (iRuleSets) and everything that compiles or writes zones (addCutover,
// toDateTimeZone, writeTo, writeMillis, RuleSet, Rule, Transition), the name and standard-offset getters,
// previousTransition, and OfYear.setInstant / previous are not reached.
//
// The data read is the jar's, carried whole; test/tzdata.test.ts proves the facts the dead-branch reasons
// below rest on (every encoding is F, C or P; every pool has fewer than 256 names; every mode is u, w or s).
import { initClass, registerClass } from "../../../../java/classes.ts";
import { JavaArrays } from "../../../../java/collections.ts";
import { JavaDataInputStream, type JavaInputStream } from "../../../../java/io.ts";
import { at, caught, javaLongToInt, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import { CachedDateTimeZone, DateTimeZone, FixedDateTimeZone, ISOChronology } from "../cycle.ts";

export class DateTimeZoneBuilder {
  static readonly $javaName: string = "org.joda.time.tz.DateTimeZoneBuilder";

  // @port java:org.joda.time.tz.DateTimeZoneBuilder#readFrom(Ljava/io/InputStream;Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  static readFrom$InputStreamS(input: JavaInputStream, id: string): DateTimeZone | null {
    // Dead in the original: the one caller, ZoneInfoProvider.loadZoneData, passes the class loader's stream, which is not a DataInput.
    /* node:coverage ignore next */
    if (input instanceof JavaDataInputStream) return DateTimeZoneBuilder.readFrom$DataInputS(input, id);
    return DateTimeZoneBuilder.readFrom$DataInputS(JavaDataInputStream.new$O(input), id);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder#readFrom(Ljava/io/DataInput;Ljava/lang/String;)Lorg/joda/time/DateTimeZone;
  static readFrom$DataInputS(input: JavaDataInputStream, id: string): DateTimeZone | null {
    switch (input.readUnsignedByte()) {
      case 70: {
        let fixed: DateTimeZone | null = FixedDateTimeZone.new$SSII(id, input.readUTF(), javaLongToInt(DateTimeZoneBuilder.readMillis(input)), javaLongToInt(DateTimeZoneBuilder.readMillis(input)));
        if (fixed.equals(DateTimeZone.UTC)) {
          fixed = DateTimeZone.UTC;
        }
        return fixed;
      }
      case 67: {
        return CachedDateTimeZone.forZone(DateTimeZoneBuilder$PrecalculatedZone.readFrom(input, id));
      }
      case 80: {
        return DateTimeZoneBuilder$PrecalculatedZone.readFrom(input, id);
      }
      // The throw after the switch, as its default: the same control flow.
      // Dead in the original: every zone file in the jar starts with 'F', 'C' or 'P' (test/tzdata.test.ts).
      /* node:coverage ignore next */
      default: throwJava("IOException", "Invalid encoding");
    }
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder#readMillis(Ljava/io/DataInput;)J
  static readMillis(input: JavaDataInputStream): bigint {
    let v = input.readUnsignedByte();
    switch (v >> 6) {
      default: {
        v = (v << 26) >> 26;
        return BigInt(v) * 1800000n;
      }
      case 1: {
        v = (v << 26) >> 2;
        v |= input.readUnsignedByte() << 16;
        v |= input.readUnsignedByte() << 8;
        return BigInt((v |= input.readUnsignedByte())) * 60000n;
      }
      case 2: {
        let w = toJavaLong(BigInt(v) << 58n) >> 26n;
        // (long)(in.readUnsignedByte() << 24): an int shift, so a high bit set makes the long negative.
        w |= BigInt(input.readUnsignedByte() << 24);
        w |= BigInt(input.readUnsignedByte() << 16);
        w |= BigInt(input.readUnsignedByte() << 8);
        return toJavaLong((w |= BigInt(input.readUnsignedByte())) * 1000n);
      }
      case 3:
    }
    return input.readLong();
  }
}

// @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone
// A zone given by its transitions, and after the last one by an optional DSTZone (the "tail").
export class DateTimeZoneBuilder$PrecalculatedZone extends DateTimeZone {
  static override readonly $javaName: string = "org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone";

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#iTransitions:[J
  private iTransitions: bigint[] | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#iWallOffsets:[I
  private iWallOffsets: number[] | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#iStandardOffsets:[I
  private iStandardOffsets: number[] | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#iNameKeys:[Ljava/lang/String;
  private iNameKeys: (string | null)[] | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#iTailZone:Lorg/joda/time/tz/DateTimeZoneBuilder$DSTZone;
  private iTailZone: DateTimeZoneBuilder$DSTZone | null = null;

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#readFrom(Ljava/io/DataInput;Ljava/lang/String;)Lorg/joda/time/tz/DateTimeZoneBuilder$PrecalculatedZone;
  static readFrom(input: JavaDataInputStream, id: string): DateTimeZoneBuilder$PrecalculatedZone {
    initClass(DateTimeZoneBuilder$PrecalculatedZone);
    const poolSize = input.readUnsignedShort();
    const pool = new Array<string | null>(poolSize).fill(null);
    let i = 0;
    while (i < poolSize) {
      pool[i] = input.readUTF();
      ++i;
    }
    const size = input.readInt();
    // new long[size] etc.: a negative size is NegativeArraySizeException, which the jar's data never gives (test/tzdata.test.ts).
    const transitions = new Array<bigint>(size).fill(0n);
    const wallOffsets = new Array<number>(size).fill(0);
    const standardOffsets = new Array<number>(size).fill(0);
    const nameKeys = new Array<string | null>(size).fill(null);
    let i2 = 0;
    while (i2 < size) {
      transitions[i2] = DateTimeZoneBuilder.readMillis(input);
      wallOffsets[i2] = javaLongToInt(DateTimeZoneBuilder.readMillis(input));
      standardOffsets[i2] = javaLongToInt(DateTimeZoneBuilder.readMillis(input));
      try {
        // int index = poolSize < 256 ? in.readUnsignedByte() : in.readUnsignedShort();
        let index: number;
        // Dead in the original: every pool in the jar has fewer than 256 names (test/tzdata.test.ts), so the index is one byte.
        /* node:coverage ignore next */
        if (!(poolSize < 256)) { index = input.readUnsignedShort(); }
        else {
          index = input.readUnsignedByte();
        }
        nameKeys[i2] = at(pool, index);
        // Dead in the original: every name index in the jar is inside its pool (test/tzdata.test.ts).
        /* node:coverage ignore next */
      } catch ($e) { caught($e, "ArrayIndexOutOfBoundsException"); throwJava("IOException", "Invalid encoding"); }
      ++i2;
    }
    let tailZone: DateTimeZoneBuilder$DSTZone | null = null;
    if (input.readBoolean()) {
      tailZone = DateTimeZoneBuilder$DSTZone.readFrom(input, id);
    }
    return DateTimeZoneBuilder$PrecalculatedZone.new$SAJAIAIASO(id, transitions, wallOffsets, standardOffsets, nameKeys, tailZone);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#<init>(Ljava/lang/String;[J[I[I[Ljava/lang/String;Lorg/joda/time/tz/DateTimeZoneBuilder$DSTZone;)V
  protected init$SAJAIAIASO(id: string | null, transitions: bigint[] | null, wallOffsets: number[] | null, standardOffsets: number[] | null, nameKeys: (string | null)[] | null, tailZone: DateTimeZoneBuilder$DSTZone | null): void {
    super.init$S(id);
    this.iTransitions = transitions;
    this.iWallOffsets = wallOffsets;
    this.iStandardOffsets = standardOffsets;
    this.iNameKeys = nameKeys;
    this.iTailZone = tailZone;
  }
  static new$SAJAIAIASO(id: string | null, transitions: bigint[] | null, wallOffsets: number[] | null, standardOffsets: number[] | null, nameKeys: (string | null)[] | null, tailZone: DateTimeZoneBuilder$DSTZone | null): DateTimeZoneBuilder$PrecalculatedZone {
    initClass(DateTimeZoneBuilder$PrecalculatedZone);
    const o = new DateTimeZoneBuilder$PrecalculatedZone();
    o.init$SAJAIAIASO(id, transitions, wallOffsets, standardOffsets, nameKeys, tailZone);
    return o;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#getOffset(J)I
  override getOffset$J(instant: bigint): number {
    const transitions = this.iTransitions!;
    let i = JavaArrays.binarySearch$AJJ(transitions, instant);
    if (i >= 0) {
      return at(this.iWallOffsets, i);
    }
    if ((i ^= -1) < transitions.length) {
      // if (i > 0) return iWallOffsets[i - 1]; return 0: the test inverted, so the dead branch stands alone.
      // Dead in the original: every zone's first transition is Long.MIN_VALUE (test/tzdata.test.ts), so an instant not found has an insertion point of at least 1.
      /* node:coverage ignore next */
      if (!(i > 0)) return 0;
      return at(this.iWallOffsets, i - 1);
    }
    if (this.iTailZone === null) {
      return at(this.iWallOffsets, i - 1);
    }
    return this.iTailZone.getOffset$J(instant);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#isFixed()Z
  override isFixed(): boolean {
    return false;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#nextTransition(J)J
  override nextTransition(instant: bigint): bigint {
    const transitions = this.iTransitions!;
    let i = JavaArrays.binarySearch$AJJ(transitions, instant);
    i = i >= 0 ? i + 1 : ~i;
    if (i < transitions.length) {
      return at(transitions, i);
    }
    if (this.iTailZone === null) {
      return instant;
    }
    const end = at(transitions, transitions.length - 1);
    // Dead in the original: binarySearch's index is past the array only for an instant at or after the last transition, so instant >= end here.
    /* node:coverage ignore next */
    if (instant < end) { instant = end; }
    return this.iTailZone.nextTransition(instant);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$PrecalculatedZone#equals(Ljava/lang/Object;)Z
  override equals(obj: unknown): boolean {
    if (this === obj) {
      return true;
    } else if (!(obj instanceof DateTimeZoneBuilder$PrecalculatedZone)) {
      return false;
    } else {
      const other = obj;
      return this.getID() === other.getID()
        && JavaArrays.equals$AJAJ(this.iTransitions, other.iTransitions)
        && JavaArrays.equals$AOAO(this.iNameKeys, other.iNameKeys)
        && JavaArrays.equals$AIAI(this.iWallOffsets, other.iWallOffsets)
        && JavaArrays.equals$AIAI(this.iStandardOffsets, other.iStandardOffsets)
        && (this.iTailZone === null ? null === other.iTailZone : this.iTailZone.equals(other.iTailZone));
    }
  }
}

// @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone
// A zone of a standard offset and two yearly recurrences, the start and the end of daylight saving.
export class DateTimeZoneBuilder$DSTZone extends DateTimeZone {
  static override readonly $javaName: string = "org.joda.time.tz.DateTimeZoneBuilder$DSTZone";

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#iStandardOffset:I
  private iStandardOffset$$DateTimeZoneBuilder$DSTZone = 0;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#iStartRecurrence:Lorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;
  private iStartRecurrence: DateTimeZoneBuilder$Recurrence | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#iEndRecurrence:Lorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;
  private iEndRecurrence: DateTimeZoneBuilder$Recurrence | null = null;

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#readFrom(Ljava/io/DataInput;Ljava/lang/String;)Lorg/joda/time/tz/DateTimeZoneBuilder$DSTZone;
  static readFrom(input: JavaDataInputStream, id: string): DateTimeZoneBuilder$DSTZone {
    initClass(DateTimeZoneBuilder$DSTZone);
    return DateTimeZoneBuilder$DSTZone.new$SIOO(id, javaLongToInt(DateTimeZoneBuilder.readMillis(input)), DateTimeZoneBuilder$Recurrence.readFrom(input), DateTimeZoneBuilder$Recurrence.readFrom(input));
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#<init>(Ljava/lang/String;ILorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;Lorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;)V
  protected init$SIOO(id: string | null, standardOffset: number, startRecurrence: DateTimeZoneBuilder$Recurrence | null, endRecurrence: DateTimeZoneBuilder$Recurrence | null): void {
    super.init$S(id);
    this.iStandardOffset$$DateTimeZoneBuilder$DSTZone = standardOffset;
    this.iStartRecurrence = startRecurrence;
    this.iEndRecurrence = endRecurrence;
  }
  static new$SIOO(id: string | null, standardOffset: number, startRecurrence: DateTimeZoneBuilder$Recurrence | null, endRecurrence: DateTimeZoneBuilder$Recurrence | null): DateTimeZoneBuilder$DSTZone {
    initClass(DateTimeZoneBuilder$DSTZone);
    const o = new DateTimeZoneBuilder$DSTZone();
    o.init$SIOO(id, standardOffset, startRecurrence, endRecurrence);
    return o;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#getOffset(J)I
  override getOffset$J(instant: bigint): number {
    return (this.iStandardOffset$$DateTimeZoneBuilder$DSTZone + this.findMatchingRecurrence(instant).getSaveMillis()) | 0;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#isFixed()Z
  // Dead in the original: a DSTZone is only ever a PrecalculatedZone's tail zone (readFrom builds the 'F', 'C' and 'P' kinds), and PrecalculatedZone never asks its tail zone isFixed.
  /* node:coverage ignore next */
  override isFixed(): boolean { return false; }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#nextTransition(J)J
  override nextTransition(instant: bigint): bigint {
    let end: bigint;
    let start: bigint;
    const standardOffset = this.iStandardOffset$$DateTimeZoneBuilder$DSTZone;
    const startRecurrence = this.iStartRecurrence!;
    const endRecurrence = this.iEndRecurrence!;
    try {
      start = startRecurrence.next(instant, standardOffset, endRecurrence.getSaveMillis());
      // Dead in the original: instant > 0 always holds here: a DSTZone is only a tail zone, given instants at or after its PrecalculatedZone's last transition, which is after the epoch in every tail zone (test/tzdata.test.ts). The start < 0 arm runs (oracle/golden/joda-zones-all.json, the last year).
      /* node:coverage ignore next */
      if (instant > 0n && start < 0n) { start = instant; }
      // Dead in the original: next() works in ISOChronology in UTC, whose year field stops at 292277023 (past it getYear throws ArithmeticException, not caught here) while BasicYearDateTimeField.set allows years up to 292278993, its other sets stay within range for the jar's data (test/tzdata.test.ts), and its adds throw ArithmeticException only; oracle/golden/joda-zones-all.json reads all 145 tail zones in that last year.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "IllegalArgumentException"); start = instant; }
    try {
      end = endRecurrence.next(instant, standardOffset, startRecurrence.getSaveMillis());
      // Dead in the original: instant > 0 always holds here: a DSTZone is only a tail zone, given instants at or after its PrecalculatedZone's last transition, which is after the epoch in every tail zone (test/tzdata.test.ts). The end < 0 arm runs (oracle/golden/joda-zones-all.json, the last year).
      /* node:coverage ignore next */
      if (instant > 0n && end < 0n) { end = instant; }
      // Dead in the original: as above.
      /* node:coverage ignore next */
    } catch ($e) { caught($e, "IllegalArgumentException"); end = instant; }
    return start > end ? end : start;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#equals(Ljava/lang/Object;)Z
  override equals(obj: unknown): boolean {
    // Dead in the original: reached only from PrecalculatedZone.equals on two zones of one id, which are separate reads of the same zone file (joda-zones zone-equals), so the two objects here are distinct.
    /* node:coverage ignore next */
    if (this === obj) { return true; }
    // if (obj instanceof DSTZone) { ... } return false: the test inverted, so the dead branch stands alone.
    // Dead in the original: both objects come from separate reads of the same zone file, so both are DSTZones.
    /* node:coverage ignore next */
    if (!(obj instanceof DateTimeZoneBuilder$DSTZone)) { return false; }
    const other = obj;
    return this.getID() === other.getID() && this.iStandardOffset$$DateTimeZoneBuilder$DSTZone === other.iStandardOffset$$DateTimeZoneBuilder$DSTZone && this.iStartRecurrence!.equals(other.iStartRecurrence) && this.iEndRecurrence!.equals(other.iEndRecurrence);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$DSTZone#findMatchingRecurrence(J)Lorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;
  private findMatchingRecurrence(instant: bigint): DateTimeZoneBuilder$Recurrence {
    let end: bigint;
    let start: bigint;
    const standardOffset = this.iStandardOffset$$DateTimeZoneBuilder$DSTZone;
    const startRecurrence = this.iStartRecurrence!;
    const endRecurrence = this.iEndRecurrence!;
    try {
      start = startRecurrence.next(instant, standardOffset, endRecurrence.getSaveMillis());
    } catch ($e) {
      caught($e, "IllegalArgumentException");
      start = instant;
    }
    try {
      end = endRecurrence.next(instant, standardOffset, startRecurrence.getSaveMillis());
    } catch ($e) {
      caught($e, "IllegalArgumentException");
      end = instant;
    }
    return start > end ? startRecurrence : endRecurrence;
  }
}

// @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence
// A yearly instant (OfYear) with the name and the daylight saving that apply from it.
export class DateTimeZoneBuilder$Recurrence {
  static readonly $javaName: string = "org.joda.time.tz.DateTimeZoneBuilder$Recurrence";

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#iOfYear:Lorg/joda/time/tz/DateTimeZoneBuilder$OfYear;
  iOfYear: DateTimeZoneBuilder$OfYear | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#iNameKey:Ljava/lang/String;
  iNameKey: string | null = null;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#iSaveMillis:I
  iSaveMillis = 0;

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#readFrom(Ljava/io/DataInput;)Lorg/joda/time/tz/DateTimeZoneBuilder$Recurrence;
  static readFrom(input: JavaDataInputStream): DateTimeZoneBuilder$Recurrence {
    return DateTimeZoneBuilder$Recurrence.new$OSI(DateTimeZoneBuilder$OfYear.readFrom(input), input.readUTF(), javaLongToInt(DateTimeZoneBuilder.readMillis(input)));
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#<init>(Lorg/joda/time/tz/DateTimeZoneBuilder$OfYear;Ljava/lang/String;I)V
  protected init$OSI(ofYear: DateTimeZoneBuilder$OfYear | null, nameKey: string | null, saveMillis: number): void {
    // super(): java.lang.Object
    this.iOfYear = ofYear;
    this.iNameKey = nameKey;
    this.iSaveMillis = saveMillis;
  }
  static new$OSI(ofYear: DateTimeZoneBuilder$OfYear | null, nameKey: string | null, saveMillis: number): DateTimeZoneBuilder$Recurrence {
    const o = new DateTimeZoneBuilder$Recurrence();
    o.init$OSI(ofYear, nameKey, saveMillis);
    return o;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#next(JII)J
  next(instant: bigint, standardOffset: number, saveMillis: number): bigint {
    return this.iOfYear!.next(instant, standardOffset, saveMillis);
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#getSaveMillis()I
  getSaveMillis(): number {
    return this.iSaveMillis;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$Recurrence#equals(Ljava/lang/Object;)Z
  equals(obj: unknown): boolean {
    // Dead in the original: reached only from DSTZone.equals, whose two zones are distinct (see there), so their recurrences are too.
    /* node:coverage ignore next */
    if (this === obj) { return true; }
    // if (obj instanceof Recurrence) { ... } return false: the test inverted, so the dead branch stands alone.
    // Dead in the original: reached only from DSTZone.equals, which passes the other zone's recurrence.
    /* node:coverage ignore next */
    if (!(obj instanceof DateTimeZoneBuilder$Recurrence)) { return false; }
    const other = obj;
    return this.iSaveMillis === other.iSaveMillis && this.iNameKey === other.iNameKey && this.iOfYear!.equals(other.iOfYear);
  }
}

// @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear
// A yearly date and time: a month, a day of the month (counted back from the month's end when negative),
// optionally the nearest given day of the week after (advance) or before it, and a millisecond of the day
// in universal ('u'), wall ('w') or standard ('s') time. iMode is a Java char, held as its UTF-16 unit.
export class DateTimeZoneBuilder$OfYear {
  static readonly $javaName: string = "org.joda.time.tz.DateTimeZoneBuilder$OfYear";

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iMode:C
  iMode = 0;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iMonthOfYear:I
  iMonthOfYear = 0;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iDayOfMonth:I
  iDayOfMonth = 0;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iDayOfWeek:I
  iDayOfWeek = 0;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iAdvance:Z
  iAdvance = false;
  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#iMillisOfDay:I
  iMillisOfDay = 0;

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#readFrom(Ljava/io/DataInput;)Lorg/joda/time/tz/DateTimeZoneBuilder$OfYear;
  static readFrom(input: JavaDataInputStream): DateTimeZoneBuilder$OfYear {
    return DateTimeZoneBuilder$OfYear.new$CIIIZI(input.readUnsignedByte(), input.readUnsignedByte(), input.readByte(), input.readUnsignedByte(), input.readBoolean(), javaLongToInt(DateTimeZoneBuilder.readMillis(input)));
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#<init>(CIIIZI)V
  protected init$CIIIZI(mode: number, monthOfYear: number, dayOfMonth: number, dayOfWeek: number, advanceDayOfWeek: boolean, millisOfDay: number): void {
    // super(): java.lang.Object
    // Dead in the original: every mode in the jar's zone data is 'u', 'w' or 's' (test/tzdata.test.ts).
    /* node:coverage ignore next */
    if (mode !== 117 && mode !== 119 && mode !== 115) throwJava("IllegalArgumentException", "Unknown mode: " + String.fromCharCode(mode));
    this.iMode = mode;
    this.iMonthOfYear = monthOfYear;
    this.iDayOfMonth = dayOfMonth;
    this.iDayOfWeek = dayOfWeek;
    this.iAdvance = advanceDayOfWeek;
    this.iMillisOfDay = millisOfDay;
  }
  static new$CIIIZI(mode: number, monthOfYear: number, dayOfMonth: number, dayOfWeek: number, advanceDayOfWeek: boolean, millisOfDay: number): DateTimeZoneBuilder$OfYear {
    const o = new DateTimeZoneBuilder$OfYear();
    o.init$CIIIZI(mode, monthOfYear, dayOfMonth, dayOfWeek, advanceDayOfWeek, millisOfDay);
    return o;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#next(JII)J
  next(instant: bigint, standardOffset: number, saveMillis: number): bigint {
    const offset = this.iMode === 119 ? (standardOffset + saveMillis) | 0 : this.iMode === 115 ? standardOffset : 0;
    const chrono: Chronology = ISOChronology.getInstanceUTC()!;
    let next = chrono.monthOfYear()!.set$JI((instant = toJavaLong(instant + BigInt(offset))), this.iMonthOfYear);
    next = chrono.millisOfDay()!.set$JI(next, 0);
    next = chrono.millisOfDay()!.add$JI(next, this.iMillisOfDay);
    next = this.setDayOfMonthNext(chrono, next);
    if (this.iDayOfWeek === 0) {
      if (next <= instant) {
        next = chrono.year()!.add$JI(next, 1);
        next = this.setDayOfMonthNext(chrono, next);
      }
    } else if ((next = this.setDayOfWeek(chrono, next)) <= instant) {
      next = chrono.year()!.add$JI(next, 1);
      next = chrono.monthOfYear()!.set$JI(next, this.iMonthOfYear);
      next = this.setDayOfMonthNext(chrono, next);
      next = this.setDayOfWeek(chrono, next);
    }
    return toJavaLong(next - BigInt(offset));
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#equals(Ljava/lang/Object;)Z
  equals(obj: unknown): boolean {
    // Dead in the original: reached only from Recurrence.equals, whose two recurrences are distinct (see there), so their OfYears are too.
    /* node:coverage ignore next */
    if (this === obj) { return true; }
    // if (obj instanceof OfYear) { ... } return false: the test inverted, so the dead branch stands alone.
    // Dead in the original: reached only from Recurrence.equals, which passes the other recurrence's OfYear.
    /* node:coverage ignore next */
    if (!(obj instanceof DateTimeZoneBuilder$OfYear)) { return false; }
    const other = obj;
    return this.iMode === other.iMode && this.iMonthOfYear === other.iMonthOfYear && this.iDayOfMonth === other.iDayOfMonth && this.iDayOfWeek === other.iDayOfWeek && this.iAdvance === other.iAdvance && this.iMillisOfDay === other.iMillisOfDay;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#setDayOfMonthNext(Lorg/joda/time/Chronology;J)J
  private setDayOfMonthNext(chrono: Chronology, next: bigint): bigint {
    try {
      next = this.setDayOfMonth(chrono, next);
      // Dead in the original: setDayOfMonth throws IllegalArgumentException only for a day the month lacks, and every positive day of the jar's data is within its month's shortest length (test/tzdata.test.ts); a negative day counts back from the month's end. Besides, next() works in ISOChronology in UTC, whose year field stops at 292277023 (past it getYear throws ArithmeticException, not caught here) while BasicYearDateTimeField.set allows years up to 292278993, its other sets stay within range for the jar's data (test/tzdata.test.ts), and its adds throw ArithmeticException only; oracle/golden/joda-zones-all.json reads all 145 tail zones in that last year.
      /* node:coverage ignore next */
    } catch ($e) { const e = caught($e, "IllegalArgumentException"); if (this.iMonthOfYear !== 2 || this.iDayOfMonth !== 29) { throw e; } while (!chrono.year()!.isLeap(next)) { next = chrono.year()!.add$JI(next, 1); } next = this.setDayOfMonth(chrono, next); }
    return next;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#setDayOfMonth(Lorg/joda/time/Chronology;J)J
  private setDayOfMonth(chrono: Chronology, instant: bigint): bigint {
    if (this.iDayOfMonth >= 0) {
      instant = chrono.dayOfMonth()!.set$JI(instant, this.iDayOfMonth);
    } else {
      instant = chrono.dayOfMonth()!.set$JI(instant, 1);
      instant = chrono.monthOfYear()!.add$JI(instant, 1);
      instant = chrono.dayOfMonth()!.add$JI(instant, this.iDayOfMonth);
    }
    return instant;
  }

  // @port java:org.joda.time.tz.DateTimeZoneBuilder$OfYear#setDayOfWeek(Lorg/joda/time/Chronology;J)J
  private setDayOfWeek(chrono: Chronology, instant: bigint): bigint {
    const dayOfWeek = chrono.dayOfWeek()!.get(instant);
    let daysToAdd = (this.iDayOfWeek - dayOfWeek) | 0;
    if (daysToAdd !== 0) {
      if (this.iAdvance) {
        if (daysToAdd < 0) {
          daysToAdd = (daysToAdd + 7) | 0;
        }
      } else if (daysToAdd > 0) {
        daysToAdd = (daysToAdd - 7) | 0;
      }
      instant = chrono.dayOfWeek()!.add$JI(instant, daysToAdd);
    }
    return instant;
  }
}

registerClass(DateTimeZoneBuilder);
registerClass(DateTimeZoneBuilder$PrecalculatedZone);
registerClass(DateTimeZoneBuilder$DSTZone);
registerClass(DateTimeZoneBuilder$Recurrence);
registerClass(DateTimeZoneBuilder$OfYear);
