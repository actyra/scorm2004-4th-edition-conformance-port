/**
 * The JVM's default charset (Charset.defaultCharset(), from the property file.encoding when the JVM starts), a host
 * input: FileReader(File) and InputStreamReader(InputStream) decode with it. It is named as Charsets.ts names a
 * charset.
 *
 * It is "UTF-8" unless a host says otherwise, as the recorded call scenarios ran (oracle/run-oracle.ts). The Content
 * Package recordings ran with Cp1252, the default of a US-English Windows machine (docs/design/cp-xml.md section 5),
 * and it decides there how a manifest with no byte order mark is read, whatever encoding the manifest declares.
 *
 * chario.ts's FileWriter and FileReader, which the SCO test uses, are UTF-8 only; they refuse any other default, so a
 * host cannot mix the two unseen.
 */
let current = "UTF-8";

export function defaultCharset(): string {
  return current;
}

/** Sets the default charset, as a JVM started with that file.encoding has it. */
export function setDefaultCharset(name: string): void {
  current = name;
}

/** Refuses a default charset that a stand-in does not carry. */
export function requireUtf8Default(what: string): void {
  if (current !== "UTF-8") throw new Error(`${what} is not supported by the port with the default charset ${current}`);
}
