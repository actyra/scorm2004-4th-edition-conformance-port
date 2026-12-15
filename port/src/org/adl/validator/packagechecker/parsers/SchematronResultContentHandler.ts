// @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/packagechecker/parsers/
// SchematronResultContentHandler.java (Vineflower agrees), read beside javap -c -p of the class in
// adlvalidator.jar on 2026-12-07.
//
// The SAX content handler that reads a Schematron validation report (SVRL): each "result" attribute of an
// svrl:successful-assert element holds "<message type>~<message text>", which becomes a ValidatorMessage in
// the list getResultMessages hands out (the handler's own list, not a copy). The parse that drives it is
// not ported here; its scenarios call the callbacks directly (src/java/sax.ts for the SAX types).
//
// Kept as the original has them, and recorded in the golden (oracle/golden/schematron-handler.json):
// - startElement compares the qualified name (the third argument) only, so a null one is a
//   NullPointerException, and so is a null qualified name of an attribute it reads, or a null value of a
//   "result" attribute (split).
// - A "result" value without "~" (or with nothing after it) is an ArrayIndexOutOfBoundsException at the
//   text, after the type has been looked up; one with more parts keeps the first two. split drops trailing
//   empty strings, so "ERROR~" has one part.
// - warning, error and fatalError print the exception's stack trace (its toString on System.err here, see
//   translation-conventions.md section 4 "printStackTrace") and go on; a null exception is a
//   NullPointerException.
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import { javaSplit } from "../../../../../java/regex.ts";
import { at, deref } from "../../../../../java/runtime.ts";
import { DefaultHandler } from "../../../../../java/sax.ts";
import type { JavaSAXParseException, JavaSaxAttributes } from "../../../../../java/sax.ts";
import { ValidatorMessage } from "../../util/ValidatorMessage.ts";

export class SchematronResultContentHandler extends DefaultHandler {
  static override readonly $javaName: string = "org.adl.validator.packagechecker.parsers.SchematronResultContentHandler";

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#mMessageList:Ljava/util/List;
  private mMessageList: JavaArrayList<ValidatorMessage> | null = null;

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#<init>()V
  private init$(): void {
    // super(): org.xml.sax.helpers.DefaultHandler
    this.mMessageList = JavaArrayList.new$<ValidatorMessage>();
  }
  static override new$(): SchematronResultContentHandler {
    const o = new SchematronResultContentHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#startElement(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;Lorg/xml/sax/Attributes;)V
  override startElement(_string: string | null, _string2: string | null, string3: string | null, attributes: JavaSaxAttributes | null): void {
    if (deref(string3) === "svrl:successful-assert" && attributes !== null) {
      const n = attributes.getLength();
      for (let i = 0; i < n; i++) {
        if (deref(attributes.getQName(i)) !== "result") continue;
        const stringArray = javaSplit(deref(attributes.getValue(i)), "~");
        deref(this.mMessageList).add(ValidatorMessage.new$IS(ValidatorMessage.findMessageType(at(stringArray, 0)), at(stringArray, 1)));
      }
    }
  }

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#getResultMessages()Ljava/util/List;
  getResultMessages(): JavaArrayList<ValidatorMessage> | null {
    return this.mMessageList;
  }

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#warning(Lorg/xml/sax/SAXParseException;)V
  override warning(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();
  }

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#error(Lorg/xml/sax/SAXParseException;)V
  override error(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();
  }

  // @port java:org.adl.validator.packagechecker.parsers.SchematronResultContentHandler#fatalError(Lorg/xml/sax/SAXParseException;)V
  override fatalError(sAXParseException: JavaSAXParseException | null): void {
    deref(sAXParseException).printStackTrace();
  }
}

registerClass(SchematronResultContentHandler);
