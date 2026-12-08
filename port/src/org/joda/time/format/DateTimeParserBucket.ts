// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.format.DateTimeParserBucket
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/format/DateTimeParserBucket.java
// (Vineflower's text is the same), with its nested classes DateTimeParserBucket$SavedField (static) and
// DateTimeParserBucket$SavedState (inner: it keeps its bucket in this$0).
//
// Only the members the Joda slice reaches are translated (docs/design/joda-slice.md): not the three-argument
// constructor, computeMillis(), getLocale, getPivotYear, setPivotYear, saveField(DateTimeFieldType, String,
// Locale) or SavedField's text constructor. The synthetic accessors access$000 to access$402 are SavedState's
// reads and writes of the bucket's private fields; they are inlined as direct field accesses (@port-inlined),
// so those five fields are not TypeScript-private.
//
// Casts: `(SavedField) savedFields[i]` and `(SavedField) obj` (SavedField.compareTo) cannot fail, because
// iSavedFields is private and filled only by saveField(SavedField) and SavedState.restoreState with
// SavedField arrays, and compareTo is called only by sort on that array; `(SavedState) savedState` follows
// an instanceof test.
//
// Branches dead in the original Test Suite are exempted from coverage, each with its reason. The original
// parses with two formatters only, ISODateTimeFormat.dateTimeParser() (DateTimeFormatter.parseDateTime from
// ADL's code) and DateTimeZone's offset formatter (parseMillis): neither sets a locale, and along one parse
// the first saves at most seven fields (year, month, day or weekyear, week, day-of-week or year, day-of-year;
// then hour, minute, second and a fraction) while the second saves none (TimeZoneOffset only sets the
// offset); every state restored is one the same bucket saved.
import { registerClass } from "../../../../java/classes.ts";
import { JavaArrays, type JavaComparable } from "../../../../java/collections.ts";
import { JavaLocale } from "../../../../java/Locale.ts";
import { aset, at, throwJava, toJavaLong } from "../../../../java/runtime.ts";
import type { Chronology } from "../Chronology.ts";
import type { DateTimeField } from "../DateTimeField.ts";
import type { DurationField } from "../DurationField.ts";
import { DateTimeUtils, DateTimeZone } from "../cycle.ts";
import type { DateTimeFieldType } from "../cycle.ts";

export class DateTimeParserBucket {
  static readonly $javaName: string = "org.joda.time.format.DateTimeParserBucket";

