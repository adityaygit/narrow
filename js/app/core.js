/* Narrow app core: state, shared helpers, routing, render, shared actions and keyboard handling.
   Each screen lives in js/app/views-*.js: it adds its view functions to NarrowApp.v and its click actions to NarrowApp.actions.
   js/app/boot.js starts the app once every file has loaded. */
(function () {
  'use strict';

  var C = window.NarrowCases;
  var P = window.NarrowProgress;
  var A = window.NarrowApp = { C: C, P: P, v: {}, state: null, lastRoute: null, focusAfterRender: null };

  function safeLocalStorage() { try { return window.localStorage; } catch (e) { return null; } }
  var store = P.createStore(safeLocalStorage());
  A.state = store.load();
  var main = document.getElementById('main');
  var live = document.getElementById('live');
  // ---------- helpers ----------
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function today() { return P.dateKey(new Date()); }
  function fmtDate(key, opts) {
    return P.keyToDate(key).toLocaleDateString(undefined, opts || { weekday: 'long', month: 'long', day: 'numeric' });
  }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }
  function save() { store.save(A.state); renderSaveStatus(); }
  function runFor(id) { return A.state.runs[id] || null; }
  function caseUrl(id) { return '#/case/' + id; }

  var ICON = {
    check: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    dot: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3" fill="currentColor"/></svg>',
    arrow: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    back: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H4M7.5 4.5L4 8l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    flame: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c.5 2.5 3.5 4 3.5 7.5A3.5 3.5 0 0 1 4.5 9c0-1.4.6-2.4 1.4-3.2.1 1 .6 1.7 1.3 2C7 6 7.3 3.6 8 1.5z" fill="currentColor"/></svg>',
    bulb: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 12.5h4M6.5 14.5h3M8 1.5a4.5 4.5 0 0 0-2.6 8.2c.4.3.6.8.6 1.3h4c0-.5.2-1 .6-1.3A4.5 4.5 0 0 0 8 1.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    search: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 10.5L14 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    play: '<svg class="i" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/></svg>'
  };

  function status(kind, text) {
    var icon = kind === 'good' ? ICON.check : kind === 'bad' ? ICON.x : ICON.dot;
    return '<span class="status status-' + kind + '">' + icon + '<span>' + esc(text) + '</span></span>';
  }

  // Minimal Python highlighter for the case code.
  function highlight(line) {
    var out = '';
    var re = /(\s+|\bdef\b|\breturn\b|\bfor\b|\bin\b|\brange\b|\blen\b|\d+|[A-Za-z_]\w*|>=|<=|\+=|[><+\-=:()[\],])/g;
    var last = 0;
    var m;
    while ((m = re.exec(line))) {
      if (m.index > last) out += esc(line.slice(last, m.index));
      var t = m[0];
      var cls = /^(def|return|for|in)$/.test(t) ? 'kw'
        : /^(range|len)$/.test(t) ? 'bi'
        : /^\d+$/.test(t) ? 'num'
        : /^(>=|<=|\+=|[><+\-=])$/.test(t) ? 'op'
        : /^[()[\],:]$/.test(t) ? 'pn' : '';
      out += cls ? '<span class="tk-' + cls + '">' + esc(t) + '</span>' : esc(t);
      last = re.lastIndex;
    }
    return out + esc(line.slice(last));
  }

  // ---------- storage status ----------
  // Written only when availability changes, so saving on every keystroke doesn't touch the DOM (B7).
  var lastAvailable = null;
  function renderSaveStatus() {
    var ok = store.available();
    if (ok === lastAvailable) return;
    lastAvailable = ok;
    var el = document.getElementById('save-status');
    el.innerHTML = ok ? ICON.dot + '<span>Saved on this device only</span>' : ICON.x + '<span>Not saved</span>';
    el.className = 'save-status ' + (ok ? 'is-ok' : 'is-off');
    document.getElementById('storage-banner').hidden = ok;
  }

  // ---------- confirm dialog ----------
  function confirmAction(title, body, okLabel) {
    var dlg = document.getElementById('confirm');
    document.getElementById('confirm-title').textContent = title;
    document.getElementById('confirm-body').textContent = body;
    document.getElementById('confirm-ok').textContent = okLabel;
    var opener = document.activeElement;
    return new Promise(function (resolve) {
      if (typeof dlg.showModal !== 'function') { resolve(window.confirm(title + '\n\n' + body)); return; }
      dlg.returnValue = '';
      dlg.addEventListener('close', function onClose() {
        dlg.removeEventListener('close', onClose);
        if (opener && document.contains(opener)) opener.focus();
        resolve(dlg.returnValue === 'ok');
      });
      dlg.showModal();
      dlg.querySelector('[data-autofocus]').focus();
    });
  }

  // ---------- routing ----------
  function parseRoute() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'case' && C.getCase(parts[1])) return { name: 'case', id: parts[1] };
    if (parts[0] === 'python' && C.getCase(parts[1])) return { name: 'python', id: parts[1] };
    return { name: 'library' }; // every other route, old #/welcome included
  }

  function render() {
    var r = parseRoute();
    var key = r.name + ':' + (r.id || '');
    var routeChanged = key !== A.lastRoute;
    var prevFocusKey = !routeChanged && document.activeElement && document.activeElement.getAttribute('data-key');
    var scrolls = {};
    if (!routeChanged) main.querySelectorAll('[data-scroll]').forEach(function (el) { scrolls[el.getAttribute('data-scroll')] = el.scrollTop; });
    var html;
    if (r.name === 'case') html = viewCase(C.getCase(r.id));
    else if (r.name === 'python') html = A.v.viewPython(C.getCase(r.id));
    else html = A.v.viewLibrary();
    main.innerHTML = '<div class="screen' + (routeChanged ? ' is-entering' : '') + '">' + html + '</div>';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === r.name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    A.lastRoute = key;
    main.querySelectorAll('[data-scroll]').forEach(function (el) {
      var k = el.getAttribute('data-scroll');
      if (k === 'console' && (ui.consoleGrew || routeChanged)) el.scrollTop = el.scrollHeight;
      else if (scrolls[k] != null) el.scrollTop = scrolls[k];
    });
    ui.flash = false; ui.justVerified = false; ui.switching = false; ui.consoleGrew = false;
    var target = null;
    if (A.focusAfterRender) target = main.querySelector('[data-key="' + A.focusAfterRender + '"]');
    if (!target && prevFocusKey) target = main.querySelector('[data-key="' + prevFocusKey + '"]');
    if (!target && routeChanged) {
      target = main.querySelector('h1');
      window.scrollTo(0, 0);
    }
    A.focusAfterRender = null;
    if (target) {
      target.focus({ preventScroll: true });
      if (!routeChanged && target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }
    var h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' · ' : '') + 'Narrow';
    // Tour and one-time tips (js/app/tour.js) re-anchor after every render; they may take focus.
    if (A.tour && A.tour.afterRender) A.tour.afterRender({ route: r, routeChanged: routeChanged });
  }


  // Read-only code block for previews, with the gutter mark on the suspect line.
  function staticCode(lines, suspectLine) {
    return '<div class="code" aria-hidden="true">' + lines.map(function (text, i) {
      return '<div class="code-line' + (i + 1 === suspectLine ? ' is-suspect' : '') + '"><span class="ln">' + (i + 1) + '</span><code>' + highlight(text) + '</code></div>';
    }).join('') + '</div>';
  }

  function caseStatus(c) {
    var run = runFor(c.id);
    var times = A.state.history.filter(function (h) { return h.caseId === c.id; }).length;
    if (run && !run.completed && run.phase !== 'intro' && validRun(c, run)) {
      return { kind: 'progress', label: 'In progress', action: 'Resume', times: times };
    }
    if (times > 0) return { kind: 'done', label: times === 1 ? 'Completed' : 'Completed ' + times + ' times', action: 'Practice again', times: times };
    return { kind: 'new', label: 'Not started', action: 'Open case', times: 0 };
  }

  function kindBadge(c) {
    return '<span class="badge badge-' + c.kind + '">' + (c.kind === 'guided' ? 'Guided' : 'Independent') + '</span>';
  }

  // ---------- case screens ----------
  // A saved run is replaced with a fresh one when its shape would break a view (hand-edited or older storage).
  function validRun(c, r) {
    function obj(o) { return !!o && typeof o === 'object'; }
    return obj(r) && /^(intro|investigate|fix|summary)$/.test(r.phase) &&
      obj(r.predictions) && obj(r.cause) && Array.isArray(r.cause.attempts) && obj(r.fix) &&
      Array.isArray(r.evidence) && Array.isArray(r.fix.attempts) &&
      r.evidence.every(function (e) { return obj(e) && !!C.getTest(c, e.testId); }) &&
      r.fix.attempts.every(function (a) { return obj(a) && !!C.getVariant(c, a.variant) && Array.isArray(a.results); }) &&
      (r.fix.selected == null || !!C.getVariant(c, r.fix.selected));
  }
  function ensureRun(c) {
    if (!validRun(c, A.state.runs[c.id])) { A.state.runs[c.id] = C.createRun(c.id); save(); }
    return A.state.runs[c.id];
  }

  function viewCase(c) {
    var run = ensureRun(c);
    if (run.phase === 'intro') return A.v.viewIntro(c);
    if (run.phase === 'summary') return A.v.viewSummary(c, run);
    return A.v.viewWorkspace(c, run);
  }

  function backLink() {
    return '<a class="back" href="#/library">' + ICON.back + '<span>Cases</span></a>';
  }

  // ---------- workspace: editor shell ----------
  // Transient UI state (not saved): side tab, active test, one-shot motion flags.
  var ui = { tab: 'main', tabCase: null, active: {}, flash: false, justVerified: false, seen: {}, steps: {}, switching: false };

  function shownVariant(c, run) {
    return run.phase === 'fix' ? (run.fix.selected || c.originalVariant) : c.originalVariant;
  }

  function kbd(k, cls) { return '<kbd class="kbd' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + k + '</kbd>'; }

  function activeTest(c, run) {
    var id = ui.active[c.id];
    if (id && C.getTest(c, id)) return id;
    var unrun = c.tests.filter(function (t) { return !C.latestEvidence(run, t.id); })[0];
    return (unrun || c.tests[0]).id;
  }

  // ---------- actions ----------
  function currentCase() { var r = parseRoute(); return r.name === 'case' ? C.getCase(r.id) : null; }

  function showTab(tab) {
    if (ui.tab !== tab) ui.switching = true;
    ui.tab = tab;
    A.focusAfterRender = 'tab-' + tab;
    render();
  }

  function startFresh(id) {
    A.state.runs[id] = C.createRun(id);
    ui.seen[id] = 0; ui.steps[id] = null; ui.active[id] = null; ui.tab = 'main';
    save();
    if (location.hash === caseUrl(id)) { A.lastRoute = null; render(); } else location.hash = caseUrl(id);
  }

  var actions = {
    restart: function (c, run, el) {
      var id = el.getAttribute('data-case');
      var target = C.getCase(id);
      confirmAction('Restart "' + target.title + '"?', 'This clears your predictions, evidence, hints and fix attempts for this case. Completed cases and your progress are kept.', 'Restart case')
        .then(function (ok) { if (ok) startFresh(id); });
    },
    practice: function (c, run, el) {
      var id = el.getAttribute('data-case');
      var done = A.state.runs[id];
      if (!done || !done.completed) { startFresh(id); return; }
      confirmAction('Practice "' + C.getCase(id).title + '" again?', 'This starts a fresh attempt. Your completion stays in your progress.', 'Practice again')
        .then(function (ok) { if (ok) startFresh(id); });
    }
  };

  main.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el || !main.contains(el)) return;
    var fn = actions[el.getAttribute('data-action')];
    if (!fn) return;
    ev.preventDefault();
    var c = currentCase();
    fn(c, c ? A.state.runs[c.id] : null, el);
  });

  // Predictions and fix choices are kept without re-rendering while typing.
  main.addEventListener('input', function (ev) {
    var el = ev.target;
    var c = currentCase();
    if (!c) return;
    var run = A.state.runs[c.id];
    var testId = el.getAttribute('data-pred');
    if (testId) {
      run.predictions[testId] = el.value;
      var err = document.getElementById('err-' + testId);
      if (err) err.textContent = '';
      save();
    }
  });
  main.addEventListener('change', function (ev) {
    var el = ev.target;
    var c = currentCase();
    if (!c) return;
    var run = A.state.runs[c.id];
    if (el.name === 'fix') {
      run.fix.selected = el.value;
      save();
      render();
    } else if (el.name === 'cause') {
      main.querySelectorAll('.explain-panel .choice').forEach(function (l) { l.classList.remove('is-correct', 'is-wrong'); });
    }
  });

  window.addEventListener('hashchange', render);
  // Same as the landing: the nav gets its bottom border once the page scrolls.
  var nav = document.querySelector('header.nav');
  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  // Another tab changed progress: reload state so this tab doesn't overwrite it with stale data.
  window.addEventListener('storage', function (ev) {
    if (ev.key === P.STORAGE_KEY) { A.state = store.load(); render(); }
  });

  // ---------- exports for the view files ----------
  A.esc = esc;
  // Case text marks code with backticks: escape it, then set each `span` as <code>.
  A.prose = function (s) { return esc(s).replace(/`([^`]+)`/g, "<code class=\"mono\">$1</code>"); };
  A.today = today;
  A.fmtDate = fmtDate;
  A.plural = plural;
  A.announce = announce;
  A.save = save;
  A.runFor = runFor;
  A.caseUrl = caseUrl;
  A.status = status;
  A.highlight = highlight;
  A.renderSaveStatus = renderSaveStatus;
  A.confirmAction = confirmAction;
  A.parseRoute = parseRoute;
  A.render = render;
  A.staticCode = staticCode;
  A.caseStatus = caseStatus;
  A.kindBadge = kindBadge;
  A.ensureRun = ensureRun;
  A.viewCase = viewCase;
  A.backLink = backLink;
  A.shownVariant = shownVariant;
  A.kbd = kbd;
  A.activeTest = activeTest;
  A.currentCase = currentCase;
  A.showTab = showTab;
  A.startFresh = startFresh;
  A.ICON = ICON;
  A.ui = ui;
  A.store = store;
  A.main = main;
  A.live = live;
  A.actions = actions;
  // aria-keyshortcuts for a control: single-key shortcuts only while the switch is on; Enter always works.
  A.ks = function (key, always) { return always || (A.shortcutsOn && A.shortcutsOn()) ? ' aria-keyshortcuts="' + key + '"' : ''; };
  A.start = function () { renderSaveStatus(); render(); onScroll(); };
})();
