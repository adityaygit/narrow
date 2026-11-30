/* Narrow progress: local calendar dates, streaks and device-only storage.
   Dates are handled as local calendar keys (YYYY-MM-DD). Day arithmetic goes through
   new Date(y, m, d + n), never "+ 24 hours", so daylight saving and month/year
   boundaries are handled by the calendar itself.

   What is saved: one object (the "state") under one localStorage key. It holds
     history   one entry per completed case: which case, on which local date, at what time
     runs      the case currently in progress for each case id (see createRun in js/cases.js)
     welcomed  kept from older versions of the app
   The Progress panel (streak, active days, the 12-week grid) is worked out from `history` every time it
   is shown, rather than stored, so the numbers can never disagree with the history they come from. */
(function (root) {
  'use strict';

  var STORAGE_KEY = 'narrow:progress';
  // Goes up if the shape of the saved state ever changes; migrate() below reads older shapes.
  var VERSION = 1;

  // ---------- Calendar dates as text keys ----------
  // A date is stored as "2026-11-30" in the learner's own time zone. Two keys compare correctly as text
  // ("2026-11-29" < "2026-11-30"), and a key never shifts by a day when the clocks change.

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  // Splits a key into year, month (0 to 11, as JavaScript counts) and day, or null if it is not a key.
  function parts(key) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!m) return null;
    return { y: +m[1], m: +m[2] - 1, d: +m[3] };
  }
  // True only for a real date: "2026-02-30" has the right shape but is rejected, because the Date it
  // makes rolls over to March and no longer matches the key.
  function isValidKey(key) {
    var p = typeof key === 'string' && parts(key);
    if (!p) return false;
    return dateKey(new Date(p.y, p.m, p.d, 12)) === key;
  }
  // Noon avoids zones where DST starts at local midnight.
  function keyToDate(key) { var p = parts(key); return new Date(p.y, p.m, p.d, 12); }
  function addDays(key, n) { var p = parts(key); return dateKey(new Date(p.y, p.m, p.d + n, 12)); }
  // Integer day number of a calendar date, independent of time zone and DST.
  function dayNumber(key) { var p = parts(key); return Math.round(Date.UTC(p.y, p.m, p.d) / 86400000); }

  // The state for someone who has never used the app.
  function freshState() {
    return { version: VERSION, welcomed: false, history: [], runs: {} };
  }

  // Keeps only history entries with a case id and a real date, and copies just the known fields, so a
  // damaged or edited save cannot put anything unexpected into the app.
  function cleanHistory(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (h) {
      return h && typeof h.caseId === 'string' && isValidKey(h.date);
    }).map(function (h) { return { caseId: h.caseId, date: h.date, at: typeof h.at === 'string' ? h.at : null }; });
  }

  // Accepts anything read from storage and returns a valid current-version state,
  // keeping whatever completion history can be recovered.
  function migrate(raw) {
    if (!raw || typeof raw !== 'object') return freshState();
    var s = freshState();
    if (raw.version === VERSION || raw.version === undefined) {
      s.welcomed = !!raw.welcomed;
      s.history = cleanHistory(raw.history || raw.completions);
      if (raw.runs && typeof raw.runs === 'object') {
        Object.keys(raw.runs).forEach(function (k) {
          var r = raw.runs[k];
          if (r && typeof r === 'object' && Array.isArray(r.evidence) && typeof r.phase === 'string') s.runs[k] = r;
        });
      }
      return s;
    }
    // Unknown future/older version: keep history only, the safest part to carry over.
    s.welcomed = !!raw.welcomed;
    s.history = cleanHistory(raw.history);
    return s;
  }

  /* The numbers on the Progress panel, worked out from the history:
       completions      every finished case, replays included
       uniqueCompleted  how many different cases have been finished
       activeDays       days with at least one completion
       byDay            completions per date, for the activity grid
       streak           see streak() below */
  function stats(history, todayKey) {
    var days = {};
    var cases = {};
    history.forEach(function (h) { days[h.date] = (days[h.date] || 0) + 1; cases[h.caseId] = true; });
    var unique = Object.keys(cases).length;
    return {
      completions: history.length,
      uniqueCompleted: unique,
      replays: history.length - unique,
      activeDays: Object.keys(days).length,
      byDay: days,
      streak: streak(days, todayKey),
      activeToday: !!days[todayKey]
    };
  }

  // Consecutive active local days ending today, or ending yesterday if today has no activity yet.
  function streak(days, todayKey) {
    var start = days[todayKey] ? todayKey : (days[addDays(todayKey, -1)] ? addDays(todayKey, -1) : null);
    var n = 0;
    for (var k = start; k && days[k]; k = addDays(k, -1)) n++;
    return n;
  }

  // Columns of 7 real calendar days (Sunday first), the last column containing today.
  function activityWeeks(byDay, todayKey, weeks) {
    var today = keyToDate(todayKey);
    var endOfWeek = addDays(todayKey, 6 - today.getDay());
    var first = addDays(endOfWeek, -(weeks * 7 - 1));
    var cols = [];
    var k = first;
    for (var w = 0; w < weeks; w++) {
      var col = [];
      for (var d = 0; d < 7; d++) {
        col.push({ key: k, count: byDay[k] || 0, future: k > todayKey, today: k === todayKey });
        k = addDays(k, 1);
      }
      cols.push(col);
    }
    return cols;
  }

  // Storage wrapper. Falls back to memory when localStorage is missing or throws.
  // Storage can be turned off by the browser (for example Safari opening the page from a file), or be full.
  // The app still works then: progress is kept in memory for this tab only, and the app shows a banner that
  // says so. `storage` is passed in so the tests can hand it a fake one that fails on purpose.
  function createStore(storage) {
    var available = false;
    try {
      if (storage) {
        storage.setItem('narrow:probe', '1');
        storage.removeItem('narrow:probe');
        available = true;
      }
    } catch (e) { available = false; }
    var memory = null;
    return {
      available: function () { return available; },
      load: function () {
        if (!available) return memory ? migrate(memory) : freshState();
        try {
          var text = storage.getItem(STORAGE_KEY);
          return text ? migrate(JSON.parse(text)) : freshState();
        } catch (e) {
          return freshState();
        }
      },
      save: function (state) {
        if (!available) { memory = JSON.parse(JSON.stringify(state)); return false; }
        try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
        catch (e) { available = false; memory = JSON.parse(JSON.stringify(state)); return false; }
      },
      clear: function () {
        memory = null;
        // Also after a quota error turned saving off: the old save is still on disk.
        try { if (storage) storage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
      }
    };
  }

  // Combines this device's progress with the synced copy so neither loses completions (used by js/sync.js).
  // History is a union; for each case in progress the run with more evidence wins (ties keep a).
  function mergeStates(a, b) {
    a = migrate(a); b = migrate(b);
    var s = freshState();
    s.welcomed = a.welcomed || b.welcomed;
    var seen = {};
    a.history.concat(b.history).forEach(function (h) {
      var k = h.caseId + '|' + h.date + '|' + h.at;
      if (!seen[k]) { seen[k] = true; s.history.push(h); }
    });
    s.history.sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
    Object.keys(a.runs).concat(Object.keys(b.runs)).forEach(function (k) {
      var ra = a.runs[k], rb = b.runs[k];
      s.runs[k] = !rb ? ra : !ra ? rb : (rb.evidence.length > ra.evidence.length ? rb : ra);
    });
    return s;
  }

  // Adds one completed case to the history. Called once, when a run reaches the summary screen.
  function recordCompletion(state, caseId, now) {
    state.history.push({ caseId: caseId, date: dateKey(now), at: now.toISOString() });
  }

  // What the rest of the app can use. In the browser it is window.NarrowProgress.
  var api = {
    STORAGE_KEY: STORAGE_KEY,
    VERSION: VERSION,
    dateKey: dateKey,
    keyToDate: keyToDate,
    isValidKey: isValidKey,
    addDays: addDays,
    dayNumber: dayNumber,
    freshState: freshState,
    migrate: migrate,
    mergeStates: mergeStates,
    stats: stats,
    streak: streak,
    activityWeeks: activityWeeks,
    createStore: createStore,
    recordCompletion: recordCompletion
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NarrowProgress = api;
})(this);
