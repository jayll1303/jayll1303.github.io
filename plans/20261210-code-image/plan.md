---
title: Code to Image
status: in-progress
---

# Current status

The background hover obstruction is fixed: canvas hit targets stay transparent under the shared Tools button hover rule. Verified actual hover and contextual clicks in dark/light production previews; 57/57 unit tests and the production build pass. Mobile title editing still has a reported visual obstruction and remains unfinished. Earlier browser checks verified title focus and value updates, but do not establish that this visual issue is resolved.

# Outcome

Add a browser-local code screenshot tool inspired by Ray.so and Carbon to the existing Tools sidebar, global search and hash navigation. Paste/edit code, select syntax language and theme, customize the background, width, font size, padding, window title, line numbers and shadow, then download or copy a PNG at 1×–3× resolution. Keep existing tools working and rebuild the checked-in static site.

# Design brief

Register: Product
Scene: Developers preparing a readable code snippet to share from a desktop or phone.
Direction: Preserve the portfolio's quiet monochrome controls; make the actual code image the visual focus.
Color: Restrained; existing appearance tokens (dark bg oklch(0 0 0), text approximately oklch(.96 0 0), accent approximately oklch(.87 .06 255)); gradients belong inside the image preview.
Type: Existing system sans for controls, native monospace for code; hierarchy through size and weight.
Signature: A live code window on a selectable background, rendered by the same canvas used for export.
Dials: variance 3, motion 1, density 6.

# Acceptance

- [x] Discoverable through Tools, search and `#tools/code-image` at both entry pages.
- [x] Highlighted preview updates for code/settings; supports literal markup, Unicode, multiline code and long lines without clipping.
- [x] Download and clipboard produce valid PNGs at the displayed dimensions; clipboard failures give actionable feedback.
- [x] Empty/oversized inputs have useful feedback and bounded image allocation.
- [x] Responsive layouts and keyboard controls work in both appearance modes.
- [x] Existing unit tests, focused renderer checks and production build pass; inspect the production UI and exported image.
- [x] Update owning docs and journal with evidence.

# Verification

- `npm test`: 52/52 pass, including seven code-image tests for literal text and all languages, Unicode wrapping/truncation, limits, filenames and proportional export shadows.
- `npm run build`: passes; checked-in static output refreshed. Fixed the previously missing favicon by bundling a small local J mark through Vite.
- `node plans/20261210-code-image/browser-check.mjs <artifact-directory>`: passes against the actual root static server. Checks 320/375/768/1024/1440 widths in both palettes, 44px controls, keyboard focus, a real PNG download, image clipboard at 1×/2×/3×, denied clipboard, stale encoding cancellation on editing/unmount, alpha, literal markup, Unicode and wrapping, settings/reset, draft retention/history, error limits/recovery, global search and both entry pages.
- Render checker: zero errors at 375/768/1440. Eight existing shell warnings remain: the CSS-drawn menu spans appear empty to the checker, the intentionally clipped unfocused skip link, and 4.22:1 contrast on the existing empty Recents label. No Code to Image warnings remain. Existing shell styling is outside this feature's scope.
- Inspected screenshots in both palettes and the downloaded 1440×964 PNG. No uncaught errors in the in-app production browser.
- Independent scoped review fixed grapheme-safe title/filename truncation and scale-proportional shadows. Scoped simplifier found no useful structural changes.
- Final evidence: temporary `code-image-qa-final/` screenshots and PNG, plus `code-image-render-verified/render-report.json` under the session's approved temporary directory. No commit, push or deployment.

# Design review

The three weakest initial details were the cramped two-column controls at 768px, small checkbox hit areas, and status feedback below the long settings column. The final UI stacks those tablet controls, gives checkbox inputs 44px targets, and puts export/error feedback next to the export actions. Preview rendering also accounts for display pixel density.

