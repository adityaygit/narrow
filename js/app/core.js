/* Narrow app core: state, shared helpers, routing, render, shared actions and keyboard handling.
   Each screen lives in js/app/views-*.js: it adds its view functions to NarrowApp.v and its click actions to NarrowApp.actions.
   js/app/boot.js starts the app once every file has loaded.

   How the app works, in one paragraph:
   The whole app is one page (app.html). Which screen shows is decided by the part of the address after the #
   (#/library, #/case/<id>, #/python/<id>). After every action the app saves the state, then calls render(),
   which builds the current screen as an HTML string and puts it in <main>. Building the whole screen again is
   simple and fast at this size, and it means a screen can never show stale data. render() then puts the
   keyboard focus back where the learner was, and keeps each pane's scroll position, so the rebuild is not felt.
   Buttons say what they do with a data-action attribute; one click listener on <main> finds the matching
   function in A.actions. All case logic stays in js/cases.js, so this file only shows and saves. */
(function () {
  'use strict';

  var C = window.NarrowCases;
  var P = window.NarrowProgress;
  // The one shared object every app file adds to. A.v holds the screen views, A.actions the click actions.
  var A = window.NarrowApp = { C: C, P: P, v: {}, state: null, lastRoute: null, focusAfterRender: null };

  // Reading window.localStorage itself can throw when storage is blocked, so even that is guarded.

  function safeLocalStorage() { try { return window.localStorage; } catch (e) { return null; } }
  var store = P.createStore(safeLocalStorage());
  A.state = store.load();
  var main = document.getElementById('main');
  var live = document.getElementById('live');
  // ---------- helpers ----------
  // Makes text safe to put inside HTML. Every piece of text that goes into a screen passes through this,
  // including the learner's own typed predictions, so nothing they type can become part of the page's code.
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
  // Says a message to screen-reader users through the hidden live region in app.html (test results, hints,
  // fix results). It is cleared first, and set a moment later, so the same message twice is still read out.
  function announce(msg) { live.textContent = ''; setTimeout(function () { live.textContent = msg; }, 30); }
  // Saves after every action, so a reload or a closed tab never loses work.
  function save() { store.save(A.state); renderSaveStatus(); }
  function runFor(id) { return A.state.runs[id] || null; }
  function caseUrl(id) { return '#/case/' + id; }

  // Small line icons, drawn for this app as inline SVG so they need no files and take the text colour.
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

  // A status label: an icon plus words. Pass and fail are never shown by colour alone.
  function status(kind, text) {
    var icon = kind === 'good' ? ICON.check : kind === 'bad' ? ICON.x : ICON.dot;
    return '<span class="status status-' + kind + '">' + icon + '<span>' + esc(text) + '</span></span>';
  }

  // Minimal Python highlighter for the case code.
  // It only needs to know the few words and symbols the two cases use. The regular expression cuts a line into
  // pieces (spaces, keywords, numbers, names, operators, brackets), and each known kind is wrapped in a <span>
  // whose colour comes from the stylesheet. Everything is escaped on the way, so the code shows exactly as typed.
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
  // Asks before anything that throws work away (restart, practice again, clear progress). Uses the page's own
  // <dialog> so it matches the app and traps keyboard focus, and returns a Promise that is true for "OK".
  // Focus goes back to the button that opened it. Older browsers without <dialog> get window.confirm instead.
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
  // Turns the address into a screen. An unknown or old address goes to the Cases screen instead of an error.
  function parseRoute() {
    var parts = location.hash.replace(/^#\/?/, '').split('/');
    if (parts[0] === 'case' && C.getCase(parts[1])) return { name: 'case', id: parts[1] };
    if (parts[0] === 'python' && C.getCase(parts[1])) return { name: 'python', id: parts[1] };
    return { name: 'library' }; // every other route, old #/welcome included
  }

  /* Draws the current screen. Called after every action and whenever the address changes.
     Before replacing the screen it remembers which control had focus and how far each pane was scrolled
     (elements marked data-key and data-scroll), and afterwards it restores both. On a new screen, focus moves
     to its heading instead, which is how a screen-reader user hears that the screen changed. */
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

  // How a case shows on the Cases screen: not started, in progress, or completed (and how many times),
  // with the matching button label.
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
  // The run for a case, starting a fresh one if there is none or the saved one is unusable.
  function ensureRun(c) {
    if (!validRun(c, A.state.runs[c.id])) { A.state.runs[c.id] = C.createRun(c.id); save(); }
    return A.state.runs[c.id];
  }

  // A case has three screens, chosen by how far the run has got: its intro, the workspace, or the summary.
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

  // Which version of the suspect line the code pane shows: the buggy one, or the learner's chosen fix while
  // they are in the fix step.
  function shownVariant(c, run) {
    return run.phase === 'fix' ? (run.fix.selected || c.originalVariant) : c.originalVariant;
  }

  // A keycap, used to show keyboard shortcuts beside the controls they press.
  function kbd(k, cls) { return '<kbd class="kbd' + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + k + '</kbd>'; }

  // The test card that is selected: the one the learner picked, or else the first one not yet run.
  function activeTest(c, run) {
    var id = ui.active[c.id];
    if (id && C.getTest(c, id)) return id;
    var unrun = c.tests.filter(function (t) { return !C.latestEvidence(run, t.id); })[0];
    return (unrun || c.tests[0]).id;
  }

  // ---------- actions ----------
  function currentCase() { var r = parseRoute(); return r.name === 'case' ? C.getCase(r.id) : null; }

  // Switches the side pane's tab (Tests, Evidence or Hints) and moves focus to it.
  function showTab(tab) {
    if (ui.tab !== tab) ui.switching = true;
    ui.tab = tab;
    A.focusAfterRender = 'tab-' + tab;
    render();
  }

  // Throws away the run for one case and starts again from its intro. Completed history is kept.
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

  // One click listener for every button on every screen. It finds the nearest element with data-action and
  // calls the action of that name with the current case and run. The screens are rebuilt after each action,
  // so listening once on <main> is simpler than adding a listener to every new button.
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
  // Everything below is shared through NarrowApp so the view files in js/app/ can use it.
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
