/**
 * The SCOs the parity document (docs/parity) runs through the SCO test, on the original and on the port: each a
 * page that makes a list of SCORM 2004 API calls as soon as it loads and shows every answer and error code.
 */
export type ApiCall = [string, ...string[]];

/** A SCO that follows SCORM 2004. */
export const CONFORMING: ApiCall[] = [
  ["Initialize", ""],
  ["GetValue", "cmi.learner_id"],
  ["GetValue", "cmi.learner_name"],
  ["GetValue", "cmi.completion_status"],
  ["SetValue", "cmi.location", "page 1"],
  ["SetValue", "cmi.score.scaled", "0.85"],
  ["SetValue", "cmi.success_status", "passed"],
  ["SetValue", "cmi.completion_status", "completed"],
  ["SetValue", "cmi.session_time", "PT5M"],
  ["SetValue", "cmi.exit", "normal"],
  ["Commit", ""],
  ["GetValue", "cmi.score.scaled"],
  ["GetValue", "cmi.completion_status"],
  ["Terminate", ""],
];

/** A SCO that only starts a session, for the test that is aborted. */
export const STARTED: ApiCall[] = [["Initialize", ""], ["SetValue", "cmi.location", "page 1"]];

/** A SCO that never finds the API: it makes no call. */
export const SILENT: ApiCall[] = [];

/** A SCO that reads what the tester entered in step 3's forms. */
export const READS_FORMS: ApiCall[] = [
  ["Initialize", ""],
  ["GetValue", "cmi.comments_from_lms._count"],
  ["GetValue", "cmi.comments_from_lms.0.comment"],
  ["GetValue", "cmi.comments_from_lms.0.location"],
  ["GetValue", "cmi.comments_from_lms.0.timestamp"],
  ["GetValue", "cmi.comments_from_lms.1.comment"],
  ["GetValue", "cmi.objectives._count"],
  ["GetValue", "cmi.objectives.0.id"],
  ["GetValue", "cmi.objectives.0.score.scaled"],
  ["GetValue", "cmi.objectives.0.success_status"],
  ["GetValue", "cmi.objectives.1.id"],
  ["GetValue", "adl.data._count"],
  ["GetValue", "adl.data.0.id"],
  ["GetValue", "adl.data.0.store"],
  ["SetValue", "adl.data.0.store", "kept"],
  ["GetValue", "adl.data.0.store"],
  ["SetValue", "adl.data.1.store", "not allowed"],
  ["GetValue", "adl.data.1.store"],
  ["Terminate", ""],
];

const READ = [
  "cmi._version", "cmi.comments_from_learner._children", "cmi.comments_from_learner._count", "cmi.comments_from_lms._children",
  "cmi.comments_from_lms._count", "cmi.completion_status", "cmi.completion_threshold", "cmi.credit", "cmi.entry", "cmi.exit",
  "cmi.interactions._children", "cmi.interactions._count", "cmi.launch_data", "cmi.learner_id", "cmi.learner_name",
  "cmi.learner_preference._children", "cmi.learner_preference.audio_level", "cmi.learner_preference.language",
  "cmi.learner_preference.delivery_speed", "cmi.learner_preference.audio_captioning", "cmi.location", "cmi.max_time_allowed", "cmi.mode",
  "cmi.objectives._children", "cmi.objectives._count", "cmi.progress_measure", "cmi.scaled_passing_score", "cmi.score._children",
  "cmi.score.scaled", "cmi.score.raw", "cmi.score.min", "cmi.score.max", "cmi.session_time", "cmi.success_status", "cmi.suspend_data",
  "cmi.time_limit_action", "cmi.total_time", "adl.nav.request", "adl.nav.request_valid.continue", "adl.nav.request_valid.previous",
  "adl.nav.request_valid.choice.{target=activity_1}", "adl.data._count",
  // Names that are not elements, or not read this way.
  "", "cmi", "cmi.", "cmi.bogus", "cmi.core.lesson_status", "cmi.objectives.0.id", "cmi.interactions.0.id", "cmi.objectives.-1.id",
  "cmi.objectives.x.id", "cmi.comments_from_lms.0.comment", "cmi.location._count", "cmi.score._count", "cmi.completion_status._children", "adl.bogus",
];

