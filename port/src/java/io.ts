/**
 * java.io, the parts ADL's translated classes reach so far.
 *
 * File.separator is "\": the suite runs on Windows (ADL's readme names Windows only), and the oracle
 * recorded the original there (jdk-oracle case "fileSeparator"), as system.ts takes "\r\n" for the line
 * separator. A host that ran the port elsewhere would still see the Windows value, as the suite's
 * behavior was defined and recorded on Windows.
 */
export const JavaFile = {
  separator: "\\",
} as const;
