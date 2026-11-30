# Narrow

Narrow is an interactive debugging trainer for beginners who already know Python variables, conditions and loops. Each case is a small Python function with a logical error. The learner works through it like a developer: read the requirement, predict, choose tests, compare actual behaviour, inspect a line, explain the cause, fix the code and verify the fix against every test.

It is a static web app with no account and no AI features, live at https://narrow-app-two.vercel.app. It installs as an offline app (PWA), and the curated cases need no network. The optional **Python practice** screen (`#/python/<case>`, linked from each case intro and summary) runs real Python with Pyodide in a Web Worker. It loads Pyodide from jsDelivr the first time, stops any run that takes longer than 3 seconds, and never changes progress or streaks.

The source is at https://github.com/adityaygit/narrow, connected to the Vercel project `narrow-app`. A push to `main` deploys to production, and other branches and pull requests get preview URLs. Bump `VERSION` in `sw.js` whenever a cached file changes; `tests/sw.test.js` fails if a page loads a file that `sw.js` doesn't cache.

## TSA Software Development

Narrow is the team's entry for TSA High School Software Development, 2026 to 2027. Everything the event asks for, the rubric, the presentation plan and the code the judges may ask about are in [docs/TSA-SUBMISSION.md](docs/TSA-SUBMISSION.md). The Resources and AI Reflection is [docs/resources-and-ai-reflection.pdf](docs/resources-and-ai-reflection.pdf), printed from the `.html` file beside it.

## Run it

Open `index.html` first in a current browser such as Chrome, Edge, Firefox or Safari. This is the landing page, and its buttons open the app, which is `app.html`. You can also open `app.html` directly. There is no build step and nothing to install.

To run the logic tests, use Node 18 or newer:

```
npm test
```

## What's included

- **Light and dark mode**: a sun and moon button at the top of every page. The first visit follows the computer's own setting; after the button is pressed, the choice is remembered on this device. The theme is set before the page is drawn, so the wrong one never flashes.

- **Landing page** (`index.html`):
  - It explains what Narrow is, the six-step method, the two cases, accessibility and what Narrow does and doesn't do.
  - It includes a small comparison you can try on case 1. It keeps the requirement, your prediction and the program's result apart.
  - The comparison is a demo and saves nothing. The case cards read your saved progress to show each case's status, but never write to it.
  - It works without JavaScript. Scripts add:
    - the comparison and the case status
    - the case code tabs and the accessibility list tabs
    - the margin line and section reveals
    - a Copy button, shown only where the browser supports copying.
