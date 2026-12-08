// @port java:org.adl.datamodels.SCODataManager
// Translated from port/decompiled/cfr/cmidatamodel/org/adl/datamodels/SCODataManager.java. Compared with
// Vineflower (2026-12-06): the same statements; CFR folds equals, getValue, setValue and validate into one
// conditional expression each, Vineflower writes them as nested ifs, and the translation follows
// Vineflower's form (the same tests in the same order, each token read once).
// implements java.io.Serializable: a marker interface with no members.
// A SCO's data models, keyed by binding ("cmi", "adl"). Requests are routed by their first token.
//
// Kept as the original has them:
// - A request whose first token is null (getNextToken() past the end) throws NullPointerException at
//   getType(); DMInterface catches it and answers 9000.
// - addDM keeps the first model for a binding: a second addDM of the same type is ignored.
// - initialize() and terminate() visit the models in Hashtable order (src/java/Hashtable.ts) and ignore
//   their results.
// The casts `(DataModel) mDataModels.get(...)` and `(DataModel) enumeration.nextElement()` cannot fail:
// mDataModels is private and filled only by addDM, with DMFactory's models (translation-conventions.md
// section 4 "Casts", site C21).
import type { DataModel } from "./DataModel.ts";
import { DMFactory } from "./DMFactory.ts";
import type { DMProcessingInfo } from "./DMProcessingInfo.ts";
import type { DMRequest } from "./DMRequest.ts";
import { JavaHashtable } from "../../../java/Hashtable.ts";
import { deref } from "../../../java/runtime.ts";
import { registerClass } from "../../../java/classes.ts";

export class SCODataManager {
  static readonly $javaName: string = "org.adl.datamodels.SCODataManager";

  // @port java:org.adl.datamodels.SCODataManager#mDataModels:Ljava/util/Hashtable;
  private mDataModels: JavaHashtable<string | null, DataModel> | null = null;

  // @port java:org.adl.datamodels.SCODataManager#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mDataModels = null;
  }
  static new$(): SCODataManager {
    const o = new SCODataManager();
    o.init$();
    return o;
  }

  // @port java:org.adl.datamodels.SCODataManager#addDM(I)V
  addDM(n: number): void {
    const dataModel = DMFactory.createDM(n);
    if (dataModel !== null) {
      if (this.mDataModels === null) {
        this.mDataModels = new JavaHashtable<string | null, DataModel>();
        this.mDataModels.put(dataModel.getDMBindingString(), dataModel);
      } else {
        const dataModel2 = this.mDataModels.get(dataModel.getDMBindingString()); // (DataModel): site C21
        if (dataModel2 === null) {
          this.mDataModels.put(dataModel.getDMBindingString(), dataModel);
        }
      }
    }
  }

  // @port java:org.adl.datamodels.SCODataManager#equals(Lorg/adl/datamodels/DMRequest;)I
  equals$DMRequest(dMRequest: DMRequest | null): number {
    let n = 0;
    if (dMRequest !== null && this.mDataModels !== null) {
      const requestToken = dMRequest.getNextToken();
      if (deref(requestToken).getType() === 0) {
        const dataModel = this.mDataModels.get(requestToken!.getValue()); // (DataModel): site C21
        if (dataModel !== null) {
          n = dataModel.equals$DMRequest(dMRequest);
        } else {
          n = 401;
        }
      } else {
        n = 9000;
      }
    } else {
      n = 9001;
    }
    return n;
  }

  // @port java:org.adl.datamodels.SCODataManager#getDataModel(Ljava/lang/String;)Lorg/adl/datamodels/DataModel;
  getDataModel(string: string | null): DataModel | null {
    let dataModel: DataModel | null = null;
    if (this.mDataModels !== null) {
      dataModel = this.mDataModels.get(string); // (DataModel): site C21
    }
    return dataModel;
  }

  // @port java:org.adl.datamodels.SCODataManager#getValue(Lorg/adl/datamodels/DMRequest;Lorg/adl/datamodels/DMProcessingInfo;)I
  getValue(dMRequest: DMRequest | null, dMProcessingInfo: DMProcessingInfo | null): number {
    let n = 0;
    if (dMRequest !== null && this.mDataModels !== null) {
      const requestToken = dMRequest.getNextToken();
      if (deref(requestToken).getType() === 0) {
        const dataModel = this.mDataModels.get(requestToken!.getValue()); // (DataModel): site C21
        if (dataModel !== null) {
          n = dataModel.getValue(dMRequest, dMProcessingInfo);
        } else {
          n = 401;
        }
      } else {
        n = 9000;
      }
    } else {
      n = 9001;
    }
    return n;
  }

  // @port java:org.adl.datamodels.SCODataManager#initialize()V
  initialize(): void {
    if (this.mDataModels !== null) {
      const enumeration = this.mDataModels.elements();
      while (enumeration.hasMoreElements()) {
        const dataModel = enumeration.nextElement(); // (DataModel): site C21
        dataModel.initialize();
      }
    }
  }

  // @port java:org.adl.datamodels.SCODataManager#setValue(Lorg/adl/datamodels/DMRequest;)I
  setValue$O(dMRequest: DMRequest | null): number {
    return this.setValue$OZ(dMRequest, false);
  }

  // @port java:org.adl.datamodels.SCODataManager#setValue(Lorg/adl/datamodels/DMRequest;Z)I
  setValue$OZ(dMRequest: DMRequest | null, bl: boolean): number {
    let n = 0;
    if (dMRequest !== null && this.mDataModels !== null) {
      const requestToken = dMRequest.getNextToken();
      if (deref(requestToken).getType() === 0) {
        const dataModel = this.mDataModels.get(requestToken!.getValue()); // (DataModel): site C21
        if (dataModel !== null) {
          n = dataModel.setValue$OZ(dMRequest, bl);
        } else {
          n = 401;
        }
      } else {
        n = 9000;
      }
    } else {
      n = 9001;
    }
    return n;
  }

  // @port java:org.adl.datamodels.SCODataManager#terminate()V
  terminate(): void {
    if (this.mDataModels !== null) {
      const enumeration = this.mDataModels.elements();
      while (enumeration.hasMoreElements()) {
        const dataModel = enumeration.nextElement(); // (DataModel): site C21
        dataModel.terminate();
      }
    }
  }

  // @port java:org.adl.datamodels.SCODataManager#validate(Lorg/adl/datamodels/DMRequest;)I
  validate(dMRequest: DMRequest | null): number {
    let n = 0;
    if (dMRequest !== null && this.mDataModels !== null) {
      const requestToken = dMRequest.getNextToken();
      if (deref(requestToken).getType() === 0) {
        const dataModel = this.mDataModels.get(requestToken!.getValue()); // (DataModel): site C21
        if (dataModel !== null) {
          n = dataModel.validate(dMRequest);
        } else {
          n = 401;
        }
      } else {
        n = 9000;
      }
    } else {
      n = 9001;
    }
    return n;
  }
}

registerClass(SCODataManager);
