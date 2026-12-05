// @port java:org.adl.testsuite.util.TestSubjectData
// Translated from port/decompiled/cfr/testsuiteutil/org/adl/testsuite/util/TestSubjectData.java (the same
// class is in util.jar, byte-identical decompiled text; Vineflower agrees apart from local names and layout). What the tester
// entered about the product under test and the environment, kept in one shared instance made by the static
// initializer, and the lines the logs open with.
//
// Kept as the original has them: the constructor is public (javap), the implicit one, so other instances
// can be made, and getInstance always returns the first. The three environment lines' message types start
// at 13 and can be set to anything. sendToDetailedLog opens with type 10 where sendToSummaryLog and
// getPreliminaryInfo use 13; sendToSummaryLog ends with a type 16 "HR" line, and getPreliminaryInfo with
// the LearnerInfo header (type 0). The String argument names the kind of product in three of the lines
// (TIDProd, TIDVers, TIDVend); the date line does not use it.
import { DetailedLogMessageCollection } from "../../logging/DetailedLogMessageCollection.ts";
import { SummaryLogMessageCollection } from "../../logging/SummaryLogMessageCollection.ts";
import { LogMessage } from "../../util/LogMessage.ts";
import { Messages } from "../../util/Messages.ts";
import { deref } from "../../../../java/runtime.ts";
import { registerClass } from "../../../../java/classes.ts";

export class TestSubjectData {
  static readonly $javaName: string = "org.adl.testsuite.util.TestSubjectData";

  // @port java:org.adl.testsuite.util.TestSubjectData#M_INSTANCE:Lorg/adl/testsuite/util/TestSubjectData;
  private static M_INSTANCE: TestSubjectData | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mTestSubject:Ljava/lang/String;
  private mTestSubject: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mCurOS:Ljava/lang/String;
  private mCurOS: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mOSMsgType:I
  private mOSMsgType: number = 0;
  // @port java:org.adl.testsuite.util.TestSubjectData#mCurJRE:Ljava/lang/String;
  private mCurJRE: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mJREMsgType:I
  private mJREMsgType: number = 0;
  // @port java:org.adl.testsuite.util.TestSubjectData#mCurBrow:Ljava/lang/String;
  private mCurBrow: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mBrowMsgType:I
  private mBrowMsgType: number = 0;
  // @port java:org.adl.testsuite.util.TestSubjectData#mDate:Ljava/lang/String;
  private mDate: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mProduct:Ljava/lang/String;
  private mProduct: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mVersion:Ljava/lang/String;
  private mVersion: string | null = null;
  // @port java:org.adl.testsuite.util.TestSubjectData#mVendor:Ljava/lang/String;
  private mVendor: string | null = null;

