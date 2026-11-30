/* Keyboard: Enter-to-run, the active test card, single-key shortcuts, the shortcut switch and the shortcut bar. Registers on window.NarrowApp (see js/app/core.js). */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var ui = A.ui, main = A.main, actions = A.actions, kbd = A.kbd, save = A.save, render = A.render, showTab = A.showTab, activeTest = A.activeTest, currentCase = A.currentCase;

  // Single-key shortcuts can be switched off (WCAG 2.1.4). Saved per device; on by default.
  var SHORTCUTS_KEY = 'narrow.shortcuts';
  var shortcutsOn = true;
  try { shortcutsOn = window.localStorage.getItem(SHORTCUTS_KEY) !== 'off'; } catch (e) { /* storage blocked: stay on */ }

  document.documentElement.classList.toggle('kbd-off', !shortcutsOn); // tests.css hides single-key keycaps while off

  // Explain: every test has run, so picking and predicting tests are no longer the step at hand.
  function explaining(c, run) { return run.phase !== 'fix' && A.C.testsRunCount(c, run) === c.tests.length; }

  function kbdBar(c, run) {
    var items = run.phase === 'fix'
      ? [['1–' + c.variants.length, 'choose fix'], ['↵', 'run all tests'], ['I', 'inspect'], ['H', 'hint'], ['E', 'evidence']]
      : explaining(c, run) ? [['I', 'inspect'], ['H', 'hint'], ['E', 'evidence']]
      : [['1–' + c.tests.length, 'pick test'], c.predictionType === 'bool' ? ['T F', 'predict'] : null, ['↵', 'run'], ['I', 'inspect'], ['H', 'hint'], ['E', 'evidence']];
    // Shortcuts off: only Enter still works, so only Enter is listed.
    items = items.filter(function (k) { return k && (shortcutsOn || k[0] === '↵'); });
    // The list is visual only (buttons carry aria-keyshortcuts); the switch must stay reachable, so the bar itself isn't hidden.
    // The switch's name stays "Shortcuts"; aria-pressed carries the state, the on/off word is visual only.
    return '<div class="kbd-bar">' + items.map(function (k) {
      return '<span aria-hidden="true">' + k[0].split(' ').map(function (x) { return kbd(x); }).join('') + k[1] + '</span>';
    }).join('') +
      '<button type="button" class="btn btn-ghost kbd-switch" data-action="shortcuts" data-key="kbd-switch" aria-pressed="' + shortcutsOn + '">Shortcuts <span aria-hidden="true">' + (shortcutsOn ? 'on' : 'off') + '</span></button>' +
      '</div>';
  }

  // Re-render so views reading A.shortcutsOn() (aria-keyshortcuts) stay accurate; focus returns to the switch.
  actions.shortcuts = function () {
    shortcutsOn = !shortcutsOn;
    try { window.localStorage.setItem(SHORTCUTS_KEY, shortcutsOn ? 'on' : 'off'); } catch (e) { /* not saved; still applies to this page */ }
    document.documentElement.classList.toggle('kbd-off', !shortcutsOn);
    A.focusAfterRender = 'kbd-switch';
    render();
  };
  A.shortcutsOn = function () { return shortcutsOn; };

  main.addEventListener('keydown', function (ev) {
    // Enter in a number prediction runs that test (even with shortcuts off).
    var el = ev.target;
    if (ev.key === 'Enter' && el.matches && el.matches('input[data-pred]:not([type=radio])')) {
      ev.preventDefault();
      var btn = main.querySelector('[data-action="run"][data-test="' + el.getAttribute('data-pred') + '"]');
      if (btn) btn.click();
    }
  });

  // The test card you're working in becomes the active one (Enter runs it).
  main.addEventListener('focusin', function (ev) {
    var card = ev.target.closest && ev.target.closest('[data-test-card]');
    var c = currentCase();
    if (!card || !c) return;
    ui.active[c.id] = card.getAttribute('data-test-card');
    main.querySelectorAll('[data-test-card]').forEach(function (el) { el.classList.toggle('is-active', el === card); });
  });

  var TAB_KEYS = { ArrowRight: 1, ArrowLeft: -1, Home: 0, End: 0 };

  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return;
    if (document.getElementById('confirm').open) return;
    if (A.tour && A.tour.isOpen('tour')) return; // the tour card owns the keyboard; tips leave shortcuts on
    var c = currentCase();
    var run = c && A.state.runs[c.id];
    if (!run || (run.phase !== 'investigate' && run.phase !== 'fix')) return;
    var el = ev.target;
    var k = ev.key;
    var isEl = !!el.matches;
    // Tabs: arrows wrap, Home/End jump. Order comes from the rendered tablist so it holds in every phase.
    if (isEl && el.matches('[role=tab]') && k in TAB_KEYS) {
      var order = Array.prototype.map.call(main.querySelectorAll('[role=tab][data-tab]'), function (t) { return t.getAttribute('data-tab'); });
      var i = k === 'Home' ? 0 : k === 'End' ? order.length - 1 : order.indexOf(ui.tab) + TAB_KEYS[k];
      ev.preventDefault();
      showTab(order[(i + order.length) % order.length]);
      return;
    }
    // Only typing keeps every key. Shortcuts work from buttons, tabs and radios, where focus lands after each action.
    if (isEl && el.matches('input:not([type=radio]), textarea, select, [contenteditable], [contenteditable] *')) return;
    if (k === 'Enter') {
      // Buttons, links and tabs activate natively; cause radios have no Enter action.
      if (isEl && el.matches('button, a, summary, [role=tab], input[name=cause]')) return;
      // Results, feedback and hints the app moved focus to: Enter there must not run or verify again.
      if (isEl && (el.closest('.fx-verify, .fx-feedback, .hint-list, [data-key="cause-feedback"]') || el.matches('[tabindex="-1"]:not(h1):not(main)'))) return;
      ev.preventDefault();
      if (ui.tab !== 'main') { ui.tab = 'main'; render(); }
      var active = activeTest(c, run);
      // While explaining, Enter runs a card "Run again" re-opened, but doesn't re-open one itself.
      var btn = run.phase === 'fix' ? main.querySelector('[data-action="verify"]')
        : main.querySelector('[data-action="run"][data-test="' + active + '"]') || (!explaining(c, run) && main.querySelector('[data-action="rerun"][data-test="' + active + '"]'));
      if (btn) btn.click();
      return;
    }
    if (!shortcutsOn) return;
    var lower = k.toLowerCase();
    if (/^[1-9]$/.test(k)) {
      var n = +k - 1;
      if (run.phase === 'fix') {
        var v = c.variants[n];
        if (!v) return;
        run.fix.selected = v.id;
        save();
        ui.tab = 'main';
        A.focusAfterRender = 'fix-' + v.id;
      } else {
        if (explaining(c, run)) return;
        var t = c.tests[n];
        if (!t) return;
        ui.active[c.id] = t.id;
        ui.tab = 'main';
        // A test that already ran shows a collapsed card: focus its Run again button instead of a hidden control.
        if (A.C.latestEvidence(run, t.id) && !(ui.reopen && ui.reopen[t.id])) A.focusAfterRender = 'run-' + t.id;
        else A.focusAfterRender = c.predictionType === 'bool' ? 'pred-' + t.id + '-' + (run.predictions[t.id] || 'True') : 'pred-' + t.id;
      }
      ev.preventDefault();
      render();
      return;
    }
    if ((lower === 't' || lower === 'f') && run.phase !== 'fix' && !explaining(c, run) && c.predictionType === 'bool') {
      var id = activeTest(c, run);
      var val = lower === 't' ? 'True' : 'False';
      run.predictions[id] = val;
      if (A.C.latestEvidence(run, id)) { ui.reopen = ui.reopen || {}; ui.reopen[id] = true; } // re-open a collapsed card
      save();
      ui.tab = 'main';
      A.focusAfterRender = 'pred-' + id + '-' + val;
      ev.preventDefault();
      render();
      return;
    }
    if (lower === 'h') { ev.preventDefault(); actions.hint(c, run); return; }
    if (lower === 'i') { ev.preventDefault(); actions.inspect(c, run); return; }
    if (lower === 'e') { ev.preventDefault(); showTab('evidence'); }
  });

  A.v.kbdBar = kbdBar;
})();
