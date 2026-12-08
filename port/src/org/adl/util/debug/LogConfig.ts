// @port java:org.adl.util.debug.LogConfig
// Translated from port/decompiled/vineflower/debug/org/adl/util/debug/LogConfig.java, read beside javap -c -p
// of the class in debug.jar on 2026-12-07; the locals keep Vineflower's names. CFR agrees on every statement
// but merges one reused local slot (the properties file's FileInputStream, each ConsoleHandler and each log
// path) into an Object local with casts; the bytecode has no checkcast (javap), so the port keeps
// Vineflower's typed locals and has no cast site. The exception table: readConfiguration's IOException and
// SecurityException handlers (javap 36-43); FileNotFoundException, IOException and SecurityException around
// everything from the FileInputStream to its close (330-569); one IOException handler around each of the six
// FileHandler blocks.
//
// The debug logging switchboard that ContentPackageDriver, LMSTestApplet and SCORTEDriver call with the
// install folder: it points java.util.logging.config.file at <folder>\config\adllog.properties and asks
// LogManager to read it, then reads the same file's 24 print and timestamp flags itself and gives each of its
// six loggers a ConsoleHandler and a FileHandler (<folder>\config\debug_<logger>.log, appending when the
// argument says so) as the flags ask, each with SimpleFormatter (timestamps) or ADLSimpleFormatter.
//
// Kept as the original has them, and recorded in the golden (oracle/golden/log-config.json):
// - The flags start as "" (new String()), so a file that cannot be opened leaves every switch off; a file
//   that lacks a key leaves that flag null, and its equalsIgnoreCase throws NullPointerException out of
//   configure, after the handlers of the loggers before it were added.
// - A FileHandler that cannot be made prints "Handler IOException Error ..." and leaves the logger without
//   it; a lock it took stays held (src/java/logging.ts), so a later configure numbers its log.
// - The stream is not closed when load or a getProperty throws.
// - The config path is built with "\\" and the log paths with File.separator.
//
// What the call scenarios exercise of readConfiguration: the oracle's harness sets
// java.util.logging.config.class to java.lang.Object, which makes readConfiguration read nothing (so its
// capture survives), and the replay does the same (test/lib/call-replay.ts). The scenarios marked
// readsLogConfig clear it, so LogManager reads the file as in the Test Suite: the Test Suite's own
// adllog.properties (its ConsoleHandler level SEVERE), a missing file (readConfiguration's IOException
// handler) and a second configure, whose reset closes the first one's handlers; they have no log steps.
// The properties read's IOException handler, which only a failing disk reaches, is port-only
// (test/log-config-faults.test.ts). What a ConsoleHandler prints (System.err) is not recorded, nor what
// SimpleFormatter writes (the oracle's LogRecord time is the real clock); handlers steps record which
// handlers, formatters and levels configure chose.
import { registerClass } from "../../../../java/classes.ts";
import { JavaFile, JavaFileInputStream } from "../../../../java/io.ts";
import { ConsoleHandler, FileHandler, LogManager, Logger, SimpleFormatter } from "../../../../java/logging.ts";
import { JavaProperties } from "../../../../java/properties.ts";
import { asJava, caught, deref, isJava, javaValueOf } from "../../../../java/runtime.ts";
import { javaEqualsIgnoreCase } from "../../../../java/casing.ts";
import { System } from "../../../../java/system.ts";
import { ADLSimpleFormatter } from "./ADLSimpleFormatter.ts";

export class LogConfig {
  static readonly $javaName: string = "org.adl.util.debug.LogConfig";

  // @port java:org.adl.util.debug.LogConfig#mLogManager:Ljava/util/logging/LogManager;
  mLogManager: LogManager | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerTestSuite:Ljava/util/logging/Logger;
  mLoggerTestSuite: Logger | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerSequencer:Ljava/util/logging/Logger;
  mLoggerSequencer: Logger | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerSampleRTE:Ljava/util/logging/Logger;
  mLoggerSampleRTE: Logger | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerValidator:Ljava/util/logging/Logger;
  mLoggerValidator: Logger | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerDataModel:Ljava/util/logging/Logger;
  mLoggerDataModel: Logger | null = null;
  // @port java:org.adl.util.debug.LogConfig#mLoggerMisc:Ljava/util/logging/Logger;
  mLoggerMisc: Logger | null = null;

