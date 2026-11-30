# Narrow

Narrow is an interactive debugging trainer for beginners who already know Python variables, conditions and loops. Each case is a small Python function with a logical error. The learner works through it like a developer: read the requirement, predict, choose tests, compare actual behaviour, inspect a line, explain the cause, fix the code and verify the fix against every test.

It is a static web app with no AI features, live at https://narrow-app-two.vercel.app. It installs as an offline app (PWA). The curated cases need no network. The optional **Python practice** screen (`#/python/<case>`, linked from each case intro and summary) runs real Python with Pyodide in a Web Worker. It loads Pyodide from jsDelivr the first time, stops any run that takes longer than 3 seconds, and never changes progress or streaks.

Account sync (`js/sync.js`, Supabase magic-link sign-in) is built but switched off until `js/config.js` has a Supabase URL and anon key. The table and row-level security are in `supabase/migrations/`. The source lives at https://github.com/adityaygit/narrow, connected to the Vercel project `narrow-app`. A push to `main` deploys to production, and other branches and pull requests get preview URLs. Bump `VERSION` in `sw.js` whenever a cached file changes, or installed copies keep the old files.

## Run it

Open `index.html` first in a current browser such as Chrome, Edge, Firefox or Safari. This is the landing page, and its buttons open the app, which is `app.html`. You can also open `app.html` directly. There is no build step and nothing to install.

To run the logic tests, use Node 18 or newer:

```
npm test
```

## What's included

- **Landing page** (`index.html`):
  - It explains what Narrow is, the six-step method, the two cases, accessibility and what Narrow does and doesn't do.
  - It includes a small comparison you can try on case 1. It keeps the requirement, your prediction and the program's result apart.
  - The comparison is a demo and saves nothing. The case cards read your saved progress to show each case's status, but never write to it.
  - It works without JavaScript; scripts only add the comparison, the case status and small scroll effects.
- **Welcome**: what Narrow is, the six-step method, and what the app does and doesn't do.
- **Case library (home)**:
  - Today's pick rotates deterministically by local calendar date. A case you already completed is labelled "Practice again".
  - Every case shows its status: not started, in progress, or completed N times.
  - Resume, restart (with confirmation) and practice again.
- **Progress**:
  - Current streak, counted in consecutive local days. It stays valid through today if yesterday was your last active day.
  - Unique cases completed, active days and replays, each counted separately.
  - A 12-week activity grid built from real dates, with an accessible label on every day.
  - Clear all progress, with confirmation.
- **Two complete cases**:
  1. *The missing passing score* (guided): `score > 70` vs. the requirement "70 or higher passes". Tests 69, 70 and 71. Fix choices `>`, `>=`, `<` and `<=`, each evaluated exactly.
  2. *The skipped score* (independent): `range(len(scores) - 1)` skips the last item. Tests `[4, 7, 3]`, `[5]` and `[2, 8]`. Fix choices `- 1`, plain `len` and `+ 1`. The `+ 1` choice really produces `IndexError: list index out of range`.
- **Investigation workspace**:
  - On laptop widths it's a full-screen editor layout:
    - **Editor pane (left):** the brief, the code and the line inspector.
    - **Side pane (right):** three tabs: Tests (or Fix), Evidence and Hints.
    - **Console (under the editor):** prints each run like a Python session: the `>>>` call, the result, and a comment with the requirement and your prediction. Fix attempts run every test there, and the curated `IndexError` case prints a realistic traceback.
  - Each pane scrolls on its own. Below about 1080px wide, the panes stack.
- **Keyboard shortcuts** (inside a case, shown as keycaps, hidden on phones):
  - `1`–`3` pick a test. In the Fix step, `1`–`4` choose a fix option.
  - `T` / `F` set a True/False prediction (case 1).
  - `Enter` runs the active test. In the Fix step, it runs all tests.
  - `I` inspects the line, `H` shows a hint, `E` opens the evidence.
- **Predictions**:
  - The learner always predicts before seeing the program's result.
  - Narrow keeps three things apart: the requirement, the prediction and the actual output.
  - An accurate prediction of buggy behaviour is never marked as a mistake.
  - A test can be run again. Every run goes into the evidence log, and repeats never add extra completions.
- **Inspection**: a line inspector shows the comparison value (case 1) or the indices visited (case 2), but only for tests already run, so it never gives away a result before the prediction.
- **Hints**: progressive and optional, with three per case.
- **Explain step**: wrong answers get feedback grounded in the evidence, and the learner can retry.
- **Fixes**:
  - The learner edits code only by choosing from curated options.
  - Every choice runs against every test, and the real result is shown, errors included.
  - After a wrong fix the learner can retry or go back to the evidence.
- **Summary**: the bug, the evidence, a before/after diff of the fix, and a transferable strategy. A case counts as completed only after full verification and reaching the summary.
- **Saving and resuming**:
  - The case in progress is saved after every action, including predictions, hints, evidence and fix attempts. Reloading the page resumes where you left off.
  - Progress is stored only in this browser on this device, and the UI says so.
  - If storage is blocked, a banner explains that progress lasts only for the current tab.

## Correctness notes

- **No real Python runs.** The programs are curated. `js/cases.js` reproduces each function's exact behaviour in JavaScript, and `tests/logic.test.js` checks every expected and actual output, every fix choice and the `IndexError` case.
- **Dates are local calendar keys** (`YYYY-MM-DD`). Day arithmetic uses `new Date(y, m, d ± n)`, never "+24 hours", so daylight saving and month and year boundaries are handled by the calendar. The tests cover US DST dates, leap years and year-end.
- **Saved progress survives schema changes.** It has a version number, and on load `migrate()` keeps any valid completion history it can recover rather than wiping it.

