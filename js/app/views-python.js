/* Python practice screen (#/python/<case>): real Python via Pyodide in js/py-worker.js.
   Free editing, separate from the curated case: it never changes progress or streaks.
   Registers on window.NarrowApp (see js/app/core.js).

   Here, unlike the cases, the learner types any Python they like, so it has to really run. That happens in a
   Web Worker (a background thread), for one reason: a learner can write a loop that never ends. Code on the
   page's own thread would freeze the tab; a worker can simply be stopped. If a run takes longer than
   TIMEOUT_MS the worker is thrown away and a fresh one is started next time.
   It needs an internet connection the first time, to download Python (Pyodide) from a public code site. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var C = A.C, esc = A.esc, render = A.render, announce = A.announce, main = A.main;

  var TIMEOUT_MS = 3000;       // longest a run may take before it is stopped
  var LOAD_TIMEOUT_MS = 90000; // longest the first download of Python may take
  // rt holds the worker, whether Python has loaded, the run waiting for a result, and each case's editor text.
  var rt = { worker: null, ready: false, pending: null, timer: null, seq: 0, byCase: {} };

  // This case's editor state, created the first time with the case's original buggy code to start from.
  function pyFor(c) {
    return rt.byCase[c.id] || (rt.byCase[c.id] = { code: c.code(c.originalVariant).join('\n') + '\n', status: '', running: false, results: null, error: null, printed: [] });
  }

  function pythonCase() { var r = A.parseRoute(); return r.name === 'python' ? C.getCase(r.id) : null; }

  // Re-render without losing the caret if the learner is mid-edit.
  function rerender() {
    var a = document.activeElement;
    var sel = a && a.id === 'py-code' ? [a.selectionStart, a.selectionEnd] : null;
    render();
    var t = sel && document.getElementById('py-code');
    if (t) t.setSelectionRange(sel[0], sel[1]);
  }

  // Throws the worker away (which stops any running code at once) and shows why.
  function stop(message) {
    clearTimeout(rt.timer);
    if (rt.worker) rt.worker.terminate();
    rt.worker = null; rt.ready = false;
    var job = rt.pending; rt.pending = null;
    if (job) { var s = rt.byCase[job.caseId]; s.running = false; s.status = message; announce(message); rerender(); }
  }

  // Starts the stopwatch for one run. It only starts once Python has loaded, so download time is not counted.
  function startTimer() {
    clearTimeout(rt.timer);
    rt.timer = setTimeout(function () { stop('Stopped after ' + TIMEOUT_MS / 1000 + ' seconds. Is there a loop that never ends?'); }, TIMEOUT_MS);
  }

  // The worker, started on first use. Its messages are 'ready' (Python loaded), 'load-error' (no connection),
  // or a result. Each run has an id, so a late answer from an earlier run is ignored.
  function worker() {
    if (rt.worker) return rt.worker;
    var w = new Worker('js/py-worker.js', { type: 'module' }); // this Pyodide version refuses classic workers
    w.onmessage = function (e) {
      var m = e.data;
      if (m.type === 'ready') { rt.ready = true; if (rt.pending) startTimer(); return; }
      if (m.type === 'load-error') { stop('Couldn’t load Python. Check your internet connection and try again.'); return; }
      if (!rt.pending || m.id !== rt.pending.id) return;
      clearTimeout(rt.timer);
      var c = C.getCase(rt.pending.caseId);
      var s = pyFor(c);
      rt.pending = null;
      s.running = false; s.error = m.error || null; s.results = m.results || null; s.printed = m.printed || [];
      if (s.error) s.status = 'Python stopped with an error before running the tests.';
      else {
        var passed = c.tests.filter(function (t, i) { return s.results[i].ok && s.results[i].value === t.expected; }).length;
        s.status = passed + ' of ' + c.tests.length + ' tests meet the requirement.';
      }
      announce(s.status);
      rerender();
    };
    w.onerror = function () { stop('Couldn’t start Python in this browser.'); };
    rt.worker = w;
    return w;
  }

  // Run: sends the learner's code and the case's test inputs to the worker, then waits for the result.
  function run(c) {
    var s = pyFor(c);
    if (rt.pending) return;
    if (location.protocol === 'file:' || typeof Worker === 'undefined') {
      s.status = 'Python mode needs Narrow opened from a web address, not from a file on disk.';
      announce(s.status); rerender(); return;
    }
    var w = worker();
    rt.pending = { id: ++rt.seq, caseId: c.id };
    s.running = true;
    s.results = null; s.error = null; s.printed = [];
    s.status = rt.ready ? 'Running…' : 'Loading Python (about 10 MB the first time)…';
    announce(s.status);
    w.postMessage({ id: rt.pending.id, code: s.code, fn: c.functionName, args: c.tests.map(function (t) { return t.args; }) });
    if (rt.ready) startTimer();
    else { clearTimeout(rt.timer); rt.timer = setTimeout(function () { if (!rt.ready) stop('Loading Python took too long. Check your connection and try again.'); }, LOAD_TIMEOUT_MS); }
    rerender();
  }

  A.v.viewPython = function (c) {
    var s = pyFor(c);
    var rows = s.results ? c.tests.map(function (t, i) {
      var r = s.results[i];
      var pass = r.ok && r.value === t.expected;
      return '<tr><th scope="row"><code>' + esc(t.label) + '</code></th><td class="mono">' + esc(t.expected) + '</td>' +
        '<td class="mono">' + esc(r.value) + '</td>' +
        '<td><span class="tag ' + (pass ? 'tag-good' : 'tag-bad') + '">' + (pass ? 'Pass' : 'Fail') + '</span></td></tr>';
    }).join('') : '';
    return '' +
      '<div class="container python">' +
        '<a class="back" href="' + A.caseUrl(c.id) + '">' + A.ICON.back + '<span>' + esc(c.title) + '</span></a>' +
        '<p class="section-tag">Case ' + c.number + ' · Python practice</p>' +
        '<h1 class="section-title" tabindex="-1">Try it in real Python</h1>' +
        '<p class="section-desc">' + A.prose(c.requirement) + '</p>' +
        '<p class="py-note">Edit the code any way you like and run the case’s tests. This runs real Python in your browser with Pyodide; nothing is sent anywhere. It needs an internet connection the first time, and it doesn’t count toward completing the case or your streak.</p>' +
        '<div class="card py-panel">' +
          '<label class="b-label" for="py-code">' + esc(c.file) + '</label>' +
          '<textarea id="py-code" class="py-editor" data-key="py-code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" rows="' + Math.max(8, s.code.split('\n').length + 2) + '">' + esc(s.code) + '</textarea>' +
          '<div class="py-actions">' +
            '<button type="button" class="btn btn-primary" data-action="py-run" data-key="py-run"' + (s.running ? ' disabled' : '') + '>' + (s.running ? 'Running…' : 'Run tests') + '</button>' +
            '<button type="button" class="btn btn-ghost" data-action="py-reset" data-key="py-reset"' + (s.running ? ' disabled' : '') + '>Reset code</button>' +
          '</div>' +
          (s.status ? '<p class="py-status">' + esc(s.status) + '</p>' : '') +
          (s.error ? '<pre class="py-out py-error">' + esc(s.error) + '</pre>' : '') +
          (rows ? '<div class="table-wrap"><table class="results"><thead><tr><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">Your code returned</th><th scope="col">Result</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') +
          (s.printed.length ? '<h2 class="b-label">Printed output</h2><pre class="py-out">' + esc(s.printed.join('\n')) + '</pre>' : '') +
        '</div>' +
      '</div>';
  };

  A.actions['py-run'] = function () { var c = pythonCase(); if (c) run(c); };
  A.actions['py-reset'] = function () {
    var c = pythonCase();
    if (!c) return;
    delete rt.byCase[c.id];
    A.focusAfterRender = 'py-code';
    render();
    announce('Code reset to the original.');
  };

  // Typing only updates memory; no re-render, so the caret and undo history stay put.
  main.addEventListener('input', function (ev) {
    var c = ev.target.id === 'py-code' && pythonCase();
    if (c) pyFor(c).code = ev.target.value;
  });
})();
