// @port java:org.adl.util.debug.ADLSimpleFormatter
// Translated from port/decompiled/cfr/debug/org/adl/util/debug/ADLSimpleFormatter.java (Vineflower agrees),
// read beside javap -c -p of the class in debug.jar on 2026-12-07: the constructor runs SimpleFormatter's,
// then reads line.separator through AccessController.doPrivileged(new GetPropertyAction(...)); format
// builds its line in a StringBuffer local to it (a string here).
//
// The formatter LogConfig.configure sets on its console and file handlers when adllog.properties turns
// timestamps off (the carried file does, for every logger): one line per record, "<source class or logger
// name>[ <source method>] <level>: <message><line separator>", no timestamp.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/adl-simple-formatter.json):
// - A null source class falls back to the logger name, and a null logger name or message prints "null"
//   (StringBuffer.append(String) of a null). Formatter.formatMessage returns a null message as it is.
// - A null record is a NullPointerException at its first getter.
// `synchronized` has no effect on one thread.
import { registerClass } from "../../../../java/classes.ts";
import { SimpleFormatter } from "../../../../java/logging.ts";
import type { LogRecord } from "../../../../java/logging.ts";
import { deref, javaCheckCast } from "../../../../java/runtime.ts";
import { JavaGetPropertyAction, javaDoPrivileged } from "../../../../java/security.ts";

const isString = (v: unknown): v is string => typeof v === "string";

export class ADLSimpleFormatter extends SimpleFormatter {
  static override readonly $javaName: string = "org.adl.util.debug.ADLSimpleFormatter";

  // @port java:org.adl.util.debug.ADLSimpleFormatter#mLineSeparator:Ljava/lang/String;
  private mLineSeparator: string | null = null;

  // @port java:org.adl.util.debug.ADLSimpleFormatter#<init>()V
  private init$(): void {
    // super(): java.util.logging.SimpleFormatter
    this.mLineSeparator = javaCheckCast(javaDoPrivileged(JavaGetPropertyAction.new$S("line.separator")), isString, "java.lang.String");
  }
  static new$(): ADLSimpleFormatter {
    const o = new ADLSimpleFormatter();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.debug.ADLSimpleFormatter#format(Ljava/util/logging/LogRecord;)Ljava/lang/String;
  override format(logRecord: LogRecord | null): string {
    let stringBuffer = "";
    if (deref(logRecord).getSourceClassName() !== null) {
      stringBuffer += deref(logRecord).getSourceClassName();
    } else {
      stringBuffer += String(deref(logRecord).getLoggerName());
    }
    if (deref(logRecord).getSourceMethodName() !== null) {
      stringBuffer += " ";
      stringBuffer += deref(logRecord).getSourceMethodName();
    }
    stringBuffer += " ";
    const string = this.formatMessage(deref(logRecord));
    stringBuffer += deref(logRecord).getLevel().getLocalizedName();
    stringBuffer += ": ";
    stringBuffer += String(string);
    stringBuffer += String(this.mLineSeparator);
    return stringBuffer;
  }
}

registerClass(ADLSimpleFormatter);