/** Each element with values it accepts and values it does not, in the order they are set. */
const WRITE: [string, string[]][] = [
  ["cmi.completion_status", ["incomplete", "completed", "not attempted", "unknown", "Completed", "done", ""]],
  ["cmi.success_status", ["passed", "failed", "unknown", "PASSED", ""]],
  ["cmi.exit", ["time-out", "suspend", "logout", "normal", "", "quit"]],
  ["cmi.location", ["", "page 7", "x".repeat(1000), "x".repeat(1001)]],
  ["cmi.suspend_data", ["a=1;b=2", "y".repeat(64000)]],
  ["cmi.progress_measure", ["0", "0.5", "1", "1.0000001", "-0.1", "half"]],
  ["cmi.score.scaled", ["-1", "0.333333", "1.0", "1.01", "-1.5", "abc"]],
  ["cmi.score.raw", ["75", "-3.25", "1e3", "seventy"]],
  ["cmi.score.min", ["0", ""]],
  ["cmi.score.max", ["100", "100."]],
  ["cmi.session_time", ["PT0S", "PT1H5M30.25S", "P1Y2M3DT4H", "P", "PT", "00:05:00", "PT1.234S"]],
  ["cmi.learner_preference.audio_level", ["1", "0", "-1", "loud"]],
  ["cmi.learner_preference.delivery_speed", ["2.5", "-2"]],
  ["cmi.learner_preference.language", ["en-US", "fr", "", "not a language"]],
  ["cmi.learner_preference.audio_captioning", ["-1", "0", "1", "2"]],
  ["cmi.comments_from_learner.0.comment", ["A comment", "{lang=fr}Un commentaire", "{lang=zz-bad-tag-here}x"]],
  ["cmi.comments_from_learner.0.location", ["page 1"]],
  ["cmi.comments_from_learner.0.timestamp", ["2026-01-15T10:00:00", "2026-01-15T10:00:00.12Z", "2026-13-01", "yesterday"]],
  ["cmi.comments_from_learner.5.comment", ["out of order"]],
  ["cmi.comments_from_lms.0.comment", ["not the SCO's to write"]],
  ["cmi.objectives.0.id", ["urn:objective:1", "urn:objective:1", "urn:objective:2", "", "has a space"]],
  ["cmi.objectives.1.id", ["urn:objective:1", "urn:objective:2"]],
  ["cmi.objectives.0.score.scaled", ["0.9", "2"]],
  ["cmi.objectives.0.success_status", ["passed", "maybe"]],
  ["cmi.objectives.0.completion_status", ["completed", "finished"]],
  ["cmi.objectives.0.progress_measure", ["0.75", "7.5"]],
  ["cmi.objectives.0.description", ["The first objective"]],
  ["cmi.objectives.4.id", ["urn:objective:skipped"]],
  ["cmi.interactions.0.type", ["choice"]],
  ["cmi.interactions.0.id", ["urn:interaction:1"]],
  ["cmi.interactions.0.type", ["choice", "essay"]],
  ["cmi.interactions.0.timestamp", ["2026-01-15T10:05:00"]],
  ["cmi.interactions.0.weighting", ["1.5", "heavy"]],
  ["cmi.interactions.0.correct_responses.0.pattern", ["a[,]c", "a[,]a"]],
  ["cmi.interactions.0.learner_response", ["a[,]c", "b"]],
  ["cmi.interactions.0.result", ["correct", "0.5", "wrong"]],
  ["cmi.interactions.0.latency", ["PT12S", "12"]],
  ["cmi.interactions.0.objectives.0.id", ["urn:objective:1", "urn:objective:1"]],
  ["cmi.interactions.1.id", ["urn:interaction:2"]],
  ["cmi.interactions.1.type", ["numeric"]],
  ["cmi.interactions.1.correct_responses.0.pattern", ["1[:]10", "10[:]1", "[:]"]],
  ["cmi.interactions.1.learner_response", ["5", "five"]],
  ["cmi.interactions.2.id", ["urn:interaction:3"]],
  ["cmi.interactions.2.type", ["true-false"]],
  ["cmi.interactions.2.learner_response", ["true", "t"]],
  // Elements a SCO may not set.
  ["cmi._version", ["1.0"]],
  ["cmi.learner_id", ["someone-else"]],
  ["cmi.learner_name", ["Else, Someone"]],
  ["cmi.credit", ["no-credit"]],
  ["cmi.entry", ["resume"]],
  ["cmi.mode", ["review"]],
  ["cmi.total_time", ["PT1H"]],
  ["cmi.launch_data", ["x"]],
  ["cmi.max_time_allowed", ["PT1H"]],
  ["cmi.time_limit_action", ["exit,message"]],
  ["cmi.completion_threshold", ["0.5"]],
  ["cmi.scaled_passing_score", ["0.5"]],
  ["cmi.objectives._count", ["3"]],
  ["cmi.score._children", ["scaled"]],
  ["adl.nav.request", ["continue", "previous", "exitAll", "suspendAll", "{target=activity_1}choice", "sideways", "_none_"]],
  ["adl.nav.request_valid.continue", ["true"]],
  ["cmi.bogus", ["1"]],
  ["", ["1"]],
];

