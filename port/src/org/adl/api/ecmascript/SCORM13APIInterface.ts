// @port java:org.adl.api.ecmascript.SCORM13APIInterface
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/api/ecmascript/SCORM13APIInterface.java
// (Vineflower's text is the same). A Java interface: its eight abstract methods (javap: public abstract)
// are a TypeScript interface, which has no run-time form; an implementing class names it in `implements`.
// The SCORM 2004 API (named for its draft, "SCORM 1.3"): every argument and result is a String.

export interface SCORM13APIInterface {
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#Initialize(Ljava/lang/String;)Ljava/lang/String;
  Initialize(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#Terminate(Ljava/lang/String;)Ljava/lang/String;
  Terminate(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#GetValue(Ljava/lang/String;)Ljava/lang/String;
  GetValue(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#SetValue(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/String;
  SetValue(var1: string | null, var2: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#Commit(Ljava/lang/String;)Ljava/lang/String;
  Commit(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#GetLastError()Ljava/lang/String;
  GetLastError(): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#GetErrorString(Ljava/lang/String;)Ljava/lang/String;
  GetErrorString(var1: string | null): string | null;
  // @port java:org.adl.api.ecmascript.SCORM13APIInterface#GetDiagnostic(Ljava/lang/String;)Ljava/lang/String;
  GetDiagnostic(var1: string | null): string | null;
}
