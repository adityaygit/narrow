/* Narrow landing page: the "three answers" demo, case status, nav state and scroll reveal.
   Read-only: it never writes to storage. The page reads fully without it. */
(function (root) {
  'use strict';

  // Same wording as caseStatus() in js/app/core.js, so the landing page and the Cases screen agree.
  function statusLabel(state, caseId) {
    var run = state.runs[caseId];
    var times = state.history.filter(function (h) { return h.caseId === caseId; }).length;
    if (run && !run.completed && run.phase !== 'intro') return 'In progress';
    if (times > 0) return times === 1 ? 'Completed' : 'Completed ' + times + ' times';
    return 'Not started';
  }
  // The "Open case" link beside the status, worded like the Cases screen's entry button for a case in progress.
  function linkLabel(state, caseId) { return statusLabel(state, caseId) === 'In progress' ? 'Resume' : 'Open case'; }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { statusLabel: statusLabel, linkLabel: linkLabel }; return; }

  var doc = root.document;
  doc.documentElement.classList.add('js');
  var C = root.NarrowCases;
  var P = root.NarrowProgress;
  var reduced = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- nav ----------
  var nav = doc.querySelector('header.nav');
  if (nav) {
    var onScroll = function () { nav.classList.toggle('is-scrolled', root.scrollY > 8); };
    root.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // ---------- reveal ----------
  [].forEach.call(doc.querySelectorAll('.steps, .case-grid, .feature-rows'), function (list) {
    [].forEach.call(list.children, function (child, i) { child.style.setProperty('--i', i); });
  });
  var revealEls = [].slice.call(doc.querySelectorAll('[data-reveal]'));
  if (reduced || !('IntersectionObserver' in root)) {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  if (!C || !P) return;

  // ---------- case status (read-only: no createStore, whose probe writes) ----------
  var state;
  try {
    var text = root.localStorage.getItem(P.STORAGE_KEY);
    state = text ? P.migrate(JSON.parse(text)) : P.freshState();
  } catch (e) { state = P.freshState(); }
  [].forEach.call(doc.querySelectorAll('[data-case-status]'), function (el) {
    var id = el.getAttribute('data-case-status');
    if (!C.getCase(id)) return;
    el.textContent = statusLabel(state, id);
    var link = el.closest('.cb-foot');
    link = link && link.querySelector('a.cb-link');
    if (link && link.lastChild) link.lastChild.textContent = linkLabel(state, id);
  });

  // ---------- three answers demo ----------
  var box = doc.querySelector('[data-compare]');
  var c = C.getCase('missing-passing-score');
  if (!box || !c) return;
  var runBtn = box.querySelector('[data-compare-run]');
  var note = box.querySelector('[data-compare-note]');
  function row(name) { return box.querySelector('.cmp-row[data-row="' + name + '"]'); }
  function checked(name) { var el = box.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : null; }
  function testFor(score) {
    for (var i = 0; i < c.tests.length; i++) if (String(c.tests[i].args) === score) return c.tests[i];
    return null;
  }
  function setVal(name, text, state, flag) {
    var r = row(name);
    if (!r) return;
    var dd = r.querySelector('[data-val]') || r.querySelector('dd');
    dd.textContent = text;
    if (flag) {
      var s = doc.createElement('span');
      s.className = 'cmp-flag';
      s.textContent = flag;
      dd.appendChild(doc.createTextNode(' '));
      dd.appendChild(s);
    }
    if (state) r.setAttribute('data-state', state); else r.removeAttribute('data-state');
  }

  // Any change to score or prediction clears the last result, so the three answers never mix.
  function sync() {
    var score = checked('cmp-score') || '70';
    var test = testFor(score);
    if (!test) return;
    if (runBtn) {
      runBtn.textContent = 'Run ' + c.functionName + '(' + score + ')';
      runBtn.disabled = !checked('cmp-pred');
    }
    setVal('req', test.expected);
    setVal('pred', checked('cmp-pred') || '—');
    setVal('act', 'Not run yet');
    if (note) note.textContent = '';
  }

  function run() {
    var test = testFor(checked('cmp-score') || '70');
    var prediction = checked('cmp-pred');
    if (!test || !prediction) return;
    var actual = c.evaluate(c.originalVariant, test).display;
    var entry = {
      expected: test.expected,
      prediction: prediction,
      actual: actual,
      predictionMatched: prediction === actual,
      meetsRequirement: actual === test.expected
    };
    setVal('pred', prediction, entry.predictionMatched ? 'hit' : 'miss', entry.predictionMatched ? 'Matches program' : 'Differs from program');
    setVal('act', actual, entry.meetsRequirement ? 'ok' : 'gap', entry.meetsRequirement ? 'Meets requirement' : 'Breaks requirement');
    box.setAttribute('data-ran', '');
    if (note) note.textContent = C.feedbackFor(entry).join(' ');
  }

  box.addEventListener('change', sync);
  if (runBtn) runBtn.addEventListener('click', run);
  sync();
})(typeof window !== 'undefined' ? window : this);

// ---- part: _part-a.js ----
if (typeof document !== 'undefined') {
/* Agent A: nav scroll state and BaseHub's margin line (vertical rule that curves into the #how tag). */
(function (root) {
  'use strict';
  var doc = root.document;
  var nav = doc.querySelector('header.nav');
  if (nav) {
    var onNav = function () { nav.classList.toggle('is-scrolled', root.scrollY > 8); };
    root.addEventListener('scroll', onNav, { passive: true });
    onNav();
  }

  var ml = doc.querySelector('.ml');
  var svg = ml && ml.querySelector('.ml-svg');
  var path = ml && ml.querySelector('.ml-path');
  var dot = ml && ml.querySelector('.ml-dot');
  var target = doc.querySelector('#how .section-tag');
  var heroTag = doc.querySelector('.hero-tag');
  if (!ml || !path || !target || !root.matchMedia) return;
  var wide = root.matchMedia('(min-width: 1280px)');
  var reduced = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var y0 = 0, yEnd = 0, len = 0, ticking = false;

  function pageRect(el) {
    var r = el.getBoundingClientRect();
    return { left: r.left + root.scrollX, top: r.top + root.scrollY, width: r.width, height: r.height };
  }

  function layout() {
    if (!wide.matches) return;
    var t = pageRect(target);
    var x = Math.round(t.left - 103) + 0.5;   // 75px at 1440: BaseHub puts the line 103px left of the content edge
    var yt = Math.round(t.top + t.height / 2) + 0.5;
    var r = 50;                                // BaseHub's curve: a 50px quarter turn into a horizontal run
    y0 = nav ? nav.offsetHeight : 48;
    yEnd = yt;
    var d = 'M' + x + ' ' + y0 + ' V' + (yt - r) + ' A' + r + ' ' + r + ' 0 0 0 ' + (x + r) + ' ' + yt + ' H' + (t.left - 8);
    path.setAttribute('d', d);
    ml.style.height = (yt + 2) + 'px';
    svg.setAttribute('width', Math.ceil(t.left));
    svg.setAttribute('height', Math.ceil(yt + 2));
    if (dot && heroTag) {
      var h = pageRect(heroTag);
      dot.style.left = x + 'px';
      dot.style.top = (h.top + h.height / 2) + 'px';
    }
    len = path.getTotalLength();
    path.style.strokeDasharray = len;
    draw();
  }

  // fully drawn once the #how tag reaches the middle of the viewport
  function draw() {
    ticking = false;
    if (!len) return;
    if (reduced) { path.style.strokeDashoffset = 0; return; }
    var head = root.scrollY + root.innerHeight / 2;
    var p = Math.min(1, Math.max(0, (head - y0) / (yEnd - y0)));
    path.style.strokeDashoffset = (len * (1 - p)).toFixed(1);
  }

  root.addEventListener('scroll', function () { if (!ticking) { ticking = true; root.requestAnimationFrame(draw); } }, { passive: true });
  root.addEventListener('resize', layout);
  root.addEventListener('load', layout); // fonts and images change positions
  if (wide.addEventListener) wide.addEventListener('change', layout);
  layout();
})(window);
}

// ---- part: _part-c.js ----
if (typeof document !== 'undefined') {
/* Landing page: case file tabs (with copy) and the accessibility feature list. Without JS every panel shows. */
(function (root) {
  'use strict';
  var doc = root.document;
  if (!doc || !doc.querySelector) return;

  // ARIA tabs: click, arrow keys (by orientation), Home and End. Inactive panels get [hidden].
  function tabs(list, vertical) {
    var all = [].slice.call(list.querySelectorAll('[role="tab"]'));
    if (!all.length) return null;
    var panel = function (t) { return doc.getElementById(t.getAttribute('aria-controls')); };
    function select(tab, focus) {
      all.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var p = panel(t);
        if (p) p.hidden = !on;
      });
      if (focus) tab.focus();
    }
    var next = vertical ? 'ArrowDown' : 'ArrowRight', prev = vertical ? 'ArrowUp' : 'ArrowLeft';
    list.addEventListener('click', function (e) {
      var t = e.target.closest ? e.target.closest('[role="tab"]') : null;
      if (t && all.indexOf(t) > -1) select(t, false);
    });
    list.addEventListener('keydown', function (e) {
      var i = all.indexOf(doc.activeElement);
      if (i < 0) return;
      var j = e.key === next ? (i + 1) % all.length : e.key === prev ? (i - 1 + all.length) % all.length :
        e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1;
      if (j < 0) return;
      e.preventDefault();
      select(all[j], true);
    });
    var start = all.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || all[0];
    select(start, false);
    return function current() { return panel(all.filter(function (t) { return t.tabIndex === 0; })[0]); };
  }

  // ---------- case files ----------
  var cb = doc.querySelector('[data-cb]');
  if (cb) {
    var currentPanel = tabs(cb.querySelector('[role="tablist"]'), false);
    var copy = cb.querySelector('[data-cb-copy]');
    var clip = root.navigator && root.navigator.clipboard;
    if (copy && currentPanel && clip && clip.writeText) {
      var label = copy.querySelector('[data-cb-copy-label]');
      var timer = 0;
      copy.hidden = false;
      copy.addEventListener('click', function () {
        var p = currentPanel();
        if (!p) return;
        var text = [].map.call(p.querySelectorAll('.code-line'), function (line) {
          var c = line.cloneNode(true), ln = c.querySelector('.ln');
          if (ln) ln.remove();
          return c.textContent;
        }).join('\n');
        clip.writeText(text).then(function () {
          if (label) label.textContent = 'Copied';
          copy.setAttribute('aria-label', 'Code copied');
          root.clearTimeout(timer);
          timer = root.setTimeout(function () {
            if (label) label.textContent = 'Copy';
            copy.removeAttribute('aria-label');
          }, 1600);
        }, function () { /* clipboard refused: leave the button as it is */ });
      });
    }
  }

  // ---------- accessibility feature list ----------
  var fl = doc.querySelector('[data-fl] [role="tablist"]');
  if (fl) tabs(fl, true);
})(typeof window !== 'undefined' ? window : this);
}