## Accessibility

- All controls are native buttons, links, radios and inputs that work with the keyboard, with visible focus rings.
- Focus moves to the new screen's heading on navigation. After an action, it returns to the control you used or to the new result.
- An `aria-live` region announces test results, hints and fix verification.
- Pass and fail are never shown by colour alone: icons and text ("Meets requirement", "Breaks requirement", "Pass", "Fail") are always present.
- Motion shows what happened:
  - A sweep runs across the code lines on each run.
  - Console lines appear in sequence.
  - Fix results reveal test by test.
  - The step tracker animates.
- `prefers-reduced-motion` turns off all animation and transitions.

## Project structure

```
index.html          Landing page
landing.css         Landing page styling
app.html            App shell (top bar, main region, confirm dialog)
styles.css          Base styling (tokens, screens, components)
styles-ide.css      Editor-shell workspace layout and the Geist font faces
js/landing.js       Landing page behaviour (comparison demo, case status, scroll effects)
js/cases.js         Case content, curated evaluation and per-attempt state logic
js/progress.js      Dates, streaks, daily rotation, activity grid, storage and migration
js/app.js           Routing, screens and interactions
tests/logic.test.js Node tests for cases, dates, streaks and storage
assets/             Supplied Narrow icon and wordmark (unchanged)
assets/fonts/       Geist and Geist Mono variable fonts, with their licence
assets/landing/     Landing page artwork (the hero annotation)
docs/handoff/       The original product spec, design references and build prompt
```

## Design sources


The visual direction follows the handoff brief: a dark developer workspace with Narrow's own red-orange accent. It was then refined in a pass with the unslop design skill:

- **Surfaces**: true black, matching the black-backed logos.
- **Chrome**: quiet, with the glows and gradients removed.
- **Accent**: red-orange appears only on the gutter mark beside the line under suspicion, the current step, the streak and the activity grid.
- **Code**: font ligatures are turned off, so `>=` and `<=` appear exactly as Python spells them.

- **Refero style pages read during the build** (each brand confirmed on its page):
  - Replit: warm canvas, orange energy
  - Linear: surfaces, borders, density
  - Raycast: tactile controls, inset "key" shadows
  - Duolingo: clear progress and feedback
- **Not reviewed during this build**: the Mobbin screens listed in `docs/handoff/DESIGN-REFERENCES.md` (they need a signed-in Mobbin account), and the Brilliant, Cloudflare and Codecademy Refero entries.
- **Landing page**:
  - It started from two Refero style references, BaseHub and Linear, and was then refined with the unslop design skill.
  - **From BaseHub**:
    - the near-black canvas
    - Geist with tight tracking on large headings
    - a single orange accent
    - the orange-framed product view
    - one hand-drawn annotation
  - **From Linear**: section rhythm, type scale and surface steps.
  - **The unslop pass**:
    - **Removed**: gradient headings, glows, grain, dot grids and colour washes; the orange section pills and the margin rule; looping and scroll-driven motion.
    - **Kept**: one soft orange light behind the product view.
    - **The signature**: the orange gutter bar on the line under suspicion, the same mark the app uses, which appears nowhere else.
    - **The six steps**: shown as one numbered sequence instead of six equal cards.
    - **Motion**: the only motion left is one entrance per section and the hero console lines appearing. Reduced motion turns both off.
  - **What was copied**: layout, type, spacing and components only. Their logos, copy and imagery were not used. The product view in the hero is HTML drawn from Narrow's real case, not a screenshot.
  - **Accessibility changes from the references**:
    - Orange buttons use dark text instead of white, because white on orange fails contrast.
    - Muted text is lifted from #646464 to #7a7a7a so that it reaches 4.5:1.
    - Narrow's own orange, `#ff5a1f`, replaces BaseHub's.
  - **Annotation art**: generated with Google Gemini through the nanobanana tool. The model, prompt and cleanup are recorded in [AI-USE.md](AI-USE.md).
- **Fonts**: Geist and Geist Mono variable fonts (`.woff2`) are bundled in `assets/fonts/`, so the app needs no network. They come from Vercel's official `geist` npm package (v1.9.2) under the SIL Open Font License 1.1, and the licence is included as `assets/fonts/OFL-Geist.txt`.
- **Logos**: `assets/narrow-icon.png` and `assets/narrow-wordmark.png` are the approved marks, used unmodified. They have black backgrounds, so they're placed on pure-black surfaces (the top bar and the icon tile).
- **Other assets**:
  - The fonts.
  - The landing page annotation in `assets/landing/`.
  - Icons, which are simple inline SVG drawn for this app.

## Limitations

- There are only two cases, and the daily pick rotates between them. No new content is added daily.
- Progress is device-only until account sync is switched on.
- Python practice needs an internet connection the first time (about 10 MB) and isn't available when the app is opened from a file on disk.
- Some browsers (for example Safari) may block storage for pages opened from `file://`. If so, the app shows a banner and keeps progress only for the open tab. Serving the folder from any static web server avoids this.
- No user study or learner testing has been done. Narrow makes no claims about learning outcomes.

## AI use

See [AI-USE.md](AI-USE.md).
