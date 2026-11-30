const test = require('node:test');
const assert = require('node:assert');
const { statusLabel } = require('../js/landing.js');
const P = require('../js/progress.js');

test('landing case status matches the library wording', () => {
  const s = P.freshState();
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'Not started');
  s.runs['skipped-score'] = { phase: 'intro', evidence: [], completed: false };
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'Not started');
  s.runs['skipped-score'].phase = 'investigate';
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'In progress: investigating');
  s.runs['skipped-score'].phase = 'fix';
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'In progress: fixing');
  s.runs['skipped-score'].completed = true;
  s.history.push({ caseId: 'skipped-score', date: '2026-11-29', at: null });
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'Completed');
  s.history.push({ caseId: 'skipped-score', date: '2026-11-30', at: null });
  assert.strictEqual(statusLabel(s, 'skipped-score'), 'Completed 2 times');
});
