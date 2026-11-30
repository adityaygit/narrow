/* Narrow case data and deterministic evaluation.
   Each case reproduces one small Python function exactly, written in JS.
   Nothing here runs Python. Works in the browser (window.NarrowCases)
   and in Node (module.exports) so the logic can be tested. */
(function (root) {
  'use strict';

  function py(value) {
    if (value === true) return 'True';
    if (value === false) return 'False';
    if (Array.isArray(value)) return '[' + value.map(py).join(', ') + ']';
    return String(value);
  }

  // ---------- Case 1: The missing passing score ----------
  var OPS = {
    '>': function (a, b) { return a > b; },
    '>=': function (a, b) { return a >= b; },
    '<': function (a, b) { return a < b; },
    '<=': function (a, b) { return a <= b; }
  };

  var passing = {
    id: 'missing-passing-score',
    number: 1,
    title: 'The missing passing score',
    kind: 'guided',
    blurb: 'A grading helper fails a student who met the cutoff. Find the score it gets wrong.',
    skill: 'Boundary testing',
    requirement: 'Scores of 70 or higher pass. `is_passing(score)` should return `True` for a passing score and `False` otherwise.',
    report: 'A student scored exactly 70 and was told they failed. The teacher says 70 is a passing score.',
    functionName: 'is_passing',
    file: 'grading.py',
    predictionType: 'bool',
    originalVariant: '>',
    fixLine: 2,
    inspectLine: 2,
    code: function (variant) {
      return ['def is_passing(score):', '    return score ' + variant + ' 70'];
    },
    tests: [
      { id: 'p69', label: 'is_passing(69)', inputLabel: '69', args: 69, expected: 'False', why: 'just below the cutoff' },
      { id: 'p70', label: 'is_passing(70)', inputLabel: '70', args: 70, expected: 'True', why: 'exactly at the cutoff' },
      { id: 'p71', label: 'is_passing(71)', inputLabel: '71', args: 71, expected: 'True', why: 'just above the cutoff' }
    ],
    evaluate: function (variant, test) {
      var value = OPS[variant](test.args, 70);
      return {
        ok: true,
        display: py(value),
        inspect: test.args + ' ' + variant + ' 70  →  ' + py(value)
      };
    },
    inspectTitle: 'Line 2: value of the comparison',
    inspectHelp: 'Line 2 compares the score with 70. The value of the comparison is what the function returns.',
    variants: [
      { id: '>', code: 'score > 70', explain: 'This is the original code. `>` means "strictly greater than", so `70 > 70` is `False` and a score of exactly 70 still fails.' },
      { id: '>=', code: 'score >= 70', explain: 'With `>=`, the comparison means "greater than or equal to". That includes 70 itself, so 69 fails, 70 passes and 71 passes.' },
      { id: '<', code: 'score < 70', explain: '`<` reverses the rule: low scores pass and high scores fail.' },
      { id: '<=', code: 'score <= 70', explain: '`<=` includes 70, but it points the wrong way: 69 passes and 71 fails.' }
    ],
    hints: [
      'The three tests sit just below, exactly on and just above the cutoff. Which one breaks the requirement?',
      'What should happen for a score of exactly 70? Compare the requirement with what `is_passing(70)` returned.',
      'Does `>` include the value on its right? Is `70 > 70` `True` or `False`?'
    ],
    cause: {
      prompt: 'Why does `is_passing(70)` return `False`?',
      options: [
        { id: 'a', text: 'Scores above 70 are being marked as failing.', correct: false,
          feedback: 'Look at `is_passing(71)`: the program returns `True`, which meets the requirement. The problem is somewhere else.' },
        { id: 'b', text: 'The `>` operator leaves out the cutoff itself, so a score of exactly 70 returns `False`.', correct: true,
          feedback: '`70 > 70` is `False`, but the requirement says 70 passes. The comparison excludes the boundary value.' },
        { id: 'c', text: 'The function should return the text `"pass"` instead of `True`.', correct: false,
          feedback: 'The requirement asks for `True` or `False`, and the function does return those. Look at which input gets the wrong one.' }
      ]
    },
    summary: {
      bug: '`score > 70` left out the cutoff, so a score of exactly 70 returned `False`.',
      fix: 'Line 2 now uses `>=`, so a score of exactly 70 passes.',
      strategy: 'When a requirement has a cutoff, test just below it, exactly at it and just above it. Bugs like this hide at the edge: a test far from the cutoff, like 90, would not have found it.'
    }
  };

  // ---------- Case 2: The skipped score ----------
  var RANGE = {
    'len-1': { code: 'range(len(scores) - 1)', offset: -1 },
    'len': { code: 'range(len(scores))', offset: 0 },
    'len+1': { code: 'range(len(scores) + 1)', offset: 1 }
  };

  var skipped = {
    id: 'skipped-score',
    number: 2,
    title: 'The skipped score',
    kind: 'independent',
    blurb: 'A total that comes up short. Work out which values the loop never reaches.',
    skill: 'Tracing loop indices',
    requirement: '`total_scores(scores)` should return the sum of every value in the list.',
    report: "Quiz totals are coming out too low. One student's single quiz score of 5 shows a total of 0.",
    functionName: 'total_scores',
    file: 'scores.py',
    predictionType: 'number',
    originalVariant: 'len-1',
    fixLine: 3,
    inspectLine: 3,
    code: function (variant) {
      return [
        'def total_scores(scores):',
        '    total = 0',
        '    for i in ' + RANGE[variant].code + ':',
        '        total += scores[i]',
        '    return total'
      ];
    },
    tests: [
      { id: 's3', label: 'total_scores([4, 7, 3])', inputLabel: '[4, 7, 3]', args: [4, 7, 3], expected: '14', why: 'a typical list' },
      { id: 's1', label: 'total_scores([5])', inputLabel: '[5]', args: [5], expected: '5', why: 'a single item' },
      { id: 's2', label: 'total_scores([2, 8])', inputLabel: '[2, 8]', args: [2, 8], expected: '10', why: 'two items' }
    ],
    evaluate: function (variant, test) {
      var scores = test.args;
      var stop = scores.length + RANGE[variant].offset;
      var visited = [];
      var total = 0;
      for (var i = 0; i < stop; i++) {
        visited.push(i);
        if (i >= scores.length) {
          return {
            ok: false,
            display: 'IndexError',
            error: 'IndexError: list index out of range',
            // Frame where Python raises it, for the console traceback.
            trace: { line: 4, fn: 'total_scores', code: 'total += scores[i]' },
            inspect: '`range(' + stop + ')` reaches index ' + i + (i ? ' after adding ' + scores.join(' + ') : '') +
              '. `scores[' + i + ']` does not exist (the last index is ' + (scores.length - 1) + '), so Python raises `IndexError`.'
          };
        }
        total += scores[i];
      }
      var added = visited.map(function (k) { return scores[k]; });
      return {
        ok: true,
        display: py(total),
        visited: visited,
        inspect: '`range(' + stop + ')` ' + (visited.length
          ? 'visits `' + py(visited) + '` and adds ' + added.join(' + ') + (added.length > 1 ? ' = ' + total : '') + '.'
          : 'visits no indices, so nothing is added and `total` stays 0.')
      };
    },
    inspectTitle: 'Line 3: indices the loop visits',
    inspectHelp: 'Line 3 decides which indices the loop visits. Each visited index `i` adds `scores[i]` to the total.',
    variants: [
      { id: 'len-1', code: 'range(len(scores) - 1)', explain: 'This is the original code. It stops one index early, so the last value is never added.' },
      { id: 'len', code: 'range(len(scores))', explain: '`range(len(scores))` visits every index from 0 to the last one, so every value is added.' },
      { id: 'len+1', code: 'range(len(scores) + 1)', explain: 'This visits one index past the end. `scores[len(scores)]` does not exist, so Python stops with `IndexError: list index out of range`.' }
    ],
    hints: [
      'Compare each total with its list. Which value is missing from each one?',
      'For a list of three items, which indices does the loop visit? Inspect line 3.',
      'What happens when you subtract one from `len(scores)` before passing it to `range`?'
    ],
    cause: {
      prompt: 'Why do the totals come out too low?',
      options: [
        { id: 'a', text: '`total` should start at 1 instead of 0.', correct: false,
          feedback: 'Starting at 1 would add an extra 1 to every total. For `[5]` the program returned 0: the loop never added anything.' },
        { id: 'b', text: '`scores[i]` reads the wrong item from the list.', correct: false,
          feedback: 'Each visited index does read the right item. Look at which indices are visited, and which are missing.' },
        { id: 'c', text: '`range(len(scores) - 1)` stops one index early, so the last value is never added.', correct: true,
          feedback: 'For three items, `range(2)` visits 0 and 1 only. The last index is skipped every time.' }
      ]
    },
    summary: {
      bug: '`range(len(scores) - 1)` stopped one index early, so the last value in every list was skipped.',
      fix: 'Line 3 now uses `range(len(scores))`, so every value is added.',
      strategy: 'When a loop gives a wrong result, list the indices it actually visits and compare them with the items you expect. Small inputs, like a one-item list, show loops that stop early or run past the end.'
    }
  };

  var CASES = [passing, skipped];

  function getCase(id) {
    for (var i = 0; i < CASES.length; i++) if (CASES[i].id === id) return CASES[i];
    return null;
  }
  function getTest(c, testId) {
    for (var i = 0; i < c.tests.length; i++) if (c.tests[i].id === testId) return c.tests[i];
    return null;
  }
  function getVariant(c, id) {
    for (var i = 0; i < c.variants.length; i++) if (c.variants[i].id === id) return c.variants[i];
    return null;
  }

  // ---------- Run state (one attempt at a case) ----------
  function createRun(caseId, now) {
    return {
      caseId: caseId,
      phase: 'intro', // intro -> investigate -> fix -> summary
      predictions: {},
      evidence: [],
      hints: 0,
      inspected: false,
      cause: { answer: null, solved: false, attempts: [] },
      fix: { selected: null, attempts: [] },
      verified: false,
      completed: false,
      startedAt: (now || new Date()).toISOString()
    };
  }

  // Returns a canonical prediction string, or null when the input is not usable.
  function normalizePrediction(c, raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).trim();
    if (c.predictionType === 'bool') {
      if (s === 'True' || s === 'False') return s;
      return null;
    }
    if (/^-?\d+$/.test(s)) return String(parseInt(s, 10));
    return null;
  }

  function runTest(c, run, testId, rawPrediction, now) {
    var test = getTest(c, testId);
    if (!test) throw new Error('Unknown test ' + testId);
    var prediction = normalizePrediction(c, rawPrediction);
    if (prediction === null) throw new Error('A valid prediction is required before running a test.');
    var result = c.evaluate(c.originalVariant, test);
    var entry = {
      testId: testId,
      expected: test.expected,
      prediction: prediction,
      actual: result.display,
      predictionMatched: prediction === result.display,
      meetsRequirement: result.display === test.expected,
      at: (now || new Date()).toISOString()
    };
    run.evidence.push(entry);
    delete run.predictions[testId];
    return entry;
  }

  // Plain-language meaning of a run. The values sit next to it on screen, so it never repeats them.
  // Returns a one-item array so callers reading [0] keep working.
  function feedbackFor(entry) {
    var meets = entry.meetsRequirement;
    if (entry.predictionMatched) {
      return [meets ? 'Your prediction was right, and this input behaves correctly.'
        : 'You predicted the bug: the program gets this input wrong.'];
    }
    if (entry.prediction === entry.expected) {
      return ['You expected what the requirement says. The program does something else, so this input shows the bug.'];
    }
    return [meets ? 'Your prediction was off, but the program gets this input right.'
      : 'Your prediction was off, and the program gets this input wrong too.'];
  }

  function latestEvidence(run, testId) {
    for (var i = run.evidence.length - 1; i >= 0; i--) if (run.evidence[i].testId === testId) return run.evidence[i];
    return null;
  }
  function discrepancyFound(run) {
    return run.evidence.some(function (e) { return !e.meetsRequirement; });
  }
  function testsRunCount(c, run) {
    return c.tests.filter(function (t) { return latestEvidence(run, t.id); }).length;
  }

  function answerCause(c, run, optionId) {
    var opt = null;
    c.cause.options.forEach(function (o) { if (o.id === optionId) opt = o; });
    if (!opt) throw new Error('Unknown option ' + optionId);
    run.cause.answer = optionId;
    run.cause.attempts.push(optionId);
    if (opt.correct) run.cause.solved = true;
    return { correct: opt.correct, feedback: opt.feedback };
  }

  function verifyFix(c, run, variantId, now) {
    if (!getVariant(c, variantId)) throw new Error('Unknown fix ' + variantId);
    var results = c.tests.map(function (t) {
      var r = c.evaluate(variantId, t);
      return { testId: t.id, expected: t.expected, actual: r.display, error: r.error || null, trace: r.trace || null, pass: r.ok && r.display === t.expected };
    });
    var allPass = results.every(function (r) { return r.pass; });
    run.fix.selected = variantId;
    run.fix.attempts.push({ variant: variantId, allPass: allPass, results: results, at: (now || new Date()).toISOString() });
    if (allPass) run.verified = true;
    return { variant: variantId, allPass: allPass, results: results };
  }

  var api = {
    CASES: CASES,
    py: py,
    getCase: getCase,
    getTest: getTest,
    getVariant: getVariant,
    createRun: createRun,
    normalizePrediction: normalizePrediction,
    runTest: runTest,
    feedbackFor: feedbackFor,
    latestEvidence: latestEvidence,
    discrepancyFound: discrepancyFound,
    testsRunCount: testsRunCount,
    answerCause: answerCause,
    verifyFix: verifyFix
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.NarrowCases = api;
})(this);
