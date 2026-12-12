/*
 * The Apache Software License, Version 1.1
 *
 *
 * Copyright (c) 1999-2002 The Apache Software Foundation.  All rights 
 * reserved.
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions
 * are met:
 *
 * 1. Redistributions of source code must retain the above copyright
 *    notice, this list of conditions and the following disclaimer. 
 *
 * 2. Redistributions in binary form must reproduce the above copyright
 *    notice, this list of conditions and the following disclaimer in
 *    the documentation and/or other materials provided with the
 *    distribution.
 *
 * 3. The end-user documentation included with the redistribution,
 *    if any, must include the following acknowledgment:  
 *       "This product includes software developed by the
 *        Apache Software Foundation (http://www.apache.org/)."
 *    Alternately, this acknowledgment may appear in the software itself,
 *    if and wherever such third-party acknowledgments normally appear.
 *
 * 4. The names "Xerces" and "Apache Software Foundation" must
 *    not be used to endorse or promote products derived from this
 *    software without prior written permission. For written 
 *    permission, please contact apache@apache.org.
 *
 * 5. Products derived from this software may not be called "Apache",
 *    nor may "Apache" appear in their name, without prior written
 *    permission of the Apache Software Foundation.
 *
 * THIS SOFTWARE IS PROVIDED ``AS IS'' AND ANY EXPRESSED OR IMPLIED
 * WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES
 * OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED.  IN NO EVENT SHALL THE APACHE SOFTWARE FOUNDATION OR
 * ITS CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
 * SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT
 * LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF
 * USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
 * ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT
 * OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF
 * SUCH DAMAGE.
 * ====================================================================
 *
 * This software consists of voluntary contributions made by many
 * individuals on behalf of the Apache Software Foundation and was
 * originally based on software copyright (c) 1999, International
 * Business Machines, Inc., http://www.ibm.com.  For more
 * information on the Apache Software Foundation, please see
 * <http://www.apache.org/>.
 */
// Derived from Apache Xerces-J 2.1.0, under the license above: translated to TypeScript, so changed from
// the original. License: third-party/xerces-j-2.1.0/LICENSE; see NOTICE.
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/ObjectFactory.java,
// checked against CFR's text and the bytecode (javap -c -p).
//
// @port java:org.apache.xerces.util.ObjectFactory
// @port java:org.apache.xerces.util.ObjectFactory$ConfigurationError
//
// Whole: every member the slice reaches (ledger/xerces-slice.json). ObjectFactory$ConfigurationError's
// getException is not in the slice, so not translated.
//
// Makes the object a factory id names, a class name looked up in order: the system property the id names; the
// id's entry in <java.home>/lib/propertiesFilename; the first line of META-INF/services/<id> from the context
// class loader, then from ObjectFactory's own; the fallback class name the caller gives. The class is loaded by
// the context class loader, or ObjectFactory's own when there is none or it does not find the class (except
// for a services entry's), and its no-argument constructor runs.
//
// Kept as the original has them: the properties file is the literal name "propertiesFilename", not
// jaxp.properties (Xerces's template left the variable's name in), and createObject's second parameter, the
// properties file name its caller means, is never read. debugPrintln is empty (DEBUG is a constant false, so
// javac dropped its body), but its arguments are still built; the port builds their text but leaves out the
// Class and ClassLoader they print (below).
import { JavaReaderBufferedReader } from "../../../../java/BufferedReader.ts";
import type { JavaClassLoaderObject, JavaClassObject } from "../../../../java/ClassLoader.ts";
import { registerClass } from "../../../../java/classes.ts";
import { JavaInputStreamReader } from "../../../../java/InputStreamReader.ts";
import { JavaFile, type JavaInputStream } from "../../../../java/io.ts";
import { JavaProperties } from "../../../../java/properties.ts";
import { caught, deref, isJava, JavaException } from "../../../../java/runtime.ts";
import { JavaClass } from "../../../../java/Thread.ts";
import { SecuritySupport } from "./SecuritySupport.ts";

export class ObjectFactory {
  static readonly $javaName: string = "org.apache.xerces.util.ObjectFactory";

  // @port java:org.apache.xerces.util.ObjectFactory#class$org$apache$xerces$util$ObjectFactory:Ljava/lang/Class;
  static class$org$apache$xerces$util$ObjectFactory: JavaClassObject | null = null;

