// @port java:org.adl.datamodels.datatypes.URIValidator
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/datatypes/URIValidator.java.
// implements java.io.Serializable: a marker interface with no members.
//
// java.net.URI is port/src/java/net/URI.ts (JDK 8u's parser and equals). Profile site S8 reaches this
// class: S8a through compare (URI.equals), S8b through validate and compare (a NUL in the text).
import { DMTypeValidator } from "../DMTypeValidator.ts";
import { caught, javaSubstring, javaTrim } from "../../../../java/runtime.ts";
import type { JavaVector } from "../../../../java/runtime.ts";
import { URI } from "../../../../java/net/URI.ts";
import { registerClass } from "../../../../java/classes.ts";

export class URIValidator extends DMTypeValidator {
  static override readonly $javaName: string = "org.adl.datamodels.datatypes.URIValidator";

  // @port java:org.adl.datamodels.datatypes.URIValidator#mSPM:I
  private mSPM$$URIValidator: number = 0;

  // @port java:org.adl.datamodels.datatypes.URIValidator#<init>()V
  protected override init$(): void {
    super.init$();
    this.mSPM$$URIValidator = -1;
    this.mType = "URI";
  }
  static new$(): URIValidator {
    const o = new URIValidator();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.URIValidator#<init>(ILjava/lang/String;)V
  protected init$IS(n: number, string: string | null): void {
    super.init$();
    this.mSPM$$URIValidator = -1;
    this.mSPM$$URIValidator = n;
    this.mType = string;
  }
  static new$IS(n: number, string: string | null): URIValidator {
    const o = new URIValidator();
    o.init$IS(n, string);
    return o;
  }

  // @port java:org.adl.datamodels.datatypes.URIValidator#compare(Ljava/lang/String;Ljava/lang/String;Ljava/util/Vector;)Z
  override compare$SSO(string: string | null, string2: string | null, vector: JavaVector<unknown> | null): boolean {
    let bl = true;
    if (string === null || javaTrim(string) === "") {
      bl = false;
    } else if (string2 === null || javaTrim(string2) === "") {
      bl = false;
    } else {
      try {
        const uRI = URI.new$S(string);
        const uRI2 = URI.new$S(string2);
        bl = uRI.equals(uRI2);
      } catch ($e) {
        caught($e, "URISyntaxException");
        bl = false;
      }
    }
    return bl;
  }

  // @port java:org.adl.datamodels.datatypes.URIValidator#trunc(Ljava/lang/String;)Ljava/lang/String;
  override trunc(string: string | null): string | null {
    let string2 = string;
    if (this.mSPM$$URIValidator > 0 && string!.length > this.mSPM$$URIValidator) {
      string2 = javaSubstring(string2!, 0, this.mSPM$$URIValidator);
    }
    return string2;
  }

  // @port java:org.adl.datamodels.datatypes.URIValidator#validate(Ljava/lang/String;)I
  validate(string: string | null): number {
    let n = 0;
    if (string === null) {
      return 9001;
    }
    if (javaTrim(string) === "") {
      n = 406;
    } else {
      try {
        URI.new$S(string); // URI uRI = new URI(string): the object is not used again
        if (this.mSPM$$URIValidator > -1 && string.length > this.mSPM$$URIValidator) {
          n = 9002;
        }
      } catch ($e) {
        caught($e, "URISyntaxException");
        n = 406;
      }
    }
    return n;
  }
}

registerClass(URIValidator);
