// @port java:org.adl.api.ecmascript.SCORM12APIInterface
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/api/ecmascript/SCORM12APIInterface.java
// (Vineflower's text is the same). A Java interface: its eight abstract methods (javap: public abstract)
// are a TypeScript interface, which has no run-time form; an implementing class names it in `implements`.
// The SCORM 1.2 API: every argument and result is a String.

export interface SCORM12APIInterface {
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSInitialize(Ljava/lang/String;)Ljava/lang/String;
  LMSInitialize(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSFinish(Ljava/lang/String;)Ljava/lang/String;
  LMSFinish(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSGetValue(Ljava/lang/String;)Ljava/lang/String;
  LMSGetValue(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSSetValue(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  LMSSetValue(var1: string | null, var2: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSCommit(Ljava/lang/String;)Ljava/lang/String;
  LMSCommit(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSGetLastError()Ljava/lang/String;
  LMSGetLastError(): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSGetErrorString(Ljava/lang/String;)Ljava/lang/String;
  LMSGetErrorString(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM12APIInterface#LMSGetDiagnostic(Ljava/lang/String;)Ljava/lang/String;
  LMSGetDiagnostic(var1: string | null): string | null;
}