  // @port java:org.apache.xerces.util.ObjectFactory#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): ObjectFactory {
    const o = new ObjectFactory();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.ObjectFactory#createObject(Ljava/lang/String;Ljava/lang/String;)Ljava/lang/Object;
  static createObject$SS(string: string | null, string2: string | null): unknown {
    return ObjectFactory.createObject$SSS(string, null, string2);
  }

  // @port java:org.apache.xerces.util.ObjectFactory#createObject(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)Ljava/lang/Object;
  static createObject$SSS(string: string | null, _string2: string | null, string3: string | null): unknown {
    ObjectFactory.debugPrintln("debug is on");
    const securitySupport = SecuritySupport.getInstance();
    const classLoader = ObjectFactory.findClassLoader();
    try {
      const string4 = deref(securitySupport).getSystemProperty(string);
      if (string4 !== null) {
        ObjectFactory.debugPrintln("found system property, value=" + string4);
        return ObjectFactory.newInstance(string4, classLoader, true);
      }
      // Dead in the original: no SecurityManager is installed (the Test Suite runs with full permissions, and the property is read inside doPrivileged).
      /* node:coverage ignore next */
    } catch (e) { caught(e, "SecurityException"); }
    try {
      const string5 = securitySupport!.getSystemProperty("java.home");
      const string6 = String(string5) + JavaFile.separator + "lib" + JavaFile.separator + "propertiesFilename";
      const fileInputStream = securitySupport!.getFileInputStream(JavaFile.new$S(string6));
      const properties = JavaProperties.new$();
      properties.load(fileInputStream);
      const string7 = properties.getProperty(string);
      if (string7 !== null) {
        ObjectFactory.debugPrintln("found in jaxp.properties, value=" + string7);
        return ObjectFactory.newInstance(string7, classLoader, true);
      }
    } catch (e) {
      caught(e, "Exception");
    }
    const object = ObjectFactory.findJarServiceProvider(string);
    if (object !== null) {
      return object;
    }
    if (string3 === null) {
      throw ObjectFactory$ConfigurationError.new$SO("Provider for " + String(string) + " cannot be found", null);
    }
    ObjectFactory.debugPrintln("using fallback, value=" + string3);
    return ObjectFactory.newInstance(string3, classLoader, true);
  }

  // @port java:org.apache.xerces.util.ObjectFactory#debugPrintln(Ljava/lang/String;)V
  private static debugPrintln(_string: string): void {
    // Empty in the original: DEBUG is a constant false, so javac left out the println.
  }

  // @port java:org.apache.xerces.util.ObjectFactory#findClassLoader()Ljava/lang/ClassLoader;
  static findClassLoader(): JavaClassLoaderObject | null {
    const securitySupport = SecuritySupport.getInstance();
    let classLoader = deref(securitySupport).getContextClassLoader();
    if (classLoader === null) {
      classLoader = (ObjectFactory.class$org$apache$xerces$util$ObjectFactory === null ? (ObjectFactory.class$org$apache$xerces$util$ObjectFactory = ObjectFactory.class$("org.apache.xerces.util.ObjectFactory")) : ObjectFactory.class$org$apache$xerces$util$ObjectFactory).getClassLoader();
    }
    return classLoader;
  }

  // @port java:org.apache.xerces.util.ObjectFactory#newInstance(Ljava/lang/String;Ljava/lang/ClassLoader;Z)Ljava/lang/Object;
  static newInstance(string: string | null, classLoader: JavaClassLoaderObject | null, bl: boolean): unknown {
    try {
      let class_: JavaClassObject;
      if (classLoader === null) {
        class_ = JavaClass.forName(string);
      } else {
        try {
          class_ = classLoader.loadClass(string);
        } catch (e) {
          const classNotFoundException = caught(e, "ClassNotFoundException");
          if (!bl) {
            throw classNotFoundException;
          }
          classLoader = (ObjectFactory.class$org$apache$xerces$util$ObjectFactory === null ? (ObjectFactory.class$org$apache$xerces$util$ObjectFactory = ObjectFactory.class$("org.apache.xerces.util.ObjectFactory")) : ObjectFactory.class$org$apache$xerces$util$ObjectFactory).getClassLoader();
          class_ = deref(classLoader).loadClass(string);
        }
      }
      const object = class_.newInstance();
      // The original appends the Class and the ClassLoader here (StringBuffer.append(Object)) for the empty
      // debugPrintln. Neither toString can throw (Class's names the class, the loader's is Object's, its class
      // name and identity hash), and the text is dropped, so the port leaves them out.
      ObjectFactory.debugPrintln("created new instance of " + " using ClassLoader: ");
      return object;
    } catch (e) {
      if (isJava(e, "ClassNotFoundException")) {
        throw ObjectFactory$ConfigurationError.new$SO("Provider " + String(string) + " not found", e as JavaException);
      }
      const exception = caught(e, "Exception");
      throw ObjectFactory$ConfigurationError.new$SO("Provider " + String(string) + " could not be instantiated: " + exception.toString(), exception);
    }
  }

