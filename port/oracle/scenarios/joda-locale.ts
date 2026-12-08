/**
 * Call scenarios for GJLocaleSymbols, the Joda cycle's third batch (phase1/joda-zones,
 * docs/design/joda-slice.md section 13): Joda's month, weekday, era and AM/PM names and their parsing. For
 * oracle/call-oracle.js:
 *
 *   node --experimental-strip-types oracle/scenarios/joda-locale.ts > oracle/scenarios/joda-locale.json
 *   npm run oracle -- call oracle/scenarios/joda-locale.json oracle/golden/joda-locale.json
 *
 * Every step calls or reads a member the slice reaches (ledger/joda-slice.json), or makes a Locale with
 * new Locale(String, String). Locales are made fresh, never taken from Locale's constants, so two equal
 * Locales are two objects. The port carries the DateFormatSymbols of en_US (the default Locale) and fr_FR
 * (src/java/Locale.ts), so those are the two Locales symbols are made for.
 *
 * - forLocale's caches: the fast cache empty before the first call; the same object for the same Locale,
 *   for an equal Locale made separately, and for one whose language and country were given in the other
 *   case; a different object for null (the cache's null key, whose symbols hold the default Locale) and for
 *   fr_FR; which slots of the fast cache are filled afterwards (null takes slot 0, every object slot 1).
 * - The constructor: every element of the six name arrays as realigned (months from 1, weekdays from
 *   Sunday = 7) and the six maximum lengths, for en_US, the default (null) and fr_FR.
 * - Parsing: each text-to-value method on every name, short name and numeral, in other cases, with the
 *   non-ASCII letters whose Java case folding differs from JavaScript's (dotless i, long s, dotted capital I),
 *   near misses (prefixes, out-of-range numerals, a leading zero or space), the empty string and null; the
 *   English-only era names BCE and CE, accepted for en_US and refused for fr_FR.
 */
import type { Scenario, Step } from "./messages.ts";

const GJ = "org.joda.time.chrono.GJLocaleSymbols";
const GJ_D = "Lorg/joda/time/chrono/GJLocaleSymbols;";
const LOC = "Ljava/util/Locale;";
const LOCALE_CTOR = "(Ljava/lang/String;Ljava/lang/String;)V";

const ref = (r: string | null) => (r === null ? null : { ref: r });
const locale = (lang: string, country: string, as: string): Step => ({ new: "java.util.Locale", desc: LOCALE_CTOR, args: [lang, country], as });
const forLocale = (l: string | null, as: string): Step => ({ static: GJ, method: "forLocale", desc: `(${LOC})${GJ_D}`, args: [ref(l)], as });
const parse = (s: string, method: string, text: string | null): Step => ({ call: s, method, desc: "(Ljava/lang/String;)I", args: [text] });

const ARRAYS = ["iEras", "iDaysOfWeek", "iShortDaysOfWeek", "iMonths", "iShortMonths", "iHalfday"];
const MAXES = ["iMaxEraLength", "iMaxDayOfWeekLength", "iMaxShortDayOfWeekLength", "iMaxMonthLength", "iMaxShortMonthLength", "iMaxHalfdayLength"];
const LENGTHS: Record<string, number> = { iEras: 2, iDaysOfWeek: 8, iShortDaysOfWeek: 8, iMonths: 13, iShortMonths: 13, iHalfday: 2 };

/** Every element of every array, and every maximum length, of the symbols in ref s. */
function contents(s: string): Step[] {
  const steps: Step[] = [];
  for (const f of ARRAYS) {
    steps.push({ get: s, field: f, as: `${s}_${f}` });
    for (let i = 0; i < LENGTHS[f]; i++) steps.push({ element: `${s}_${f}`, index: i });
  }
  for (const f of MAXES) steps.push({ get: s, field: f });
  return steps;
}

const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const EN_SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const EN_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const EN_SHORT_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const FR_MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const FR_SHORT_MONTHS = ["janv.", "févr.", "avr.", "juil.", "sept.", "oct.", "nov.", "déc."];
const FR_DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const FR_SHORT_DAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

const numerals = (from: number, to: number): string[] => Array.from({ length: to - from + 1 }, (_, k) => String(from + k));
const cases = (t: string): string[] => [t, t.toUpperCase(), t.toLowerCase()];

const scenarios: Scenario[] = [];