// ---- hero dither: BaseHub's pointer-trail dot grid, rewritten as a small 2D canvas ----
// Dots on a 12px grid light up around the pointer and fade out over 400ms. Desktop with a fine pointer only;
// off under reduced motion. Idle = no animation frames at all.
if (typeof document !== 'undefined') (function () {
  var hero = document.querySelector('.hero');
  if (!hero || !window.matchMedia) return;
  var wide = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var host = document.createElement('div');
  host.className = 'hero-dither';
  host.setAttribute('aria-hidden', 'true');
  var cv = document.createElement('canvas');
  host.appendChild(cv);
  hero.insertBefore(host, hero.firstChild);
  var ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;

  var CELL = 12, DOT = 6, RADIUS = 64, LIFE = 400, PEAK = 0.5;
  var cols = 0, rows = 0, heat = null, w = 0, h = 0, dpr = 1, last = null, raf = 0, prev = 0, dotColour = '#3a3a3a';

  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = host.clientWidth; h = host.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
    heat = new Float32Array(cols * rows);
  }

  function stamp(x, y) {
    var c0 = Math.max(0, Math.floor((x - RADIUS) / CELL)), c1 = Math.min(cols - 1, Math.floor((x + RADIUS) / CELL));
    var r0 = Math.max(0, Math.floor((y - RADIUS) / CELL)), r1 = Math.min(rows - 1, Math.floor((y + RADIUS) / CELL));
    for (var r = r0; r <= r1; r++) for (var c = c0; c <= c1; c++) {
      var dx = (c + 0.5) * CELL - x, dy = (r + 0.5) * CELL - y;
      var d = Math.sqrt(dx * dx + dy * dy) / RADIUS;
      if (d >= 1) continue;
      var v = 1 - d; v = v * v * (3 - 2 * v); // smooth falloff
      var i = r * cols + c;
      if (v > heat[i]) heat[i] = v;
    }
  }

  function frame(t) {
    var decay = (t - prev) / LIFE; prev = t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = dotColour; // read from the --dot custom property, so it follows light and dark mode
    var alive = false, off = (CELL - DOT) / 2;
    for (var i = 0; i < heat.length; i++) {
      var v = heat[i];
      if (v <= 0) continue;
      v -= decay;
      if (v <= 0) { heat[i] = 0; continue; }
      heat[i] = v; alive = true;
      ctx.globalAlpha = v * PEAK;
      ctx.fillRect((i % cols) * CELL + off, Math.floor(i / cols) * CELL + off, DOT, DOT);
    }
    ctx.globalAlpha = 1;
    raf = alive ? window.requestAnimationFrame(frame) : 0;
  }

  function move(e) {
    if (!wide.matches || reduce.matches || !heat) return;
    var b = host.getBoundingClientRect();
    var x = e.clientX - b.left, y = e.clientY - b.top;
    if (x < -RADIUS || y < -RADIUS || x > w + RADIUS || y > h + RADIUS) { last = null; return; }
    if (last) { // fill the gap between pointer events so fast moves leave a continuous trail
      var dx = x - last.x, dy = y - last.y, steps = Math.ceil(Math.sqrt(dx * dx + dy * dy) / (CELL / 2));
      for (var s = 1; s <= steps; s++) stamp(last.x + dx * s / steps, last.y + dy * s / steps);
    } else stamp(x, y);
    last = { x: x, y: y };
    if (!raf) {
      // A new trail is starting: read the dot colour now, in case the theme changed since the last one.
      dotColour = getComputedStyle(document.documentElement).getPropertyValue('--dot').trim() || '#3a3a3a';
      prev = performance.now(); raf = window.requestAnimationFrame(frame);
    }
  }

  size();
  window.addEventListener('resize', size, { passive: true });
  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerleave', function () { last = null; });
})();