  // @port java:org.apache.xerces.util.ObjectFactory#findJarServiceProvider(Ljava/lang/String;)Ljava/lang/Object;
  private static findJarServiceProvider(string: string | null): unknown {
    const securitySupport = SecuritySupport.getInstance();
    const string2 = "META-INF/services/" + String(string);
    let object: JavaInputStream | null = null;
    let classLoader = deref(securitySupport).getContextClassLoader();
    if (classLoader !== null) {
      object = securitySupport!.getResourceAsStream(classLoader, string2);
      if (object === null) {
        classLoader = (ObjectFactory.class$org$apache$xerces$util$ObjectFactory === null ? (ObjectFactory.class$org$apache$xerces$util$ObjectFactory = ObjectFactory.class$("org.apache.xerces.util.ObjectFactory")) : ObjectFactory.class$org$apache$xerces$util$ObjectFactory).getClassLoader();
        object = securitySupport!.getResourceAsStream(classLoader, string2);
      }
    } else {
      classLoader = (ObjectFactory.class$org$apache$xerces$util$ObjectFactory === null ? (ObjectFactory.class$org$apache$xerces$util$ObjectFactory = ObjectFactory.class$("org.apache.xerces.util.ObjectFactory")) : ObjectFactory.class$org$apache$xerces$util$ObjectFactory).getClassLoader();
      object = securitySupport!.getResourceAsStream(classLoader, string2);
    }
    if (object === null) {
      return null;
    }
    // The original appends the ClassLoader here for the empty debugPrintln (as in newInstance above).
    ObjectFactory.debugPrintln("found jar resource=" + string2 + " using ClassLoader: ");
    let bufferedReader: JavaReaderBufferedReader;
    try {
      bufferedReader = new JavaReaderBufferedReader(JavaInputStreamReader.new$OS(object, "UTF-8"));
      // Dead in the original: every Java 8 runtime supports UTF-8.
      /* node:coverage ignore next */
    } catch (e) { caught(e, "UnsupportedEncodingException"); bufferedReader = new JavaReaderBufferedReader(JavaInputStreamReader.new$O(object)); }
    let object2: string | null = null;
    try {
      object2 = bufferedReader.readLine();
      bufferedReader.close();
    } catch (e) {
      caught(e, "IOException");
      return null;
    }
    if (object2 !== null && !("" === object2)) {
      ObjectFactory.debugPrintln("found in resource, value=" + object2);
      return ObjectFactory.newInstance(object2, classLoader, false);
    }
    return null;
  }

  // @port java:org.apache.xerces.util.ObjectFactory#class$(Ljava/lang/String;)Ljava/lang/Class;
  static class$(string: string): JavaClassObject {
    try {
      return JavaClass.forName(string);
      // Dead in the original: javac passes the name of the class itself, which is always there.
      /* node:coverage ignore next */
    } catch (e) { const classNotFoundException = caught(e, "ClassNotFoundException"); throw new JavaException("NoClassDefFoundError", classNotFoundException.getMessage()); }
  }
}

/** ObjectFactory.ConfigurationError: the Error createObject and newInstance throw, holding the cause. */
export class ObjectFactory$ConfigurationError extends JavaException {
  static readonly $javaName: string = "org.apache.xerces.util.ObjectFactory$ConfigurationError";

  // @port java:org.apache.xerces.util.ObjectFactory$ConfigurationError#exception:Ljava/lang/Exception;
  private exception: JavaException | null = null;

  /** super(string): Error(String). */
  private constructor(message: string | null) {
    super("ObjectFactory$ConfigurationError", message);
  }

  // @port java:org.apache.xerces.util.ObjectFactory$ConfigurationError#<init>(Ljava/lang/String;Ljava/lang/Exception;)V
  protected init$SO(_string: string | null, exception: JavaException | null): void {
    // super(string) ran in the constructor, through new$SO.
    this.exception = exception;
  }
  static new$SO(string: string | null, exception: JavaException | null): ObjectFactory$ConfigurationError {
    const o = new ObjectFactory$ConfigurationError(string);
    o.init$SO(string, exception);
    return o;
  }
}

registerClass(ObjectFactory);
registerClass(ObjectFactory$ConfigurationError);
