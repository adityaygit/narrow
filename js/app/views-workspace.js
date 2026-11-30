/* Workspace frame: step tracker, editor, inspect panel, side pane and layout. Registers on window.NarrowApp (see js/app/core.js).

   The workspace is laid out like a code editor so the learner practises in the kind of place they will debug
   later: the brief and the code on the left, the console under them, and a side pane on the right with three
   tabs (Tests or Fix, Evidence, Hints). Below 1024px wide the panes stack in one column instead. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, announce = A.announce, save = A.save, highlight = A.highlight, render = A.render, kindBadge = A.kindBadge, backLink = A.backLink, shownVariant = A.shownVariant, kbd = A.kbd, showTab = A.showTab, ICON = A.ICON, ui = A.ui, C = A.C;

  // The landing's six method steps, each marked from real run state.
  function steps(c, run) {
    var predicted = c.tests.every(function (t) { return C.latestEvidence(run, t.id) || C.normalizePrediction(c, run.predictions[t.id]) !== null; });
    var ran = c.tests.every(function (t) { return !!C.latestEvidence(run, t.id); });
    var list = [
      { label: 'Read', done: true },
      { label: 'Predict', done: predicted },
      { label: 'Run', done: ran },
      { label: 'Inspect', done: !!run.inspected },
      { label: 'Explain', done: run.cause.solved },
      { label: 'Fix & verify', done: run.verified }
    ];
    var prev = ui.steps[c.id];
    ui.steps[c.id] = list.map(function (s) { return s.done; });
    // While fixing, the fix is the step at hand even if an earlier step was skipped.
    var current = run.phase === 'fix' && !run.verified ? list.length - 1 : list.findIndex(function (s) { return !s.done; });
    return '<ol class="ws-steps" data-tour="steps" aria-label="Case steps">' + list.map(function (s, i) {
      var st = i === current ? 'current' : s.done ? 'done' : 'todo';
      var fresh = s.done && prev && !prev[i];
      return '<li class="ws-step is-' + st + (fresh ? ' just-done' : '') + '"' + (st === 'current' ? ' aria-current="step"' : '') + '>' +
        '<span class="b-step-num" aria-hidden="true">' + (st === 'done' ? ICON.check : (i + 1)) + '</span>' +
        '<span class="ws-step-l">' + esc(s.label) + '<span class="sr-only">' + (st === 'done' ? ', done' : st === 'current' ? ', current' : ', to do') + '</span></span></li>';
    }).join('') + '</ol>';
  }

  // The inspect panel shows once the line has been inspected, unless the learner hid it again.
  function inspectShown(c, run) { return run.inspected && !(ui.inspectHidden && ui.inspectHidden[c.id]); }

  // The code pane. The suspect line is a button: pressing it (or the I key) opens the inspector for that
  // line. In the fix step the code shows the learner's chosen fix, marked "Line N edited".
  function editor(c, run) {
    var variant = shownVariant(c, run);
    var edited = run.phase === 'fix' && variant !== c.originalVariant;
    var open = inspectShown(c, run);
    var lines = c.code(variant).map(function (text, i) {
      var n = i + 1;
      var suspect = n === c.inspectLine && (run.inspected || run.phase === 'fix');
      var cls = 'code-line' + (edited && n === c.fixLine ? ' is-edited' : '') + (suspect ? ' is-suspect' : '');
      var inner = '<span class="ln" aria-hidden="true">' + n + '</span><code>' + highlight(text) + '</code>';
      var style = ' style="--i:' + i + '"';
      if (n === c.inspectLine) {
        return '<button type="button" class="' + cls + ' is-inspectable' + (open ? ' is-inspected' : '') + '"' + style + (run.evidence.length ? ' data-tour="inspect"' : '') + ' data-action="inspect" data-key="inspect-line"' + A.ks('I') + ' aria-expanded="' + open + '" aria-controls="inspect-panel" aria-label="Line ' + n + ': ' + esc(text.trim()) + '. Inspect this line">' +
          inner + '<span class="inspect-tag">' + ICON.search + '<span>Inspect</span>' + kbd('I') + '</span></button>';
      }
      return '<div class="' + cls + '"' + style + '>' + inner + '</div>';
    }).join('');
    return '' +
      '<div data-tour="code" class="b-file ws-file' + (ui.flash ? ' is-running' : '') + '">' +
        '<div class="b-file-bar"><span class="b-file-tab">' + esc(c.file) + '</span>' +
          '<span class="b-file-meta">' + (edited ? 'Line ' + c.fixLine + ' edited' : 'Read-only') + '</span></div>' +
        '<div class="code b-code" role="group" tabindex="0" aria-label="' + esc(c.file) + ' source code">' + lines + '</div>' +
      '</div>' + (open ? inspectPanel(c, run, variant) : '');
  }

  // The inspector: what the suspect line does for each test. It only shows values for tests already run
  // (or, while fixing, for the fix already tried), so it never gives away a result before the prediction.
  function inspectPanel(c, run, variant) {
    var attempt = null;
    if (run.phase === 'fix') run.fix.attempts.forEach(function (a) { if (a.variant === variant) attempt = a; });
    var rows = c.tests.map(function (t) {
      var known = run.phase === 'fix' ? !!attempt : !!C.latestEvidence(run, t.id);
      var value = known ? c.evaluate(variant, t).inspect : (run.phase === 'fix' ? 'Run all tests to see this value.' : 'Run this test to see its value.');
      // The input goes in its own column only when the value doesn't already spell it out ("70 > 70 → False").
      var input = known && value.indexOf(t.inputLabel) !== -1 ? '' : '<code class="ws-inspect-in">' + esc(t.inputLabel) + '</code>';
      // A value written as a sentence (ends with a period) is set as prose, not as a mono value.
      var prose = known && /\.$/.test(value) ? ' is-prose' : '';
      return '<li class="' + (known ? '' : 'is-pending') + (input ? '' : ' is-wide') + '">' + input + '<span class="ws-inspect-v' + prose + '">' + A.prose(value) + '</span></li>';
    }).join('');
    return '' +
      '<div class="ws-inspect" id="inspect-panel">' +
        '<div class="ws-inspect-head"><h2 id="inspect-h">' + A.prose(c.inspectTitle) + '</h2>' +
        '<button type="button" class="btn btn-ghost" data-action="inspect" data-key="inspect-close">Hide</button></div>' +
        '<p class="ws-inspect-help">' + A.prose(c.inspectHelp) + '</p>' +
        '<ul class="b-panel ws-inspect-list">' + rows + '</ul>' +
      '</div>';
  }

  // ---------- side pane ----------
  // The right-hand pane and its three tabs.
  function sidePane(c, run) {
    if (ui.tabCase !== c.id) { ui.tab = 'main'; ui.tabCase = c.id; }
    var tabs = [
      ['main', run.phase === 'fix' ? 'Fix' : 'Tests', null],
      ['evidence', 'Evidence', run.evidence.length],
      ['hints', 'Hints', run.hints]
    ];
    var bar = '<div class="cb-bar ws-tabs"><div class="cb-tabs" role="tablist" aria-label="Investigation">' + tabs.map(function (t) {
      var sel = ui.tab === t[0];
      return '<button type="button" role="tab" id="tab-' + t[0] + '" class="cb-tab ws-tab" data-action="tab" data-tab="' + t[0] + '" data-key="tab-' + t[0] + '"' + (t[0] === 'evidence' ? A.ks('E') : '') + ' aria-selected="' + sel + '" aria-controls="tabpanel" tabindex="' + (sel ? 0 : -1) + '">' +
        t[1] + (t[2] !== null ? '<span class="ws-tab-count">' + t[2] + '</span>' : '') + '</button>';
    }).join('') + '</div></div>';
    var content;
    if (ui.tab === 'evidence') content = A.v.evidencePanel(c, run);
    else if (ui.tab === 'hints') content = A.v.hintsPanel(c, run);
    else if (run.phase === 'fix') content = A.v.promptBox(c, run) + A.v.fixPanel(c, run);
    else content = A.v.promptBox(c, run) + A.v.testsSection(c, run) + A.v.explainPanel(c, run);
    return '' +
      '<div class="pane pane-side" data-tour="work">' + bar +
        '<div class="pane-scroll side-body' + (ui.switching ? ' is-switching' : '') + '" id="tabpanel" role="tabpanel" aria-labelledby="tab-' + ui.tab + '" data-scroll="side-' + ui.tab + '">' + content + '</div>' +
        A.v.kbdBar(c, run) +
      '</div>';
  }

  // The whole workspace screen: the bar with the six steps, Tour and Restart, then the panes.
  function viewWorkspace(c, run) {
    return '' +
      '<div class="container workspace ide">' +
        '<div class="ws-bar">' +
          backLink() +
          '<div class="ws-title"><h1 tabindex="-1">' + esc(c.title) + '</h1>' + kindBadge(c) + '</div>' +
          steps(c, run) +
          '<button type="button" class="btn btn-ghost ws-tour" data-action="tour" data-key="tour-btn" data-tour="tour-btn">Tour</button>' +
          '<button type="button" class="btn btn-ghost ws-restart" data-action="restart" data-case="' + c.id + '" data-key="ws-restart">Restart</button>' +
        '</div>' +
        '<div class="ide-body">' +
          '<div class="pane pane-editor"><div class="pane-scroll ws-editor" data-scroll="editor">' +
            '<div class="ws-brief" data-tour="brief">' +
              '<div class="b-panel"><h2 class="b-label">Requirement</h2><p class="ws-req">' + A.prose(c.requirement) + '</p></div>' +
              '<div class="b-panel"><h2 class="b-label">Bug report</h2><p class="ws-report">' + A.prose(c.report) + '</p></div>' +
            '</div>' +
            editor(c, run) +
          '</div></div>' +
          sidePane(c, run) +
          A.v.consolePane(c, run) +
        '</div>' +
      '</div>';
  }

  // First use marks the step done; after that the button only shows or hides the panel, so hiding never undoes Inspect.
  A.actions['inspect'] = function (c, run) {
    ui.inspectHidden = ui.inspectHidden || {};
    if (!run.inspected) { run.inspected = true; ui.inspectHidden[c.id] = false; save(); }
    else ui.inspectHidden[c.id] = !ui.inspectHidden[c.id];
    A.focusAfterRender = 'inspect-line';
    render();
    var panel = document.getElementById('inspect-panel');
    if (panel) {
      panel.scrollIntoView({ block: 'nearest' });
      announce('Showing values for line ' + c.inspectLine + '.');
    }
  };
  A.actions['tab'] = function (c, run, el) { showTab(el.getAttribute('data-tab')); };

  A.v.steps = steps;
  A.v.editor = editor;
  A.v.inspectPanel = inspectPanel;
  A.v.sidePane = sidePane;
  A.v.viewWorkspace = viewWorkspace;
})();
