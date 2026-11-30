# AI use record

This record is for the Resources and AI Reflection form.

**Tool**: Claude Code (Anthropic) in the Claude desktop app. The model was Claude Opus 5.5. Claude did not change the session's effort setting.

**Dates**: 29–30 November 2026.

## What the team provided

- The product idea, the product spec, the design-reference brief and the build prompt. These are in `docs/handoff/`.
- The two approved logo images in `assets/`.

## What the AI did

- **Read the brief.** It read the spec, the references and the logo images.
- **Gathered design references.** A web-fetch subagent read four Refero style pages (Replit, Linear, Raycast, Duolingo) and summarised their design tokens. The Mobbin screens were not opened.
- **Wrote all the code.** This covers every HTML, CSS and JavaScript file and the Node tests. The case wording (feedback, hints, explanations, summaries) was written from the spec. The first version used `styles.css`, `styles-ide.css` and one `js/app.js`; these were later replaced (see "Rebuilt the app to match the landing page").
- **Ran a design pass.** At the user's request, it reviewed and restyled the app with the "unslop" design skill. This gave it true-black surfaces, quieter chrome and a sparing accent, and turned off code-font ligatures so `>=` shows as Python spells it.
- **Bundled fonts.** It added Geist and Geist Mono (SIL Open Font License 1.1) from Vercel's official `geist` npm package. It downloaded them only after the user approved it.
- **Rebuilt the workspace.** It turned the case screen into a full-screen editor layout with a console, keyboard shortcuts and motion.
- **Split the work across agents.** The user asked for parallel subagents to save time, so Claude forked subagents to write the editor-shell CSS (then `styles-ide.css`, since replaced) and to update this record and the README. The lead agent wrote the JavaScript and fitted the pieces together.
- **Read two more design references.**
  - For the landing page, it read the BaseHub and Linear DESIGN.md style references on Refero in the desktop app's built-in browser.
  - The page copies their layout, type, spacing and components closely, but not their logos, copy or imagery.
- **Built the landing page.**
  - It moved the app to `app.html` and made `index.html` a landing page.
  - At the user's request, parallel subagents did the work: one wrote the page HTML and CSS, one the behaviour script, one the visuals, and one this record and the README.
  - The lead agent wrote the shared spec they built to and fitted the pieces together.
  - The user said the page felt flat, so two more subagents added light, depth, texture and motion.
  - **Hero dither.** At the user's suggestion, the lead agent added a dithered light effect to the hero. The user then asked for it to be removed.
  - **Unslop pass.** The user then ran the unslop design skill with all nine passes, and the lead agent applied it to `index.html`, `landing.css` and `js/landing.js`.
    - It removed most of the added atmosphere (grain, glows, gradient headings, grids, washes, scroll effects) and deleted `landing-fx.css`.
    - It kept one orange light behind the product view and fixed spacing, type, copy and alignment.
  - **Rebuild to match BaseHub and Linear.** The user then asked for basehub.com and linear.app to be copied closely.
    - The lead agent measured both live sites in the built-in browser and wrote shared base styles.
    - Three parallel subagents each built a group of sections against the live sites: the hero, nav and footer; the statement, comparison and steps; and the triptych, cases, accessibility and final card.
    - The lead agent assembled the parts and checked the page at 1440 and 375.
    - All words, product views and line drawings are Narrow's own; no logos, text or images from either site were used.
  - **Hero dither and colour.** The user asked for BaseHub's hero dither and colour, so the lead agent studied BaseHub's hero in the browser:
    - It read the shader's settings from the page and measured the rendered colours by reading the canvas pixels.
    - It then wrote its own 2D-canvas version of the pointer-trail dot grid and matched the hero background.
    - It also enlarged the nav wordmark. The logo file itself was not changed.