- **Cases (the app's home screen)**:
  - The landing's tabbed case browser: one tab per case, with its code, skill, tests and status.
  - It opens on the first case you haven't completed.
  - Every case shows its status: not started, in progress, or completed N times. Open case, resume, restart (with confirmation) and practice again.
- **Progress** (on the Cases screen, shown only after your first completed case):
  - Cases completed, active days and current streak. The streak is counted in consecutive local days and stays valid through today if yesterday was your last active day.
  - A 12-week activity grid built from real dates, with an accessible label on every day.
  - Clear all progress, with confirmation.
- **Case intro**: the requirement and the bug report, then Start case. Case 1's intro also shows "Where things are", a line drawing of the workspace with four numbered zones (the brief, the code, your work, the console).
- **Tour and tips** (case 1):
  - On the first visit, a four-stop tour uses the same numbers as the map. An orange ring marks each real region, the rest of the page dims, and a small card explains it. The last stop puts you on the first prediction.
  - Three one-time tips appear when Inspect, Explain and Fix first unlock. They don't block the page.
  - A Tour button in the workspace bar replays the tour in either case. Case 2 never starts it on its own.
  - What you've seen is remembered on this device. Keyboard: Tab moves between the card's buttons, Enter presses one, Escape skips.
- **Two complete cases**:
  1. *The missing passing score* (guided: a "Next step" line tells you what to do at each point): `score > 70` vs. the requirement "70 or higher passes". Tests 69, 70 and 71. Fix choices `>`, `>=`, `<` and `<=`, each evaluated exactly.
  2. *The skipped score* (independent: the same tools and feedback, but no "Next step" line): `range(len(scores) - 1)` skips the last item. Tests `[4, 7, 3]`, `[5]` and `[2, 8]`. Fix choices `- 1`, plain `len` and `+ 1`. The `+ 1` choice really produces `IndexError: list index out of range`.
- **Investigation workspace**:
  - A bar across the top shows the case title and the six steps: Read, Predict, Run, Inspect, Explain, Fix & verify.
  - Above 1024px wide it's a full-screen editor layout:
    - **Editor pane (left):** the requirement, the bug report, the code and the line inspector.
    - **Side pane (right):** three tabs: Tests (or Fix), Evidence and Hints.
    - **Console (under the editor):** prints each run like a Python session: the `>>>` call, the result, and a comment with the requirement and your prediction. Fix attempts run every test there, and the `+ 1` fix prints the `IndexError` traceback. The console header says that Narrow reproduces this program exactly and that you can't run your own code.
  - Each pane scrolls on its own. At 1024px and below, the panes stack.
- **Keyboard shortcuts** (inside a case, shown as keycaps, hidden on phones; a Shortcuts button turns the single-key ones off, and the setting is saved on this device):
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
  - The learner edits code only by choosing from a fixed set of options for the suspect line.
  - Every choice runs against every test, and the real result is shown, errors included.
  - After a wrong fix the learner can retry or go back to the evidence.
- **Summary**: the bug, the evidence, a before/after diff of the fix, and a transferable strategy. A case counts as completed only after full verification and reaching the summary.
- **Saving and resuming**:
  - The case in progress is saved after every action, including predictions, hints, evidence and fix attempts. Reloading the page resumes where you left off.
  - Progress is stored only in this browser on this device, and the UI says so.
  - If storage is blocked, a banner explains that progress lasts only for the current tab.

## Correctness notes

- **No real Python runs.** Narrow has two fixed programs and can't run your own code. `js/cases.js` reproduces each function's exact behaviour in JavaScript, and `tests/logic.test.js` checks every expected and actual output, every fix choice and the `IndexError` case.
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
base.css            Shared design system: tokens, Geist fonts, type, pill buttons, section tags, cards, keycaps, nav
components.css      Landing components the app reuses (compare card, step cards, case browser, pricing card)
landing.css         Landing-only styling
app.html            App shell (top bar, main region, confirm dialog)
css/app-shell.css   App shell and shared app components, built on base.css tokens
css/*.css           One stylesheet per app screen (library, progress, intro, workspace, tests, fix, panes, summary, tour)
js/theme.js         Light and dark mode: picks the theme before the page is drawn and runs the theme button
js/landing.js       Landing page behaviour (comparison demo, case status, scroll effects)
js/cases.js         Case content, exact evaluation of each program and per-attempt state logic
js/progress.js      Dates, streaks, activity grid, storage and migration
js/app/core.js      State, helpers, routing, render and shared actions (window.NarrowApp)
js/app/views-*.js   One file per screen: its view functions and click actions
js/app/keyboard.js  Enter-to-run, single-key shortcuts and the shortcut bar
js/app/tour.js      First-visit tour, one-time tips and the Tour button (css/tour.css)
js/app/views-python.js  Python practice screen (css/python.css); runs code in js/py-worker.js
js/app/boot.js      Starts the app once every file has loaded
sw.js               Service worker: caches every app file for offline use (manifest.webmanifest)
js/sync.js          Account sync (Supabase), not wired in; see supabase/migrations and commit 42e0932
tests/*.test.js     Node tests for cases, dates, streaks, storage, the offline file list, the theme and the landing page logic
assets/             Supplied Narrow icon and wordmark (unchanged)
assets/fonts/       Geist and Geist Mono variable fonts, with their licence
assets/landing/     Landing page artwork (the hero annotation)
docs/handoff/       The original product spec, design references and build prompt
docs/TSA-SUBMISSION.md  The event's rules checked one by one, the presentation plan and the code to study
docs/resources-and-ai-reflection.*  The Resources and AI Reflection form (HTML source and the printed PDF)
```

## Design sources


The visual direction follows the handoff brief: a dark developer workspace with Narrow's own red-orange accent. It was then refined in a pass with the unslop design skill:

- **Surfaces**: true black, matching the black-backed logos.
- **Chrome**: quiet, with the glows and gradients removed.
- **Accent**: red-orange marks the primary button, the current step, the gutter mark beside the line under suspicion and the activity grid. Pass and fail use a thin green or red bar at the left edge, not tinted backgrounds.
- **Code**: font ligatures are turned off, so `>=` and `<=` appear exactly as Python spells them.

- **Refero style pages read during the build** (each brand confirmed on its page):
  - Replit: warm canvas, orange energy
  - Linear: surfaces, borders, density
  - Raycast: tactile controls, inset "key" shadows
  - Duolingo: clear progress and feedback
- **Not reviewed during this build**: the Mobbin screens listed in `docs/handoff/DESIGN-REFERENCES.md` (they need a signed-in Mobbin account), and the Brilliant, Cloudflare and Codecademy Refero entries.
- **Landing page**:
  - At the user's request, the landing page closely copies the design of basehub.com, with two sections in the style of linear.app. The sizes come from measuring both live sites at 1440px.
  - **From BaseHub**:
    - **Header and hero**: the 48px nav with pill buttons; the stacked hero with an orange-bordered tag, a 60px headline, an 18px subhead and a pill call to action.
    - **The product view**: a 1300px orange-framed view that runs past the right edge, with one hand-drawn annotation above it.
    - **Margin line**: the orange line in the left margin, which draws in as you scroll and curves into a section tag.
    - **Content blocks**: the "trusted by" row style, grey pill section tags with 48px titles, the step cards, the tabbed code block, the list with a preview panel and the pricing-card layout.
    - **Closing**: the orange band and the footer.
    - **Hero background**:
      - a 1000px band in BaseHub's near-black (`rgb(1,1,1)`, measured from its rendered canvas) that fades into the page over its last 240px
      - BaseHub's pointer-trail dot grid: 6px dots on a 12px grid light up around the pointer and fade out over 400ms
      - The dot grid is our own small 2D-canvas version, not BaseHub's code.
      - It runs only on desktop with a mouse or trackpad, never with reduced motion, and draws nothing while idle.
  - **From Linear**: the large two-tone statement and the three-column "FIG" layout with line illustrations.
  - **What was copied**: layout, type, sizes, components and motion. Their logos, words, illustrations and screenshots were not used:
    - every word is Narrow's
    - the product views are HTML drawn from Narrow's real case
    - the FIG line drawings were drawn for this page.
  - **Accessibility changes from the references**:
    - Orange buttons use dark text instead of white, because white on orange fails contrast.
    - Muted text is lifted from #646464 to #7a7a7a so that it reaches 4.5:1.
    - Narrow's own orange, `#ff5a1f`, replaces BaseHub's.
  - **Annotation art**: generated with Google Gemini through the nanobanana tool. The model, prompt and cleanup are recorded in [AI-USE.md](AI-USE.md).
- **App screens**: rebuilt on the landing page's design system (`base.css` tokens and `components.css` components), so the case browser, step cards, comparison rows, option lists and pricing-style card in the app are the same components the landing uses.
- **Light mode**: the same tokens with light values in `base.css` and `landing.css`. Text colours were checked to reach 4.5:1 on every surface. The brand orange stays for fills, and a darker orange is used wherever orange is text or a focus ring, because the brand orange is only 3.1:1 on white. The logos are shown unchanged as small black tiles in light mode, since they have black backgrounds.
- **Fonts**: Geist and Geist Mono variable fonts (`.woff2`) are bundled in `assets/fonts/`, so the app needs no network. They come from Vercel's official `geist` npm package (v1.9.2) under the SIL Open Font License 1.1, and the licence is included as `assets/fonts/OFL-Geist.txt`.
- **Logos**: `assets/narrow-icon.png` and `assets/narrow-wordmark.png` are the approved marks, used unmodified. They have black backgrounds, so they're placed on pure-black surfaces (the top bar and the icon tile).
- **Other assets**:
  - The fonts.
  - The landing page annotation in `assets/landing/`.
  - Icons, which are simple inline SVG drawn for this app.

## Limitations

- There are only two cases. No new content is added over time.
- Progress is device-only, with no sync.
- Python practice needs an internet connection the first time (about 10 MB) and isn't available when the app is opened from a file on disk.
- Some browsers (for example Safari) may block storage for pages opened from `file://`. If so, the app shows a banner and keeps progress only for the open tab. Serving the folder from any static web server avoids this.
- No user study or learner testing has been done. Narrow makes no claims about learning outcomes.

## Submission

The school round asks for a zip file or access to this repository. To make a zip of exactly what is committed:

```
git archive --format=zip -o ../narrow-source.zip HEAD
```

## AI use

See [AI-USE.md](AI-USE.md).