  // @port java:org.adl.testsuite.util.TestSubjectData#<clinit>()V
  static $clinit(): void {
    TestSubjectData.M_INSTANCE = TestSubjectData.new$();
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#<init>()V
  private init$(): void {
    // super(): java.lang.Object
    this.mTestSubject = "";
    this.mCurOS = "";
    this.mOSMsgType = 13;
    this.mCurJRE = "";
    this.mJREMsgType = 13;
    this.mCurBrow = "";
    this.mBrowMsgType = 13;
    this.mDate = "";
    this.mProduct = "";
    this.mVersion = "";
    this.mVendor = "";
  }
  static new$(): TestSubjectData {
    const o = new TestSubjectData();
    o.init$();
    return o;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getInstance()Lorg/adl/testsuite/util/TestSubjectData;
  static getInstance(): TestSubjectData | null {
    return TestSubjectData.M_INSTANCE;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getCurrentBrowser()Ljava/lang/String;
  getCurrentBrowser(): string | null {
    return this.mCurBrow;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setCurrentBrowser(Ljava/lang/String;)V
  setCurrentBrowser(string: string | null): void {
    this.mCurBrow = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getCurrentJRE()Ljava/lang/String;
  getCurrentJRE(): string | null {
    return this.mCurJRE;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setCurrentJRE(Ljava/lang/String;)V
  setCurrentJRE(string: string | null): void {
    this.mCurJRE = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getCurrentOS()Ljava/lang/String;
  getCurrentOS(): string | null {
    return this.mCurOS;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setCurrentOS(Ljava/lang/String;)V
  setCurrentOS(string: string | null): void {
    this.mCurOS = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getOSMsgType()I
  getOSMsgType(): number {
    return this.mOSMsgType;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setOSMsgType(I)V
  setOSMsgType(n: number): void {
    this.mOSMsgType = n;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getJREMsgType()I
  getJREMsgType(): number {
    return this.mJREMsgType;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setJREMsgType(I)V
  setJREMsgType(n: number): void {
    this.mJREMsgType = n;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getBrowMsgType()I
  getBrowMsgType(): number {
    return this.mBrowMsgType;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setBrowMsgType(I)V
  setBrowMsgType(n: number): void {
    this.mBrowMsgType = n;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getDate()Ljava/lang/String;
  getDate(): string | null {
    return this.mDate;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setDate(Ljava/lang/String;)V
  setDate(string: string | null): void {
    this.mDate = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getProduct()Ljava/lang/String;
  getProduct(): string | null {
    return this.mProduct;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setProduct(Ljava/lang/String;)V
  setProduct(string: string | null): void {
    this.mProduct = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getTestSubject()Ljava/lang/String;
  getTestSubject(): string | null {
    return this.mTestSubject;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setTestSubject(Ljava/lang/String;)V
  setTestSubject(string: string | null): void {
    this.mTestSubject = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getVendor()Ljava/lang/String;
  getVendor(): string | null {
    return this.mVendor;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setVendor(Ljava/lang/String;)V
  setVendor(string: string | null): void {
    this.mVendor = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getVersion()Ljava/lang/String;
  getVersion(): string | null {
    return this.mVersion;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#setVersion(Ljava/lang/String;)V
  setVersion(string: string | null): void {
    this.mVersion = string;
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#sendToDetailedLog(Ljava/lang/String;)V
  sendToDetailedLog(string: string | null): void {
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$S("TestEnvInfo.header")));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(this.mOSMsgType, this.mCurOS));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(this.mJREMsgType, this.mCurJRE));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(this.mBrowMsgType, this.mCurBrow));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, ""));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$S("TestSubjectData.TIDTitle")));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$SS("TestSubjectData.TIDDate", this.mDate)));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDProd", string, this.mProduct)));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVers", string, this.mVersion)));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVend", string, this.mVendor)));
    DetailedLogMessageCollection.getInstance().addMessage(LogMessage.new$IS(10, ""));
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#sendToSummaryLog(Ljava/lang/String;)V
  sendToSummaryLog(string: string | null): void {
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(13, Messages.getString$S("TestEnvInfo.header")));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(this.mOSMsgType, this.mCurOS));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(this.mJREMsgType, this.mCurJRE));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(this.mBrowMsgType, this.mCurBrow));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, ""));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, Messages.getString$S("TestSubjectData.TIDTitle")));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, Messages.getString$SS("TestSubjectData.TIDDate", this.mDate)));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDProd", string, this.mProduct)));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVers", string, this.mVersion)));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVend", string, this.mVendor)));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(10, ""));
    deref(SummaryLogMessageCollection.getInstance()).addMessage(LogMessage.new$IS(16, "HR"));
  }

  // @port java:org.adl.testsuite.util.TestSubjectData#getPreliminaryInfo(Ljava/lang/String;)[Lorg/adl/util/LogMessage;
  getPreliminaryInfo(string: string | null): (LogMessage | null)[] {
    const logMessageArray: (LogMessage | null)[] = [
      LogMessage.new$IS(13, Messages.getString$S("TestEnvInfo.header")),
      LogMessage.new$IS(this.mOSMsgType, this.mCurOS),
      LogMessage.new$IS(this.mJREMsgType, this.mCurJRE),
      LogMessage.new$IS(this.mBrowMsgType, this.mCurBrow),
      LogMessage.new$IS(10, ""),
      LogMessage.new$IS(10, Messages.getString$S("TestSubjectData.TIDTitle")),
      LogMessage.new$IS(10, Messages.getString$SS("TestSubjectData.TIDDate", this.mDate)),
      LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDProd", string, this.mProduct)),
      LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVers", string, this.mVersion)),
      LogMessage.new$IS(10, Messages.getString$SSS("TestSubjectData.TIDVend", string, this.mVendor)),
      LogMessage.new$IS(10, ""),
      LogMessage.new$IS(0, Messages.getString$S("LearnerInfo.header")),
    ];
    return logMessageArray;
  }
}

registerClass(TestSubjectData);
