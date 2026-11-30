/* Case summary screen. Registers on window.NarrowApp (see js/app/core.js). */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, prose = A.prose, ICON = A.ICON, plural = A.plural, caseUrl = A.caseUrl, highlight = A.highlight, caseStatus = A.caseStatus, backLink = A.backLink, status = A.status, C = A.C;

  // The summary after a verified fix: the bug, the evidence that showed it, a before and after view of the
  // fixed line, and a strategy for finding this kind of bug in the learner's own code.
  function viewSummary(c, run) {
    var attempts = (run.fix && run.fix.attempts) || [];
    var winning = attempts.filter(function (a) { return a.allPass; })[0];
    // Guard (B9): a summary route without a passing attempt goes back to work instead of crashing.
    if (!winning) {
      return '' +
        '<div class="container summary">' +
          backLink() +
          '<h1 class="section-title" tabindex="-1"><span class="sr-only">' + esc(c.title) + ': </span>This case isn\'t finished yet</h1>' +
          '<div class="summary-resume"><button type="button" class="btn btn-primary btn-lg" data-action="summary-resume" data-key="summary-resume">Resume</button></div>' +
        '</div>';
    }

    var idx = C.CASES.indexOf(c);
    var next = C.CASES[(idx + 1) % C.CASES.length];
    var nextSt = caseStatus(next);
    var before = c.code(c.originalVariant)[c.fixLine - 1].trim();
    var after = c.code(winning.variant)[c.fixLine - 1].trim();
    var strategy = c.summary.strategy;
    var first = (strategy.match(/^.*?\.(?=\s|$)/) || [strategy])[0];
    var rest = strategy.slice(first.length).trim();

    var evRows = c.tests.map(function (t) {
      var e = C.latestEvidence(run, t.id);
      var orig = c.evaluate(c.originalVariant, t).display;
      var fixed = c.evaluate(winning.variant, t).display;
      return '<tr><th scope="row" data-label="Test"><code>' + esc(t.label) + '</code></th>' +
        '<td data-label="Requirement" class="mono">' + esc(t.expected) + '</td>' +
        '<td data-label="You predicted">' + (e ? '<span class="mono">' + esc(e.prediction) + '</span> ' + status('info', e.predictionMatched ? 'Matches program' : 'Differs from program') : '<span class="muted">Not run</span>') + '</td>' +
        '<td data-label="Program"><span class="mono">' + esc(orig) + '</span> ' + status(orig === t.expected ? 'good' : 'bad', orig === t.expected ? 'Meets requirement' : 'Breaks requirement') + '</td>' +
        '<td data-label="After fix"><span class="mono">' + esc(fixed) + '</span> ' + status(fixed === t.expected ? 'good' : 'bad', fixed === t.expected ? 'Meets requirement' : 'Breaks requirement') + '</td></tr>';
    }).join('');

    var nextLabel = esc(nextSt.action) + '<span class="sr-only">: ' + esc(next.title) + '</span>';
    var nextBtn = nextSt.kind === 'done'
      ? '<button type="button" class="btn btn-primary btn-lg" data-action="practice" data-case="' + next.id + '" data-key="next-case">' + nextLabel + '</button>'
      : '<a class="btn btn-primary btn-lg" href="' + caseUrl(next.id) + '" data-key="next-case">' + nextLabel + '</a>';

    return '' +
      '<div class="container summary">' +
        backLink() +
        '<h1 class="section-tag" tabindex="-1">Case ' + c.number + ' complete<span class="sr-only">: ' + esc(c.title) + '</span></h1>' +
        '<p class="b-statement-text summary-statement">' + prose(c.summary.fix) + ' <span>' + prose(first) + '</span></p>' +
        (rest ? '<p class="section-desc">' + prose(rest) + '</p>' : '') +
        '<div class="card summary-card">' +
          '<h2 class="b-label">The fix</h2>' +
          '<div class="summary-fix">' +
            '<div class="diff" role="group" aria-label="Change on line ' + c.fixLine + '">' +
              '<div class="diff-line diff-del"><span aria-hidden="true">−</span><span class="sr-only">Removed: </span><code>' + highlight(before) + '</code></div>' +
              '<div class="diff-line diff-add"><span aria-hidden="true">+</span><span class="sr-only">Added: </span><code>' + highlight(after) + '</code></div>' +
            '</div>' +
            '<p class="b-note">' + prose(c.summary.bug) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="card summary-card">' +
          '<h2 class="b-label">Your evidence</h2>' +
          '<table class="results summary-table"><thead><tr><th scope="col">Test</th><th scope="col">Requirement</th><th scope="col">You predicted</th><th scope="col">Program</th><th scope="col">After fix</th></tr></thead><tbody>' + evRows + '</tbody></table>' +
          '<p class="summary-stats">' + plural(C.testsRunCount(c, run), 'test') + ' run, ' + plural(run.hints, 'hint') + ' used, fixed on attempt ' + (attempts.indexOf(winning) + 1) + '</p>' +
        '</div>' +
        '<div class="card pc summary-next">' +
          '<div class="pc-main">' +
            '<p class="pc-eyebrow">Next · Case ' + next.number + ' · ' + (next.kind === 'guided' ? 'Guided' : 'Independent') + '</p>' +
            '<h2 class="pc-title">' + esc(next.title) + '</h2>' +
            '<div class="pc-actions">' + nextBtn +
              '<a class="summary-link" href="#/library">All cases</a>' +
              '<button type="button" class="summary-link" data-action="practice" data-case="' + c.id + '" data-key="practice-self">Practice this case again</button>' +
              '<a class="summary-link" href="#/python/' + c.id + '">Try it in real Python</a>' +
            '</div>' +
          '</div>' +
          // Only what the card doesn't already say, with an icon per cell as on the landing's #start card.
          '<ul class="pc-grid">' +
            '<li>' + ICON.search + '<span>' + esc(next.skill) + '</span></li>' +
            '<li>' + ICON.play + '<span>' + plural(next.tests.length, 'test') + '</span></li>' +
          '</ul>' +
        '</div>' +
      '</div>';
  }

  // Back to work, used only by the guard above when a summary is reached without a passing fix.
  A.actions['summary-resume'] = function (c, run) {
    run.phase = run.cause && run.cause.solved ? 'fix' : 'investigate';
    A.save(); A.lastRoute = null; A.render();
  };

  A.v.viewSummary = viewSummary;
})();
