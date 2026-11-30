/* Progress panel on the Cases screen. Registers on window.NarrowApp (see js/app/core.js). */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, fmtDate = A.fmtDate, plural = A.plural, announce = A.announce, save = A.save, confirmAction = A.confirmAction, render = A.render, store = A.store, C = A.C, P = A.P;

  // The "Clear all progress" button, shown only when there is something to clear.
  function clearButton() {
    return A.state.history.length || Object.keys(A.state.runs).length
      ? '<button class="btn btn-ghost" data-action="clear-all" data-key="clear-all">Clear all progress</button>' : '';
  }

  /* The Progress panel: cases completed, active days, the current streak, and a 12-week grid of real dates
     with one square per day (darker for more completions). Every number comes from NarrowProgress.stats(),
     worked out from the saved history each time, and every square has a text label for screen readers. */
  function viewProgress(stats, t) {
    if (!stats.completions) {
      return '<div class="card progress-panel is-empty"><p class="progress-empty">Your progress shows up here after you finish a case.</p>' + clearButton() + '</div>';
    }

    var weeks = P.activityWeeks(stats.byDay, t, 12);
    // Label a column only for a 1st that has already happened, so next month never sits over today (B15).
    var monthLabels = weeks.map(function (col) {
      var first = col.filter(function (d) { return !d.future && /-01$/.test(d.key); })[0];
      return '<span>' + (first ? esc(fmtDate(first.key, { month: 'short' })) : '') + '</span>';
    }).join('');
    var active = 0, last = null;
    var grid = weeks.map(function (col) {
      return '<div class="hm-col">' + col.map(function (d) {
        if (!d.future && d.count) { active++; last = d.key; }
        var lvl = d.future ? 'future' : d.count >= 2 ? 'l2' : d.count === 1 ? 'l1' : 'l0';
        var tip = d.future ? '' : ' title="' + esc(fmtDate(d.key, { month: 'short', day: 'numeric' }) + ': ' + (d.count ? plural(d.count, 'case') + ' completed' : 'no activity')) + '"';
        return '<span class="hm-cell ' + lvl + (d.today ? ' is-today' : '') + '"' + tip + '></span>';
      }).join('') + '</div>';
    }).join('');
    var summary = active
      ? 'Active on ' + plural(active, 'day') + ' in the last 12 weeks, most recently ' + fmtDate(last, { month: 'long', day: 'numeric' }) + '.'
      : 'No activity in the last 12 weeks.';

    return '' +
      '<div class="card progress-panel">' +
        '<div class="progress-head"><h2 class="cb-title">Your progress</h2>' + clearButton() + '</div>' +
        '<div class="progress-body">' +
          '<div class="progress-stats">' +
            '<dl class="stat-row">' +
              '<div class="stat"><dt>Cases completed</dt><dd>' + stats.uniqueCompleted + ' <span class="stat-unit">of ' + C.CASES.length + '</span></dd></div>' +
              '<div class="stat"><dt>Active days</dt><dd>' + stats.activeDays + '</dd></div>' +
              '<div class="stat"><dt>Streak</dt><dd>' + stats.streak + ' <span class="stat-unit">' + (stats.streak === 1 ? 'day' : 'days') + '</span></dd></div>' +
            '</dl>' +
            (stats.replays ? '<p class="progress-note">Practiced again ' + plural(stats.replays, 'time') + '</p>' : '') +
          '</div>' +
          '<div class="heatmap-wrap">' +
            '<h3 class="mini-h">Last 12 weeks</h3>' +
            '<div class="hm-grid" aria-hidden="true">' +
              '<div class="hm-months">' + monthLabels + '</div>' +
              '<div class="heatmap">' + grid + '</div>' +
              '<div class="hm-legend"><span>None</span><span class="hm-cell l0"></span><span class="hm-cell l1"></span><span class="hm-cell l2"></span><span>2+ cases</span></div>' +
            '</div>' +
            '<p class="sr-only">' + esc(summary) + '</p>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  // Clears everything this app saved in the browser, after asking first.
  A.actions['clear-all'] = function () {
    confirmAction('Clear all progress?', 'This removes your completion history, activity and any case in progress from this browser. It can\'t be undone.', 'Clear all progress')
      .then(function (ok) {
        if (!ok) return;
        store.clear();
        A.state = P.freshState();
        A.state.welcomed = true;
        save();
        A.lastRoute = null;
        render();
        announce('All progress cleared.');
      });
  };

  A.v.viewProgress = viewProgress;
})();