{
  const steps: Step[] = [
    { get: GJ, field: "cFastCache", as: "fc" },
    { element: "fc", index: 0 },
    { element: "fc", index: 1 },
    locale("en", "US", "en1"),
    locale("en", "US", "en2"),
    locale("EN", "us", "en3"),
    locale("fr", "FR", "fr1"),
    locale("fr", "fr", "fr2"),
    forLocale("en1", "s1"),
    forLocale("en1", "s1b"),
    { same: ["s1", "s1b"] },
    forLocale("en2", "s2"),
    { same: ["s1", "s2"] },
    forLocale("en3", "s3"),
    { same: ["s1", "s3"] },
    forLocale(null, "sn"),
    { same: ["sn", "s1"] },
    forLocale(null, "sn2"),
    { same: ["sn", "sn2"] },
    forLocale("fr1", "sf"),
    { same: ["sf", "s1"] },
    forLocale("fr2", "sf2"),
    { same: ["sf", "sf2"] },
    forLocale("en1", "s1c"),
    { same: ["s1", "s1c"] },
    // The fast cache's slots afterwards: null's is 0, every Locale's is 1. Which object a slot holds is
    // seen through forLocale (en1 again gives s1), not with same steps: a same step refuses a null slot as a
    // harness error, which would hide a plant's record difference.
    { element: "fc", index: 0 },
    { element: "fc", index: 1 },
    { element: "fc", index: 2 },
    { element: "fc", index: 63 },
  ];
  scenarios.push({ name: "GJLocaleSymbols.forLocale: the fast cache and the Locale-keyed cache, null and equal Locales", steps });
}

{
  const steps: Step[] = [locale("en", "US", "en"), locale("fr", "FR", "fr"), forLocale("en", "e"), forLocale(null, "d"), forLocale("fr", "f")];
  for (const s of ["e", "d", "f"]) steps.push(...contents(s));
  scenarios.push({ name: "GJLocaleSymbols: the realigned name arrays and maximum lengths, for en_US, the default and fr_FR", steps });
}

{
  const steps: Step[] = [locale("en", "US", "en"), forLocale("en", "e")];
  const m = "monthOfYearTextToValue";
  for (const t of [...EN_MONTHS, ...EN_SHORT_MONTHS]) for (const v of cases(t)) steps.push(parse("e", m, v));
  for (const t of [...numerals(0, 13), "01", " 1", "1 ", "+1", "-1", "", "Ma", "Mayy", "Sept", "Janu", "Aprıl", "Auguſt", "Aprİl", "ſep", "µay", null]) {
    steps.push(parse("e", m, t));
  }
  const d = "dayOfWeekTextToValue";
  for (const t of [...EN_DAYS, ...EN_SHORT_DAYS]) for (const v of cases(t)) steps.push(parse("e", d, v));
  for (const t of [...numerals(0, 8), "07", "Thurs", "Tues", "Wednes", "", "ſun", "Frı", null]) steps.push(parse("e", d, t));
  const e = "eraTextToValue";
  for (const t of ["BC", "AD", "bc", "ad", "Bc", "aD", "BCE", "CE", "bce", "ce", "Ce", "B.C.", "A.D.", "0", "1", "", "B", "İ", null]) steps.push(parse("e", e, t));
  const h = "halfdayTextToValue";
  for (const t of ["AM", "PM", "am", "pm", "Am", "pM", "A", "P", "AMM", "", "ＡＭ", "аm", null]) steps.push(parse("e", h, t));
  scenarios.push({ name: "GJLocaleSymbols, en_US: parsing month, weekday, era and AM/PM names, numerals, near misses and null", steps });
}

{
  const steps: Step[] = [locale("fr", "FR", "fr"), forLocale("fr", "f")];
  const m = "monthOfYearTextToValue";
  for (const t of [...FR_MONTHS, ...FR_SHORT_MONTHS]) for (const v of cases(t)) steps.push(parse("f", m, v));
  for (const t of ["FEVRIER", "fevr.", "aout", "janv", "May", "January", "1", "12", "13", "", null]) steps.push(parse("f", m, t));
  const d = "dayOfWeekTextToValue";
  for (const t of [...FR_DAYS, ...FR_SHORT_DAYS]) for (const v of cases(t)) steps.push(parse("f", d, v));
  for (const t of ["dim", "Sunday", "1", "7", "8", ""]) steps.push(parse("f", d, t));
  const e = "eraTextToValue";
  for (const t of ["BC", "ap. J.-C.", "AP. J.-C.", "ap. j.-c.", "ap J.-C.", "AD", "BCE", "CE", ""]) steps.push(parse("f", e, t));
  const h = "halfdayTextToValue";
  for (const t of ["AM", "pm", "", null]) steps.push(parse("f", h, t));
  scenarios.push({ name: "GJLocaleSymbols, fr_FR: parsing French names, accented letters, and the English-only era names refused", steps });
}

process.stdout.write(JSON.stringify(scenarios, null, 1) + "\n");
