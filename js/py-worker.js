/* Runs learner-written Python with Pyodide, off the main thread so the page can stop
   a runaway loop by terminating this worker. One message in, one message out.
   shortcut: Pyodide loads from jsDelivr, so Python mode needs a connection the first time;
   vendor the pyodide/ files next to this worker if fully offline Python is ever required. */
// Module worker: this Pyodide version refuses to run in classic workers.
import { loadPyodide } from 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide.mjs';
var PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

// A small Python program, run once when Python has loaded. _narrow_run() takes the learner's code, the name of
// the function the case asks for, and the test inputs. It runs the code in its own namespace, finds the function,
// calls it once per input, and returns every result (or the error) as JSON text for the page to read.
// Errors are caught one test at a time, so one crashing input does not hide the results of the others.
var HARNESS = [
  'import json, traceback',
  'def _narrow_run(src, fn_name, cases_json):',
  '    ns = {"__name__": "solution"}',
  '    try:',
  '        exec(compile(src, "solution.py", "exec"), ns)',
  '    except Exception:',
  '        return json.dumps({"error": traceback.format_exc(limit=0)})',
  '    fn = ns.get(fn_name)',
  '    if not callable(fn):',
  '        return json.dumps({"error": "Your code needs a function named " + fn_name + "."})',
  '    out = []',
  '    for args in json.loads(cases_json):',
  '        try:',
  '            out.append({"ok": True, "value": repr(fn(args))})',
  '        except Exception as e:',
  '            out.append({"ok": False, "value": type(e).__name__ + ": " + str(e)})',
  '    return json.dumps({"results": out})'
].join('\n');

// Download and start Python once; every run waits on this same promise.
var ready = loadPyodide({ indexURL: PYODIDE }).then(function (py) {
  py.runPython(HARNESS);
  return py;
});

ready.then(function () { postMessage({ type: 'ready' }); }, function (e) {
  postMessage({ type: 'load-error', message: String(e && e.message || e) });
});

// One message in (a run), one message out (its results). print() output is collected, up to 200 pieces.
self.onmessage = function (e) {
  var job = e.data;
  ready.then(function (py) {
    var printed = [];
    py.setStdout({ batched: function (s) { if (printed.length < 200) printed.push(s); } });
    py.setStderr({ batched: function (s) { if (printed.length < 200) printed.push(s); } });
    var run = py.globals.get('_narrow_run');
    var res = JSON.parse(run(job.code, job.fn, JSON.stringify(job.args)));
    res.type = 'result';
    res.id = job.id;
    res.printed = printed;
    postMessage(res);
  });
};
