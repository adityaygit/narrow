/* Cases screen (library): the landing's tabbed case browser plus progress. Registers on window.NarrowApp (see js/app/core.js). */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, caseUrl = A.caseUrl, caseStatus = A.caseStatus, highlight = A.highlight, ICON = A.ICON, C = A.C;

  function srTitle(c) { return '<span class="sr-only">: ' + esc(c.title) + '</span>'; }

  // Entry button for a case: "Open case", "Resume" (links) or "Practice again" (action, A1 adds the confirm).
  function caseAction(c, st, primary) {
    var cls = 'btn ' + (primary ? 'btn-primary' : 'btn-secondary');
    if (st.action === 'Practice again') return '<button class="' + cls + '" data-action="practice" data-case="' + c.id + '" data-key="practice-' + c.id + '">Practice again' + srTitle(c) + ICON.arrow + '</button>';
    return '<a class="' + cls + '" href="' + caseUrl(c.id) + '" data-key="open-' + c.id + '">' + esc(st.action) + srTitle(c) + ICON.arrow + '</a>';
  }

  // Selected tab: the one picked on this visit, else the first case that isn't completed (case 1 for a new user).
  function selectedCase() {
    var picked = A.ui.libraryTab && C.getCase(A.ui.libraryTab);
    if (picked) return picked;
    return C.CASES.filter(function (c) { return caseStatus(c).kind !== 'done'; })[0] || C.CASES[0];
  }

  // The case's buggy code as a read-only preview, with line numbers and Python colouring.
  function codeBlock(c) {
    return '<div role="group" aria-label="' + esc(c.title) + ', Python code"><pre class="cb-code code">' + c.code(c.originalVariant).map(function (text, i) {
      return '<span class="code-line"><span class="ln">' + (i + 1) + '</span><code>' + highlight(text) + '</code></span>';
    }).join('') + '</pre></div>';
  }

  // One case's tab panel: its code, skill, tests with their expected results, status and entry button.
  function panel(c, on) {
    var st = caseStatus(c);
    var restart = st.kind === 'progress'
      ? '<button class="btn btn-ghost" data-action="restart" data-case="' + c.id + '" data-key="restart-' + c.id + '">Restart' + srTitle(c) + '</button>' : '';
    var tests = c.tests.map(function (t) {
      return '<li><code>' + esc(t.label) + '</code><span>expects <code>' + esc(t.expected) + '</code></span></li>';
    }).join('');
    return '' +
      '<div class="cb-panel" id="lib-panel-' + c.id + '" role="tabpanel" aria-labelledby="lib-tab-' + c.id + '"' + (on ? '' : ' hidden') + '>' +
        '<div class="cb-main">' +
          codeBlock(c) +
          '<div class="cb-meta">' +
            '<p class="cb-kind">Case ' + c.number + ' · ' + (c.kind === 'guided' ? 'Guided' : 'Independent') + ' · ' + esc(c.skill) + '</p>' +
            '<h2 class="cb-title">' + esc(c.title) + '</h2>' +
            '<p class="cb-blurb">' + esc(c.blurb) + '</p>' +
            '<ul class="cb-tests" aria-label="Tests">' + tests + '</ul>' +
          '</div>' +
        '</div>' +
        '<div class="cb-foot lib-foot">' +
          caseAction(c, st, true) + restart +
          '<span class="lib-status">' + (st.kind === 'done' ? ICON.check : ICON.dot) + '<span>' + esc(st.label) + '</span></span>' +
        '</div>' +
      '</div>';
  }

  // The Cases screen: a tab per case, then the Progress panel (js/app/views-progress.js).
  function viewLibrary() {
    // A fresh visit to Cases recomputes the default tab; re-renders on this screen keep the pick.
    if (A.lastRoute !== 'library:') A.ui.libraryTab = null;
    var sel = selectedCase();
    var tabs = C.CASES.map(function (c) {
      var on = c === sel;
      return '<button class="cb-tab lib-tab" type="button" role="tab" id="lib-tab-' + c.id + '" aria-controls="lib-panel-' + c.id + '"' +
        ' aria-selected="' + on + '"' + (on ? '' : ' tabindex="-1"') +
        ' data-action="library-tab" data-case="' + c.id + '" data-key="lib-tab-' + c.id + '">' +
        '<span class="lib-tab-n">Case ' + c.number + '</span><span class="lib-tab-t">' + esc(c.title) + '</span></button>';
    }).join('');
    var t = A.today();
    return '' +
      '<div class="container lib">' +
        '<p class="section-tag">Cases</p>' +
        '<h1 class="section-title" tabindex="-1">Two cases, one method</h1>' +
        '<p class="section-desc">Each case is a short Python function with one logical error, plus the requirement it should meet and a bug report.</p>' +
        '<div class="section-body">' +
          '<div class="card cb">' +
            '<div class="cb-bar"><div class="cb-tabs" role="tablist" aria-label="Cases" data-lib-tabs>' + tabs + '</div></div>' +
            C.CASES.map(function (c) { return panel(c, c === sel); }).join('') +
          '</div>' +
          '<div class="lib-progress">' + A.v.viewProgress(A.P.stats(A.state.history.filter(function (h) { return C.getCase(h.caseId); }), t), t) + '</div>' +
        '</div>' +
      '</div>';
  }

  // Shows another case's tab and keeps keyboard focus on it.
  function pickTab(id) {
    A.ui.libraryTab = id;
    A.focusAfterRender = 'lib-tab-' + id;
    A.render();
  }

  A.actions['library-tab'] = function (c, run, el) { pickTab(el.getAttribute('data-case')); };

  // Arrow keys, Home and End move between the case tabs (keyboard.js only handles keys inside a case).
  A.main.addEventListener('keydown', function (ev) {
    var tab = ev.target.closest && ev.target.closest('[data-lib-tabs] [role="tab"]');
    if (!tab || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var ids = C.CASES.map(function (c) { return c.id; });
    var i = ids.indexOf(tab.getAttribute('data-case'));
    var n = ids.length;
    var j = ev.key === 'ArrowRight' ? (i + 1) % n : ev.key === 'ArrowLeft' ? (i - 1 + n) % n : ev.key === 'Home' ? 0 : ev.key === 'End' ? n - 1 : -1;
    if (j < 0) return;
    ev.preventDefault();
    pickTab(ids[j]);
  });

  A.v.caseAction = caseAction;
  A.v.viewLibrary = viewLibrary;
})();
