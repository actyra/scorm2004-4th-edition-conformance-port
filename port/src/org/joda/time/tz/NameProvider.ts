// Derived from Joda-Time 1.1 (http://www.joda.org/), licensed under the Apache License 2.0: translated to
// TypeScript, so changed from the original. License and notice: third-party/joda-time-1.1/ and NOTICE.
// @port java:org.joda.time.tz.NameProvider
// Translated from port/decompiled/cfr/joda-time-1.1/org/joda/time/tz/NameProvider.java (Vineflower's text
// is the same). A Java interface with two abstract methods, getShortName and getName(Locale, String,
// String); the Joda slice reaches neither (docs/design/joda-slice.md: zone names are only printed by
// formatters the Test Suite does not use), so the TypeScript interface declares none yet. It has no
// run-time form. Implemented by DefaultNameProvider.
export interface NameProvider {}