| Item | Score | Rendered evidence |
| --- | --- | --- |
| Brief fidelity | 2 | Quiet monochrome shell, code image as the main colored element. |
| Hierarchy | 2 | Clear title, preview and single filled Download PNG action. |
| Spacing rhythm | 2 | Shared 8/12/16/24px gaps with generous preview space. |
| Alignment | 2 | Editor/settings share an edge; preview headings and footer align. |
| Typography | 2 | Existing sans controls and monospace code, clear heading scale. |
| Color discipline | 2 | Gradients confined to the output image and background choices. |
| Depth and shape | 2 | Hairline control panels; the configurable shadow belongs to the image. |
| States and feedback | 2 | Visible focus, disabled empty state, export progress/success and clipboard error. |
| Responsiveness | 2 | Reflows from side-by-side to stacked at tablet/mobile; 10 layout cases pass. |
| Slop tells | 2 | Direct controls and real rendered output; no decorative feature cards or claims. |
| Content and copy | 2 | Concrete tool labels and source/pixel limits. |
| Craft details | 1 | Native selectors preserve the surrounding Tools conventions; short labels can truncate at intermediate widths. |

Final score: 23/24. Chromium/Edge verified; Safari and Firefox clipboard behavior remains unverified.

# Follow-up: edit inside Preview and resize the background

The user requested direct editing in Preview and dragging the background border. Replace the separate source panel with a native textarea over the highlighted canvas. Add eight pointer and keyboard handles plus numeric padding inputs; change the image background while retaining the code window's width, wrapping and centered placement. Preserve source, sibling drafts, export limits and the shared preview/export renderer.

- [x] Type/paste in Preview with native selection and undo; empty code remains editable.
- [x] Keep native caret rows aligned with canvas text for long lines, whitespace, tabs and Unicode; provide visible native text on rendering errors and forced colors.
- [x] Resize all eight directions with mouse/touch capture, stable drag scale, 0–240 px axis limits, arrow/Shift increments and Escape rollback.
- [x] Export PNG at the resized dimensions; keep the overlay and handles outside the export.
- [x] Retain existing clipboard, limits, navigation, themes and draft behavior; rebuild static assets.
- [x] Update owning rules, user documentation and local journal.

Verification: 55/55 unit tests pass and production build passes. The extended production browser check verifies direct typing and undo, native/canvas text height parity, all eight mouse handles, mobile touch drag, Escape cancellation, keyboard increments, PNG clipboard dimensions after resizing, ten viewport/theme combinations and the earlier export/navigation/limits checks. Screenshots and PNG artifacts are in the approved temporary `code-image-qa-inline-final/` directory. Review performed inline. No commit, push or deployment.

# Follow-up: all editing inside Preview

The user requested title editing on the image, left-click color editing, all controls within Preview, a separate compact group for language/line numbers/shadow/header, and removal of the resize-help paragraph. Used the explicitly requested `ak-find-skills` routing to select the installed `ak-ui-ux-pro-max` skill; retained the existing design system and used contextual controls with progressive disclosure. No external skill installation was needed.

- [x] Replace the persistent settings column with a single Preview workspace; keep export scale/actions in its header.
- [x] Edit the title over the image with Enter commit, Escape rollback, native composition and a 44px hit area.
- [x] Left-click/tap background or empty window chrome to open Background or Code style; provide keyboard-accessible toolbar alternatives.
- [x] Add preset colors, validated custom gradient stops, theme cards, font size and exact canvas controls in contextual inspectors.
- [x] Group language, line numbers, shadow, header and Reset style under Options; remove the requested resize-help paragraph.
- [x] Use native popovers with viewport bounds, scrolling, light dismissal, keyboard focus restoration and reliable same-trigger toggling/switching.
- [x] Preserve direct code editing, resize controls, export fidelity, source limits, sibling drafts and both appearance modes.
- [x] Refresh maintenance rules, README and production output.
- [x] Finish the extended production integration check and record final evidence.

Final evidence: 57/57 unit tests and the production build pass. The full extended production integration check passes: all controls within Preview; direct title editing/rollback; left-click background/code inspectors; custom gradients; inspector switching/toggling and keyboard focus restoration; all eight resize handles; mouse and mobile touch; native code undo and wrapping; PNG download/clipboard at 1×/2×/3× and resized dimensions; stale export cancellation; transparency; source/export limits; sibling drafts/history/search; both production entry pages. Contextual inspectors fit both palettes at 320/375/1440 with at least 44px controls, plus 812×375 landscape and 375×568 short screens. One-tap mobile title editing is verified. Inspected desktop/mobile and inspector screenshots under the approved temporary `code-image-contextual-final/` directory. Review performed inline; no commit, push or deployment.
