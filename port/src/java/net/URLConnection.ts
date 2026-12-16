/**
 * What new URL(...).openConnection() gives (Java 8), as ADL's checkers use it: they cast it to HttpURLConnection and ask
 * getResponseCode(), to tell a tester whether a web address in a manifest answers.
 *
 * Opening connects to nothing. getResponseCode() sends the request, so it needs the network, which belongs to the host:
 * setHostNetwork gives the port something that answers for an address, and with none it is refused with a plain Error,
 * which no Java catch takes.
 * - An address with nothing between "//" and the path, or no "//", fails before the network, with the RuntimeException
 *   that Java makes of its proxy selector's IllegalArgumentException.
 * - One with a line feed after the host is a MalformedURLException. Java says so only once it is connected, so for a host
 *   that cannot be reached it gives another IOException; here the host is not asked.
 * - Nothing is recorded of the exceptions' messages past those: ADL's checkers show none.
 *
 * An ftp: address gives Java's FtpURLConnection, which is no HttpURLConnection: ADL's cast throws ClassCastException.
 *
 * Evidence: oracle/scenarios/required-files.ts, recorded on Java 8 with its HTTP sent to a proxy on the same machine.
 */
import { registerClass } from "../classes.ts";
import { deref, throwJava } from "../runtime.ts";
import type { JavaURL } from "../URL.ts";

/** The network, for a page or a test. */
export interface HostNetwork {
  /**
   * The HTTP status code that answers a GET of the address (no fragment, "/" for no path), or an IOException (throwJava)
   * when it cannot be reached. Redirects are followed first, as Java follows them: not to another protocol, where the
   * redirect's own code is the answer.
   */
  responseCode(address: string): number;
}

let network: HostNetwork | null = null;
export function setHostNetwork(n: HostNetwork | null): void {
  network = n;
}

/** java.net.URLConnection: what the cast to HttpURLConnection starts from. */
export abstract class JavaURLConnection {
  static readonly $javaName: string = "java.net.URLConnection";
}

/** java.net.HttpURLConnection, as Java's own http: and https: classes implement it. */
export class JavaHttpURLConnection extends JavaURLConnection {
  static override readonly $javaName: string = "java.net.HttpURLConnection";
  private readonly url: JavaURL;

  constructor(url: JavaURL) {
    super();
    this.url = url;
  }

  getResponseCode(): number {
    const protocol = this.url.getProtocol();
    const authority = this.url.getAuthority();
    if (authority === null || authority === "") throwJava("RuntimeException", `java.lang.IllegalArgumentException: protocol = ${protocol} host = null`);
    const file = deref(this.url.getFile());
    if (file.includes("\n")) throwJava("MalformedURLException", "Illegal character in URL");
    const address = `${protocol}://${authority}${file.startsWith("/") ? "" : "/"}${file}`;
    if (network === null) throw new Error(`HttpURLConnection.getResponseCode: ${address} needs the network, which no host gives (setHostNetwork)`);
    return network.responseCode(address);
  }
}

/** sun.net.www.protocol.ftp.FtpURLConnection, which ADL only fails to cast. */
export class JavaFtpURLConnection extends JavaURLConnection {
  static override readonly $javaName: string = "sun.net.www.protocol.ftp.FtpURLConnection";
}

export const isHttpURLConnection = (o: unknown): o is JavaHttpURLConnection => o instanceof JavaHttpURLConnection;

registerClass(JavaHttpURLConnection);
registerClass(JavaFtpURLConnection);
