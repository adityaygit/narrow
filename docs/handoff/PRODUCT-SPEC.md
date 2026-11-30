# Product specification

## Product and audience

Narrow is a friendly, interactive debugging trainer for beginners who know Python variables, conditions and loops. Teach logical-error investigation: understand a requirement, predict, choose tests, compare actual behavior, inspect code, identify a cause, change it and verify against several inputs. Use clear natural language and encouraging, accurate feedback. Treat mistakes as evidence. No medical or learning-outcome claims; user review by the team is not a user study.

## Screens and flow

Build an app, not a marketing site. Welcome -> case library/home -> case introduction -> investigation workspace -> fix/verification -> case summary -> next case or library. Laptop first, responsive to phone. Users can exit and resume. Case library offers both guided and independent cases. The workspace has report and code in a stable area, active prompt and evidence in another; on mobile stack without losing context. Use a realistic visual hierarchy, transitions, empty states, keyboard focus and reduced-motion alternatives. No account or AI feature required.

The learner can choose available tests in any order, predict outcomes, run tests and inspect relevant lines. Record predictions, expected behavior and actual behavior accurately. Do not mark a learner's accurate prediction of buggy behavior as a mistake: distinguish prediction, requirement and actual output. Hints are progressive and optional. Learners can retry fixes and review evidence; do not trap them. Code editing is constrained to allowed choices; explain curated exercises clearly.

## Cases: correctness is mandatory

### 1. Guided — The missing passing score
Requirement: scores 70 or higher pass. Code:
```python
def is_passing(score):
    return score > 70
```
Inputs 69, 70, 71. Expected False, True, True; original actual False, False, True. Inspect line 2 and show the expression's value for each input. Hints: try a value near the cutoff; consider exactly 70; does > include the value on its right? Select operators >, >=, <, <=; evaluate all accurately. Only >= passes all three. Explain testing below, at and above a boundary. Distinguish a wrong prediction from a discrepancy between requirement and program.

### 2. Independent — The skipped score
Requirement: sum every list value. Code:
```python
def total_scores(scores):
    total = 0
    for i in range(len(scores) - 1):
        total += scores[i]
    return total
```
Inputs [4,7,3], [5], [2,8]; expected 14,5,10; original actual 11,0,2; indices visited [0,1], [], [0]. Hints: compare values added with list; check visited indices for three items; consider subtracting one. Fix choices range(len(scores)-1), range(len(scores)), range(len(scores)+1). Correct choice yields all expected outputs; +1 produces an IndexError. Verify every case and clearly explain failures. First case has more guidance than second.

## Home, persistence and practice

Daily featured case rotates deterministically by local calendar date from the available cases; with only two, label a previously completed case 'Practice again' and never imply new content is available daily. Case completion means full verification and summary. Record completion history by local calendar day, current streak (consecutive local days; current streak remains valid through today when yesterday was the last activity), unique completed case count and replay count separately. Multiple completions on a day count as one active day. Activity grid uses real calendar dates, not invented data; accessible labels. Handle year/month boundaries and daylight saving without assuming 24-hour days. Save in-progress case, hints and evidence locally; reload and resume, and confirm before restarting or clearing progress. Provide empty, storage-unavailable, all-completed and completed-day states. Do not imply cross-device sync.

## Case interactions and verification

Prediction is made before showing actual outcome. Inputs may be repeated without duplicating the completion count. Keep a consistent evidence record. Controlled fixes return actual outcomes for all choices, including error cases. For incorrect fixes allow review and retry. An optional surprising failure must follow actual selected code and tests; never fabricate a failed correct fix. Summary identifies bug, evidence, fix and transferable strategy. Clear instruction that programs and results are curated, not arbitrary Python execution.

## Delivery

Fully working local app with two complete cases, welcome, home, workspace, hints, fix and summary, daily and progress behavior, responsive keyboard-accessible controls, asset inclusion and README. Verify all paths, exact outputs, storage, date behavior and layout. No mock buttons, invented performance metrics, fake profiles, fake learner testimonials or broken links. Create a source ZIP suitable for Teams; no network deployment or Teams submission without instruction.
