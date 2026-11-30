# AI use record

This record is for the Resources and AI Reflection form.

**Tool**: Claude Code (Anthropic) in the Claude desktop app. The model was Claude Opus 5.5. Claude did not change the session's effort setting.

**Date**: 29 November 2026.

## What the team provided

- The product idea, the product spec, the design-reference brief and the build prompt. These are in `docs/handoff/`.
- The two approved logo images in `assets/`.

## What the AI did

- **Read the brief.** It read the spec, the references and the logo images.
- **Gathered design references.** A web-fetch subagent read four Refero style pages (Replit, Linear, Raycast, Duolingo) and summarised their design tokens. The Mobbin screens were not opened.
- **Wrote all the code.** This covers `index.html`, `styles.css`, `styles-ide.css`, `js/cases.js`, `js/progress.js`, `js/app.js` and `tests/logic.test.js`. The case wording (feedback, hints, explanations, summaries) was written from the spec.
- **Ran a design pass.** At the user's request, it reviewed and restyled the app with the "unslop" design skill. This gave it true-black surfaces, quieter chrome and a sparing accent, and turned off code-font ligatures so `>=` shows as Python spells it.
- **Bundled fonts.** It added Geist and Geist Mono (SIL Open Font License 1.1) from Vercel's official `geist` npm package. It downloaded them only after the user approved it.
- **Rebuilt the workspace.** It turned the case screen into a full-screen editor layout with a console, keyboard shortcuts and motion.
- **Split the work across agents.** The user asked for parallel subagents to save time, so Claude forked subagents to write the editor-shell CSS (`styles-ide.css`) and to update this record and the README. The lead agent wrote the JavaScript and fitted the pieces together.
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
- **Generated the hero annotation.** The hand-drawn orange note on the landing page was made with Google Gemini (an image model reached through the nanobanana MCP tool).
  - **Model:** `gemini-3-pro-image-preview`, at a 16:9 aspect ratio.
  - **Generation prompt:** a single hand-drawn marker note on pure black. It asked for a thin, casual felt-tip stroke in flat orange (#ff5a1f), the handwritten lowercase words "the line that decides", and one loose curved arrow sweeping down to the bottom-left corner. It asked for nothing else: no glow, no texture, no shadow.
  - **Attempts:**
    1. The first result had a white background.
    2. One edit ("change only the background to completely flat pure black") fixed that.
  - **Cleanup:** a PowerShell/System.Drawing script cropped the image to the drawing (982×616) and redrew the ink as flat #ff5a1f on true #000. This removed the near-black JPEG noise in the background.
  - **Fallback:** `assets/landing/annot-hero.svg` is a hand-written SVG version, kept in case the image is not wanted.
- **Ran the checks.** It ran the Node logic tests and drove the running app in a browser at laptop and phone widths. It checked both cases end to end, every fix choice, the error output, resume after reload, restart, replay counting and the progress panel. It then fixed the problems it found.
- **Wrote the documentation.** That means the README and this record.

## Not done by AI, and not claimed

- No learner testing or user study took place.
- Nothing was published, deployed or submitted. The team controls the final submission.

## Still to do

- The team should review the code and the case wording before submitting.
- The competition's AI rules and Georgia-specific modifications still need to be confirmed with the advisor.
