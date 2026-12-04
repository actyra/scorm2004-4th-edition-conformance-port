// @port java:org.adl.datamodels.Children
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/Children.java, read beside Vineflower
// (the same control flow in every method).
// The value of a _children request: the element's child bindings, comma-separated.
//
// mChildrenList holds Strings (translation-conventions.md section 4, "Casts", site C7): the class keeps the
// Vector it is given, and its only callers in the ADL jars, SCORM_2004_DMElement and
// SCORM_2004_NAV_DMElement processRequest, pass their mChildrenBindings, the descriptor bindings.
//
// Kept as the original has them:
// - The data models use Children(Vector), so mRandomize keeps its initializer, true: getValue() lists the
//   children in a random order drawn from an unseeded java.util.Random (src/java/Random.ts). It draws
//   nextInt() until it hits an index it has not used, so it always ends with each child once.
// - The separator test is on the text so far being empty, so a first child of "" is followed by no comma.
// - equals() wants the same children in any order, each once, compared after trim(); a repeated name
//   stops the match (9502). A token with no value throws NullPointerException from StringTokenizer.
import { DMElement } from "./DMElement.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { DMRequest } from "./DMRequest.ts";
import type { RequestToken } from "./RequestToken.ts";
import { JavaRandom } from "../../../java/Random.ts";
import { JavaVector, StringTokenizer, deref, javaTrim, throwJava } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class Children extends DMElement {
  static override readonly $javaName: string = "org.adl.datamodels.Children";

  // @port java:org.adl.datamodels.Children#mBinding:Ljava/lang/String;
  private mBinding$$Children: string | null = null;
  // @port java:org.adl.datamodels.Children#mChildrenList:Ljava/util/Vector;
  private mChildrenList: JavaVector<string | null> | null = null;
  // @port java:org.adl.datamodels.Children#mRandomize:Z
  private mRandomize: boolean = false;

  // @port java:org.adl.datamodels.Children#<init>(Ljava/util/Vector;Z)V
  protected init$OZ(vector: JavaVector<string | null> | null, bl: boolean): void {
    super.init$();
    this.mBinding$$Children = "_children";
    this.mChildrenList = null;
    this.mRandomize = true;
    if (deref(vector).size() <= 0) {
      throwJava("IllegalArgumentException", "No Children Specified");
    }
    this.mChildrenList = vector;
    this.mRandomize = bl;
  }
  static new$OZ(vector: JavaVector<string | null> | null, bl: boolean): Children {
    const o = new Children();
    o.init$OZ(vector, bl);
    return o;
  }

  // @port java:org.adl.datamodels.Children#<init>(Ljava/util/Vector;)V
  protected init$O(vector: JavaVector<string | null> | null): void {
    super.init$();
    this.mBinding$$Children = "_children";
    this.mChildrenList = null;
    this.mRandomize = true;
    if (deref(vector).size() <= 0) {
      throwJava("IllegalArgumentException", "No Children Specified");
    }
    this.mChildrenList = vector;
  }
  static new$O(vector: JavaVector<string | null> | null): Children {
    const o = new Children();
    o.init$O(vector);
    return o;
  }

  // @port java:org.adl.datamodels.Children#equals(Lorg/adl/datamodels/RequestToken;Z)I
  equals$OZ(requestToken: RequestToken | null, bl: boolean): number {
    let n = 9500;
    if (requestToken !== null) {
      if (requestToken.getDelimiterCount() === 0) {
        n = 9501;
        const stringTokenizer = new StringTokenizer(requestToken.getValue(), ",");
        const list = this.mChildrenList!;
        if (stringTokenizer.countTokens() === list.size()) {
          let n2: number;
          const vector = new JavaVector<boolean>();
          for (n2 = 0; n2 < list.size(); ++n2) {
            vector.add(false); // new Boolean(false)
          }
          n2 = 1;
          while (stringTokenizer.hasMoreTokens() && n2 !== 0) {
            const string = stringTokenizer.nextToken();
            n2 = 0;
            for (let i = 0; i < list.size(); ++i) {
              const string2 = list.elementAt(i);
              if (!(javaTrim(string) === javaTrim(deref(string2)))) continue;
              let bl2 = vector.elementAt(i);
              if (bl2) break;
              vector.setElementAt(true, i); // new Boolean(true)
              n2 = 1;
              bl2 = vector.elementAt(i);
              break;
            }
            if (n2 !== 0) continue;
            n = 9502;
            break;
          }
          if (n !== 9502) {
            for (let i = 0; i < list.size(); ++i) {
              const bl3 = vector.elementAt(i);
              // Dead in the original: the token loop ends without 9502 only after every one of the size() tokens has turned a distinct entry from false to true (an entry already true ends the match), so none is false here. Written as Vineflower has it: if (!var13) { var3 = 9502; break; }.
              /* node:coverage ignore next */
              if (!bl3) { n = 9502; break; }
            }
          }
        } else {
          n = 9502;
        }
      } else {
        n = 9502;
      }
    }
    return n;
  }

  // @port java:org.adl.datamodels.Children#getDMElementBindingString()Ljava/lang/String;
  override getDMElementBindingString(): string | null {
    return this.mBinding$$Children;
  }

  // @port java:org.adl.datamodels.Children#getValue(Lorg/adl/datamodels/RequestToken;ZZLorg/adl/datamodels/DMProcessingInfo;)I
  getValue(requestToken: RequestToken | null, bl: boolean, bl2: boolean, dMProcessingInfo: DMProcessingInfo | null): number {
    const info = deref(dMProcessingInfo);
    const list = this.mChildrenList!;
    info.mValue = ""; // new String("")
    if (this.mRandomize) {
      const random = new JavaRandom();
      let n = -1;
      let n2 = -1;
      const vector = new JavaVector<number>();
      let bl3 = false;
      for (let i = 0; i < list.size(); ++i) {
        bl3 = false;
        while (!bl3) {
          n = random.nextInt();
          n2 = Math.abs(n % list.size());
          const n3 = vector.indexOf(n2); // new Integer(n2)
          if (n3 !== -1) continue;
          vector.add(n2);
          if (info.mValue === "") {
            info.mValue = info.mValue + list.elementAt(n2);
          } else {
            info.mValue = info.mValue + ",";
            info.mValue = info.mValue + list.elementAt(n2);
          }
          bl3 = true;
        }
      }
    } else {
      for (let i = 0; i < list.size(); ++i) {
        if (info.mValue === "") {
          info.mValue = info.mValue + list.elementAt(i);
          continue;
        }
        info.mValue = info.mValue + ",";
        info.mValue = info.mValue + list.elementAt(i);
      }
    }
    return 0;
  }

  // @port java:org.adl.datamodels.Children#processRequest(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  processRequest(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    n = deref(dMRequest).hasMoreTokens() ? 401 : 9001;
    return n;
  }

  // @port java:org.adl.datamodels.Children#setValue(Lorg/adl/datamodels/RequestToken;Z)I
  setValue(requestToken: RequestToken | null, bl: boolean): number {
    return 2000;
  }

  // @port java:org.adl.datamodels.Children#validate(Lorg/adl/datamodels/RequestToken;)I
  validate(requestToken: RequestToken | null): number {
    return 0;
  }
}

registerClass(Children);
