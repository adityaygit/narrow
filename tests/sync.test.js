const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/progress.js');

test('mergeStates unions history without duplicates and keeps the richer run', () => {
  const h1 = { caseId: 'a', date: '2026-11-01', at: '2026-11-01T10:00:00.000Z' };
  const h2 = { caseId: 'b', date: '2026-11-02', at: '2026-11-02T10:00:00.000Z' };
  const local = { version: 1, welcomed: true, history: [h1], runs: { a: { phase: 'test', evidence: [1] } } };
  const remote = { version: 1, welcomed: false, history: [h2, h1], runs: { a: { phase: 'fix', evidence: [1, 2] }, b: { phase: 'intro', evidence: [] } } };
  const m = P.mergeStates(local, remote);
  assert.equal(m.welcomed, true);
  assert.deepEqual(m.history, [h1, h2]);
  assert.equal(m.runs.a.phase, 'fix');
  assert.equal(m.runs.b.phase, 'intro');
  assert.equal(P.stats(m.history, '2026-11-02').streak, 2);
});

test('mergeStates tolerates empty or junk input', () => {
  assert.deepEqual(P.mergeStates(null, undefined), P.freshState());
  assert.equal(P.mergeStates({ history: 'x' }, { history: [{ caseId: 'a', date: 'bad' }] }).history.length, 0);
});
