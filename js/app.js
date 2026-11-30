/* Narrow UI: hash routing, screens and interactions. State lives in js/progress.js storage. */
(function () {
  'use strict';

  var C = window.NarrowCases;
  var P = window.NarrowProgress;

  function safeLocalStorage() { try { return window.localStorage; } catch (e) { return null; } }
  var store = P.createStore(safeLocalStorage());
  var state = store.load();
  var main = document.getElementById('main');
  var live = document.getElementById('live');
  var lastRoute = null;
  var focusAfterRender = null;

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
  function save() { store.save(state); renderSaveStatus(); if (window.NarrowSync) window.NarrowSync.push(state); }
  function runFor(id) { return state.runs[id] || null; }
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

  // Minimal Python highlighter for the curated snippets.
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
  function renderSaveStatus() {
    var el = document.getElementById('save-status');
    var ok = store.available();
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
    if (parts[0] === 'welcome') return { name: 'welcome' };
    if (parts[0] === 'library') return { name: 'library' };
    return { name: state.welcomed ? 'library' : 'welcome' };
  }

  function render() {
    var r = parseRoute();
    var key = r.name + ':' + (r.id || '');
    var routeChanged = key !== lastRoute;
    var prevFocusKey = !routeChanged && document.activeElement && document.activeElement.getAttribute('data-key');
    var scrolls = {};
    if (!routeChanged) main.querySelectorAll('[data-scroll]').forEach(function (el) { scrolls[el.getAttribute('data-scroll')] = el.scrollTop; });
    var html;
    if (r.name === 'welcome') html = viewWelcome();
    else if (r.name === 'case') html = viewCase(C.getCase(r.id));
    else if (r.name === 'python') html = viewPython(C.getCase(r.id));
    else html = viewLibrary();
    main.innerHTML = '<div class="screen' + (routeChanged ? ' is-entering' : '') + '">' + html + '</div>';
    document.querySelectorAll('[data-nav]').forEach(function (a) {
      if (a.getAttribute('data-nav') === r.name) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    lastRoute = key;
    main.querySelectorAll('[data-scroll]').forEach(function (el) {
      var k = el.getAttribute('data-scroll');
      if (k === 'console' && (ui.consoleGrew || routeChanged)) el.scrollTop = el.scrollHeight;
      else if (scrolls[k] != null) el.scrollTop = scrolls[k];
    });
    ui.flash = false; ui.justVerified = false; ui.switching = false; ui.consoleGrew = false;
    var target = null;
    if (focusAfterRender) target = main.querySelector('[data-key="' + focusAfterRender + '"]');
    if (!target && prevFocusKey) target = main.querySelector('[data-key="' + prevFocusKey + '"]');
    if (!target && routeChanged) {
      target = main.querySelector('h1');
      window.scrollTo(0, 0);
    }
    focusAfterRender = null;
    if (target) {
      target.focus({ preventScroll: true });
      if (!routeChanged && target.scrollIntoView) target.scrollIntoView({ block: 'nearest' });
    }
    var h1 = main.querySelector('h1');
    document.title = (h1 ? h1.textContent + ' · ' : '') + 'Narrow';
  }

  // ---------- welcome ----------
  var METHOD = [
    ['Read', 'Understand the requirement and the bug report.'],
    ['Predict', 'Say what the program will return before you run it.'],
    ['Run', 'Choose tests and compare them with the requirement.'],
    ['Inspect', 'Look inside the line that decides the result.'],
    ['Explain', 'Name the cause, using your evidence.'],
    ['Fix & verify', 'Change the code and check every test again.']
  ];

  function methodList(cls) {
    return '<ol class="method ' + (cls || '') + '">' + METHOD.map(function (m, i) {
      return '<li><span class="method-n">' + (i + 1) + '</span><span class="method-t">' + esc(m[0]) + '</span><span class="method-d">' + esc(m[1]) + '</span></li>';
    }).join('') + '</ol>';
  }

  // Read-only code block for previews, with the gutter mark on the suspect line.
  function staticCode(lines, suspectLine) {
    return '<div class="code" aria-hidden="true">' + lines.map(function (text, i) {
      return '<div class="code-line' + (i + 1 === suspectLine ? ' is-suspect' : '') + '"><span class="ln">' + (i + 1) + '</span><code>' + highlight(text) + '</code></div>';
    }).join('') + '</div>';
  }

  function viewWelcome() {
    var demo = C.CASES[0];
    var t = demo.tests[1];
    var actual = demo.evaluate(demo.originalVariant, t).display;
    return '' +
      '<div class="page welcome">' +
        '<div class="welcome-text">' +
          '<div class="welcome-mark"><img src="assets/narrow-icon.png" alt="" width="1254" height="1254"></div>' +
          '<p class="eyebrow">Debugging practice for Python beginners</p>' +
          '<h1 tabindex="-1">Find the bug by narrowing it down</h1>' +
          '<p class="lede">Each case is a short Python function that doesn’t do what it should. You investigate it like a developer: predict, test, inspect, explain, then fix and verify. Wrong guesses are evidence too.</p>' +
          '<ul class="fine-print">' +
            '<li>You should already know Python variables, conditions and loops.</li>' +
            '<li>The programs and their results are curated for each exercise. Narrow simulates them; it does not run your own Python.</li>' +
            '<li>No account needed. Progress is saved in this browser on this device only.</li>' +
          '</ul>' +
          '<div class="actions">' +
            '<button class="btn btn-primary btn-lg" data-action="welcome-done">' + (state.welcomed ? 'Back to cases' : 'Start investigating') + ICON.arrow + '</button>' +
          '</div>' +
        '</div>' +
        '<figure class="preview">' +
          '<div class="panel-tabs"><span class="file-tab">grading.py</span><span class="chip">Case 1</span></div>' +
          staticCode(demo.code(demo.originalVariant), demo.inspectLine) +
          '<div class="preview-compare">' +
            '<div class="cmp"><span class="cmp-k">Requirement for ' + esc(t.label) + '</span><span class="cmp-v mono">' + esc(t.expected) + '</span></div>' +
            '<div class="cmp"><span class="cmp-k">You predicted</span><span class="cmp-v mono">' + esc(actual) + '</span>' + status('good', 'Matches program') + '</div>' +
            '<div class="cmp cmp-actual is-bad"><span class="cmp-k">Program returned</span><span class="cmp-v mono">' + esc(actual) + '</span>' + status('bad', 'Breaks requirement') + '</div>' +
          '</div>' +
          '<figcaption class="preview-note">An example from case 1. Your prediction was right, and the program is what’s wrong. That gap is where the bug is.</figcaption>' +
        '</figure>' +
        methodList('') +
      '</div>';
  }

  // ---------- library ----------
  function caseStatus(c) {
    var run = runFor(c.id);
    var times = state.history.filter(function (h) { return h.caseId === c.id; }).length;
    if (run && !run.completed && run.phase !== 'intro') {
      return { kind: 'progress', label: run.phase === 'fix' ? 'In progress: fixing' : 'In progress: investigating', action: 'Resume', times: times };
    }
    if (times > 0) return { kind: 'done', label: times === 1 ? 'Completed' : 'Completed ' + times + ' times', action: 'Practice again', times: times };
    return { kind: 'new', label: 'Not started', action: 'Start case', times: 0 };
  }

  function caseAction(c, st, primary) {
    var cls = 'btn ' + (primary ? 'btn-primary' : 'btn-secondary');
    if (st.action === 'Practice again') return '<button class="' + cls + '" data-action="practice" data-case="' + c.id + '" data-key="practice-' + c.id + '">Practice again' + ICON.arrow + '</button>';
    return '<a class="' + cls + '" href="' + caseUrl(c.id) + '">' + st.action + ICON.arrow + '</a>';
  }

  function kindBadge(c) {
    return '<span class="badge badge-' + c.kind + '">' + (c.kind === 'guided' ? 'Guided' : 'Independent') + '</span>';
  }

  function statusChip(st) {
    var kind = st.kind === 'done' ? 'good' : st.kind === 'progress' ? 'warn' : 'neutral';
    return status(kind, st.label);
  }

  function viewLibrary() {
    var t = today();
    var stats = P.stats(state.history, t);
    var featured = C.CASES[P.featuredIndex(C.CASES.length, t)];
    var fst = caseStatus(featured);
    var allDone = C.CASES.every(function (c) { return state.history.some(function (h) { return h.caseId === c.id; }); });

    var featuredHtml = '' +
      '<section class="featured" aria-labelledby="featured-h">' +
        '<div class="featured-body">' +
          '<p class="eyebrow">Today’s pick · ' + esc(fmtDate(t, { month: 'long', day: 'numeric' })) + (fst.kind === 'done' ? ' · Practice again' : '') + '</p>' +
          '<h2 id="featured-h">' + esc(featured.title) + '</h2>' +
          '<p>' + esc(featured.blurb) + '</p>' +
          '<div class="featured-meta">' + kindBadge(featured) + '<span class="meta-item">' + esc(featured.skill) + '</span>' + statusChip(fst) + '</div>' +
          '<div class="actions">' + caseAction(featured, fst, true) + '</div>' +
        '</div>' +
        staticCode(featured.code(featured.originalVariant), 0) +
      '</section>';

    var cards = C.CASES.map(function (c) {
      var st = caseStatus(c);
      var restart = st.kind === 'progress'
        ? '<button class="btn btn-ghost" data-action="restart" data-case="' + c.id + '" data-key="restart-' + c.id + '">Restart</button>' : '';
      return '' +
        '<li class="case-card">' +
          '<div class="case-card-top"><span class="case-num">Case ' + c.number + '</span>' + kindBadge(c) + statusChip(st) + '</div>' +
          '<h3>' + esc(c.title) + '</h3>' +
          '<p>' + esc(c.blurb) + '</p>' +
          '<dl class="case-facts"><div><dt>Skill</dt><dd>' + esc(c.skill) + '</dd></div><div><dt>Tests</dt><dd>' + c.tests.length + '</dd></div><div><dt>Hints</dt><dd>' + c.hints.length + ', optional</dd></div></dl>' +
          '<div class="case-actions">' + caseAction(c, st, false) + restart + '</div>' +
        '</li>';
    }).join('');

    var libraryNote = allDone
      ? '<p class="note note-good">' + ICON.check + '<span>You’ve completed both cases. Practicing them again still counts toward your streak. Narrow doesn’t add new cases each day.</span></p>'
      : '<p class="note">' + plural(C.CASES.length, 'case') + ' available. The daily pick rotates between them; new cases are not added daily.</p>';

    return '' +
      '<div class="page library">' +
        '<header class="page-head">' +
          '<p class="eyebrow">' + esc(fmtDate(t)) + '</p>' +
          '<h1 tabindex="-1">Case library</h1>' +
        '</header>' +
        '<div class="library-grid">' +
          '<div class="library-main">' +
            featuredHtml +
            '<section aria-labelledby="all-h">' +
              '<div class="section-head"><h2 id="all-h">All cases</h2></div>' +
              libraryNote +
              '<ul class="case-list">' + cards + '</ul>' +
            '</section>' +
          '</div>' +
          viewProgress(stats, t) +
        '</div>' +
      '</div>';
  }

  function viewProgress(stats, t) {
    var msg;
    if (!stats.completions) {
      msg = 'No completed cases yet. A case counts once every test is verified and you reach its summary.';
    } else if (stats.activeToday) {
      msg = 'You completed a case today, so today counts toward your streak.';
    } else if (stats.streak > 0) {
      msg = 'Complete a case today to keep your ' + plural(stats.streak, 'day') + ' streak going.';
    } else {
      msg = 'Complete a case today to start a new streak.';
    }
    var weeks = P.activityWeeks(stats.byDay, t, 12);
    var monthLabels = weeks.map(function (col) {
      var first = col.filter(function (d) { return /-01$/.test(d.key); })[0];
      return '<span>' + (first ? esc(P.keyToDate(first.key).toLocaleDateString(undefined, { month: 'short' })) : '') + '</span>';
    }).join('');
    var grid = weeks.map(function (col) {
      return '<div class="hm-col">' + col.map(function (d) {
        var label = fmtDate(d.key, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) + ': ' +
          (d.future ? 'upcoming' : d.count ? plural(d.count, 'case') + ' completed' : 'no activity') + (d.today ? ' (today)' : '');
        var lvl = d.future ? 'future' : d.count >= 2 ? 'l2' : d.count === 1 ? 'l1' : 'l0';
        return '<span class="hm-cell ' + lvl + (d.today ? ' is-today' : '') + '" role="img" aria-label="' + esc(label) + '" title="' + esc(label) + '"></span>';
      }).join('') + '</div>';
    }).join('');

    return '' +
      '<aside class="progress-panel" aria-labelledby="progress-h">' +
        '<h2 id="progress-h">Your progress</h2>' +
        '<div class="stat-row">' +
          '<div class="stat stat-streak"><span class="stat-v">' + stats.streak + '</span><span class="stat-k">day streak</span></div>' +
          '<div class="stat"><span class="stat-v">' + stats.uniqueCompleted + '<small>/' + C.CASES.length + '</small></span><span class="stat-k">cases completed</span></div>' +
        '</div>' +
        '<div class="stat-row stat-row-sm">' +
          '<div class="stat"><span class="stat-v">' + stats.activeDays + '</span><span class="stat-k">active ' + (stats.activeDays === 1 ? 'day' : 'days') + '</span></div>' +
          '<div class="stat"><span class="stat-v">' + stats.replays + '</span><span class="stat-k">' + (stats.replays === 1 ? 'replay' : 'replays') + '</span></div>' +
        '</div>' +
        '<p class="progress-msg">' + esc(msg) + '</p>' +
        '<div class="heatmap-wrap">' +
          '<h3 class="mini-h">Last 12 weeks</h3>' +
          '<div class="hm-months" aria-hidden="true">' + monthLabels + '</div>' +
          '<div class="heatmap" role="group" aria-label="Activity by day for the last 12 weeks">' + grid + '</div>' +
          '<div class="hm-legend" aria-hidden="true"><span>None</span><span class="hm-cell l0"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span>2+ cases</span></div>' +
        '</div>' +
        '<p class="fine">Progress is stored in this browser only. It does not sync to other devices.</p>' +
        (state.history.length || Object.keys(state.runs).length
          ? '<button class="btn btn-ghost btn-sm" data-action="clear-all" data-key="clear-all">Clear all progress</button>' : '') +
      '</aside>';
  }

  // ---------- case screens ----------
  function ensureRun(c) {
    if (!state.runs[c.id]) { state.runs[c.id] = C.createRun(c.id); save(); }
    return state.runs[c.id];
  }

  function viewCase(c) {
    var run = ensureRun(c);
    if (run.phase === 'intro') return viewIntro(c);
    if (run.phase === 'summary') return viewSummary(c, run);
    return viewWorkspace(c, run);
  }

  function backLink() {
    return '<a class="back" href="#/library">' + ICON.back + '<span>Case library</span></a>';
  }

  function viewIntro(c) {
    return '' +
      '<div class="page intro">' +
        backLink() +
        '<article class="intro-card">' +
          '<div class="intro-head"><p class="eyebrow">Case ' + c.number + ' · ' + (c.kind === 'guided' ? 'Guided' : 'Independent') + '</p>' +
          '<h1 tabindex="-1">' + esc(c.title) + '</h1>' +
          '<p class="lede">' + esc(c.blurb) + '</p></div>' +
          '<div class="intro-grid">' +
            '<section class="intro-block intro-report"><h2>Bug report</h2><p>' + esc(c.report) + '</p></section>' +
            '<section class="intro-block"><h2>Requirement</h2><p>' + esc(c.requirement) + '</p></section>' +
          '</div>' +
          '<section class="intro-how"><h2>How this case works</h2>' + methodList('method-compact') + '</section>' +
          '<p class="note">' + esc(c.guidance.intro) + '</p>' +
          '<p class="note note-quiet">This program and its results are curated for the exercise. Narrow simulates this specific function; it does not run arbitrary Python.</p>' +
          '<div class="actions"><button class="btn btn-primary btn-lg" data-action="begin" data-key="begin">Begin investigation' + ICON.arrow + '</button>' +
            '<a class="btn btn-ghost btn-lg" href="#/python/' + c.id + '">Practice in real Python</a></div>' +
        '</article>' +
      '</div>';
  }

  // ---------- Python practice: real Python (Pyodide) in js/py-worker.js ----------
  // Free editing, separate from the curated case: it never changes progress or streaks.
  var PY_TIMEOUT_MS = 3000;
  var PY_LOAD_TIMEOUT_MS = 90000;
  var pyRt = { worker: null, ready: false, pending: null, timer: null, seq: 0, byCase: {} };

  function pyFor(c) {
    return pyRt.byCase[c.id] || (pyRt.byCase[c.id] = { code: c.code(c.originalVariant).join('\n') + '\n', status: '', running: false, results: null, error: null, printed: [] });
  }

  // Re-render without losing the caret if the learner is mid-edit.
  function pyRender() {
    var a = document.activeElement;
    var sel = a && a.id === 'py-code' ? [a.selectionStart, a.selectionEnd] : null;
    render();
    var t = sel && document.getElementById('py-code');
    if (t) t.setSelectionRange(sel[0], sel[1]);
  }

  function pyStop(message) {
    clearTimeout(pyRt.timer);
    if (pyRt.worker) pyRt.worker.terminate();
    pyRt.worker = null; pyRt.ready = false;
    var job = pyRt.pending; pyRt.pending = null;
    if (job) { var s = pyRt.byCase[job.caseId]; s.running = false; s.status = message; announce(message); pyRender(); }
  }

  function pyStartTimer() {
    clearTimeout(pyRt.timer);
    pyRt.timer = setTimeout(function () {
      pyStop('Stopped after ' + PY_TIMEOUT_MS / 1000 + ' seconds. Is there a loop that never ends?');
    }, PY_TIMEOUT_MS);
  }

  function pyWorker() {
    if (pyRt.worker) return pyRt.worker;
    var w = new Worker('js/py-worker.js', { type: 'module' });
    w.onmessage = function (e) {
      var m = e.data;
      if (m.type === 'ready') { pyRt.ready = true; if (pyRt.pending) pyStartTimer(); return; }
      if (m.type === 'load-error') { pyStop('Couldn’t load Python. Check your internet connection and try again.'); return; }
      if (!pyRt.pending || m.id !== pyRt.pending.id) return;
      clearTimeout(pyRt.timer);
      var c = C.getCase(pyRt.pending.caseId);
      var s = pyFor(c);
      pyRt.pending = null;
      s.running = false; s.error = m.error || null; s.results = m.results || null; s.printed = m.printed || [];
      if (s.error) s.status = 'Python stopped with an error before running the tests.';
      else {
        var passed = c.tests.filter(function (t, i) { return s.results[i].ok && s.results[i].value === t.expected; }).length;
        s.status = passed + ' of ' + c.tests.length + ' tests meet the requirement.';
      }
      announce(s.status);
      pyRender();
    };
    w.onerror = function () { pyStop('Couldn’t start Python in this browser.'); };
    pyRt.worker = w;
    return w;
  }

  function pyRun(c) {
    var s = pyFor(c);
    if (pyRt.pending) return;
    if (location.protocol === 'file:' || typeof Worker === 'undefined') {
      s.status = 'Python mode needs Narrow opened from a web address, not from a file on disk.';
      announce(s.status); pyRender(); return;
    }
    var w = pyWorker();
    pyRt.pending = { id: ++pyRt.seq, caseId: c.id };
    s.running = true;
    s.results = null; s.error = null; s.printed = [];
    s.status = pyRt.ready ? 'Running…' : 'Loading Python (about 10 MB the first time)…';
    announce(s.status);
    w.postMessage({ id: pyRt.pending.id, code: s.code, fn: c.functionName, args: c.tests.map(function (t) { return t.args; }) });
    if (pyRt.ready) pyStartTimer();
    else { clearTimeout(pyRt.timer); pyRt.timer = setTimeout(function () { if (!pyRt.ready) pyStop('Loading Python took too long. Check your connection and try again.'); }, PY_LOAD_TIMEOUT_MS); }
    pyRender();
  }

  function viewPython(c) {
    var s = pyFor(c);
    var rows = s.results ? c.tests.map(function (t, i) {
      var r = s.results[i];
      var pass = r.ok && r.value === t.expected;
      return '<tr><th scope="row"><code>' + esc(t.label) + '</code></th><td class="mono">' + esc(t.expected) + '</td>' +
        '<td class="mono">' + esc(r.value) + '</td>' +
        '<td><span class="tag ' + (pass ? 'tag-good' : 'tag-bad') + '">' + (pass ? 'Pass' : 'Fail') + '</span></td></tr>';
    }).join('') : '';
    return '' +
      '<div class="page python">' +
        '<a class="back" href="' + caseUrl(c.id) + '">' + ICON.back + '<span>' + esc(c.title) + '</span></a>' +
        '<header><p class="eyebrow">Case ' + c.number + ' · Python practice</p>' +
          '<h1 tabindex="-1">Try it in real Python</h1>' +
          '<p class="lede">' + esc(c.requirement) + '</p></header>' +
        '<p class="note note-quiet">Edit the code any way you like and run the case’s tests. This runs real Python in your browser with Pyodide; nothing is sent anywhere. It needs an internet connection the first time, and it doesn’t count toward completing the case or your streak.</p>' +
        '<section class="panel py-panel">' +
          '<label class="mini-h" for="py-code">' + esc(c.file) + '</label>' +
          '<textarea id="py-code" class="py-editor" data-key="py-code" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" rows="' + Math.max(8, s.code.split('\n').length + 2) + '">' + esc(s.code) + '</textarea>' +
          '<div class="actions">' +
            '<button class="btn btn-primary" data-action="py-run" data-key="py-run"' + (s.running ? ' disabled' : '') + '>' + ICON.play + (s.running ? 'Running…' : 'Run tests') + '</button>' +
            '<button class="btn btn-ghost" data-action="py-reset" data-key="py-reset"' + (s.running ? ' disabled' : '') + '>Reset code</button>' +
          '</div>' +
          (s.status ? '<p class="py-status">' + esc(s.status) + '</p>' : '') +
          (s.error ? '<pre class="py-out py-error">' + esc(s.error) + '</pre>' : '') +
          (rows ? '<div class="table-wrap"><table class="results"><thead><tr><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">Your code returned</th><th scope="col">Result</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '') +
          (s.printed.length ? '<h2 class="mini-h">Printed output</h2><pre class="py-out">' + esc(s.printed.join('\n')) + '</pre>' : '') +
        '</section>' +
      '</div>';
  }

  // ---------- workspace: editor shell ----------
  // Transient UI state (not saved): side tab, active test, one-shot motion flags.
  var ui = { tab: 'main', tabCase: null, active: {}, flash: false, justVerified: false, seen: {}, steps: {}, switching: false };

  function steps(c, run) {
    var lastAttempt = run.fix.attempts[run.fix.attempts.length - 1];
    var list = [
      { label: 'Investigate', done: C.discrepancyFound(run) },
      { label: 'Explain', done: run.cause.solved },
      { label: 'Fix', done: !!lastAttempt },
      { label: 'Verify', done: run.verified }
    ];
    var prev = ui.steps[c.id];
    ui.steps[c.id] = list.map(function (s) { return s.done; });
    var current = list.findIndex(function (s) { return !s.done; });
    return '<ol class="steps" aria-label="Case steps">' + list.map(function (s, i) {
      var st = s.done ? 'done' : i === current ? 'current' : 'todo';
      var fresh = s.done && prev && !prev[i];
      return '<li class="step step-' + st + (fresh ? ' just-done' : '') + '"' + (st === 'current' ? ' aria-current="step"' : '') + '>' +
        '<span class="step-dot">' + (s.done ? ICON.check : (i + 1)) + '</span>' +
        '<span class="step-l">' + s.label + '<span class="sr-only">' + (s.done ? ', done' : st === 'current' ? ', current' : ', not started') + '</span></span></li>';
    }).join('') + '</ol>';
  }

  function shownVariant(c, run) {
    return run.phase === 'fix' ? (run.fix.selected || c.originalVariant) : c.originalVariant;
  }

  function kbd(k, cls) { return '<kbd class="kbd' + (cls ? ' ' + cls : '') + '">' + k + '</kbd>'; }

  function editor(c, run) {
    var variant = shownVariant(c, run);
    var edited = run.phase === 'fix' && variant !== c.originalVariant;
    var lines = c.code(variant).map(function (text, i) {
      var n = i + 1;
      var suspect = n === c.inspectLine && (run.inspected || run.phase === 'fix');
      var cls = 'code-line' + (edited && n === c.fixLine ? ' is-edited' : '') + (suspect ? ' is-suspect' : '');
      var inner = '<span class="ln" aria-hidden="true">' + n + '</span><code>' + highlight(text) + '</code>';
      var style = ' style="--i:' + i + '"';
      if (n === c.inspectLine) {
        return '<button type="button" class="' + cls + ' is-inspectable' + (run.inspected ? ' is-inspected' : '') + '"' + style + ' data-action="inspect" data-key="inspect-line" aria-expanded="' + (run.inspected ? 'true' : 'false') + '" aria-controls="inspect-panel" aria-label="Line ' + n + ': ' + esc(text.trim()) + '. Inspect this line">' +
          inner + '<span class="inspect-tag">' + ICON.search + '<span>Inspect</span>' + kbd('I') + '</span></button>';
      }
      return '<div class="' + cls + '"' + style + '>' + inner + '</div>';
    }).join('');
    return '' +
      '<div class="editor' + (ui.flash ? ' is-running' : '') + '">' +
        '<div class="editor-tabs"><span class="file-tab">' + c.file + '</span>' +
          (edited ? '<span class="chip chip-accent">Line ' + c.fixLine + ' edited</span>' : run.phase === 'fix' ? '<span class="chip">Original code</span>' : '<span class="chip">Read-only</span>') +
        '</div>' +
        '<div class="code" role="group" aria-label="' + c.file + ' source code">' + lines + '</div>' +
      '</div>' + inspectPanel(c, run, variant);
  }

  function inspectPanel(c, run, variant) {
    if (!run.inspected) return '';
    var attempt = null;
    if (run.phase === 'fix') run.fix.attempts.forEach(function (a) { if (a.variant === variant) attempt = a; });
    var rows = c.tests.map(function (t) {
      var known = run.phase === 'fix' ? !!attempt : !!C.latestEvidence(run, t.id);
      var value = known ? c.evaluate(variant, t).inspect : (run.phase === 'fix' ? 'Run all tests to see this value.' : 'Run this test to see its value.');
      return '<li class="' + (known ? '' : 'is-pending') + '"><code class="inspect-in">' + esc(t.inputLabel) + '</code><span class="inspect-v' + (known ? ' mono' : '') + '">' + esc(value) + '</span></li>';
    }).join('');
    return '' +
      '<section class="panel inspect-panel" id="inspect-panel" aria-labelledby="inspect-h">' +
        '<div class="panel-head"><h2 id="inspect-h">' + ICON.search + esc(c.inspectTitle) + '</h2>' +
        '<button class="btn btn-ghost btn-sm" data-action="inspect" data-key="inspect-close">Hide</button></div>' +
        '<p class="panel-help">' + esc(c.inspectHelp) + '</p>' +
        '<ul class="inspect-list">' + rows + '</ul>' +
      '</section>';
  }

  function promptBox(c, run) {
    var g = c.guidance;
    var text = run.phase === 'fix' ? g.fix : run.cause.solved ? 'Cause found. Continue to the fix.' : C.discrepancyFound(run) ? g.cause : g.investigate;
    var checklist = '';
    if (c.kind === 'guided') {
      var ran = C.testsRunCount(c, run);
      var items = [
        ['Run all ' + c.tests.length + ' tests (' + ran + '/' + c.tests.length + ')', ran === c.tests.length],
        ['Find an input where the program breaks the requirement', C.discrepancyFound(run)],
        ['Inspect line ' + c.inspectLine, run.inspected],
        ['Explain the cause', run.cause.solved],
        ['Choose a fix that passes every test', run.verified]
      ];
      checklist = '<ul class="checklist">' + items.map(function (it) {
        return '<li class="' + (it[1] ? 'is-done' : '') + '">' + (it[1] ? ICON.check : ICON.dot) + '<span>' + esc(it[0]) + '<span class="sr-only">' + (it[1] ? ', done' : ', to do') + '</span></span></li>';
      }).join('') + '</ul>';
      if (!run.inspected && C.discrepancyFound(run)) text += ' ' + g.inspect;
    }
    return '<section class="prompt" aria-label="What to do now"><p class="prompt-k">' + (c.kind === 'guided' ? 'Guide' : 'Next step') + '</p><p class="prompt-t">' + esc(text) + '</p>' + checklist + '</section>';
  }

  function predictionControl(c, run, t) {
    var v = run.predictions[t.id] || '';
    if (c.predictionType === 'bool') {
      return '<fieldset class="predict"><legend>Your prediction: what will it return?</legend><div class="seg">' +
        ['True', 'False'].map(function (opt) {
          return '<label class="seg-opt"><input type="radio" name="pred-' + t.id + '" value="' + opt + '" data-pred="' + t.id + '" data-key="pred-' + t.id + '-' + opt + '"' + (v === opt ? ' checked' : '') + '><span>' + opt + '</span></label>';
        }).join('') + '</div></fieldset>';
    }
    return '<div class="predict"><label for="pred-' + t.id + '">Your prediction: what number will it return?</label>' +
      '<input id="pred-' + t.id + '" class="input mono" inputmode="numeric" autocomplete="off" data-pred="' + t.id + '" data-key="pred-' + t.id + '" value="' + esc(v) + '" placeholder="e.g. 12" aria-describedby="err-' + t.id + '"></div>';
  }

  function compareBlock(e) {
    return '' +
      '<div class="compare">' +
        '<div class="cmp"><span class="cmp-k">Requirement expects</span><span class="cmp-v mono">' + esc(e.expected) + '</span></div>' +
        '<div class="cmp"><span class="cmp-k">You predicted</span><span class="cmp-v mono">' + esc(e.prediction) + '</span>' +
          status(e.predictionMatched ? 'good' : 'info', e.predictionMatched ? 'Matches program' : 'Differs from program') + '</div>' +
        '<div class="cmp cmp-actual ' + (e.meetsRequirement ? 'is-ok' : 'is-bad') + '"><span class="cmp-k">Program returned</span><span class="cmp-v mono">' + esc(e.actual) + '</span>' +
          status(e.meetsRequirement ? 'good' : 'bad', e.meetsRequirement ? 'Meets requirement' : 'Breaks requirement') + '</div>' +
      '</div>';
  }

  function activeTest(c, run) {
    var id = ui.active[c.id];
    if (id && C.getTest(c, id)) return id;
    var unrun = c.tests.filter(function (t) { return !C.latestEvidence(run, t.id); })[0];
    return (unrun || c.tests[0]).id;
  }

  function testCard(c, run, t, idx, activeId) {
    var e = C.latestEvidence(run, t.id);
    var runs = run.evidence.filter(function (x) { return x.testId === t.id; }).length;
    return '' +
      '<li class="test-card' + (e ? (e.meetsRequirement ? ' is-ok' : ' is-bad') : '') + (t.id === activeId ? ' is-active' : '') + '" data-test-card="' + t.id + '">' +
        '<div class="test-head">' + kbd(idx + 1) + '<code class="test-call">' + highlight(t.label) + '</code><span class="test-why">' + esc(t.why) + '</span>' +
          (e ? status(e.meetsRequirement ? 'good' : 'bad', e.meetsRequirement ? 'Meets requirement' : 'Breaks requirement') : '') + '</div>' +
        (e ? compareBlock(e) + '<div class="feedback">' + C.feedbackFor(e).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div>' : '') +
        '<div class="test-run">' +
          predictionControl(c, run, t) +
          '<button class="btn ' + (e ? 'btn-secondary' : 'btn-primary') + '" data-action="run" data-test="' + t.id + '" data-key="run-' + t.id + '">' + ICON.play + (e ? 'Run again' : 'Run test') + kbd('↵', 'kbd-enter') + '</button>' +
        '</div>' +
        '<p class="field-error" id="err-' + t.id + '" role="alert"></p>' +
        (runs > 1 ? '<p class="fine">Run ' + runs + ' times. Every run is kept in the evidence log.</p>' : '') +
      '</li>';
  }

  function explainPanel(c, run) {
    if (!C.discrepancyFound(run)) {
      return '<section class="panel panel-locked" aria-labelledby="explain-h"><div class="panel-head"><h2 id="explain-h">Explain the bug</h2>' + status('neutral', 'Locked') + '</div>' +
        '<p class="panel-help">Unlocks when a test shows the program breaking the requirement.</p></section>';
    }
    var answer = run.cause.answer;
    var chosen = null;
    c.cause.options.forEach(function (o) { if (o.id === answer) chosen = o; });
    var opts = c.cause.options.map(function (o) {
      var picked = o.id === answer;
      return '<label class="choice' + (picked ? (o.correct ? ' is-correct' : ' is-wrong') : '') + '">' +
        '<input type="radio" name="cause" value="' + o.id + '" data-key="cause-' + o.id + '"' + (picked ? ' checked' : '') + (run.cause.solved ? ' disabled' : '') + '>' +
        '<span>' + esc(o.text) + '</span></label>';
    }).join('');
    var fb = chosen ? '<div class="callout ' + (chosen.correct ? 'callout-good' : 'callout-bad') + '" role="status">' +
      status(chosen.correct ? 'good' : 'bad', chosen.correct ? 'That’s the cause' : 'Not the cause') + '<p>' + esc(chosen.feedback) + '</p></div>' : '';
    return '' +
      '<section class="panel explain-panel" aria-labelledby="explain-h">' +
        '<div class="panel-head"><h2 id="explain-h">Explain the bug</h2>' + (run.cause.solved ? status('good', 'Solved') : '') + '</div>' +
        '<fieldset><legend class="panel-help">' + esc(c.cause.prompt) + '</legend>' + opts + '</fieldset>' +
        fb +
        '<div class="actions">' +
          (run.cause.solved
            ? '<button class="btn btn-primary" data-action="to-fix" data-key="to-fix">Continue to the fix' + ICON.arrow + '</button>'
            : '<button class="btn btn-secondary" data-action="check-cause" data-key="check-cause">Check answer</button>') +
        '</div>' +
      '</section>';
  }

  function fixPanel(c, run) {
    var selected = run.fix.selected || c.originalVariant;
    var attempt = null;
    run.fix.attempts.forEach(function (a) { if (a.variant === selected) attempt = a; });
    var opts = c.variants.map(function (v, i) {
      return '<label class="choice choice-code' + (v.id === selected ? ' is-selected' : '') + '">' +
        '<input type="radio" name="fix" value="' + esc(v.id) + '" data-key="fix-' + esc(v.id) + '"' + (v.id === selected ? ' checked' : '') + '>' +
        '<code>' + highlight(v.code) + '</code>' + (v.id === c.originalVariant ? '<span class="chip">original</span>' : '') + kbd(i + 1) + '</label>';
    }).join('');
    var result = '';
    if (attempt) {
      var rows = attempt.results.map(function (r, i) {
        var t = C.getTest(c, r.testId);
        return '<tr style="--d:' + i + '" class="' + (r.pass ? 'is-ok' : 'is-bad') + '"><th scope="row"><code>' + esc(t.label) + '</code></th><td class="mono">' + esc(r.expected) + '</td>' +
          '<td class="mono">' + (r.error ? '<span class="err">' + esc(r.error) + '</span>' : esc(r.actual)) + '</td><td>' + status(r.pass ? 'good' : 'bad', r.pass ? 'Pass' : 'Fail') + '</td></tr>';
      }).join('');
      var passed = attempt.results.filter(function (r) { return r.pass; }).length;
      var v = C.getVariant(c, selected);
      result = '' +
        '<div class="verify ' + (attempt.allPass ? 'is-ok' : 'is-bad') + (ui.justVerified ? ' is-new' : '') + '" data-key="verify-result" tabindex="-1">' +
          '<div class="verify-head">' + status(attempt.allPass ? 'good' : 'bad', attempt.allPass ? 'Verified: all ' + attempt.results.length + ' tests meet the requirement' : passed + ' of ' + attempt.results.length + ' tests pass') + '</div>' +
          '<div class="table-wrap"><table class="results"><thead><tr><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">Program</th><th scope="col">Result</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="verify-explain">' + esc(v.explain) + '</p>' +
          (attempt.allPass
            ? '<div class="actions"><button class="btn btn-primary" data-action="to-summary" data-key="to-summary">See case summary' + ICON.arrow + '</button></div>'
            : '<p class="fine">Pick another option and run the tests again, or go back and review your evidence. There’s no penalty for trying.</p>') +
        '</div>';
    }
    return '' +
      '<section class="panel fix-panel" aria-labelledby="fix-h">' +
        '<div class="panel-head"><h2 id="fix-h">Fix line ' + c.fixLine + '</h2><button class="btn btn-ghost btn-sm" data-action="to-investigate" data-key="to-investigate">' + ICON.back + 'Review evidence</button></div>' +
        '<fieldset><legend class="panel-help">Choose the code for line ' + c.fixLine + '. The editor shows your edit. This is a curated exercise: only these choices are available.</legend>' + opts + '</fieldset>' +
        '<div class="actions"><button class="btn btn-primary" data-action="verify" data-key="verify">' + ICON.play + 'Run all tests' + kbd('↵') + '</button></div>' +
        (!attempt && run.fix.attempts.length ? '<p class="fine">You haven’t run the tests against this choice yet.</p>' : '') +
        result +
        attemptsList(c, run) +
      '</section>';
  }

  function attemptsList(c, run) {
    if (!run.fix.attempts.length) return '';
    return '<div class="attempts"><h3 class="mini-h">Attempts</h3><ol>' + run.fix.attempts.map(function (a) {
      return '<li class="' + (a.allPass ? 'is-ok' : 'is-bad') + '">' + (a.allPass ? ICON.check : ICON.x) + '<code>' + esc(C.getVariant(c, a.variant).code) + '</code><span class="sr-only">' + (a.allPass ? 'all tests passed' : 'some tests failed') + '</span></li>';
    }).join('') + '</ol></div>';
  }

  function hintsPanel(c, run) {
    var shown = c.hints.slice(0, run.hints);
    return '' +
      '<section class="panel hints-panel" aria-labelledby="hints-h">' +
        '<div class="panel-head"><h2 id="hints-h">' + ICON.bulb + 'Hints</h2><span class="fine">Optional · ' + run.hints + ' of ' + c.hints.length + ' used</span></div>' +
        (shown.length ? '<ol class="hint-list">' + shown.map(function (h, i) { return '<li data-key="hint-' + i + '" tabindex="-1"><span class="hint-n">' + (i + 1) + '</span><span>' + esc(h) + '</span></li>'; }).join('') + '</ol>' : '<p class="panel-help">Stuck? Hints get more specific one at a time.</p>') +
        (run.hints < c.hints.length
          ? '<button class="btn btn-ghost btn-sm" data-action="hint" data-key="hint-btn">Show ' + (run.hints ? 'next hint' : 'a hint') + ' (' + (run.hints + 1) + ' of ' + c.hints.length + ')' + kbd('H') + '</button>'
          : '<p class="fine">All hints shown.</p>') +
      '</section>';
  }

  function evidencePanel(c, run) {
    var body;
    if (!run.evidence.length) {
      body = '<div class="empty">' + ICON.search + '<p>No evidence yet. Each test you run is recorded here with the requirement, your prediction and what the program did.</p></div>';
    } else {
      body = '<div class="table-wrap"><table class="results evidence"><thead><tr><th scope="col">#</th><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">Predicted</th><th scope="col">Program</th></tr></thead><tbody>' +
        run.evidence.map(function (e, i) {
          var t = C.getTest(c, e.testId);
          return '<tr><td class="muted">' + (i + 1) + '</td><th scope="row"><code>' + esc(t.inputLabel) + '</code></th><td class="mono">' + esc(e.expected) + '</td>' +
            '<td class="mono">' + esc(e.prediction) + ' <span class="tag ' + (e.predictionMatched ? 'tag-good' : 'tag-info') + '">' + (e.predictionMatched ? 'matched' : 'differed') + '</span></td>' +
            '<td class="mono">' + esc(e.actual) + ' <span class="tag ' + (e.meetsRequirement ? 'tag-good' : 'tag-bad') + '">' + (e.meetsRequirement ? 'meets req.' : 'breaks req.') + '</span></td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    return '<section class="panel evidence-panel" aria-labelledby="evidence-h"><div class="panel-head"><h2 id="evidence-h">Evidence log</h2><span class="fine">' + plural(run.evidence.length, 'run') + '</span></div>' + body + '</section>';
  }

  // ---------- console: each run printed like a Python session ----------
  function cl(cls, html, d) { return '<div class="cl ' + cls + '" style="--d:' + d + '">' + html + '</div>'; }

  function callLines(c, t, variant, mark) {
    var r = c.evaluate(variant, t);
    var out = [['cl-in', '<span class="cl-p">&gt;&gt;&gt;</span>' + highlight(t.label)]];
    var m = mark ? ' <span class="cl-mark ' + (r.ok && r.display === t.expected ? 'ok">✓ pass' : 'bad">✗ fail') + '</span>' : '';
    if (r.ok) {
      out.push(['cl-out', esc(r.display) + m]);
    } else {
      out.push(['cl-err', 'Traceback (most recent call last):']);
      out.push(['cl-err cl-ind', esc('File "<stdin>", line 1, in <module>')]);
      out.push(['cl-err cl-ind', esc('File "' + c.file + '", line ' + r.trace.line + ', in ' + r.trace.fn)]);
      out.push(['cl-err cl-ind2', esc(r.trace.code)]);
      out.push(['cl-err', esc(r.error) + m]);
    }
    return out;
  }

  function consoleItems(run) {
    var items = run.evidence.map(function (e) { return { at: e.at || '', run: e }; })
      .concat(run.fix.attempts.map(function (a, i) { return { at: a.at || '￿', fix: a, n: i + 1 }; }));
    return items.sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; });
  }

  function consoleEntry(c, item, isNew) {
    var lines;
    if (item.run) {
      var e = item.run;
      lines = callLines(c, C.getTest(c, e.testId), c.originalVariant, false);
      lines.push(['cl-note', '# requirement ' + esc(e.expected) + ' · you predicted ' + esc(e.prediction) + ' · ' +
        (e.meetsRequirement ? '<span class="ok">meets requirement</span>' : '<span class="bad">breaks requirement</span>')]);
    } else {
      var a = item.fix;
      lines = [['cl-note', '# attempt ' + item.n + ' · line ' + c.fixLine + ': ' + highlight(c.code(a.variant)[c.fixLine - 1].trim())]];
      c.tests.forEach(function (t) { lines = lines.concat(callLines(c, t, a.variant, true)); });
      var passed = a.results.filter(function (r) { return r.pass; }).length;
      lines.push(['cl-note', '# ' + passed + ' of ' + a.results.length + ' tests meet the requirement' + (a.allPass ? ' · <span class="ok">verified</span>' : '')]);
    }
    return '<div class="cl-entry' + (isNew ? ' is-new' : '') + '">' + lines.map(function (l, i) { return cl(l[0], l[1], i); }).join('') + '</div>';
  }

  function consolePane(c, run) {
    var items = consoleItems(run);
    var seen = ui.seen[c.id] == null ? items.length : Math.min(ui.seen[c.id], items.length);
    ui.seen[c.id] = items.length;
    ui.consoleGrew = items.length > seen;
    var body = items.length
      ? items.map(function (it, i) { return consoleEntry(c, it, i >= seen); }).join('')
      : '<div class="cl cl-dim">Results of the tests you run appear here.</div>';
    return '' +
      '<section class="pane pane-console" aria-labelledby="console-h">' +
        '<div class="pane-head"><h2 id="console-h">Console</h2><span class="fine">Curated output for this case</span></div>' +
        '<div class="console-body pane-scroll" data-scroll="console" tabindex="0" aria-label="Console output">' +
          '<div class="cl cl-dim"># Narrow simulates ' + esc(c.functionName) + '() for these tests only. It does not run arbitrary Python.</div>' +
          body +
        '</div>' +
      '</section>';
  }

  // ---------- side pane ----------
  function kbdBar(c, run) {
    var items = run.phase === 'fix'
      ? [['1–' + c.variants.length, 'choose fix'], ['↵', 'run all tests'], ['I', 'inspect'], ['H', 'hint'], ['E', 'evidence']]
      : [['1–' + c.tests.length, 'pick test'], c.predictionType === 'bool' ? ['T F', 'predict'] : null, ['↵', 'run'], ['I', 'inspect'], ['H', 'hint'], ['E', 'evidence']];
    return '<div class="kbd-bar" aria-hidden="true">' + items.filter(Boolean).map(function (k) {
      return '<span>' + k[0].split(' ').map(function (x) { return kbd(x); }).join('') + k[1] + '</span>';
    }).join('') + '</div>';
  }

  function sidePane(c, run) {
    if (ui.tabCase !== c.id) { ui.tab = 'main'; ui.tabCase = c.id; }
    var tabs = [
      ['main', run.phase === 'fix' ? 'Fix' : 'Tests', ''],
      ['evidence', 'Evidence', String(run.evidence.length)],
      ['hints', 'Hints', run.hints + '/' + c.hints.length]
    ];
    var bar = '<div class="tabs" role="tablist" aria-label="Investigation">' + tabs.map(function (t) {
      var sel = ui.tab === t[0];
      return '<button type="button" role="tab" id="tab-' + t[0] + '" class="tab" data-action="tab" data-tab="' + t[0] + '" data-key="tab-' + t[0] + '" aria-selected="' + sel + '" aria-controls="tabpanel" tabindex="' + (sel ? 0 : -1) + '">' +
        t[1] + (t[2] ? '<span class="tab-count">' + t[2] + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    var content;
    if (ui.tab === 'evidence') content = evidencePanel(c, run);
    else if (ui.tab === 'hints') content = hintsPanel(c, run);
    else if (run.phase === 'fix') content = promptBox(c, run) + fixPanel(c, run);
    else {
      var activeId = activeTest(c, run);
      content = promptBox(c, run) +
        '<section class="tests" aria-labelledby="tests-h"><div class="section-head"><h2 id="tests-h">Tests</h2><span class="fine">Any order · predict before you run</span></div><ul class="test-list">' +
        c.tests.map(function (t, i) { return testCard(c, run, t, i, activeId); }).join('') + '</ul></section>' + explainPanel(c, run);
    }
    return '' +
      '<section class="pane pane-side" aria-label="Investigation">' + bar +
        '<div class="pane-scroll side-body' + (ui.switching ? ' is-switching' : '') + '" id="tabpanel" role="tabpanel" aria-labelledby="tab-' + ui.tab + '" data-scroll="side-' + ui.tab + '">' + content + '</div>' +
        kbdBar(c, run) +
      '</section>';
  }

  function viewWorkspace(c, run) {
    return '' +
      '<div class="page workspace ide">' +
        '<div class="ws-bar">' +
          backLink() +
          '<div class="ws-title"><h1 tabindex="-1">' + esc(c.title) + '</h1>' + kindBadge(c) + '</div>' +
          steps(c, run) +
          '<button class="btn btn-ghost btn-sm ws-restart" data-action="restart" data-case="' + c.id + '" data-key="ws-restart">Restart</button>' +
        '</div>' +
        '<div class="ide-body">' +
          '<section class="pane pane-editor" aria-label="Report and code"><div class="pane-scroll" data-scroll="editor">' +
            '<div class="brief">' +
              '<h2 class="mini-h">Requirement</h2><p class="req">' + esc(c.requirement) + '</p>' +
              '<h2 class="mini-h">Bug report</h2><p class="muted">' + esc(c.report) + '</p>' +
            '</div>' +
            editor(c, run) +
            '<p class="fine curated">Curated exercise: Narrow simulates this function and shows its real results. It doesn’t run arbitrary Python.</p>' +
          '</div></section>' +
          sidePane(c, run) +
          consolePane(c, run) +
        '</div>' +
      '</div>';
  }

  function viewSummary(c, run) {
    var idx = C.CASES.indexOf(c);
    var next = C.CASES[(idx + 1) % C.CASES.length];
    var nextSt = caseStatus(next);
    var winning = run.fix.attempts.filter(function (a) { return a.allPass; })[0];
    var winIdx = run.fix.attempts.indexOf(winning) + 1;
    var before = c.code(c.originalVariant)[c.fixLine - 1].trim();
    var after = c.code(winning.variant)[c.fixLine - 1].trim();
    var testsRun = C.testsRunCount(c, run);
    var evRows = c.tests.map(function (t) {
      var e = C.latestEvidence(run, t.id);
      var orig = c.evaluate(c.originalVariant, t).display;
      return '<tr><th scope="row"><code>' + esc(t.label) + '</code></th><td class="mono">' + esc(t.expected) + '</td>' +
        '<td class="mono">' + esc(orig) + ' <span class="tag ' + (orig === t.expected ? 'tag-good' : 'tag-bad') + '">' + (orig === t.expected ? 'meets req.' : 'breaks req.') + '</span></td>' +
        '<td class="mono">' + (e ? esc(e.prediction) : '<span class="muted">not run</span>') + '</td>' +
        '<td class="mono">' + esc(c.evaluate(winning.variant, t).display) + ' <span class="tag tag-good">meets req.</span></td></tr>';
    }).join('');
    var nextLabel = nextSt.kind === 'progress' ? 'Resume:' : nextSt.kind === 'done' ? 'Practice again:' : 'Next case:';
    var nextBtn = nextSt.kind === 'done'
      ? '<button class="btn btn-primary" data-action="practice" data-case="' + next.id + '" data-key="next-case">' + nextLabel + ' ' + esc(next.title) + ICON.arrow + '</button>'
      : '<a class="btn btn-primary" href="' + caseUrl(next.id) + '">' + nextLabel + ' ' + esc(next.title) + ICON.arrow + '</a>';
    return '' +
      '<div class="page summary">' +
        backLink() +
        '<header class="summary-hero">' +
          '<span class="summary-badge">' + ICON.check + '</span>' +
          '<div><p class="eyebrow">Case ' + c.number + ' complete · ' + esc(c.title) + '</p>' +
          '<h1 tabindex="-1">Bug found, fixed and verified</h1>' +
          '<p class="lede">Every test now meets the requirement. Here’s what you found and how.</p></div>' +
        '</header>' +
        '<div class="summary-grid">' +
          '<section class="panel"><h2 class="mini-h">The bug</h2><p>' + esc(c.summary.bug) + '</p></section>' +
          '<section class="panel"><h2 class="mini-h">The fix</h2>' +
            '<div class="diff" role="group" aria-label="Change on line ' + c.fixLine + '"><div class="diff-line diff-del"><span aria-hidden="true">−</span><span class="sr-only">Removed: </span><code>' + highlight(before) + '</code></div>' +
            '<div class="diff-line diff-add"><span aria-hidden="true">+</span><span class="sr-only">Added: </span><code>' + highlight(after) + '</code></div></div>' +
            '<p>' + esc(c.summary.fix) + '</p></section>' +
          '<section class="panel span-2"><h2 class="mini-h">Your evidence</h2>' +
            '<div class="table-wrap"><table class="results"><thead><tr><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">Original program</th><th scope="col">Your last prediction</th><th scope="col">After fix</th></tr></thead><tbody>' + evRows + '</tbody></table></div>' +
            '<p class="fine">You ran ' + plural(testsRun, 'test') + ' of ' + c.tests.length + ' (' + plural(run.evidence.length, 'run') + ' in total), used ' + run.hints + ' of ' + c.hints.length + ' hints and verified the fix on attempt ' + winIdx + '.</p>' +
          '</section>' +
          '<section class="panel span-2 strategy"><h2 class="mini-h">Strategy to reuse</h2><p>' + esc(c.summary.strategy) + '</p></section>' +
        '</div>' +
        '<div class="actions summary-actions">' + nextBtn +
          '<a class="btn btn-secondary" href="#/library">Back to library</a>' +
          '<button class="btn btn-ghost" data-action="practice" data-case="' + c.id + '" data-key="practice-self">Practice this case again</button>' +
          '<a class="btn btn-ghost" href="#/python/' + c.id + '">Try it in real Python</a>' +
        '</div>' +
      '</div>';
  }

  // ---------- actions ----------
  function currentCase() { var r = parseRoute(); return r.name === 'case' ? C.getCase(r.id) : null; }

  function showTab(tab) {
    if (ui.tab !== tab) ui.switching = true;
    ui.tab = tab;
    focusAfterRender = 'tab-' + tab;
    render();
  }

  function startFresh(id) {
    state.runs[id] = C.createRun(id);
    ui.seen[id] = 0; ui.steps[id] = null; ui.active[id] = null; ui.tab = 'main';
    save();
    if (location.hash === caseUrl(id)) { lastRoute = null; render(); } else location.hash = caseUrl(id);
  }

  function pythonCase() { var r = parseRoute(); return r.name === 'python' ? C.getCase(r.id) : null; }

  var actions = {
    'py-run': function () { var c = pythonCase(); if (c) pyRun(c); },
    'py-reset': function () {
      var c = pythonCase();
      if (!c) return;
      delete pyRt.byCase[c.id];
      focusAfterRender = 'py-code';
      render();
      announce('Code reset to the original.');
    },
    'welcome-done': function () { state.welcomed = true; save(); location.hash = '#/library'; },
    begin: function (c, run) { run.phase = 'investigate'; save(); lastRoute = null; render(); },
    run: function (c, run, el) {
      var id = el.getAttribute('data-test');
      var pred = C.normalizePrediction(c, run.predictions[id]);
      var err = document.getElementById('err-' + id);
      if (pred === null) {
        err.textContent = c.predictionType === 'bool' ? 'Choose True or False first.' : 'Enter a whole number first, for example 12.';
        var field = main.querySelector('[data-pred="' + id + '"]');
        if (field) field.focus();
        return;
      }
      var e = C.runTest(c, run, id, pred);
      save();
      ui.flash = true;
      ui.active[c.id] = id;
      focusAfterRender = 'run-' + id;
      render();
      announce('Program returned ' + e.actual + '. Requirement expects ' + e.expected + '. ' + C.feedbackFor(e).join(' '));
    },
    inspect: function (c, run, el) {
      run.inspected = !run.inspected;
      save();
      focusAfterRender = 'inspect-line';
      render();
      if (run.inspected) announce('Showing values for line ' + c.inspectLine + '.');
      void el;
    },
    hint: function (c, run) {
      if (run.hints < c.hints.length) run.hints++;
      save();
      if (ui.tab !== 'hints') { ui.tab = 'hints'; ui.switching = true; }
      focusAfterRender = 'hint-' + (run.hints - 1);
      render();
      announce('Hint ' + run.hints + ': ' + c.hints[run.hints - 1]);
    },
    'check-cause': function (c, run) {
      var picked = main.querySelector('input[name="cause"]:checked');
      if (!picked) { announce('Choose an explanation first.'); return; }
      var res = C.answerCause(c, run, picked.value);
      save();
      focusAfterRender = res.correct ? 'to-fix' : 'cause-' + picked.value;
      render();
      announce((res.correct ? 'Correct. ' : 'Not quite. ') + res.feedback);
    },
    tab: function (c, run, el) { showTab(el.getAttribute('data-tab')); },
    'to-fix': function (c, run) { run.phase = 'fix'; ui.tab = 'main'; save(); focusAfterRender = 'fix-' + (run.fix.selected || c.originalVariant); render(); },
    'to-investigate': function (c, run) { run.phase = 'investigate'; ui.tab = 'main'; save(); lastRoute = null; render(); },
    verify: function (c, run) {
      var sel = run.fix.selected || c.originalVariant;
      var res = C.verifyFix(c, run, sel);
      save();
      ui.flash = true;
      ui.justVerified = true;
      focusAfterRender = 'verify-result';
      render();
      announce(res.allPass ? 'Verified. All tests meet the requirement.' : res.results.filter(function (r) { return r.pass; }).length + ' of ' + res.results.length + ' tests pass.');
    },
    'to-summary': function (c, run) {
      if (!run.verified) return;
      if (!run.completed) {
        run.completed = true;
        P.recordCompletion(state, c.id, new Date());
      }
      run.phase = 'summary';
      save();
      lastRoute = null;
      render();
    },
    restart: function (c, run, el) {
      var id = el.getAttribute('data-case');
      var target = C.getCase(id);
      confirmAction('Restart “' + target.title + '”?', 'Your predictions, evidence, hints and fix attempts for this attempt will be cleared. Completed cases and your streak are kept.', 'Restart case')
        .then(function (ok) { if (ok) startFresh(id); });
    },
    practice: function (c, run, el) { startFresh(el.getAttribute('data-case')); },
    'clear-all': function () {
      confirmAction('Clear all progress?', 'This removes your completion history, streak, activity and any case in progress from this browser, and from your account if you’re signed in. It can’t be undone.', 'Clear everything')
        .then(function (ok) {
          if (!ok) return;
          store.clear();
          state = P.freshState();
          state.welcomed = true;
          save();
          lastRoute = null;
          render();
          announce('All progress cleared.');
        });
    }
  };

  main.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-action]');
    if (!el || !main.contains(el)) return;
    var fn = actions[el.getAttribute('data-action')];
    if (!fn) return;
    ev.preventDefault();
    var c = currentCase();
    fn(c, c ? state.runs[c.id] : null, el);
  });

  // Predictions and fix choices are kept without re-rendering while typing.
  main.addEventListener('input', function (ev) {
    var el = ev.target;
    var r = parseRoute();
    if (el.id === 'py-code' && r.name === 'python') { pyFor(C.getCase(r.id)).code = el.value; return; }
    var c = currentCase();
    if (!c) return;
    var run = state.runs[c.id];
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
    var run = state.runs[c.id];
    if (el.name === 'fix') {
      run.fix.selected = el.value;
      save();
      render();
    } else if (el.name === 'cause') {
      main.querySelectorAll('.explain-panel .choice').forEach(function (l) { l.classList.remove('is-correct', 'is-wrong'); });
    }
  });
  main.addEventListener('keydown', function (ev) {
    // Enter in a number prediction runs that test.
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

  document.addEventListener('keydown', function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.defaultPrevented) return;
    if (document.querySelector('dialog[open]')) return;
    var c = currentCase();
    var run = c && state.runs[c.id];
    if (!run || (run.phase !== 'investigate' && run.phase !== 'fix')) return;
    var el = ev.target;
    var k = ev.key;
    if (el.getAttribute && el.getAttribute('role') === 'tab' && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      var order = ['main', 'evidence', 'hints'];
      var i = order.indexOf(ui.tab) + (k === 'ArrowRight' ? 1 : -1);
      ev.preventDefault();
      showTab(order[(i + order.length) % order.length]);
      return;
    }
    if (el.matches && el.matches('input:not([type=radio]), textarea, select')) return;
    if (k === 'Enter') {
      if (el.matches && el.matches('button, a, [role=tab], summary')) return;
      ev.preventDefault();
      if (ui.tab !== 'main') { ui.tab = 'main'; render(); }
      var btn = run.phase === 'fix' ? main.querySelector('[data-action="verify"]') : main.querySelector('[data-action="run"][data-test="' + activeTest(c, run) + '"]');
      if (btn) btn.click();
      return;
    }
    var lower = k.toLowerCase();
    if (/^[1-9]$/.test(k)) {
      var n = +k - 1;
      if (run.phase === 'fix') {
        var v = c.variants[n];
        if (!v) return;
        run.fix.selected = v.id;
        save();
        ui.tab = 'main';
        focusAfterRender = 'fix-' + v.id;
      } else {
        var t = c.tests[n];
        if (!t) return;
        ui.active[c.id] = t.id;
        ui.tab = 'main';
        focusAfterRender = c.predictionType === 'bool' ? 'pred-' + t.id + '-' + (run.predictions[t.id] || 'True') : 'pred-' + t.id;
      }
      ev.preventDefault();
      render();
      return;
    }
    if ((lower === 't' || lower === 'f') && run.phase !== 'fix' && c.predictionType === 'bool') {
      var id = activeTest(c, run);
      var val = lower === 't' ? 'True' : 'False';
      run.predictions[id] = val;
      save();
      ui.tab = 'main';
      focusAfterRender = 'pred-' + id + '-' + val;
      ev.preventDefault();
      render();
      return;
    }
    if (lower === 'h') { ev.preventDefault(); actions.hint(c, run); return; }
    if (lower === 'i') { ev.preventDefault(); actions.inspect(c, run); return; }
    if (lower === 'e') { ev.preventDefault(); showTab('evidence'); }
  });

  window.addEventListener('hashchange', render);
  // Another tab changed progress: reload state so this tab doesn't overwrite it with stale data.
  window.addEventListener('storage', function (ev) {
    if (ev.key === P.STORAGE_KEY) { state = store.load(); render(); }
  });

  renderSaveStatus();
  render();
})();
