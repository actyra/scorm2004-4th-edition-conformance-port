// @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/checks/ManifestRootElementChecker.java.
// CFR's text loses the first value of mIMSManifestFile, the folder and the file name joined; Vineflower's and the bytecode
// have it. The checker that the manifest's root is IMSCP's <manifest>. It reads the file with JDOM (src/java/jdom.ts) and
// leaves the document in CheckerStateData as "manifestDOM".
//
// Kept as the original has them:
// - The joined name is decoded, so a folder or file whose own name has a percent escape is looked for under another.
//   With a bad escape the name is null, and the test stops with a message misspelled "ocurred". With fewer than two
//   characters after the "%" the constructor ends in a StringIndexOutOfBoundsException.
// - A file that cannot be read or parsed gets its message, and then the missing document is asked for its root: a
//   NullPointerException leaves check().
// - What JDOM itself refuses is an IllegalArgumentException, which is not caught here: it leaves check() too.
// - "manifestDOM" is reserved once set, even when it is null. A later check does not replace it.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaFileInputStream } from "../../../../../java/io.ts";
import { JdomSAXBuilder, type JdomDocument } from "../../../../../java/jdom.ts";
import { caught, deref, isJava, javaStringValueOf } from "../../../../../java/runtime.ts";
import { PackageChecker } from "../PackageChecker.ts";
import { CheckerStateData } from "../../util/CheckerStateData.ts";
import { Result } from "../../util/Result.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";
import { URIHandler } from "../../util/processor/URIHandler.ts";
// The class SAXParserFactory.newInstance() makes by name (src/java/jaxp.ts) must be loaded by then.
import "../../../../apache/xerces/jaxp/SAXParserFactoryImpl.ts";

export class ManifestRootElementChecker extends PackageChecker {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.checks.ManifestRootElementChecker";

  // @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker#mIMSManifestFile:Ljava/lang/String;
  private mIMSManifestFile$$ManifestRootElementChecker: string | null = null;
  // @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker#mBuilder:Lorg/jdom/input/SAXBuilder;
  private mBuilder: JdomSAXBuilder | null = null;

  // @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker#<init>()V
  protected override init$(): void {
    super.init$();
    this.mIMSManifestFile$$ManifestRootElementChecker = javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("rootDirectory"))) + javaStringValueOf(deref(CheckerStateData.getInstance().getObjectValue("xmlFileName")));
    this.mIMSManifestFile$$ManifestRootElementChecker = URIHandler.decode(this.mIMSManifestFile$$ManifestRootElementChecker, "UTF-16");
    this.mBuilder = JdomSAXBuilder.new$();
    this.mBuilder.setReuseParser(false);
    this.mResult = Result.new$();
    this.mResult.setPackageCheckerName("MANIFEST_ROOT_ELEMENT");
  }
  static new$(): ManifestRootElementChecker {
    const o = new ManifestRootElementChecker();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker#check()Lorg/adl/validator/util/Result;
  check(): Result | null {
    const mResult = deref(this.mResult);
    if (this.mIMSManifestFile$$ManifestRootElementChecker === null) {
      mResult.addOverallStatusMessage(ValidatorMessage.new$IS(3, "The error ocurred when attempting to validate the XML"));
      mResult.setPackageCheckerPassed(false);
      mResult.setTestStopped(true);
      return this.mResult;
    }
    const document = this.parseDocument(this.mIMSManifestFile$$ManifestRootElementChecker);
    CheckerStateData.getInstance().setObject("manifestDOM", document);
    CheckerStateData.getInstance().addReservedKey("manifestDOM");
    const element = deref(document).getRootElement();
    if (element.getName() === "manifest" && element.getNamespaceURI() === "http://www.imsglobal.org/xsd/imscp_v1p1") {
      mResult.setPackageCheckerPassed(true);
    } else {
      mResult.setTestStopped(true);
      mResult.setPackageCheckerPassed(false);
      let string = "";
      string = "The imsmanifest.xml file did not contain the root element that was expected. The root element of the imsmanifest.xml file was the <" + element.getName() + "> element from the " + element.getNamespaceURI() + " namespace. The <manifest> element from the http://www.imsglobal.org/xsd/imscp_v1p1 namespace was expected";
      let validatorMessage = ValidatorMessage.new$IS(3, string);
      mResult.addPackageCheckerMessage(validatorMessage);
      string = "Root Element Does Not Belong to the Expected Namespace";
      validatorMessage = ValidatorMessage.new$IS(3, string);
      mResult.addPackageCheckerMessage(validatorMessage);
      mResult.addOverallStatusMessage(validatorMessage);
    }
    return this.mResult;
  }

  // @port java:org.adl.validator.packagechecker.checks.ManifestRootElementChecker#parseDocument(Ljava/lang/String;)Lorg/jdom/Document;
  private parseDocument(string: string | null): JdomDocument | null {
    try {
      return this.mBuilder!.build(JavaFileInputStream.new$S(string));
    } catch ($e) {
      if (isJava($e, "IOException")) {
        const validatorMessage = ValidatorMessage.new$IS(3, "An IO error occurred while validating the Root Element of the Content Package");
        deref(this.mResult).addPackageCheckerMessage(validatorMessage);
        return null;
      }
      caught($e, "JDOMException");
      const validatorMessage = ValidatorMessage.new$IS(3, "A Parser error occurred while validating the Root Element of the Content Package");
      deref(this.mResult).addPackageCheckerMessage(validatorMessage);
      return null;
    }
  }
}

registerClass(ManifestRootElementChecker);
