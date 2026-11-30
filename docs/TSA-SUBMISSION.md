# TSA Software Development: submission checklist

Everything the event asks for, checked against Narrow. Sources: the official event guide (*HS - Software Development*, 2027 and 2028 Competitive Events Guide, pages 325 to 329), the TSA General Rules (honor statement and GenAI use) and the school's *TSA Intraschool Requirements* sheet.

Theme for 2026 to 2027: improving how people learn, teach, practise or develop new skills. Confirm the exact wording on the TSA website under *Themes & Problems* before presenting.

## What has to be handed in

| When | What | Status |
|---|---|---|
| School round (in Teams, by 11:59 pm ET) | "Software completed: provide zip file or access to GitHub repository in advance", then an interview | Ready: the repository is public at https://github.com/adityaygit/narrow, and a source zip is in the `submission` folder beside this project |
| Nationals (online, by 11:59 pm ET on the mid-May date) | A URL to the code: a GitHub repository or a PDF of all the code | Ready: the repository URL |
| Nationals (same date) | Resources and AI Reflection, as a PDF, 4 pages at most | Draft ready: `docs/resources-and-ai-reflection.pdf` (3 pages). It follows the official form in the Forms Appendix question by question. The team must read it, fix anything that isn't true for us, add the team ID, then print it again from the `.html` file |
| With the documentation | Student Copyright Checklist, signed by the chapter advisor | Answers ticked, in the `submission` folder beside this project (kept out of the repository because it carries names and signatures). Each student adds their name; the advisor signs the three lines |
| At the conference | A live presentation (7 minutes) and questions (3 minutes) | To prepare: the plan is below |

## Rule by rule

| Rule (where in the guide) | Narrow | Where it is |
|---|---|---|
| Educational or social value (Overview) | Teaches beginners to find logical errors with a developer's method | README, landing page |
| Addresses a need from the yearly theme with a tool such as a GUI (Pre-conference C) | A full web app: two cases, six-step method, progress tracking | `app.html`, `js/app/` |
| Executable raw code, submitted online (Regulations A to C) | Plain HTML, CSS and JavaScript; opens in a browser with no build step | README "Run it" |
| Judges ask at least one question about the code (Preliminary D) | Every file has a header comment and its main functions are explained | See "Code the judges may ask about" |
| Laptop on battery, mouse if wanted, set-up within 2 ft by 2 ft by 2 ft (Preliminary C) | Runs on any laptop with a current browser | Team to bring |
| No Wi-Fi at nationals; have a backup plan (Preliminary D) | Both cases work with no internet once loaded (installable offline app). Only the optional Python practice screen needs internet | See "On the day" |
| Presentation covers design process, end-user applications, demonstration and information on the design (Evaluation G) | | See "Presentation plan" |
| GenAI allowed with a Resources and AI Reflection form (General Rules G) | AI use is recorded in `AI-USE.md` and summarised in the reflection PDF | `AI-USE.md`, `docs/` |
| Honor statement: own work, no plagiarism or copyright violation (General Rules D) | Copied designs, fonts and AI help are all credited; fonts and Pyodide are used under their licences | README "Design sources", reflection PDF |
| Copyright checklist (Forms Appendix) | No music or sound. Graphics are our own (logos, icons, line drawings) or AI-generated (the landing note), none copyrighted by others. Others' ideas (design references, accessibility rules) are cited | README "Design sources", `AI-USE.md` |
| Team of at most 3 (Eligibility) | | Team to confirm |
| TSA competition attire (Attire) | | Team |

## How the rubric is covered

**Project solution (100 points)**

| Criterion | What judges will see |
|---|---|
| Creativity (x2) | The predict, run, inspect, explain, fix, verify method; exact reproduction instead of an AI tutor; the evidence log. Be ready to say what is original, because the landing page closely follows BaseHub's design |
| Software coding practices (x2) | Requirements: `docs/handoff/PRODUCT-SPEC.md`. Design: the design brief and README. Implementation: one file per screen. Testing: 23 automated tests (`npm test`) plus browser checks |
| Complexity (x2) | Exact evaluation of each program including the crash, dates and streaks that survive daylight saving, saved progress with migration, an offline app, real Python in a background thread with a time limit, light and dark themes |
| Technical skill (x1) | Smooth flow from case to case, keyboard shortcuts, resume after reload |
| Code documentation (x2) | A header on every JavaScript file explaining its job, comments on the main functions, README and this file |
| Resources and AI Reflection (x1) | `docs/resources-and-ai-reflection.pdf` |

**Presentation and interview (60 points)**: Organisation and knowledge (x1), Articulation (x1), Team participation (x1) and **Coding explanation (x3)**. Coding explanation is worth the most, so every member must be able to explain any part of the code.

## Presentation plan (7 minutes)

