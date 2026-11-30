const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/cases.js');
const P = require('../js/progress.js');

const passing = C.getCase('missing-passing-score');
const skipped = C.getCase('skipped-score');

function outputs(c, variant) {
  return c.tests.map((t) => c.evaluate(variant, t).display);
}

test('case 1: original and every operator give exact outputs', () => {
  assert.deepEqual(passing.tests.map((t) => t.expected), ['False', 'True', 'True']);
  assert.deepEqual(outputs(passing, '>'), ['False', 'False', 'True']);
  assert.deepEqual(outputs(passing, '>='), ['False', 'True', 'True']);
  assert.deepEqual(outputs(passing, '<'), ['True', 'False', 'False']);
  assert.deepEqual(outputs(passing, '<='), ['True', 'True', 'False']);
  const passingFixes = passing.variants.filter((v) => {
    const run = C.createRun(passing.id);
    return C.verifyFix(passing, run, v.id).allPass;
  }).map((v) => v.id);
  assert.deepEqual(passingFixes, ['>=']);
  assert.equal(passing.evaluate('>', passing.tests[1]).inspect, '70 > 70  →  False');
});

test('case 2: original, correct and +1 fixes give exact outputs', () => {
  assert.deepEqual(skipped.tests.map((t) => t.expected), ['14', '5', '10']);
  assert.deepEqual(outputs(skipped, 'len-1'), ['11', '0', '2']);
  assert.deepEqual(skipped.tests.map((t) => skipped.evaluate('len-1', t).visited), [[0, 1], [], [0]]);
  assert.deepEqual(outputs(skipped, 'len'), ['14', '5', '10']);
  for (const t of skipped.tests) {
    const r = skipped.evaluate('len+1', t);
    assert.equal(r.ok, false);
    assert.equal(r.error, 'IndexError: list index out of range');
  }
  const run = C.createRun(skipped.id);
  assert.equal(C.verifyFix(skipped, run, 'len+1').allPass, false);
  assert.equal(run.verified, false);
  assert.equal(C.verifyFix(skipped, run, 'len').allPass, true);
  assert.equal(run.verified, true);
  assert.equal(run.fix.attempts.length, 2);
});

test('accurate prediction of buggy behaviour is not a mistake', () => {
  const run = C.createRun(passing.id);
  const e = C.runTest(passing, run, 'p70', 'False');
  assert.equal(e.predictionMatched, true);
  assert.equal(e.meetsRequirement, false);
  assert.match(C.feedbackFor(e)[0], /prediction was right/);
  assert.equal(C.discrepancyFound(run), true);
});

test('predictions are validated and repeats append evidence', () => {
  assert.equal(C.normalizePrediction(skipped, ' 14 '), '14');
  assert.equal(C.normalizePrediction(skipped, '1.5'), null);
  assert.equal(C.normalizePrediction(passing, 'true'), null);
  const run = C.createRun(skipped.id);
  assert.throws(() => C.runTest(skipped, run, 's1', ''));
  C.runTest(skipped, run, 's1', '5');
  C.runTest(skipped, run, 's1', '0');
  assert.equal(run.evidence.length, 2);
  assert.equal(C.latestEvidence(run, 's1').prediction, '0');
  assert.equal(C.testsRunCount(skipped, run), 1);
});

test('cause question accepts retries', () => {
  const run = C.createRun(skipped.id);
  assert.equal(C.answerCause(skipped, run, 'a').correct, false);
  assert.equal(run.cause.solved, false);
  assert.equal(C.answerCause(skipped, run, 'c').correct, true);
  assert.equal(run.cause.solved, true);
});

