// @port java:org.adl.validator.util.processor.FileHandler
// Translated from port/decompiled/cfr/adlvalidator/org/adl/validator/util/processor/FileHandler.java (Vineflower agrees
// apart from local names and layout; the exception table is the bytecode's). How the validator's checkers open a
// manifest: setupFileSource gives the InputSource their parsers read. ADLDOMParser has the same method under the same
// name, with a logger for this one's list of errors.
//
// Kept as the original has them:
// - A file with no byte order mark is read in the machine's default charset, whatever encoding it declares; one with a
//   mark is read line by line and joined with nothing between, so that every error in it is on line 1.
// - A file of one byte or none gives null, and no error message. An error gives an empty InputSource and a message.
// - A name that is no file is read as a URL only when it is longer than six characters and starts with "http:" or
//   "https:", in lower case.
// - Only the four exceptions below are caught: an IllegalArgumentException (an http: URL with no host) goes on to the
//   caller.
import { JavaReaderBufferedReader } from "../../../../../java/BufferedReader.ts";
import { registerClass } from "../../../../../java/classes.ts";
import { JavaArrayList } from "../../../../../java/collections.ts";
import { JavaInputStreamReader } from "../../../../../java/InputStreamReader.ts";
import { JavaFile, JavaFileInputStream } from "../../../../../java/io.ts";
import { JavaPushbackInputStream } from "../../../../../java/PushbackInputStream.ts";
import { asJava, caught, isJava, javaSubstring } from "../../../../../java/runtime.ts";
import { JavaInputSource } from "../../../../../java/sax.ts";
import { JavaStringBuffer } from "../../../../../java/StringBuffer.ts";
import { JavaStringReader } from "../../../../../java/StringReader.ts";
import { JavaURL } from "../../../../../java/URL.ts";

export class FileHandler {
  static readonly $javaName: string = "org.adl.validator.util.processor.FileHandler";

  // @port java:org.adl.validator.util.processor.FileHandler#ONE:I
  private static readonly ONE: number = 1;
  // @port java:org.adl.validator.util.processor.FileHandler#TWO:I
  private static readonly TWO: number = 2;
  // @port java:org.adl.validator.util.processor.FileHandler#THREE:I
  private static readonly THREE: number = 3;
  // @port java:org.adl.validator.util.processor.FileHandler#FOUR:I
  private static readonly FOUR: number = 4;
  // @port java:org.adl.validator.util.processor.FileHandler#FIVE:I
  private static readonly FIVE: number = 5;
  // @port java:org.adl.validator.util.processor.FileHandler#SIX:I
  private static readonly SIX: number = 6;
  // @port java:org.adl.validator.util.processor.FileHandler#EF:I
  private static readonly EF: number = 239;
  // @port java:org.adl.validator.util.processor.FileHandler#BB:I
  private static readonly BB: number = 187;
  // @port java:org.adl.validator.util.processor.FileHandler#FE:I
  private static readonly FE: number = 254;
  // @port java:org.adl.validator.util.processor.FileHandler#FF:I
  private static readonly FF: number = 255;
  // @port java:org.adl.validator.util.processor.FileHandler#BF:I
  private static readonly BF: number = 191;

  // @port java:org.adl.validator.util.processor.FileHandler#mErrorMessages:Ljava/util/List;
  mErrorMessages: JavaArrayList<string> = JavaArrayList.new$<string>();

  // @port java:org.adl.validator.util.processor.FileHandler#<init>()V
  private init$(): void {
    // super(): java.lang.Object, then the field initializer above
  }
  static new$(): FileHandler {
    const o = new FileHandler();
    o.init$();
    return o;
  }

  // @port java:org.adl.validator.util.processor.FileHandler#setupFileSource(Ljava/lang/String;)Lorg/xml/sax/InputSource;
  setupFileSource(string: string | null): JavaInputSource | null {
    let bl = true;
    let string2: string | null = null;
    try {
      const file = new JavaFile(string);
      if (file.isFile()) {
        let inputSource: JavaInputSource | null = null;
        bl = true;
        if (file.length() > 1n) {
          let n: number;
          const fileInputStream = JavaFileInputStream.new$File(file);
          const pushbackInputStream = JavaPushbackInputStream.new$OI(fileInputStream, 4);
          const byArray = new Int8Array(4);
          const n2 = pushbackInputStream.read$BII(byArray, 0, byArray.length);
          if (byArray[0] === -17 && byArray[1] === -69 && byArray[2] === -65) {
            string2 = "UTF-8";
            bl = false;
            n = n2 - 3;
          } else if (byArray[0] === -2 && byArray[1] === -1) {
            string2 = "UTF-16BE";
            bl = false;
            n = n2 - 2;
          } else if (byArray[0] === -1 && byArray[1] === -2) {
            string2 = "UTF-16LE";
            bl = false;
            n = n2 - 2;
          } else {
            n = n2;
          }
          if (n > 0) {
            pushbackInputStream.unread$BII(byArray, n2 - n, n);
          }
          if (bl) {
            const fileReader = JavaInputStreamReader.newFileReader$File(file);
            inputSource = JavaInputSource.new$Reader(fileReader);
          } else {
            const bufferedReader = new JavaReaderBufferedReader(JavaInputStreamReader.new$OS(pushbackInputStream, string2));
            const stringBuffer = JavaStringBuffer.new$();
            let string3: string | null = "";
            while ((string3 = bufferedReader.readLine()) !== null) {
              stringBuffer.append(string3);
            }
            bufferedReader.close();
            inputSource = JavaInputSource.new$Reader(JavaStringReader.new$S(stringBuffer.toString()));
            inputSource.setEncoding(string2);
          }
          pushbackInputStream.close();
          fileInputStream.close();
        }
        return inputSource;
      }
      if (string!.length > 6 && (javaSubstring(string!, 0, 5) === "http:" || javaSubstring(string!, 0, 6) === "https:")) {
        const uRL = JavaURL.new$S(string);
        const inputStream = uRL.openStream();
        const inputSource = JavaInputSource.new$InputStream(inputStream);
        return inputSource;
      }
      const string4 = "XML File: " + string + " is not a file or URL";
      this.mErrorMessages.add(string4);
    } catch ($e) {
      if (isJava($e, "NullPointerException")) {
        const string5 = "Null pointer exception" + asJava($e);
        this.mErrorMessages.add(string5);
      // Dead in the original: the Test Suite runs with full permissions, so no security manager refuses it a file.
      /* node:coverage ignore next */
      } else if (isJava($e, "SecurityException")) { const string6 = "Security Exception" + asJava($e); this.mErrorMessages.add(string6); } else if (isJava($e, "FileNotFoundException")) {
        const string7 = "File Not Found Exception" + asJava($e);
        this.mErrorMessages.add(string7);
      } else {
        const iOException = caught($e, "IOException");
        const string8 = "IO Exception" + iOException;
        this.mErrorMessages.add(string8);
      }
    }
    return JavaInputSource.new$();
  }

  // @port java:org.adl.validator.util.processor.FileHandler#getErrorMessages()Ljava/util/List;
  getErrorMessages(): JavaArrayList<string> {
    return this.mErrorMessages;
  }
}

registerClass(FileHandler);