  // @port java:org.adl.util.debug.LogConfig#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
    this.mLogManager = LogManager.getLogManager();
    this.mLoggerTestSuite = Logger.getLogger("org.adl.util.debug.testsuite");
    this.mLoggerSequencer = Logger.getLogger("org.adl.util.debug.sequencer");
    this.mLoggerSampleRTE = Logger.getLogger("org.adl.util.debug.samplerte");
    this.mLoggerValidator = Logger.getLogger("org.adl.util.debug.validator");
    this.mLoggerDataModel = Logger.getLogger("org.adl.util.debug.datamodel");
    this.mLoggerMisc = Logger.getLogger("org.adl.util.debug.misc");
  }
  static new$(): LogConfig {
    const o = new LogConfig();
    o.init$();
    return o;
  }

  // @port java:org.adl.util.debug.LogConfig#configure(Ljava/lang/String;Z)V
  configure(var1: string | null, var2: boolean): void {
    const var3 = "\\adllog.properties";
    const var4 = javaValueOf(var1) + "\\config" + var3;
    System.setProperty("java.util.logging.config.file", var4);

    try {
      deref(this.mLogManager).readConfiguration();
    } catch ($e) {
      if (isJava($e, "IOException")) {
        const var41 = deref(asJava($e));
        System.out.println("IOException Error: " + var41);
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so LogManager's control-permission check passes.
      /* node:coverage ignore next */
      } else { const var42 = caught($e, "SecurityException"); System.out.println("SecurityException Error: " + var42); }
    }

    const var5 = JavaProperties.new$();
    let var6: string | null = "";
    let var7: string | null = "";
    let var8: string | null = "";
    let var9: string | null = "";
    let var10: string | null = "";
    let var11: string | null = "";
    let var12: string | null = "";
    let var13: string | null = "";
    let var14: string | null = "";
    let var15: string | null = "";
    let var16: string | null = "";
    let var17: string | null = "";
    let var18: string | null = "";
    let var19: string | null = "";
    let var20: string | null = "";
    let var21: string | null = "";
    let var22: string | null = "";
    let var23: string | null = "";
    let var24: string | null = "";
    let var25: string | null = "";
    let var26: string | null = "";
    let var27: string | null = "";
    let var28: string | null = "";
    let var29: string | null = "";

    try {
      const var30 = JavaFileInputStream.new$S(var4);
      var5.load(var30);
      var6 = var5.getProperty("org.adl.util.debug.print.console.testsuite");
      var7 = var5.getProperty("org.adl.util.debug.timestamp.console.testsuite");
      var8 = var5.getProperty("org.adl.util.debug.print.file.testsuite");
      var9 = var5.getProperty("org.adl.util.debug.timestamp.file.testsuite");
      var10 = var5.getProperty("org.adl.util.debug.print.console.sequencer");
      var11 = var5.getProperty("org.adl.util.debug.timestamp.console.sequencer");
      var12 = var5.getProperty("org.adl.util.debug.print.file.sequencer");
      var13 = var5.getProperty("org.adl.util.debug.timestamp.file.sequencer");
      var14 = var5.getProperty("org.adl.util.debug.print.console.samplerte");
      var15 = var5.getProperty("org.adl.util.debug.timestamp.console.samplerte");
      var16 = var5.getProperty("org.adl.util.debug.print.file.samplerte");
      var17 = var5.getProperty("org.adl.util.debug.timestamp.file.samplerte");
      var18 = var5.getProperty("org.adl.util.debug.print.console.validator");
      var19 = var5.getProperty("org.adl.util.debug.timestamp.console.validator");
      var20 = var5.getProperty("org.adl.util.debug.print.file.validator");
      var21 = var5.getProperty("org.adl.util.debug.timestamp.file.validator");
      var22 = var5.getProperty("org.adl.util.debug.print.console.datamodel");
      var23 = var5.getProperty("org.adl.util.debug.timestamp.console.datamodel");
      var24 = var5.getProperty("org.adl.util.debug.print.file.datamodel");
      var25 = var5.getProperty("org.adl.util.debug.timestamp.file.datamodel");
      var26 = var5.getProperty("org.adl.util.debug.print.console.misc");
      var27 = var5.getProperty("org.adl.util.debug.timestamp.console.misc");
      var28 = var5.getProperty("org.adl.util.debug.print.file.misc");
      var29 = var5.getProperty("org.adl.util.debug.timestamp.file.misc");
      var30.close();
    } catch ($e) {
      if (isJava($e, "FileNotFoundException")) {
        const var38 = deref(asJava($e));
        System.out.println("FileNotFoundException " + var38);
      } else if (isJava($e, "IOException")) {
        const var39 = deref(asJava($e));
        System.out.println("IOException " + var39);
      // Dead in the original: the Test Suite runs with full permissions (design section 9), so opening and reading the file pass the permission checks.
      /* node:coverage ignore next */
      } else { const var40 = caught($e, "SecurityException"); System.out.println("SecurityException Error: " + var40); }
    }

    if (javaEqualsIgnoreCase(var6, "true")) {
      const var43 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var7, "true")) {
        var43.setFormatter(new SimpleFormatter());
      } else {
        var43.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerTestSuite).addHandler(var43);
    }

    if (javaEqualsIgnoreCase(var8, "true")) {
      try {
        // new String(): made and dropped.
        const var44 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_testsuite.log";
        const var31 = FileHandler.new$SZ(var44, var2);
        if (javaEqualsIgnoreCase(var9, "true")) {
          var31.setFormatter(new SimpleFormatter());
        } else {
          var31.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerTestSuite).addHandler(var31);
      } catch ($e) {
        const var37 = caught($e, "IOException");
        System.out.println("Handler IOException Error TestSuite: " + var37);
      }
    }

    if (javaEqualsIgnoreCase(var10, "true")) {
      const var45 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var11, "true")) {
        var45.setFormatter(new SimpleFormatter());
      } else {
        var45.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerSequencer).addHandler(var45);
    }

    if (javaEqualsIgnoreCase(var12, "true")) {
      try {
        // new String(): made and dropped.
        const var46 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_sequencer.log";
        const var55 = FileHandler.new$SZ(var46, var2);
        if (javaEqualsIgnoreCase(var13, "true")) {
          var55.setFormatter(new SimpleFormatter());
        } else {
          var55.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerSequencer).addHandler(var55);
      } catch ($e) {
        const var36 = caught($e, "IOException");
        System.out.println("Handler IOException Error Sequencer: " + var36);
      }
    }

    if (javaEqualsIgnoreCase(var14, "true")) {
      const var47 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var15, "true")) {
        var47.setFormatter(new SimpleFormatter());
      } else {
        var47.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerSampleRTE).addHandler(var47);
    }

    if (javaEqualsIgnoreCase(var16, "true")) {
      try {
        // new String(): made and dropped.
        const var48 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_samplerte.log";
        const var56 = FileHandler.new$SZ(var48, var2);
        if (javaEqualsIgnoreCase(var17, "true")) {
          var56.setFormatter(new SimpleFormatter());
        } else {
          var56.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerSampleRTE).addHandler(var56);
      } catch ($e) {
        const var35 = caught($e, "IOException");
        System.out.println("Handler IOException Error: " + var35);
      }
    }

    if (javaEqualsIgnoreCase(var18, "true")) {
      const var49 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var19, "true")) {
        var49.setFormatter(new SimpleFormatter());
      } else {
        var49.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerValidator).addHandler(var49);
    }

    if (javaEqualsIgnoreCase(var20, "true")) {
      try {
        // new String(): made and dropped.
        const var50 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_validator.log";
        const var57 = FileHandler.new$SZ(var50, var2);
        if (javaEqualsIgnoreCase(var21, "true")) {
          var57.setFormatter(new SimpleFormatter());
        } else {
          var57.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerValidator).addHandler(var57);
      } catch ($e) {
        const var34 = caught($e, "IOException");
        System.out.println("Handler IOException Error: " + var34);
      }
    }

    if (javaEqualsIgnoreCase(var22, "true")) {
      const var51 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var23, "true")) {
        var51.setFormatter(new SimpleFormatter());
      } else {
        var51.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerDataModel).addHandler(var51);
    }

    if (javaEqualsIgnoreCase(var24, "true")) {
      try {
        // new String(): made and dropped.
        const var52 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_datamodel.log";
        const var58 = FileHandler.new$SZ(var52, var2);
        if (javaEqualsIgnoreCase(var25, "true")) {
          var58.setFormatter(new SimpleFormatter());
        } else {
          var58.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerDataModel).addHandler(var58);
      } catch ($e) {
        const var33 = caught($e, "IOException");
        System.out.println("Handler IOException Error: " + var33);
      }
    }

    if (javaEqualsIgnoreCase(var26, "true")) {
      const var53 = ConsoleHandler.new$();
      if (javaEqualsIgnoreCase(var27, "true")) {
        var53.setFormatter(new SimpleFormatter());
      } else {
        var53.setFormatter(ADLSimpleFormatter.new$());
      }
      deref(this.mLoggerMisc).addHandler(var53);
    }

    if (javaEqualsIgnoreCase(var28, "true")) {
      try {
        // new String(): made and dropped.
        const var54 = javaValueOf(var1) + JavaFile.separator + "config" + JavaFile.separator + "debug_misc.log";
        const var59 = FileHandler.new$SZ(var54, var2);
        if (javaEqualsIgnoreCase(var29, "true")) {
          var59.setFormatter(new SimpleFormatter());
        } else {
          var59.setFormatter(ADLSimpleFormatter.new$());
        }
        deref(this.mLoggerMisc).addHandler(var59);
      } catch ($e) {
        const var32 = caught($e, "IOException");
        System.out.println("Handler IOException Error: " + var32);
      }
    }
  }
}

registerClass(LogConfig);
