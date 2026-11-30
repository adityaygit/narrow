/* Hints, evidence log and console. Registers on window.NarrowApp (see js/app/core.js).

   Hints     three per case, shown one at a time and only when asked for.
   Evidence  a table of every test run, in order, re-runs included: the learner's record of what they found.
   Console   every run printed the way Python would print it: the >>> call, the result, or a traceback. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, save = A.save, highlight = A.highlight, render = A.render, kbd = A.kbd, ICON = A.ICON, ui = A.ui, C = A.C;

  // The hints asked for so far, and a button for the next one while any are left.
  function hintsPanel(c, run) {
    var n = c.hints.length;
    var shown = c.hints.slice(0, run.hints);
    return '' +
      // The tab already says "Hints", so the heading is for screen reader navigation only (same as Evidence).
      '<div class="panel hints-panel"><h2 class="sr-only">Hints</h2>' +
        (shown.length
          ? '<ol class="hint-list">' + shown.map(function (h, i) {
              return '<li class="b-panel" data-key="hint-' + i + '" tabindex="-1"><span class="b-label">Hint ' + (i + 1) + ' of ' + n + '</span><p class="b-note">' + A.prose(h) + '</p></li>';
            }).join('') + '</ol>'
          : '<p class="panel-help">' + (c.kind === 'independent' ? '' : 'Stuck? ') + 'Hints get more specific one at a time.</p>') +
        (run.hints < n
          ? '<button class="btn btn-secondary" data-action="hint" data-key="hint-btn"' + A.ks('H') + '>Show hint' + kbd('H') + '</button>'
          : '<p class="fine">All ' + n + ' hints shown</p>') +
      '</div>';
  }

  // The inner span keeps value and tag in one grid cell when rows stack on phones.
  function cell(label, html) { return '<td class="mono" data-label="' + label + '"><span>' + html + '</span></td>'; }
  function tag(kind, text) { return '<span class="tag ev-tag tag-' + kind + '">' + text + '</span>'; }

  // Every test run as a table row: the test, what the requirement expects, the prediction and the result.
  function evidencePanel(c, run) {
    var cols = ['#', 'Test', 'Requirement', 'You predicted', 'Program'];
    var body;
    if (!run.evidence.length) {
      body = '<p class="fine">No tests run yet. Each run is recorded here.</p>';
    } else {
      body = '<table class="results evidence"><thead><tr>' + cols.map(function (h) { return '<th scope="col">' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
        run.evidence.map(function (e, i) {
          var t = C.getTest(c, e.testId);
          return '<tr><td class="muted">' + (i + 1) + '</td>' +
            '<th scope="row" data-label="' + cols[1] + '"><code>' + esc(t.inputLabel) + '</code></th>' +
            cell(cols[2], esc(e.expected)) +
            cell(cols[3], esc(e.prediction) + tag(e.predictionMatched ? 'match' : 'info', e.predictionMatched ? 'Matches program' : 'Differs from program')) +
            cell(cols[4], esc(e.actual) + tag(e.meetsRequirement ? 'good' : 'bad', e.meetsRequirement ? 'Meets requirement' : 'Breaks requirement')) + '</tr>';
        }).join('') + '</tbody></table>';
    }
    return '<div class="panel evidence-panel"><h2 class="sr-only">Evidence</h2>' + body + '</div>';
  }

  // ---------- console: each run printed like a Python session ----------
  function cl(cls, html, d) { return '<div class="cl ' + cls + '" style="--d:' + d + '">' + html + '</div>'; }

  // The console lines for one call: `>>> is_passing(70)` and its result. If the program raises an error, it
  // prints a traceback in Python's own layout (file, line, code, error). With `mark`, each result is labelled
  // pass or fail, which the console uses for fix attempts.
  function callLines(c, t, variant, mark) {
    var r = c.evaluate(variant, t);
    var out = [['cl-in', '<span class="cl-p">&gt;&gt;&gt;</span>' + highlight(t.label)]];
    var m = mark ? (r.ok && r.display === t.expected ? ' <span class="cl-mark ok">' + ICON.check + 'pass</span>' : ' <span class="cl-mark bad">' + ICON.x + 'fail</span>') : '';
    if (r.ok) {
      out.push(['cl-out', (mark ? '<span class="cl-v">' + esc(r.display) + '</span>' : esc(r.display)) + m]);
    } else {
      out.push(['cl-err', 'Traceback (most recent call last):']);
      out.push(['cl-err cl-ind', esc('File "' + c.file + '", line ' + r.trace.line + ', in ' + r.trace.fn)]);
      out.push(['cl-err cl-ind2', esc(r.trace.code)]);
      out.push(['cl-err', esc(r.error) + m]);
    }
    return out;
  }

  // Test runs and fix attempts merged into one list in the order they happened, by their time stamps.
  function consoleItems(run) {
    var items = run.evidence.map(function (e) { return { at: e.at || '', run: e }; })
      .concat(run.fix.attempts.map(function (a, i) { return { at: a.at || '￿', fix: a, n: i + 1 }; }));
    return items.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; });
  }

  // One block of console output: a test run with a comment comparing requirement and prediction, or a fix
  // attempt that runs all three tests and ends with how many passed.
  function consoleEntry(c, item, isNew) {
    var lines;
    if (item.run) {
      var e = item.run;
      lines = callLines(c, C.getTest(c, e.testId), c.originalVariant, false);
      lines.push(['cl-note', '# requirement: ' + esc(e.expected) + ' · you predicted: ' + esc(e.prediction) + ' · ' +
        (e.meetsRequirement ? '<span class="ok">meets requirement</span>' : '<span class="bad">breaks requirement</span>')]);
    } else {
      var a = item.fix;
      lines = [['cl-note', '# attempt ' + item.n + ' · line ' + c.fixLine + ': ' + highlight(c.code(a.variant)[c.fixLine - 1].trim())]];
      c.tests.forEach(function (t) { lines = lines.concat(callLines(c, t, a.variant, true)); });
      var passed = a.results.filter(function (r) { return r.pass; }).length;
      lines.push(['cl-note', '# ' + (a.allPass ? '<span class="ok">All ' + passed + ' tests pass</span>' : passed + ' of ' + a.results.length + ' tests pass')]);
    }
    return '<div class="cl-entry' + (isNew ? ' is-new' : '') + '">' + lines.map(function (l, i) { return cl(l[0], l[1], i); }).join('') + '</div>';
  }

  // The console. Entries added since the last render are marked new, so only they animate in.
  function consolePane(c, run) {
    var items = consoleItems(run);
    var seen = ui.seen[c.id] == null ? items.length : Math.min(ui.seen[c.id], items.length);
    ui.seen[c.id] = items.length;
    ui.consoleGrew = items.length > seen;
    var body = items.length
      ? items.map(function (it, i) { return consoleEntry(c, it, i >= seen); }).join('')
      : '<div class="cl cl-dim">Run a test to see its output here.</div>';
    return '' +
      '<div class="pane pane-console" data-tour="console">' +
        '<div class="pane-head"><h2 id="console-h">Console</h2><span class="console-note">Narrow reproduces this program exactly. You can\'t run your own code.</span></div>' +
        '<div class="console-body pane-scroll" data-scroll="console" tabindex="0" role="group" aria-label="Console output">' + body + '</div>' +
      '</div>';
  }

  // Show hint: reveals the next hint and moves focus to it, so a screen reader reads it out.
  A.actions['hint'] = function (c, run) {
    if (run.hints < c.hints.length) run.hints++;
    save();
    if (ui.tab !== 'hints') { ui.tab = 'hints'; ui.switching = true; }
    A.focusAfterRender = 'hint-' + (run.hints - 1);
    render(); // focus lands on the new hint, which reads it
  };

  A.v.hintsPanel = hintsPanel;
  A.v.evidencePanel = evidencePanel;
  A.v.cl = cl;
  A.v.callLines = callLines;
  A.v.consoleItems = consoleItems;
  A.v.consoleEntry = consoleEntry;
  A.v.consolePane = consolePane;
})();
