/* Narrow case data and deterministic evaluation.
   Programs are curated: each case simulates its own small Python function in JS.
   Nothing here executes arbitrary Python. Works in the browser (window.NarrowCases)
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
    requirement: 'Scores of 70 or higher pass. is_passing(score) should return True for a passing score and False otherwise.',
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
    inspectHelp: 'Line 2 compares the score with 70. The comparison’s value is exactly what the function returns.',
    variants: [
      { id: '>', code: 'score > 70', explain: 'This is the original code. > means “strictly greater than”, so 70 > 70 is False and a score of exactly 70 still fails.' },
      { id: '>=', code: 'score >= 70', explain: '>= means “greater than or equal to”. It includes 70 itself, so 69 fails, 70 passes and 71 passes.' },
      { id: '<', code: 'score < 70', explain: '< reverses the rule: low scores pass and high scores fail.' },
      { id: '<=', code: 'score <= 70', explain: '<= includes 70, but it points the wrong way: 69 passes and 71 fails.' }
    ],
    hints: [
      'Try a score close to the cutoff, on each side of it.',
      'What should happen for a score of exactly 70? Run that test and compare it with the requirement.',
      'Does > include the value on its right? Is 70 > 70 True or False?'
    ],
    cause: {
      prompt: 'Based on your evidence, what is causing the wrong result?',
      options: [
        { id: 'a', text: 'Scores above 70 are being marked as failing.', correct: false,
          feedback: 'Check the evidence for 71: the program returned True, which matches the requirement. The problem is somewhere else.' },
        { id: 'b', text: 'The > operator leaves out the cutoff itself, so a score of exactly 70 returns False.', correct: true,
          feedback: 'Yes. 70 > 70 is False, but the requirement says 70 passes. The comparison excludes the boundary value.' },
        { id: 'c', text: 'The function should return the text "pass" instead of True.', correct: false,
          feedback: 'The requirement asks for True or False, and the function does return those. Look at which input gets the wrong one.' }
      ]
    },
    guidance: {
      intro: 'This is a guided case. Narrow will walk you through each step: predict, run, compare, inspect, explain and fix.',
      investigate: 'Pick a test, predict what the program will return, then run it. Compare three things: what the requirement expects, what you predicted, and what actually happened. Try all three scores.',
      inspect: 'Click line 2 of the code to see the value of the comparison for each test you have run.',
      cause: 'You found an input where the program and the requirement disagree. Now explain why.',
      fix: 'Choose an operator for line 2, then run every test against it. A fix only counts when all three tests match the requirement.'
    },
    summary: {
      bug: 'score > 70 excludes the cutoff, so a score of exactly 70 returned False.',
      fix: 'Changed > to >= on line 2, so the comparison includes 70.',
      strategy: 'Boundary testing: when a requirement has a cutoff, test just below it, exactly at it and just above it. Bugs like this hide at the edge, and a test far from the cutoff (like 90) would not have revealed it.'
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
    requirement: 'total_scores(scores) should return the sum of every value in the list.',
    report: 'Quiz totals are coming out too low. One student’s single quiz score of 5 shows a total of 0.',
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
            inspect: 'range(' + stop + ') reaches index ' + i + (i ? ' after adding ' + scores.join(' + ') : '') +
              '. scores[' + i + '] does not exist (the last index is ' + (scores.length - 1) + '), so Python raises IndexError.'
          };
        }
        total += scores[i];
      }
      return {
        ok: true,
        display: py(total),
        visited: visited,
        inspect: 'range(' + stop + ') visits ' + py(visited) +
          (visited.length ? ', adding ' + visited.map(function (k) { return scores[k]; }).join(' + ') + ' = ' + total : ', so nothing is added and total stays 0')
      };
    },
    inspectTitle: 'Line 3: indices the loop visits',
    inspectHelp: 'Line 3 decides which indices the loop visits. Each visited index i adds scores[i] to the total.',
    variants: [
      { id: 'len-1', code: 'range(len(scores) - 1)', explain: 'This is the original code. It stops one index early, so the last value is never added.' },
      { id: 'len', code: 'range(len(scores))', explain: 'range(len(scores)) visits every index from 0 to the last one, so every value is added.' },
      { id: 'len+1', code: 'range(len(scores) + 1)', explain: 'This visits one index past the end. scores[len(scores)] does not exist, so Python stops with IndexError: list index out of range.' }
    ],
    hints: [
      'Compare the values that were added with the values in the list.',
      'For a list of three items, which indices does the loop visit? Inspect line 3.',
      'What happens when you subtract one from len(scores) before passing it to range?'
    ],
    cause: {
      prompt: 'What is causing the totals to come out low?',
      options: [
        { id: 'a', text: 'total should start at 1 instead of 0.', correct: false,
          feedback: 'Starting at 1 would add an extra 1 to every total. For [5] the program returned 0: the loop never added anything.' },
        { id: 'b', text: 'scores[i] reads the wrong item from the list.', correct: false,
          feedback: 'Each visited index does read the right item. Look at which indices are visited, and which are missing.' },
        { id: 'c', text: 'range(len(scores) - 1) stops one index early, so the last value is never added.', correct: true,
          feedback: 'Yes. For three items, range(2) visits 0 and 1 only. The last index is skipped every time.' }
      ]
    },
    guidance: {
      intro: 'This is an independent case. You get the same tools with less direction: hints are there if you need them.',
      investigate: 'Predict, run and compare. Use any tests in any order.',
      inspect: 'Line 3 can be inspected.',
      cause: 'Explain the discrepancy.',
      fix: 'Choose a range for line 3 and verify it against every test.'
    },
    summary: {
      bug: 'range(len(scores) - 1) stopped one index early, so the last value in every list was skipped.',
      fix: 'Changed line 3 to range(len(scores)), which visits every index.',
      strategy: 'Trace the indices: when a loop gives a wrong result, list the indices it actually visits and compare them with the items you expect. Small inputs like a one-item list expose loops that stop early or run past the end.'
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
      fix: { choice: null, attempts: [] },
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

  // Plain-language feedback that keeps prediction, requirement and actual output separate.
  function feedbackFor(entry) {
    var lines = [];
    if (entry.predictionMatched) {
      lines.push('Your prediction was right: the program returned ' + entry.actual + '.');
    } else if (entry.prediction === entry.expected) {
      lines.push('You predicted what the requirement says (' + entry.expected + '), but the program returned ' + entry.actual + '.');
    } else {
      lines.push('The program returned ' + entry.actual + ', not ' + entry.prediction + '. When your prediction and the program disagree, that is useful evidence, not a failure.');
    }
    if (entry.meetsRequirement) {
      lines.push('That matches the requirement, so this input behaves correctly.');
    } else if (entry.prediction === entry.expected && !entry.predictionMatched) {
      lines.push('That gap between the requirement and the program is the bug to investigate.'); // first line already named the requirement
    } else {
      lines.push('The requirement expects ' + entry.expected + '. That gap between the requirement and the program is the bug to investigate.');
    }
    return lines;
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
    run.fix.choice = variantId;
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