const CODES = ["0", "101", "102", "103", "104", "111", "112", "113", "122", "123", "132", "133", "142", "143", "201", "301", "351", "391", "401", "402", "403", "404", "405", "406", "407", "408", "999", "", "abc"];

/** Every SCORM 2004 data model element, with good values and bad, and every API function out of turn. */
export const EVERYTHING: ApiCall[] = [
  ["GetValue", "cmi.learner_id"],
  ["SetValue", "cmi.location", "too soon"],
  ["Commit", ""],
  ["Terminate", ""],
  ["Initialize", "not empty"],
  ["Initialize", ""],
  ["Initialize", ""],
  ...READ.map((e): ApiCall => ["GetValue", e]),
  ...WRITE.flatMap(([e, values]) => values.flatMap((v): ApiCall[] => [["SetValue", e, v], ["GetValue", e]])),
  ...READ.map((e): ApiCall => ["GetValue", e]),
  ...CODES.flatMap((c): ApiCall[] => [["GetErrorString", c], ["GetDiagnostic", c]]),
  ["Commit", "not empty"],
  ["Commit", ""],
  ["Terminate", "not empty"],
  ["Terminate", ""],
  ["Terminate", ""],
  ["GetValue", "cmi.learner_id"],
  ["SetValue", "cmi.location", "too late"],
  ["Commit", ""],
  ["Initialize", ""],
];

/** The SCO's page. Its calls and answers are window.answers ([call, answer, error code]) and its text. */
export function scoPage(title: string, calls: ApiCall[]): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${title}</title>
<script>
  var CALLS = ${JSON.stringify(calls)};
  var answers = [];
  function findAPI(w) {
    for (var i = 0; w && i < 10; i++) {
      if (w.API_1484_11) return w.API_1484_11;
      if (w.parent === w) break;
      w = w.parent;
    }
    return null;
  }
  function brief(s) {
    return s.length > 60 ? s.slice(0, 57) + "... (" + s.length + " characters)" : s;
  }
  function start() {
    var api = findAPI(window);
    var lines = [];
    for (var i = 0; i < CALLS.length; i++) {
      var args = CALLS[i].slice(1);
      // The suite's Java throws to the page for some names: then the answer is what it threw.
      var answer, code;
      try {
        answer = String(api[CALLS[i][0]].apply(api, args));
      } catch (e) {
        answer = "threw: " + e.message;
      }
      try {
        code = String(api.GetLastError());
      } catch (e) {
        code = "threw: " + e.message;
      }
      answers.push([CALLS[i], answer, code]);
      // ADL's suite gives the names of a _children in a new random order each time: they are shown in order.
      if (/_children$/.test(args[0])) answer = answer.split(",").sort().join(",");
      lines.push(CALLS[i][0] + "(" + args.map(function (a) { return JSON.stringify(brief(a)); }).join(", ") + ") = " + JSON.stringify(brief(answer)) + ", error " + code);
    }
    document.getElementById("calls").textContent = lines.join("\\n");
    document.getElementById("done").textContent = CALLS.length + " calls made";
  }
</script>
</head>
<body onload="start()" style="font-family: Arial, sans-serif">
<h2>${title}</h2>
<p id="done"></p>
<pre id="calls"></pre>
</body>
</html>
`;
}
