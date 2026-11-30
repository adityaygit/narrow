/* Narrow landing page: the "three answers" demo, case status, nav state and scroll reveal.
   Read-only: it never writes to storage. The page reads fully without it. */
(function (root) {
  'use strict';

  // Same wording as app.js caseStatus(), so the landing page and the library agree.
  function statusLabel(state, caseId) {
    var run = state.runs[caseId];
    var times = state.history.filter(function (h) { return h.caseId === caseId; }).length;
    if (run && !run.completed && run.phase !== 'intro') return run.phase === 'fix' ? 'In progress: fixing' : 'In progress: investigating';
    if (times > 0) return times === 1 ? 'Completed' : 'Completed ' + times + ' times';
    return 'Not started';
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { statusLabel: statusLabel }; return; }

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
    if (C.getCase(id)) el.textContent = statusLabel(state, id);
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
    setVal('pred', prediction, entry.predictionMatched ? 'hit' : 'miss', entry.predictionMatched ? 'Matched the program' : 'Differed from the program');
    setVal('act', actual, entry.meetsRequirement ? 'ok' : 'gap', entry.meetsRequirement ? 'Meets requirement' : 'Breaks requirement');
    box.setAttribute('data-ran', '');
    if (note) note.textContent = C.feedbackFor(entry).join(' ');
  }

  box.addEventListener('change', sync);
  if (runBtn) runBtn.addEventListener('click', run);
  sync();
})(typeof window !== 'undefined' ? window : this);
