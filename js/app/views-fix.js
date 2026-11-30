/* Explain, fix and verify panels. Registers on window.NarrowApp (see js/app/core.js).

   Steps 5 and 6 of the method:
   Explain  a multiple-choice question about the cause. It stays locked until a test has broken the
            requirement, so the learner explains a bug they have seen, not one they guessed.
   Fix      the learner picks one version of the suspect line from a fixed list. They cannot type code,
            so every result can be computed exactly (see js/cases.js).
   Verify   the chosen fix is run against every test at once. Only a fix that passes all of them unlocks the
            summary, so a fix that only works for one input is caught. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, announce = A.announce, save = A.save, status = A.status, highlight = A.highlight, render = A.render, kbd = A.kbd, ICON = A.ICON, ui = A.ui, main = A.main, C = A.C, P = A.P;

  // Check mark drawn inside the picked .b-radio, as on the landing (#how step 5).
  var DOT = '<span class="b-radio" aria-hidden="true"><svg viewBox="0 0 16 16" width="10" height="10"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  var explainReady = {}; // per case: was explain the next step on the last render (transient)

  // Bring the whole explain panel into view (its heading or feedback already has focus).
  function revealExplain() { var s = main.querySelector('.explain-panel'); if (s) s.scrollIntoView({ block: 'nearest' }); }
  // True once every test has been run at least once.
  function allRun(c, run) { return C.testsRunCount(c, run) === c.tests.length; }
  // "All 3 tests pass" or "1 of 3 tests pass".
  function summaryLine(results) {
    var n = results.filter(function (r) { return r.pass; }).length;
    return n === results.length ? 'All ' + n + ' tests pass' : n + ' of ' + results.length + ' tests pass';
  }

  // The explain question with its answer choices, and feedback on the last answer picked.
  function explainPanel(c, run) {
    if (!C.discrepancyFound(run)) {
      explainReady[c.id] = false;
      return '<div class="panel panel-locked explain-panel"><div class="panel-head"><h2 id="explain-h">Explain the bug</h2>' + status('neutral', 'Locked') + '</div>' +
        '<p class="panel-help">Unlocks when a test shows the program breaking the requirement.</p></div>';
    }
    // B3: the first time explain becomes the next step (all tests run, line inspected), bring it into view. render() scrolls to the focus target.
    var ready = allRun(c, run) && run.inspected && !run.cause.solved;
    if (ready && explainReady[c.id] === false) { A.focusAfterRender = 'explain-h'; setTimeout(revealExplain, 0); } // runs after this render
    explainReady[c.id] = ready;

    var answer = run.cause.answer;
    var chosen = null;
    c.cause.options.forEach(function (o) { if (o.id === answer) chosen = o; });
    var opts = c.cause.options.map(function (o) {
      var picked = o.id === answer;
      return '<li class="choice' + (picked ? ' is-on' + (o.correct ? ' is-correct' : ' is-wrong') : '') + '"><label>' +
        '<input class="fx-input" type="radio" name="cause" value="' + o.id + '" data-key="cause-' + o.id + '"' + (picked ? ' checked' : '') + (run.cause.solved ? ' disabled' : '') + '>' +
        DOT + '<span>' + A.prose(o.text) + '</span></label></li>';
    }).join('');
    var fb = chosen ? '<div class="fx-feedback" data-state="' + (chosen.correct ? 'ok' : 'gap') + '" role="group" tabindex="-1" data-key="cause-feedback" aria-labelledby="cause-fb-h" aria-describedby="cause-fb-p">' +
      '<p id="cause-fb-h">' + status(chosen.correct ? 'good' : 'bad', chosen.correct ? "That's the cause" : 'Not the cause') + '</p><p class="b-note" id="cause-fb-p">' + A.prose(chosen.feedback) + '</p></div>' : '';
    var primary = allRun(c, run) ? 'btn-primary' : 'btn-secondary';
    return '' +
      '<div class="panel explain-panel" data-tour="explain">' +
        '<div class="panel-head"><h2 id="explain-h" tabindex="-1" data-key="explain-h">Explain the bug</h2></div>' +
        '<fieldset class="fx-field" role="radiogroup" data-key="cause-group"><legend class="panel-help">' + A.prose(c.cause.prompt) + '</legend><ul class="b-options fx-options">' + opts + '</ul></fieldset>' +
        fb +
        '<div class="actions">' +
          (run.cause.solved
            ? '<button class="btn ' + primary + '" data-action="to-fix" data-key="to-fix">Continue to the fix' + ICON.arrow + '</button>'
            : '<button class="btn ' + primary + '" data-action="check-cause" data-key="check-cause">Check answer</button>') +
        '</div>' +
      '</div>';
  }

  // One row of a fix's results: the test, what the requirement expects, what the fixed program returned
  // (or the error it raised), and Pass or Fail in words as well as colour.
  function resultRow(c, r, i) {
    var t = C.getTest(c, r.testId);
    return '<li style="--d:' + i + '" data-state="' + (r.pass ? 'ok' : 'gap') + '">' +
      '<code class="fx-call">' + esc(t.label) + '</code>' +
      '<span class="fx-cell"><span class="fx-k">Requirement</span><code class="b-bright">' + esc(r.expected) + '</code></span>' +
      '<span class="fx-cell"><span class="fx-k">Program</span>' + (r.error ? '<code class="fx-err">' + esc(r.error) + '</code>' : '<code class="b-bright">' + esc(r.actual) + '</code>') + '</span>' +
      '<span class="b-pass' + (r.pass ? '' : ' fx-fail') + '">' + (r.pass ? ICON.check + 'Pass' : ICON.x + 'Fail') + '</span>' +
    '</li>';
  }

  // The fix choices for the suspect line, the Run all tests button, and the results of the chosen fix.
  function fixPanel(c, run) {
    var selected = run.fix.selected || c.originalVariant;
    var attempt = null;
    run.fix.attempts.forEach(function (a) { if (a.variant === selected) attempt = a; });
    var passed = attempt && attempt.allPass;
    var opts = c.variants.map(function (v, i) {
      var on = v.id === selected;
      return '<li class="choice' + (on ? ' is-on' : '') + '"><label>' +
        '<input class="fx-input" type="radio" name="fix" value="' + esc(v.id) + '" data-key="fix-' + esc(v.id) + '"' + A.ks(String(i + 1)) + (on ? ' checked' : '') + '>' +
        DOT + '<code class="fx-code">' + highlight(v.code) + '</code>' + (v.id === c.originalVariant ? '<span class="badge">Original</span>' : '') + kbd(i + 1) + '</label></li>';
    }).join('');
    var result = '';
    if (attempt) {
      var line = summaryLine(attempt.results);
      result = '' +
        '<div class="fx-verify' + (ui.justVerified ? ' is-new' : '') + '" data-key="verify-result" tabindex="-1" role="group" aria-labelledby="verify-h">' +
          '<p class="fx-verify-head" id="verify-h" data-state="' + (passed ? 'ok' : 'gap') + '">' + status(passed ? 'good' : 'bad', line) + '</p>' +
          '<div class="fx-results-head" aria-hidden="true"><span>Test</span><span>Requirement</span><span>Program</span><span>Result</span></div>' +
          '<ul class="b-results fx-results">' + attempt.results.map(function (r, i) { return resultRow(c, r, i); }).join('') + '</ul>' +
          '<p class="b-note">' + A.prose(C.getVariant(c, selected).explain) + '</p>' +
          (passed
            ? '<div class="actions"><button class="btn btn-primary" data-action="to-summary" data-key="to-summary">See summary' + ICON.arrow + '</button></div>'
            : '<p class="fine">Pick another option and run the tests again.</p>') +
        '</div>';
    }
    return '' +
      '<div class="panel fix-panel" data-tour="fix">' +
        '<div class="panel-head"><h2 id="fix-h">Fix line ' + c.fixLine + '</h2><button class="btn btn-ghost" data-action="to-investigate" data-key="to-investigate">View evidence</button></div>' +
        '<fieldset class="fx-field"><legend class="panel-help">Choose the code for line ' + c.fixLine + '</legend><ul class="b-options fx-options">' + opts + '</ul></fieldset>' +
        '<div class="actions"><button class="btn ' + (passed ? 'btn-secondary' : 'btn-primary') + '" data-action="verify" data-key="verify"' + A.ks('Enter', true) + '>' + ICON.play + 'Run all tests' + kbd('↵') + '</button></div>' +
        (!attempt && run.fix.attempts.length ? '<p class="fine">You haven\'t run the tests against this choice yet.</p>' : '') +
        result +
        attemptsList(c, run) +
      '</div>';
  }

  // Every fix tried so far, in order, each marked as passing all tests or not.
  function attemptsList(c, run) {
    if (!run.fix.attempts.length) return '';
    return '<div class="fx-attempts"><h3 class="mini-h">Attempts</h3><ol>' + run.fix.attempts.map(function (a) {
      return '<li data-state="' + (a.allPass ? 'ok' : 'gap') + '">' + (a.allPass ? ICON.check : ICON.x) + '<code>' + esc(C.getVariant(c, a.variant).code) + '</code><span class="sr-only">: ' + summaryLine(a.results) + '</span></li>';
    }).join('') + '</ol></div>';
  }

  // Cause radios don't re-render on change (core.js), so mirror .is-on here and drop a stale "choose first" message.
  main.addEventListener('change', function (ev) {
    if (ev.target.name !== 'cause') return;
    main.querySelectorAll('.explain-panel .choice').forEach(function (li) { li.classList.toggle('is-on', li.contains(ev.target)); });
    var err = document.getElementById('cause-err');
    if (err) err.remove();
    var group = main.querySelector('[data-key="cause-group"]');
    if (group) group.removeAttribute('aria-invalid');
  });

  // Check answer: needs a choice first; then records it through NarrowCases.answerCause and shows feedback.
  A.actions['check-cause'] = function (c, run) {
    var picked = main.querySelector('input[name="cause"]:checked');
    if (!picked) {
      var old = document.getElementById('cause-err');
      if (old) old.remove(); // re-insert so role=alert speaks again
      var actions = main.querySelector('.explain-panel .actions');
      actions.insertAdjacentHTML('beforebegin', '<p class="fx-alert" id="cause-err" role="alert">Choose a cause first.</p>');
      main.querySelector('[data-key="cause-group"]').setAttribute('aria-invalid', 'true');
      actions.scrollIntoView({ block: 'nearest' }); // message sits just above, so both stay in view
      return;
    }
    C.answerCause(c, run, picked.value);
    save();
    A.focusAfterRender = 'cause-feedback'; // the feedback group is named by its status, so focus reads it once
    render();
    revealExplain();
  };
  A.actions['to-fix'] = function (c, run) {
    run.phase = 'fix'; ui.tab = 'main'; save();
    A.focusAfterRender = 'fix-' + (run.fix.selected || c.originalVariant);
    render();
    announce('Step 6 of 6: fix and verify.');
  };
  // B8: show the evidence in place; the fix phase and its scroll position stay.
  A.actions['to-investigate'] = function () { A.showTab('evidence'); };
  // Run all tests: tries the selected fix against every test through NarrowCases.verifyFix.
  A.actions['verify'] = function (c, run) {
    C.verifyFix(c, run, run.fix.selected || c.originalVariant);
    save();
    ui.flash = true;
    ui.justVerified = true;
    A.focusAfterRender = 'verify-result'; // the result group is named by its summary line
    render();
  };
  // See summary: only after a verified fix. This is the moment a case counts as completed, and it is
  // counted once per attempt, so pressing it again or reloading cannot add extra completions.
  A.actions['to-summary'] = function (c, run) {
    if (!run.verified) return;
    if (!run.completed) {
      run.completed = true;
      P.recordCompletion(A.state, c.id, new Date());
    }
    run.phase = 'summary';
    save();
    A.lastRoute = null;
    render(); // the summary h1 gets focus and names the case, so no announcement
  };

  A.v.explainPanel = explainPanel;
  A.v.fixPanel = fixPanel;
  A.v.attemptsList = attemptsList;
})();