test('date keys cross month, year and DST boundaries by calendar', () => {
  assert.equal(P.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(P.addDays('2027-03-01', -1), '2027-02-28');
  assert.equal(P.addDays('2028-03-01', -1), '2028-02-29');
  // US DST changes: 2026-03-08 and 2026-11-01
  assert.equal(P.addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(P.addDays('2026-03-09', -1), '2026-03-08');
  assert.equal(P.addDays('2026-11-01', 1), '2026-11-02');
  assert.equal(P.dayNumber('2026-03-09') - P.dayNumber('2026-03-08'), 1);
  assert.equal(P.isValidKey('2026-02-30'), false);
});

test('streaks count local active days and survive until today ends', () => {
  const days = (keys) => Object.fromEntries(keys.map((k) => [k, 1]));
  assert.equal(P.streak(days([]), '2026-11-29'), 0);
  assert.equal(P.streak(days(['2026-11-29']), '2026-11-29'), 1);
  assert.equal(P.streak(days(['2026-11-28']), '2026-11-29'), 1);
  assert.equal(P.streak(days(['2026-11-27']), '2026-11-29'), 0);
  assert.equal(P.streak(days(['2026-12-30', '2026-12-31', '2027-01-01']), '2027-01-01'), 3);
  assert.equal(P.streak(days(['2026-03-07', '2026-03-08', '2026-03-09']), '2026-03-09'), 3);
});

test('stats separate unique completions, replays and active days', () => {
  const h = [
    { caseId: 'a', date: '2026-11-28' },
    { caseId: 'a', date: '2026-11-29' },
    { caseId: 'b', date: '2026-11-29' }
  ];
  const s = P.stats(h, '2026-11-29');
  assert.equal(s.completions, 3);
  assert.equal(s.uniqueCompleted, 2);
  assert.equal(s.replays, 1);
  assert.equal(s.activeDays, 2);
  assert.equal(s.streak, 2);
  assert.equal(s.activeToday, true);
});

test('daily featured case rotates deterministically by calendar date', () => {
  const a = P.featuredIndex(2, '2026-11-29');
  assert.equal(P.featuredIndex(2, '2026-11-29'), a);
  assert.notEqual(P.featuredIndex(2, '2026-11-30'), a);
  assert.equal(P.featuredIndex(2, '2026-12-01'), a);
  assert.notEqual(P.featuredIndex(2, '2027-01-01'), P.featuredIndex(2, '2026-12-31'));
});

test('activity grid uses real dates ending in the current week', () => {
  const cols = P.activityWeeks({ '2026-11-29': 2 }, '2026-11-29', 4);
  assert.equal(cols.length, 4);
  const flat = cols.flat();
  assert.equal(flat.length, 28);
  assert.equal(P.keyToDate(flat[0].key).getDay(), 0);
  for (let i = 1; i < flat.length; i++) assert.equal(flat[i].key, P.addDays(flat[i - 1].key, 1));
  const today = flat.find((c) => c.today);
  assert.equal(today.key, '2026-11-29');
  assert.equal(today.count, 2);
  assert.ok(flat.filter((c) => c.future).every((c) => c.key > '2026-11-29'));
});

test('storage falls back to memory and migrates old data', () => {
  const broken = { setItem() { throw new Error('denied'); }, getItem() { return null; }, removeItem() {} };
  const store = P.createStore(broken);
  assert.equal(store.available(), false);
  const s = P.freshState();
  s.welcomed = true;
  assert.equal(store.save(s), false);
  assert.equal(store.load().welcomed, true);

  const migrated = P.migrate({ completions: [{ caseId: 'x', date: '2026-11-01' }, { caseId: 'y', date: 'bad' }] });
  assert.equal(migrated.version, P.VERSION);
  assert.deepEqual(migrated.history.map((h) => h.caseId), ['x']);
  assert.deepEqual(P.migrate('nonsense'), P.freshState());

  const mem = {};
  const ls = { setItem(k, v) { mem[k] = v; }, getItem(k) { return mem[k] ?? null; }, removeItem(k) { delete mem[k]; } };
  const ok = P.createStore(ls);
  const st = P.freshState();
  P.recordCompletion(st, 'a', new Date(2026, 10, 29, 23, 30));
  ok.save(st);
  assert.equal(ok.load().history[0].date, '2026-11-29');
});
