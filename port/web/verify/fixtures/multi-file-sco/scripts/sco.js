// The multi-file test SCO's calls (see ../index.htm): it finds API_1484_11 as a SCO does (on its window's parents,
// then on the opener's), makes the calls a minimal SCO makes, and lists each call and the API's answer in #calls.
var api = null;
function findAPI(win) {
  for (var i = 0; win && i < 10; i++) {
    if (win.API_1484_11) return win.API_1484_11;
    if (win.parent === win) break;
    win = win.parent;
  }
  return null;
}
function record(line) {
  document.getElementById("calls").textContent += line + "\n";
}
function call(name, args) {
  var r = api[name].apply(api, args);
  record(name + "(" + args.map(function (a) { return JSON.stringify(a); }).join(", ") + ") = " + JSON.stringify(String(r)) + " error " + api.GetLastError());
  return r;
}
function start() {
  api = findAPI(window) || (window.top.opener ? findAPI(window.top.opener) : null);
  if (api === null) {
    record("no API_1484_11 found");
    return;
  }
  call("Initialize", [""]);
  call("GetValue", ["cmi.learner_id"]);
  call("Commit", [""]);
}