- **Generated the hero annotation.** The hand-drawn orange note on the landing page was made with Google Gemini (an image model reached through the nanobanana MCP tool).
  - **Model:** `gemini-3-pro-image-preview`, at a 16:9 aspect ratio.
  - **Generation prompt:** a single hand-drawn marker note on pure black. It asked for a thin, casual felt-tip stroke in flat orange (#ff5a1f), the handwritten lowercase words "the line that decides", and one loose curved arrow sweeping down to the bottom-left corner. It asked for nothing else: no glow, no texture, no shadow.
  - **Attempts:**
    1. The first result had a white background.
    2. One edit ("change only the background to completely flat pure black") fixed that.
  - **Cleanup:** a PowerShell/System.Drawing script cropped the image to the drawing (982×616) and redrew the ink as flat #ff5a1f on true #000. This removed the near-black JPEG noise in the background.
  - **Fallback:** `assets/landing/annot-hero.svg` is a hand-written SVG version, kept in case the image is not wanted.
- **Rebuilt the app to match the landing page.** The user asked for a harsh audit of every screen beyond the landing page, then a plan built on many subagents.
  - **Audit.** The lead agent screenshotted every app state at 1440, 1024 and 375 and wrote `app-audit.md` (kept outside the project folder): the problems per screen, 16 bugs, the visual and copy rules, and a plan in waves. The user accepted six default decisions from it, including removing the welcome screen and keeping single-key shortcuts with an on/off switch.
  - **Wave 0 (lead).** It split the landing styles into `base.css` and `components.css`, split `js/app.js` into one file per screen under `js/app/` and the old stylesheets into `css/`, and moved the app onto the landing's tokens. Screenshots confirmed the landing stayed pixel-identical.
  - **Wave 1 (12 parallel builder subagents).** Each rebuilt one screen or concern against a shared contract: the shell and nav, the Cases screen, progress, the case intro, the workspace, tests, explain and fix, panes and console, the summary, case wording, keyboard, and landing wording. The lead agent fitted the pieces together.
  - **Wave 2 (5 parallel subagents).** One rebuilt the landing's hero product view to match the new workspace. Four read-only reviewers checked visuals, accessibility (keyboard walk, contrast ratios), correctness (both cases end to end, corrupt saves, blocked storage) and copy. They found two blockers, including case 2's prediction field being invisible.
  - **Wave 3 (4 parallel subagents plus the lead).** They fixed every reviewer finding. At the user's choice, case 2 now really is independent: it shows no step-by-step prompt. The lead agent then re-ran the tests and the full screenshot pass, and updated the README and this record.
- **Added a tour.** The user found the workspace confusing on first use and asked for a tutorial. The lead agent proposed a workspace map on case 1's intro, a four-stop first-visit tour and three one-time tips; the user approved it.
  - Three parallel subagents built it against a shared contract: the tour and tip engine (`js/app/tour.js`, `css/tour.css`), the line-drawing map (`views-intro.js`, `intro.css`), and the region hooks and Tour button.
  - A read-only reviewer then checked accessibility and visuals and found three blockers (an empty card left on screen after closing, and the phone sheet covering the console stop and the explain controls). The lead agent fixed every finding and re-ran the checks.
- **Ran the checks.** It ran the Node logic tests and drove the running app in a browser at laptop and phone widths. It checked both cases end to end, every fix choice, the error output, resume after reload, restart, replay counting and the progress panel. It then fixed the problems it found.
- **Wrote the documentation.** That means the README and this record.

## 30 November 2026: light mode, code comments and submission documents

**Tool**: Claude Code (Anthropic), model Claude Opus 5.5, in a second team member's session, after they cloned the repository.

- **Checked the entry against the rules.** It read the official event guide (*HS - Software Development*), the TSA General Rules on GenAI use and the honor statement, and the school's intraschool requirements sheet, and listed each rule with how Narrow meets it.
- **Added a light mode.** At the team member's request: `js/theme.js`, light values for every colour token in `base.css` and `landing.css`, a theme button on both pages, and `tests/theme.test.js`. Colours that had been written straight into rules were moved into tokens first. It checked contrast numerically and looked at both themes at laptop and phone widths.
- **Commented the code.** The rubric scores code documentation twice, and comments were about 5% of the JavaScript. It added a header to every file explaining its job and comments on the main functions, without changing what the code does. The 23 tests pass before and after.
- **Wrote the submission documents.** `docs/TSA-SUBMISSION.md` (rule checklist, rubric, presentation plan, code to study) and a draft of the Resources and AI Reflection (`docs/resources-and-ai-reflection.html` and `.pdf`), built from this record. The team still has to review the draft and make it their own.
- **Made the source zip** for the school round.

## Not done by AI, and not claimed

- No learner testing or user study took place.
- AI did not submit anything. The team controls the final submission.

## Still to do

- The team should review the code and the case wording before submitting.
- The competition's AI rules and Georgia-specific modifications still need to be confirmed with the advisor.