| Time | Part the rubric asks for | What to show or say | Who |
|---|---|---|---|
| 0:00 to 1:00 | The problem and the theme | Beginners can write code but don't know how to find a logical error; they guess and change things at random. Narrow teaches the method developers use | |
| 1:00 to 2:00 | End-user applications | Who it is for (students who know variables, conditions and loops), where it is used (class, homework, self-study), why offline and private matters in a school | |
| 2:00 to 4:30 | Demonstration | Case 1 from start to finish: predict 70, run it, see the requirement and the program disagree, inspect line 2, explain, try a wrong fix, then `>=`, then the summary. Show the evidence log, keyboard shortcuts and light mode | |
| 4:30 to 6:00 | Design process | Specification first, then design references, build, review, fix. Show how a problem found in review changed the app (the invisible prediction box in case 2, the tour added after the workspace confused a first-time user) | |
| 6:00 to 7:00 | Information on the design | How it is built: data and evaluation in `cases.js`, saving in `progress.js`, one render function, one file per screen, tests. What we'd add next | |

Each member should speak in at least one part, and all three should be ready to answer code questions.

## Code the judges may ask about

Split these between the three of you, and be able to explain each in a minute: what it does, why it's built that way, and what would break without it.

| Topic | Where | The one-line answer |
|---|---|---|
| How a test result is worked out without running Python | `js/cases.js:78` and `:159` (`evaluate`) | Each case's function is rebuilt in JavaScript and run on the input; case 2 steps through the loop index by index and raises the same IndexError Python would |
| Why a prediction is required before a test runs | `js/cases.js:281` (`runTest`) and `js/app/views-tests.js:93` | `runTest` throws without a valid prediction, and the Run button shows an error instead of running |
| How a fix is verified | `js/cases.js:347` (`verifyFix`) | The chosen version of the line runs against every test; it only counts if all of them pass |
| How a typed number is checked | `js/cases.js:263` (`normalizePrediction`) | It accepts only whole numbers and writes them the same way the program's result is written |
| How the streak is counted | `js/progress.js:103` (`streak`) | Count back day by day from today (or yesterday) while each day has a completion; days are calendar keys, so daylight saving can't break it |
| What happens with an old or damaged save | `js/progress.js:60` (`migrate`) | It keeps whatever history is valid and starts the rest fresh |
| What happens if the browser blocks storage | `js/progress.js:132` (`createStore`) | Progress is kept in memory for the tab and a banner says so |
| How the screen is drawn | `js/app/core.js:140` (`render`) | The whole screen is rebuilt from the saved state after each action, then focus and scroll are put back |
| How every button works with one listener | `js/app/core.js:293` | Buttons name their action in `data-action`; one listener on `<main>` calls it |
| How code is coloured | `js/app/core.js:72` (`highlight`) | A regular expression splits the line into pieces and wraps each known kind in a coloured span |
| How the console prints a traceback | `js/app/views-panes.js:59` (`callLines`) | It prints Python's own layout from the error details `evaluate` returns |
| How the inspector avoids giving answers away | `js/app/views-workspace.js:67` (`inspectPanel`) | It only shows values for tests already run |
| How real Python runs safely | `js/app/views-python.js:53` and `js/py-worker.js:13` | In a background worker that is stopped after 3 seconds, so an endless loop can't freeze the page |
| How light and dark mode work | `js/theme.js:22` (`pickTheme`) and the top of `base.css` | A saved choice wins, otherwise the computer's setting; all colours are CSS variables swapped under `data-theme="light"` |

Line numbers are as of 30 November 2026 and move when the code changes.

## On the day

- **No Wi-Fi.** Before leaving, open the live site (https://narrow-app-two.vercel.app) once on the demo laptop while online. It installs itself for offline use, so both cases then work with no connection. As a second backup, keep the project folder on the laptop and open `index.html`.
- **Python practice needs internet** the first time on each laptop. Either skip it in the demo, use a phone hotspot, or ask us to bundle Python into the app (about 10 MB, needs approval to download).
- Laptop charged and running on battery, a mouse if you want one, everything within 2 ft by 2 ft by 2 ft.
- Clear progress before the demo (Cases screen, "Clear all progress") so case 1 starts fresh, and turn off notifications.
- Practise the demo to under 2 minutes 30 seconds.

## Before submitting

- [ ] Every member reads the code they'll explain, and the case wording.
- [ ] Read the reflection PDF, correct anything that isn't true, add the team ID, and print it again.
- [ ] Confirm who made the two logo images. The copyright checklist says the graphics are our own; if the logos came from somewhere else, that answer and the README need changing.
- [ ] Each student fills in their name on the copyright checklist, and the advisor signs it.
- [ ] Confirm the yearly theme wording and any Georgia-specific rules with the advisor.
- [ ] Commit and push the latest code, so the repository judges see matches the app.
- [ ] Make a fresh zip after the last change (see README "Submission").
