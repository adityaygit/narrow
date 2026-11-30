/* Tests panel: next-step prompt, prediction controls, test cards. Registers on window.NarrowApp (see js/app/core.js).

   This is where the method's first rule lives: predict, then run. Each test card asks for a prediction
   (True/False for case 1, a number for case 2) and only then runs the program. After a run, the card shows
   three rows side by side, kept apart on purpose: what the requirement expects, what the learner predicted,
   and what the program returned. A correct prediction of buggy behaviour counts as a good prediction. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var activeTest = A.activeTest, esc = A.esc, announce = A.announce, save = A.save, status = A.status, highlight = A.highlight, render = A.render, kbd = A.kbd, ICON = A.ICON, ui = A.ui, main = A.main, C = A.C;
  // Cards whose prediction control "Run again" has re-opened (transient, keyed by test id). Shared on A.ui so keyboard.js can open one too.
  var reopen = ui.reopen = ui.reopen || {};
  var lastRan = null;

  // The "Next step" line at the top of the panel, for guided cases only. It looks at how far the run has got
  // (tests run, line inspected, cause found, fix tried) and names the one next thing to do.
  function promptBox(c, run) {
    if (c.kind === 'independent') return ''; // independent cases get no coaching, and every prompt here is instructional
    var next = c.tests.filter(function (t) { return !C.latestEvidence(run, t.id); })[0];
    var selected = run.fix.selected || c.originalVariant, passed = false;
    run.fix.attempts.forEach(function (a) { if (a.variant === selected) passed = a.allPass; }); // the selected option's latest attempt
    var text = run.phase === 'fix'
      ? (passed ? 'See the summary.' : 'Choose a fix, then run every test against it.')
      : run.cause.solved ? 'Cause found. Next, choose a fix for line ' + c.fixLine + '.'
      : next ? 'Predict what <code class="mono">' + highlight(next.label) + '</code> returns, then run it.'
      : !run.inspected ? 'Inspect line ' + c.inspectLine + ' to see what it does in each test you ran.'
      : 'Pick the cause that the evidence supports.';
    return '<div class="prompt"><p class="b-label">Next step</p><p class="prompt-t">' + text + '</p></div>';
  }

  // The data-key of a test's prediction control, so render() can put keyboard focus back on it.
  function predKey(c, run, id) {
    return c.predictionType === 'bool' ? 'pred-' + id + '-' + (run.predictions[id] === 'False' ? 'False' : 'True') : 'pred-' + id;
  }

  // The prediction input: a True/False pair of radio buttons for case 1, or a number box for case 2.
  // Its value is kept in run.predictions as the learner types (see the input listener in core.js).
  function predictionControl(c, run, t) {
    var v = run.predictions[t.id] || '';
    if (c.predictionType === 'bool') {
      return '<fieldset class="b-seg" aria-describedby="err-' + t.id + '"><legend>Your prediction<span class="sr-only"> for ' + esc(t.label) + '</span></legend><div class="b-seg-options">' +
        ['True', 'False'].map(function (opt) {
          return '<label><input type="radio" name="pred-' + t.id + '" value="' + opt + '" data-pred="' + t.id + '" data-key="pred-' + t.id + '-' + opt + '"' + A.ks(opt === 'True' ? 'T' : 'F') + (v === opt ? ' checked' : '') + '><span>' + opt + '</span></label>';
        }).join('') + '</div></fieldset>';
    }
    return '<div class="b-seg tc-num"><label for="pred-' + t.id + '">Your prediction<span class="sr-only"> for ' + esc(t.label) + '</span></label>' +
      '<input id="pred-' + t.id + '" class="tc-input" inputmode="numeric" autocomplete="off" data-pred="' + t.id + '" data-key="pred-' + t.id + '" value="' + esc(v) + '" placeholder="e.g. 12" aria-describedby="err-' + t.id + '"></div>';
  }

  // Requirement / prediction / program, as the landing's .b-out rows. The program row's left bar carries the result.
  function compareBlock(e) {
    return '<dl class="b-out tc-out">' +
      '<div class="cmp-row" data-row="req"><dt>Requirement</dt><dd>' + esc(e.expected) + '</dd></div>' +
      '<div class="cmp-row" data-row="pred" data-state="' + (e.predictionMatched ? 'hit' : 'miss') + '"><dt>You predicted</dt><dd>' + esc(e.prediction) +
        ' <span class="cmp-flag">' + (e.predictionMatched ? 'Matches program' : 'Differs from program') + '</span></dd></div>' +
      '<div class="cmp-row" data-row="act" data-state="' + (e.meetsRequirement ? 'ok' : 'gap') + '"><dt>Program returned</dt><dd>' + esc(e.actual) + '</dd></div>' +
    '</dl>';
  }

  // One test: its call, why that input was chosen, then either the prediction and Run button (not run yet,
  // or "Run again" pressed) or the latest result with plain-language feedback.
  function testCard(c, run, t, idx, activeId) {
    var e = C.latestEvidence(run, t.id);
    var open = !e || reopen[t.id];
    var active = t.id === activeId;
    var name = '<span class="sr-only">: ' + esc(t.label) + '</span>';
    return '' +
      '<li class="test-card' + (e ? ' is-ran' : '') + (active ? ' is-active' : '') + (e && t.id === lastRan && ui.flash ? ' is-fresh' : '') + '" data-test-card="' + t.id + '">' +
        '<div class="test-head">' + kbd(idx + 1) + '<code class="test-call mono">' + highlight(t.label) + '</code><span class="test-why">' + A.prose(t.why) + '</span>' +
          (e ? status(e.meetsRequirement ? 'good' : 'bad', e.meetsRequirement ? 'Meets requirement' : 'Breaks requirement') : '') + '</div>' +
        (e ? compareBlock(e) + '<p class="b-note tc-feedback">' + A.prose(C.feedbackFor(e)[0]) + '</p>' : '') +
        (open
          ? '<div class="test-run">' + predictionControl(c, run, t) +
              '<button class="btn ' + (active ? 'btn-primary' : 'btn-secondary') + '" data-action="run" data-test="' + t.id + '" data-key="run-' + t.id + '"' + (active ? A.ks('Enter', true) : '') + '>' + ICON.play + 'Run test' + name + kbd('↵', 'kbd-enter') + '</button>' +
            '</div>' +
            '<p class="field-error" id="err-' + t.id + '"></p>'
          : '<div class="test-run"><button class="btn btn-ghost" data-action="rerun" data-test="' + t.id + '" data-key="run-' + t.id + '">Run again' + name + '</button></div>') +
      '</li>';
  }

  // All three test cards.
  function testsSection(c, run) {
    var activeId = activeTest(c, run);
    var html = '<div class="tests"><div class="section-head"><h2 id="tests-h">Tests</h2></div><ul class="test-list">' +
      c.tests.map(function (t, i) { return testCard(c, run, t, i, activeId); }).join('') + '</ul></div>';
    lastRan = null;
    return html;
  }

  // The Run test button. With no usable prediction it shows an error on that card and stops: the program
  // never runs before the learner has committed to an answer. Otherwise it runs the test through
  // NarrowCases.runTest, saves, moves on to the next test not yet run, and announces the result.
  A.actions['run'] = function (c, run, el) {
    var id = el.getAttribute('data-test');
    var pred = C.normalizePrediction(c, run.predictions[id]);
    if (pred === null) {
      var msg = c.predictionType === 'bool' ? 'Choose True or False first.' : 'Enter a whole number first, for example 12.';
      document.getElementById('err-' + id).textContent = msg; // read on focus via aria-describedby, so not announced as well
      invalid(id, true);
      var field = main.querySelector('[data-pred="' + id + '"]');
      if (field) field.focus();
      return;
    }
    var e = C.runTest(c, run, id, pred);
    save();
    delete reopen[id];
    lastRan = id;
    ui.flash = true;
    // Move on to the next test that hasn't run; once all have run, stay on this card's "Run again".
    var next = c.tests.filter(function (t) { return !C.latestEvidence(run, t.id); })[0];
    ui.active[c.id] = next ? next.id : id;
    A.focusAfterRender = next ? predKey(c, run, next.id) : 'run-' + id;
    render();
    announce((e.meetsRequirement ? 'Meets requirement. ' : 'Breaks requirement. ') + C.feedbackFor(e)[0].replace(/`/g, ''));
  };

  // The number field, or the True/False group, is marked invalid while its "first" error shows.
  function invalid(id, on) {
    var f = main.querySelector('[data-pred="' + id + '"]');
    f = f && (f.type === 'radio' ? f.closest('fieldset') : f);
    if (f) { if (on) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); }
  }
  // core.js clears the error text on input; clear the invalid state with it.
  main.addEventListener('input', function (ev) { var id = ev.target.getAttribute && ev.target.getAttribute('data-pred'); if (id) invalid(id, false); });

  // "Run again" re-opens the prediction control inline; the next run is added to the evidence log like any other.
  A.actions['rerun'] = function (c, run, el) {
    var id = el.getAttribute('data-test');
    reopen[id] = true;
    ui.active[c.id] = id;
    A.focusAfterRender = predKey(c, run, id);
    render();
  };

  A.v.promptBox = promptBox;
  A.v.predictionControl = predictionControl;
  A.v.compareBlock = compareBlock;
  A.v.testCard = testCard;
  A.v.testsSection = testsSection;
})();