  // @port java:org.joda.time.format.DateTimeParserBucket#iChrono:Lorg/joda/time/Chronology;
  private iChrono: Chronology | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket#iMillis:J
  private iMillis = 0n;
  // @port java:org.joda.time.format.DateTimeParserBucket#iZone:Lorg/joda/time/DateTimeZone;
  iZone: DateTimeZone | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket#iOffset:I
  iOffset = 0;
  // @port java:org.joda.time.format.DateTimeParserBucket#iLocale:Ljava/util/Locale;
  private iLocale: JavaLocale | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket#iPivotYear:Ljava/lang/Integer;
  private iPivotYear: number | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket#iSavedFields:[Lorg/joda/time/format/DateTimeParserBucket$SavedField;
  iSavedFields: (DateTimeParserBucket$SavedField | null)[] | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket#iSavedFieldsCount:I
  iSavedFieldsCount = 0;
  // @port java:org.joda.time.format.DateTimeParserBucket#iSavedFieldsShared:Z
  iSavedFieldsShared = false;
  // @port java:org.joda.time.format.DateTimeParserBucket#iSavedState:Ljava/lang/Object;
  private iSavedState: unknown = null;

  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$000(Lorg/joda/time/format/DateTimeParserBucket;)Lorg/joda/time/DateTimeZone; -> DateTimeParserBucket$SavedState.init$O reads iZone
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$002(Lorg/joda/time/format/DateTimeParserBucket;Lorg/joda/time/DateTimeZone;)Lorg/joda/time/DateTimeZone; -> DateTimeParserBucket$SavedState.restoreState writes iZone
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$100(Lorg/joda/time/format/DateTimeParserBucket;)I -> DateTimeParserBucket$SavedState.init$O reads iOffset
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$102(Lorg/joda/time/format/DateTimeParserBucket;I)I -> DateTimeParserBucket$SavedState.restoreState writes iOffset
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$200(Lorg/joda/time/format/DateTimeParserBucket;)[Lorg/joda/time/format/DateTimeParserBucket$SavedField; -> DateTimeParserBucket$SavedState.init$O reads iSavedFields
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$202(Lorg/joda/time/format/DateTimeParserBucket;[Lorg/joda/time/format/DateTimeParserBucket$SavedField;)[Lorg/joda/time/format/DateTimeParserBucket$SavedField; -> DateTimeParserBucket$SavedState.restoreState writes iSavedFields
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$300(Lorg/joda/time/format/DateTimeParserBucket;)I -> DateTimeParserBucket$SavedState.init$O and restoreState read iSavedFieldsCount
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$302(Lorg/joda/time/format/DateTimeParserBucket;I)I -> DateTimeParserBucket$SavedState.restoreState writes iSavedFieldsCount
  // @port-inlined java:org.joda.time.format.DateTimeParserBucket#access$402(Lorg/joda/time/format/DateTimeParserBucket;Z)Z -> DateTimeParserBucket$SavedState.restoreState writes iSavedFieldsShared

  // @port java:org.joda.time.format.DateTimeParserBucket#<init>(JLorg/joda/time/Chronology;Ljava/util/Locale;Ljava/lang/Integer;)V
  protected init$JOOO(instantLocal: bigint, chrono: Chronology | null, locale: JavaLocale | null, pivotYear: number | null): void {
    // super(): java.lang.Object; then the field initializer.
    this.iSavedFields = new Array<DateTimeParserBucket$SavedField | null>(8).fill(null);
    chrono = DateTimeUtils.getChronology(chrono);
    this.iMillis = instantLocal;
    this.iChrono = chrono!.withUTC();
    // Dead in the original: the bucket is made only by DateTimeFormatter.parseMillis and parseDateTime with the formatter's iLocale, which is null in every formatter (see the header).
    /* node:coverage ignore next */
    if (locale !== null) { this.iLocale = locale; }
    else {
      this.iLocale = JavaLocale.getDefault();
    }
    this.setZone(chrono!.getZone());
    this.iPivotYear = pivotYear;
  }
  static new$JOOO(instantLocal: bigint, chrono: Chronology | null, locale: JavaLocale | null, pivotYear: number | null): DateTimeParserBucket {
    const o = new DateTimeParserBucket();
    o.init$JOOO(instantLocal, chrono, locale, pivotYear);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#getChronology()Lorg/joda/time/Chronology;
  getChronology(): Chronology | null {
    return this.iChrono;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#getZone()Lorg/joda/time/DateTimeZone;
  getZone(): DateTimeZone | null {
    return this.iZone;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#setZone(Lorg/joda/time/DateTimeZone;)V
  setZone(zone: DateTimeZone | null): void {
    this.iSavedState = null;
    this.iZone = zone === DateTimeZone.UTC ? null : zone;
    this.iOffset = 0;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#getOffset()I
  getOffset(): number {
    return this.iOffset;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#setOffset(I)V
  setOffset(offset: number): void {
    this.iSavedState = null;
    this.iOffset = offset;
    this.iZone = null;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#saveField(Lorg/joda/time/DateTimeField;I)V
  saveField$DateTimeFieldI(field: DateTimeField | null, value: number): void {
    this.saveField$O(DateTimeParserBucket$SavedField.new$OI(field, value));
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#saveField(Lorg/joda/time/DateTimeFieldType;I)V
  saveField$DateTimeFieldTypeI(fieldType: DateTimeFieldType | null, value: number): void {
    this.saveField$O(DateTimeParserBucket$SavedField.new$OI(fieldType!.getField(this.iChrono), value));
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#saveField(Lorg/joda/time/format/DateTimeParserBucket$SavedField;)V
  private saveField$O(field: DateTimeParserBucket$SavedField): void {
    const savedFieldsCount = this.iSavedFieldsCount;
    let savedFields = this.iSavedFields!;
    if (savedFieldsCount === savedFields.length || this.iSavedFieldsShared) {
      let newLength: number;
      // Dead in the original: at most seven fields are saved along one parse (see the header), so the array of eight never fills.
      /* node:coverage ignore next */
      if (savedFieldsCount === savedFields.length) { newLength = Math.imul(savedFieldsCount, 2); }
      else {
        newLength = savedFields.length;
      }
      const newArray = new Array<DateTimeParserBucket$SavedField | null>(newLength).fill(null);
      // System.arraycopy(savedFields, 0, newArray, 0, savedFieldsCount): the count is within both arrays.
      for (let k = 0; k < savedFieldsCount; k++) {
        newArray[k] = savedFields[k];
      }
      savedFields = newArray;
      this.iSavedFields = newArray;
      this.iSavedFieldsShared = false;
    }
    this.iSavedState = null;
    aset(savedFields, savedFieldsCount, field);
    this.iSavedFieldsCount = (savedFieldsCount + 1) | 0;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#saveState()Ljava/lang/Object;
  saveState(): unknown {
    if (this.iSavedState === null) {
      this.iSavedState = DateTimeParserBucket$SavedState.new$O(this);
    }
    return this.iSavedState;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#restoreState(Ljava/lang/Object;)Z
  restoreState(savedState: unknown): boolean {
    // Dead in the original: the only states restored are MatchingParser.parseInto's, each a non-null SavedState this bucket's saveState made, whose restoreState accepts this bucket.
    /* node:coverage ignore next */
    if (!(savedState instanceof DateTimeParserBucket$SavedState && savedState.restoreState(this))) { return false; }
    this.iSavedState = savedState;
    return true;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#computeMillis(Z)J
  computeMillis$Z(resetFields: boolean): bigint {
    let savedFields = this.iSavedFields;
    const count = this.iSavedFieldsCount;
    if (this.iSavedFieldsShared) {
      // (SavedField[]) this.iSavedFields.clone(): a new array with the same elements.
      savedFields = this.iSavedFields!.slice();
      this.iSavedFields = savedFields;
      this.iSavedFieldsShared = false;
    }
    DateTimeParserBucket.sort(savedFields, count);
    let millis = this.iMillis;
    let i = 0;
    while (i < count) {
      millis = at(savedFields, i)!.set(millis, resetFields);
      ++i;
    }
    if (this.iZone === null) {
      millis = toJavaLong(millis - BigInt(this.iOffset));
    } else {
      const offset = this.iZone.getOffsetFromLocal(millis);
      millis = toJavaLong(millis - BigInt(offset));
      if (offset !== this.iZone.getOffset$J(millis)) {
        throwJava("IllegalArgumentException", "Illegal instant due to time zone offset transition");
      }
    }
    return millis;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket#sort([Ljava/lang/Comparable;I)V
  private static sort(array: (JavaComparable | null)[] | null, high: number): void {
    // Dead in the original: at most seven fields are saved along one parse (see the header).
    /* node:coverage ignore next */
    if (high > 10) { JavaArrays.sort$AOII(array, 0, high); }
    else {
      let i = 0;
      while (i < high) {
        let j = i;
        while (j > 0 && at(array, j - 1)!.compareTo(at(array, j)) > 0) {
          const t = at(array, j);
          aset(array, j, at(array, j - 1));
          aset(array, j - 1, t);
          --j;
        }
        ++i;
      }
    }
  }
}

// @port java:org.joda.time.format.DateTimeParserBucket$SavedField
// One parsed field value, applied to the millis by computeMillis in the order compareTo gives (largest range
// first, then largest unit).
export class DateTimeParserBucket$SavedField implements JavaComparable {
  static readonly $javaName: string = "org.joda.time.format.DateTimeParserBucket$SavedField";

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#iField:Lorg/joda/time/DateTimeField;
  iField: DateTimeField | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#iValue:I
  iValue = 0;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#iText:Ljava/lang/String;
  iText: string | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#iLocale:Ljava/util/Locale;
  iLocale: JavaLocale | null = null;

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#<init>(Lorg/joda/time/DateTimeField;I)V
  protected init$OI(field: DateTimeField | null, value: number): void {
    // super(): java.lang.Object
    this.iField = field;
    this.iValue = value;
    this.iText = null;
    this.iLocale = null;
  }
  static new$OI(field: DateTimeField | null, value: number): DateTimeParserBucket$SavedField {
    const o = new DateTimeParserBucket$SavedField();
    o.init$OI(field, value);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#set(JZ)J
  set(millis: bigint, reset: boolean): bigint {
    // Dead in the original: iText is set only by SavedField(DateTimeField, String, Locale), which the slice never reaches (only TextField parses text), so it is always null.
    /* node:coverage ignore next */
    if (this.iText !== null) { millis = this.iField!.set$JSO(millis, this.iText, this.iLocale); }
    else {
      millis = this.iField!.set$JI(millis, this.iValue);
    }
    if (reset) {
      millis = this.iField!.roundFloor(millis);
    }
    return millis;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#compareTo(Ljava/lang/Object;)I
  compareTo(obj: unknown): number {
    const other = (obj as DateTimeParserBucket$SavedField).iField;
    const result = this.compareReverse(this.iField!.getRangeDurationField(), other!.getRangeDurationField());
    if (result !== 0) {
      return result;
    }
    return this.compareReverse(this.iField!.getDurationField(), other!.getDurationField());
  }

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedField#compareReverse(Lorg/joda/time/DurationField;Lorg/joda/time/DurationField;)I
  private compareReverse(a: DurationField | null, b: DurationField | null): number {
    if (a === null || !a.isSupported()) {
      if (b === null || !b.isSupported()) {
        return 0;
      }
      return -1;
    }
    if (b === null || !b.isSupported()) {
      return 1;
    }
    return -a.compareTo(b) | 0;
  }
}

// @port java:org.joda.time.format.DateTimeParserBucket$SavedState
// A snapshot of a bucket's zone, offset and saved fields (the array itself, shared until the bucket next
// changes it), which restoreState puts back into the same bucket.
export class DateTimeParserBucket$SavedState {
  static readonly $javaName: string = "org.joda.time.format.DateTimeParserBucket$SavedState";

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#this$0:Lorg/joda/time/format/DateTimeParserBucket;
  private this$0: DateTimeParserBucket | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#iZone:Lorg/joda/time/DateTimeZone;
  private iZone: DateTimeZone | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#iOffset:I
  private iOffset = 0;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#iSavedFields:[Lorg/joda/time/format/DateTimeParserBucket$SavedField;
  private iSavedFields: (DateTimeParserBucket$SavedField | null)[] | null = null;
  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#iSavedFieldsCount:I
  private iSavedFieldsCount = 0;

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#<init>(Lorg/joda/time/format/DateTimeParserBucket;)V
  protected init$O(this$0: DateTimeParserBucket): void {
    this.this$0 = this$0;
    // super(): java.lang.Object. The reads below are access$000, access$100, access$200 and access$300.
    this.iZone = this$0.iZone;
    this.iOffset = this$0.iOffset;
    this.iSavedFields = this$0.iSavedFields;
    this.iSavedFieldsCount = this$0.iSavedFieldsCount;
  }
  static new$O(this$0: DateTimeParserBucket): DateTimeParserBucket$SavedState {
    const o = new DateTimeParserBucket$SavedState();
    o.init$O(this$0);
    return o;
  }

  // @port java:org.joda.time.format.DateTimeParserBucket$SavedState#restoreState(Lorg/joda/time/format/DateTimeParserBucket;)Z
  restoreState(enclosing: DateTimeParserBucket | null): boolean {
    // Dead in the original: the only caller, DateTimeParserBucket.restoreState, passes the bucket whose saveState made this state.
    /* node:coverage ignore next */
    if (enclosing !== this.this$0) { return false; }
    // The writes and the read below are access$002, access$102, access$202, access$300, access$402 and access$302.
    enclosing!.iZone = this.iZone;
    enclosing!.iOffset = this.iOffset;
    enclosing!.iSavedFields = this.iSavedFields;
    if (this.iSavedFieldsCount < enclosing!.iSavedFieldsCount) {
      enclosing!.iSavedFieldsShared = true;
    }
    enclosing!.iSavedFieldsCount = this.iSavedFieldsCount;
    return true;
  }
}

registerClass(DateTimeParserBucket);
registerClass(DateTimeParserBucket$SavedField);
registerClass(DateTimeParserBucket$SavedState);
