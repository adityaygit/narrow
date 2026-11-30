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
  assert.match(C.feedbackFor(e)[0], /You predicted the bug/);
  assert.equal(C.discrepancyFound(run), true);
});

test('feedback is one line of meaning, never values', () => {
  const run = C.createRun(skipped.id);
  const fb = (pred) => C.feedbackFor(C.runTest(skipped, run, 's3', pred));
  assert.deepEqual(fb('11'), ['You predicted the bug: the program gets this input wrong.']);
  assert.deepEqual(fb('14'), ['You expected what the requirement says. The program does something else, so this input shows the bug.']);
  assert.deepEqual(fb('12'), ['Your prediction was off, and the program gets this input wrong too.']);
  const r1 = C.createRun(passing.id);
  assert.deepEqual(C.feedbackFor(C.runTest(passing, r1, 'p71', 'True')), ['Your prediction was right, and this input behaves correctly.']);
  assert.deepEqual(C.feedbackFor(C.runTest(passing, r1, 'p71', 'False')), ['Your prediction was off, but the program gets this input right.']);
});

test('case 2 inspect values are exact sentences', () => {
  const ins = (variant) => skipped.tests.map((t) => skipped.evaluate(variant, t).inspect);
  assert.deepEqual(ins('len-1'), [
    '`range(2)` visits `[0, 1]` and adds 4 + 7 = 11.',
    '`range(0)` visits no indices, so nothing is added and `total` stays 0.',
    '`range(1)` visits `[0]` and adds 2.'
  ]);
  assert.equal(skipped.evaluate('len', skipped.tests[0]).inspect, '`range(3)` visits `[0, 1, 2]` and adds 4 + 7 + 3 = 14.');
  assert.equal(skipped.evaluate('len+1', skipped.tests[1]).inspect,
    '`range(2)` reaches index 1 after adding 5. `scores[1]` does not exist (the last index is 0), so Python raises `IndexError`.');
});

test('every backtick in case text is paired', () => {
  const walk = (v, at) => {
    if (typeof v === 'string') assert.equal((v.match(/`/g) || []).length % 2, 0, at + ': ' + v);
    else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => walk(x, at + '.' + k));
  };
  walk(C.CASES, 'CASES');
  for (const c of C.CASES) {
    for (const v of c.variants) for (const t of c.tests) walk(c.evaluate(v.id, t), c.id + '.evaluate(' + v.id + ', ' + t.id + ')');
  }
});

test('fix state uses fix.selected', () => {
  const run = C.createRun(passing.id);
  assert.equal(run.fix.selected, null);
  assert.equal('choice' in run.fix, false);
  C.verifyFix(passing, run, '>=');
  assert.equal(run.fix.selected, '>=');
});

test('case copy follows the dictionary', () => {
  const strings = [];
  const walk = (v) => {
    if (typeof v === 'string') strings.push(v);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  walk(C.CASES);
  const banned = /simulat|curated|arbitrary Python|discrepancy|\bClick\b|no penalty|evidence too|not a failure|Here's what you found|[‘’“”!]/;
  for (const s of strings) assert.doesNotMatch(s, banned, s);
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
