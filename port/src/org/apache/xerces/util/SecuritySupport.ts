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
// Translated from port/decompiled/vineflower/xercesImpl/org/apache/xerces/util/SecuritySupport.java,
// SecuritySupport12.java and SecuritySupport12$1 to $4, checked against CFR's text and the bytecode
// (javap -c -p).
//
// @port java:org.apache.xerces.util.SecuritySupport
// @port java:org.apache.xerces.util.SecuritySupport12
// @port java:org.apache.xerces.util.SecuritySupport12$1
// @port java:org.apache.xerces.util.SecuritySupport12$2
// @port java:org.apache.xerces.util.SecuritySupport12$3
// @port java:org.apache.xerces.util.SecuritySupport12$4
//
// Whole: every member of the six classes. One module for all of them, because SecuritySupport's static
// initializer makes a SecuritySupport12, its subclass: across two modules the import cycle would leave one
// class undefined while the other's module runs.
//
// What ObjectFactory asks of the host: the context class loader, a system property, a file, a loader's
// resource. SecuritySupport answers directly; SecuritySupport12, the one getInstance gives on any Java with
// java.security.AccessController (Java 2 on), asks inside AccessController.doPrivileged, so that an applet's
// permissions apply. The static initializer chooses between them.
import { javaSystemResourceAsStream, type JavaClassLoaderObject } from "../../../../java/ClassLoader.ts";
import { registerClass } from "../../../../java/classes.ts";
import { JavaFileInputStream, type JavaFile, type JavaInputStream } from "../../../../java/io.ts";
import { caught, deref } from "../../../../java/runtime.ts";
import { javaDoPrivileged, javaDoPrivilegedException, type JavaPrivilegedAction, type JavaPrivilegedActionException, type JavaPrivilegedExceptionAction } from "../../../../java/security.ts";
import { System } from "../../../../java/system.ts";
import { JavaClass, JavaThread } from "../../../../java/Thread.ts";

export class SecuritySupport {
  static readonly $javaName: string = "org.apache.xerces.util.SecuritySupport";

  // @port java:org.apache.xerces.util.SecuritySupport#securitySupport:Ljava/lang/Object;
  private static securitySupport: unknown = null;

  // @port java:org.apache.xerces.util.SecuritySupport#<clinit>()V
  static $clinit(): void {
    let object: SecuritySupport | null = null;
    try {
      JavaClass.forName("java.security.AccessController");
      object = SecuritySupport12.new$();
      // Dead in the original: Java 8 has java.security.AccessController, and SecuritySupport12() throws nothing.
      /* node:coverage ignore next */
    } catch (e) { caught(e, "Exception"); } finally {
      // Dead in the original: object is the SecuritySupport12 made above (the catch above is dead).
      /* node:coverage ignore next */
      if (object === null) { object = SecuritySupport.new$(); }
      SecuritySupport.securitySupport = object;
    }
  }

  // @port java:org.apache.xerces.util.SecuritySupport#<init>()V
  protected init$(): void {
    // super(): java.lang.Object
  }
  static new$(): SecuritySupport {
    const o = new SecuritySupport();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport#getInstance()Lorg/apache/xerces/util/SecuritySupport;
  static getInstance(): SecuritySupport | null {
    // (SecuritySupport) securitySupport: the static initializer stores a SecuritySupport, so the cast holds.
    return SecuritySupport.securitySupport as SecuritySupport | null;
  }

  // @port java:org.apache.xerces.util.SecuritySupport#getContextClassLoader()Ljava/lang/ClassLoader;
  getContextClassLoader(): JavaClassLoaderObject | null {
    return null;
  }

  // @port java:org.apache.xerces.util.SecuritySupport#getSystemProperty(Ljava/lang/String;)Ljava/lang/String;
  getSystemProperty(string: string | null): string | null {
    return System.getProperty(string);
  }

  // @port java:org.apache.xerces.util.SecuritySupport#getFileInputStream(Ljava/io/File;)Ljava/io/FileInputStream;
  getFileInputStream(file: JavaFile | null): JavaFileInputStream {
    return JavaFileInputStream.new$File(file);
  }

  // @port java:org.apache.xerces.util.SecuritySupport#getResourceAsStream(Ljava/lang/ClassLoader;Ljava/lang/String;)Ljava/io/InputStream;
  getResourceAsStream(classLoader: JavaClassLoaderObject | null, string: string): JavaInputStream | null {
    let inputStream: JavaInputStream | null;
    // Dead in the original: ObjectFactory, the one caller, passes a loader it tested for null, or its own class's, which is never null.
    /* node:coverage ignore next */
    if (classLoader === null) { inputStream = javaSystemResourceAsStream(string); } else {
      inputStream = classLoader.getResourceAsStream(string);
    }
    return inputStream;
  }
}

export class SecuritySupport12 extends SecuritySupport {
  static override readonly $javaName: string = "org.apache.xerces.util.SecuritySupport12";

