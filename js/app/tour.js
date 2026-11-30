/* First-visit tour (4 stops) and one-time tips for the guided case. Registers A.tour and the "tour" action on window.NarrowApp (see js/app/core.js).
   The ring and card live on <body>, outside #main, so render() never wipes them; core calls A.tour.afterRender() after every render. */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var C = A.C, esc = A.esc;
  var KEY = 'narrow.tour';

  var STOPS = [
    ['brief', 'The brief', 'The requirement says what the function should do. The bug report says what went wrong.'],
    ['code', 'The code', "This is the function you're debugging. Later you can inspect a line to see what it computes."],
    ['work', 'Your work', 'Tests, Evidence and Hints live here. For each test, predict what the function returns, then run it.'],
    ['console', 'Console', 'Each run prints here: the call, what came back, and how it compares with the requirement and your prediction.']
  ];

  // ---------- storage: memory fallback when localStorage throws ----------
  var seen = { tour: false, tips: {} };
  try { var saved = JSON.parse(window.localStorage.getItem(KEY)); if (saved && typeof saved === 'object') { seen.tour = !!saved.tour; seen.tips = saved.tips && typeof saved.tips === 'object' ? saved.tips : {}; } } catch (e) { /* blocked or bad JSON: memory only */ }
  function remember() { try { window.localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* kept in memory for this tab */ } }

  // ---------- state ----------
  var open = null;   // { kind: 'tour', stops, i, startTest, caseId } or { kind: 'tip', id, caseId, attempts }
  var announced = {};
  var ring = el('div', 'tour-ring');
  var card = el('div', 'card tour-card');
  ring.setAttribute('aria-hidden', 'true');
  var tipLive = el('div', 'sr-only');
  tipLive.setAttribute('aria-live', 'polite');
  ring.hidden = card.hidden = true;
  document.body.appendChild(ring);
  document.body.appendChild(card);
  document.body.appendChild(tipLive);
  function el(tag, cls) { var e = document.createElement(tag); e.className = cls; return e; }

  function q(name) { return A.main.querySelector('[data-tour="' + name + '"]'); }
  function narrow() { return window.matchMedia('(max-width: 720px)').matches; }
  function ctx() { var c = A.currentCase(); return c ? { c: c, run: A.state.runs[c.id] } : null; }

  // ---------- open / close ----------
  function start(force) {
    var x = ctx();
    if (!x || !x.run || (x.run.phase !== 'investigate' && x.run.phase !== 'fix')) return;
    var stops = STOPS.filter(function (s) { return q(s[0]); }); // replay skips regions not on screen
    if (!stops.length) return;
    hide();
    open = { kind: 'tour', stops: stops, i: 0, caseId: x.c.id, startTest: x.run.phase === 'investigate' && !x.run.evidence.length };
    if (!force) { seen.tour = true; remember(); } // auto-start counts as seen even if the tab closes mid-tour
    showStop();
  }

  function showStop() {
    var s = open.stops[open.i], last = open.i === open.stops.length - 1;
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');
    card.setAttribute('aria-labelledby', 'tour-title');
    card.classList.remove('is-tip');
    card.innerHTML =
      '<p class="tour-count" id="tour-count">' + (open.i + 1) + ' of ' + open.stops.length + '</p>' +
      '<h2 class="tour-title" id="tour-title" tabindex="-1" aria-describedby="tour-count tour-text">' + esc(s[1]) + '</h2>' +
      '<p class="tour-text" id="tour-text">' + A.prose(s[2]) + '</p>' +
      '<div class="tour-actions"><button type="button" class="btn btn-ghost" data-tour-act="close">Skip tour</button>' +
      '<button type="button" class="btn btn-primary" data-tour-act="' + (last ? 'close' : 'next') + '">' + (last ? (open.startTest ? 'Start with test 1' : 'Done') : 'Next') + '</button></div>';
    ring.classList.add('is-dim');
    show();
    var region = q(s[0]);
    if (narrow()) {
      // Sheet docks at the bottom: put the region's top just under the nav.
      // Absolute target, so a smooth scroll still in flight (route change, previous stop) can't throw it off.
      window.scrollTo({ top: region.getBoundingClientRect().top + window.scrollY - 64, behavior: 'instant' });
    } else region.scrollIntoView({ block: 'nearest' });
    place();
    card.querySelector('.tour-title').focus({ preventScroll: true });
  }

  function closeTour() {
    var t = open;
    hide();
    seen.tour = true; remember();
    var x = ctx();
    if (!x || x.c.id !== t.caseId) return;
    if (t.startTest) {
      var first = x.c.tests[0];
      A.ui.active[x.c.id] = first.id;
      A.ui.tab = 'main';
      // Same key views-tests.js gives the first prediction control.
      A.focusAfterRender = x.c.predictionType === 'bool' ? 'pred-' + first.id + '-' + (x.run.predictions[first.id] === 'False' ? 'False' : 'True') : 'pred-' + first.id;
      A.render();
    } else {
      var b = A.main.querySelector('[data-key="tour-btn"]') || A.main.querySelector('h1');
      if (b) b.focus();
    }
  }

  var TIPS = {
    inspect: function (c, run) { return run.phase === 'investigate' && run.evidence.length > 0 && !run.inspected; },
    explain: function (c, run) { return run.phase === 'investigate' && C.testsRunCount(c, run) === c.tests.length && run.inspected && !run.cause.solved; },
    fix: function (c, run) { return run.phase === 'fix' && !run.fix.attempts.length; }
  };
  function tipCopy(id, c) {
    return id === 'inspect' ? ['Inspect line ' + c.inspectLine, "See what this line computes for each test you've run."]
      : id === 'explain' ? ['Explain the bug', 'You have enough evidence. Pick the cause that fits it.']
      : ['Fix line ' + c.fixLine, 'Choose a version of the line, then run every test against it.'];
  }

  function showTip(id, c, run) {
    open = { kind: 'tip', id: id, caseId: c.id, attempts: run.cause.attempts.length };
    var t = tipCopy(id, c);
    card.setAttribute('role', 'note');
    card.removeAttribute('aria-modal');
    card.setAttribute('aria-labelledby', 'tour-title');
    card.classList.add('is-tip');
    card.innerHTML = '<h2 class="tour-title" id="tour-title">' + esc(t[0]) + '</h2><p class="tour-text">' + esc(t[1]) + '</p>' +
      '<div class="tour-actions"><button type="button" class="btn btn-ghost" data-tour-act="got">Got it</button></div>';
    ring.classList.remove('is-dim');
    show();
    place();
    // Added after the action's own announcement (run, check), so neither replaces the other.
    if (!announced[id]) { announced[id] = true; setTimeout(function () { tipLive.textContent = t[0] + '. ' + t[1]; }, 200); }
  }

  function dismissTip() { seen.tips[open.id] = true; remember(); hide(); }

  function show() {
    ring.hidden = card.hidden = false;
    // Restart the ≤200ms entry on each stop (base.css removes it under reduced motion).
    card.classList.remove('is-in'); void card.offsetWidth; card.classList.add('is-in');
  }
  function hide() {
    open = null; ring.hidden = card.hidden = true; card.innerHTML = '';
    card.removeAttribute('role'); card.removeAttribute('aria-modal'); card.removeAttribute('aria-labelledby');
  }

  // ---------- placement ----------
  function anchor() { return open && q(open.kind === 'tour' ? open.stops[open.i][0] : open.id); }

  // The part of the region not clipped by its scrolling panes or the viewport.
  function visibleRect(region) {
    var r = region.getBoundingClientRect();
    var box = { top: r.top, left: r.left, right: r.right, bottom: r.bottom };
    for (var p = region.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflowY === 'visible') continue;
      var pr = p.getBoundingClientRect();
      box.top = Math.max(box.top, pr.top); box.left = Math.max(box.left, pr.left);
      box.right = Math.min(box.right, pr.right); box.bottom = Math.min(box.bottom, pr.bottom);
    }
    var nav = document.querySelector('.nav');
    box.top = Math.max(box.top, nav ? nav.getBoundingClientRect().bottom : 0); box.left = Math.max(box.left, 0);
    box.right = Math.min(box.right, document.documentElement.clientWidth); box.bottom = Math.min(box.bottom, window.innerHeight);
    return box;
  }

  function place() {
    var region = anchor();
    if (!region) return;
    var vw = document.documentElement.clientWidth, vh = window.innerHeight, GAP = 16, OFF = 6; // 4px offset + 2px ring
    var b = visibleRect(region);
    var off = b.bottom <= b.top || b.right <= b.left;
    ring.style.visibility = off ? 'hidden' : '';
    var radius = parseFloat(getComputedStyle(region).borderTopLeftRadius) || 0;
    var vwR = document.documentElement.clientWidth, rT = Math.max(b.top - OFF, 0), rL = Math.max(b.left - OFF, 0);
    ring.style.top = rT + 'px';
    ring.style.left = rL + 'px';
    ring.style.width = (Math.min(b.right + OFF, vwR) - rL) + 'px';
    ring.style.height = (Math.min(b.bottom + OFF, window.innerHeight) - rT) + 'px';
    ring.style.borderRadius = (radius + OFF) + 'px';
    card.classList.toggle('is-sheet', narrow());
    // A tip whose region is scrolled away waits (the scroll listener brings it back), instead of pointing at nothing.
    card.style.visibility = off && open.kind === 'tip' && !narrow() ? 'hidden' : '';
    if (narrow()) {
      card.style.top = card.style.left = '';
      var nb = document.querySelector('.nav') ? document.querySelector('.nav').getBoundingClientRect().bottom : 48;
      card.classList.toggle('is-top', b.top - nb - 32 >= card.offsetHeight && b.top - nb > vh - b.bottom);
      return;
    }
    var w = card.offsetWidth, h = card.offsetHeight;
    var rt = b.top - OFF, rl = b.left - OFF, rr = b.right + OFF, rb = b.bottom + OFF;
    var x, y;
    var spots = {
      right: rr + GAP + w <= vw - GAP && [rr + GAP, rt],
      left: rl - GAP - w >= GAP && [rl - GAP - w, rt],
      below: rb + GAP + h <= vh - GAP && [rl, rb + GAP],
      above: rt - GAP - h >= GAP && [rl, rt - GAP - h]
    };
    // Tips don't dim the page, so they go below the region first: beside it they would cover live content.
    var order = open.kind === 'tip' ? ['below', 'above', 'right', 'left'] : ['right', 'left', 'below', 'above'];
    var busy = open.kind === 'tip' ? Array.prototype.map.call(A.main.querySelectorAll('.test-card, .console-body, .choice, .fx-options li, .b-options li'), function (e) { return e.getBoundingClientRect(); }) : [];
    function clear(p) { return !busy.some(function (r) { return p[0] < r.right && p[0] + w > r.left && p[1] < r.bottom && p[1] + h > r.top; }); }
    var fits = order.map(function (k) { return spots[k]; }).filter(Boolean);
    var pick = fits.filter(clear)[0] || fits[0];
    if (pick) { x = pick[0]; y = pick[1]; }
    else { x = vw - GAP - w; y = vh - GAP - h; }                          // region fills the screen: bottom-right corner
    card.style.left = Math.max(GAP, Math.min(x, vw - GAP - w)) + 'px';
    card.style.top = Math.max(GAP, Math.min(y, vh - GAP - h)) + 'px';
  }

  var queued = false;
  function schedule() {
    if (!open || queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; if (open) place(); });
  }
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, true); // capture: the panes scroll, not only the window
  document.addEventListener('animationend', schedule, true); // the screen's entry slide moves regions
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);

  // ---------- after every render ----------
  function afterRender(info) {
    var x = info.route.name === 'case' ? ctx() : null;
    var live = x && x.run && (x.run.phase === 'investigate' || x.run.phase === 'fix');
    if (open && (!live || info.routeChanged || open.caseId !== x.c.id)) {
      if (open.kind === 'tour') { seen.tour = true; remember(); }
      hide();
    }
    if (!live) return;
    var c = x.c, run = x.run;

    if (open && open.kind === 'tour') {
      if (!anchor()) { open.stops.splice(open.i, 1); if (!open.stops.length) { hide(); return; } open.i = Math.min(open.i, open.stops.length - 1); showStop(); return; }
      place();
      if (!card.contains(document.activeElement)) card.querySelector('.tour-title').focus();
      return;
    }
    if (open && open.kind === 'tip') {
      // Doing the thing dismisses the tip: inspecting, checking an answer, running a fix.
      if (!TIPS[open.id](c, run) || run.cause.attempts.length !== open.attempts) { dismissTip(); }
      else if (!anchor()) { hide(); return; } // e.g. another tab: shown again when it comes back
      else { place(); return; }
    }

    if (c.kind !== 'guided') return;
    if (!seen.tour && run.phase === 'investigate' && !run.evidence.length) { start(false); return; }
    if (!seen.tour) return;
    for (var id in TIPS) {
      if (!seen.tips[id] && TIPS[id](c, run) && q(id)) { showTip(id, c, run); return; }
    }
  }

  // ---------- input ----------
  card.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-tour-act]');
    if (!b || !open) return;
    var act = b.getAttribute('data-tour-act');
    if (act === 'next') { open.i++; showStop(); }
    else if (act === 'close') closeTour();
    else if (act === 'got') dismissTip();
  });

  // While the tour is open, clicks outside the card do nothing; scrolling still works.
  function blockOutside(ev) {
    if (open && open.kind === 'tour' && !card.contains(ev.target)) { ev.preventDefault(); ev.stopPropagation(); }
  }
  ['pointerdown', 'mousedown', 'click'].forEach(function (t) { document.addEventListener(t, blockOutside, true); });

  document.addEventListener('keydown', function (ev) {
    if (!open || document.getElementById('confirm').open) return;
    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (open.kind === 'tour') closeTour(); else dismissTip();
      return;
    }
    if (open.kind !== 'tour' || ev.key !== 'Tab') return;
    // Tab cycles through the card's buttons.
    var btns = Array.prototype.slice.call(card.querySelectorAll('button'));
    var i = btns.indexOf(document.activeElement);
    ev.preventDefault();
    btns[ev.shiftKey ? (i <= 0 ? btns.length - 1 : i - 1) : (i === -1 || i === btns.length - 1 ? 0 : i + 1)].focus();
  }, true);

  A.tour = {
    afterRender: afterRender,
    start: start,
    // kind 'tour': only the tour (keyboard.js blocks shortcuts for it; tips leave the page usable).
    isOpen: function (kind) { return !!open && (!kind || open.kind === kind); }
  };
  A.actions.tour = function () { A.tour.start(true); };
})();