  // @port java:org.apache.xerces.util.SecuritySupport12#<init>()V
  protected override init$(): void {
    super.init$();
  }
  static override new$(): SecuritySupport12 {
    const o = new SecuritySupport12();
    o.init$();
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12#getContextClassLoader()Ljava/lang/ClassLoader;
  override getContextClassLoader(): JavaClassLoaderObject | null {
    // (ClassLoader) doPrivileged(...): run() gives a loader or null.
    return javaDoPrivileged(SecuritySupport12$1.new$O(this)) as JavaClassLoaderObject | null;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12#getSystemProperty(Ljava/lang/String;)Ljava/lang/String;
  override getSystemProperty(string: string | null): string | null {
    // (String) doPrivileged(...): run() gives System.getProperty's answer.
    return javaDoPrivileged(SecuritySupport12$2.new$OS(this, string)) as string | null;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12#getFileInputStream(Ljava/io/File;)Ljava/io/FileInputStream;
  override getFileInputStream(file: JavaFile | null): JavaFileInputStream {
    try {
      // (FileInputStream) doPrivileged(...): run() gives a FileInputStream.
      return javaDoPrivilegedException(SecuritySupport12$3.new$OO(this, file)) as JavaFileInputStream;
    } catch (e) {
      const privilegedActionException = caught(e, "PrivilegedActionException") as JavaPrivilegedActionException;
      // (FileNotFoundException) getException(): the one checked exception FileInputStream(File) throws.
      throw privilegedActionException.getException();
    }
  }

  // @port java:org.apache.xerces.util.SecuritySupport12#getResourceAsStream(Ljava/lang/ClassLoader;Ljava/lang/String;)Ljava/io/InputStream;
  override getResourceAsStream(classLoader: JavaClassLoaderObject | null, string: string): JavaInputStream | null {
    // (InputStream) doPrivileged(...): run() gives a stream or null.
    return javaDoPrivileged(SecuritySupport12$4.new$OOS(this, classLoader, string)) as JavaInputStream | null;
  }
}

/** SecuritySupport12$1: getContextClassLoader's action. */
export class SecuritySupport12$1 implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.apache.xerces.util.SecuritySupport12$1";

  // @port java:org.apache.xerces.util.SecuritySupport12$1#this$0:Lorg/apache/xerces/util/SecuritySupport12;
  protected this$0: SecuritySupport12 | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$1#<init>(Lorg/apache/xerces/util/SecuritySupport12;)V
  protected init$O(securitySupport12: SecuritySupport12 | null): void {
    this.this$0 = securitySupport12;
    // super(): java.lang.Object
  }
  static new$O(securitySupport12: SecuritySupport12 | null): SecuritySupport12$1 {
    const o = new SecuritySupport12$1();
    o.init$O(securitySupport12);
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12$1#run()Ljava/lang/Object;
  run(): unknown {
    let classLoader: JavaClassLoaderObject | null = null;
    try {
      classLoader = JavaThread.currentThread().getContextClassLoader();
      // Dead in the original: no SecurityManager is installed, so the context loader may be read.
      /* node:coverage ignore next */
    } catch (e) { caught(e, "SecurityException"); }
    return classLoader;
  }
}

/** SecuritySupport12$2: getSystemProperty's action. */
export class SecuritySupport12$2 implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.apache.xerces.util.SecuritySupport12$2";

  // @port java:org.apache.xerces.util.SecuritySupport12$2#this$0:Lorg/apache/xerces/util/SecuritySupport12;
  protected this$0: SecuritySupport12 | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$2#val$propName:Ljava/lang/String;
  protected val$propName: string | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$2#<init>(Lorg/apache/xerces/util/SecuritySupport12;Ljava/lang/String;)V
  protected init$OS(securitySupport12: SecuritySupport12 | null, string: string | null): void {
    this.this$0 = securitySupport12;
    this.val$propName = string;
    // super(): java.lang.Object
  }
  static new$OS(securitySupport12: SecuritySupport12 | null, string: string | null): SecuritySupport12$2 {
    const o = new SecuritySupport12$2();
    o.init$OS(securitySupport12, string);
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12$2#run()Ljava/lang/Object;
  run(): unknown {
    return System.getProperty(this.val$propName);
  }
}

/** SecuritySupport12$3: getFileInputStream's action. */
export class SecuritySupport12$3 implements JavaPrivilegedExceptionAction<unknown> {
  static readonly $javaName: string = "org.apache.xerces.util.SecuritySupport12$3";

  // @port java:org.apache.xerces.util.SecuritySupport12$3#this$0:Lorg/apache/xerces/util/SecuritySupport12;
  protected this$0: SecuritySupport12 | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$3#val$file:Ljava/io/File;
  protected val$file: JavaFile | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$3#<init>(Lorg/apache/xerces/util/SecuritySupport12;Ljava/io/File;)V
  protected init$OO(securitySupport12: SecuritySupport12 | null, file: JavaFile | null): void {
    this.this$0 = securitySupport12;
    this.val$file = file;
    // super(): java.lang.Object
  }
  static new$OO(securitySupport12: SecuritySupport12 | null, file: JavaFile | null): SecuritySupport12$3 {
    const o = new SecuritySupport12$3();
    o.init$OO(securitySupport12, file);
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12$3#run()Ljava/lang/Object;
  run(): unknown {
    return JavaFileInputStream.new$File(this.val$file);
  }
}

/** SecuritySupport12$4: getResourceAsStream's action. */
export class SecuritySupport12$4 implements JavaPrivilegedAction<unknown> {
  static readonly $javaName: string = "org.apache.xerces.util.SecuritySupport12$4";

  // @port java:org.apache.xerces.util.SecuritySupport12$4#this$0:Lorg/apache/xerces/util/SecuritySupport12;
  protected this$0: SecuritySupport12 | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$4#val$cl:Ljava/lang/ClassLoader;
  protected val$cl: JavaClassLoaderObject | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$4#val$name:Ljava/lang/String;
  protected val$name: string | null = null;

  // @port java:org.apache.xerces.util.SecuritySupport12$4#<init>(Lorg/apache/xerces/util/SecuritySupport12;Ljava/lang/ClassLoader;Ljava/lang/String;)V
  protected init$OOS(securitySupport12: SecuritySupport12 | null, classLoader: JavaClassLoaderObject | null, string: string | null): void {
    this.this$0 = securitySupport12;
    this.val$cl = classLoader;
    this.val$name = string;
    // super(): java.lang.Object
  }
  static new$OOS(securitySupport12: SecuritySupport12 | null, classLoader: JavaClassLoaderObject | null, string: string | null): SecuritySupport12$4 {
    const o = new SecuritySupport12$4();
    o.init$OOS(securitySupport12, classLoader, string);
    return o;
  }

  // @port java:org.apache.xerces.util.SecuritySupport12$4#run()Ljava/lang/Object;
  run(): unknown {
    let inputStream: JavaInputStream | null;
    // Dead in the original: ObjectFactory, the one caller, passes a loader it tested for null, or its own class's, which is never null.
    /* node:coverage ignore next */
    if (this.val$cl === null) { inputStream = javaSystemResourceAsStream(deref(this.val$name)); } else {
      inputStream = this.val$cl.getResourceAsStream(deref(this.val$name));
    }
    return inputStream;
  }
}

registerClass(SecuritySupport);
registerClass(SecuritySupport12);
registerClass(SecuritySupport12$1);
registerClass(SecuritySupport12$2);
registerClass(SecuritySupport12$3);
registerClass(SecuritySupport12$4);
