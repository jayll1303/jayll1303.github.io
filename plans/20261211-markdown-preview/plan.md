# Markdown Preview

- Outcome: paste Markdown (especially tables), preview the rendered result, copy a styled PNG, and download PNG/PDF.
- Constraints: React/Vite and GitHub Pages, local processing, existing appearance and sidebar/search/hash conventions, shared Code to Image backgrounds, in-memory drafts.
- Non-goals: backend, content storage, remote image fetching, arbitrary embedded HTML, Markdown editor extensions or diagram rendering.
- Acceptance: GFM tables and common Markdown render safely; PNG/PDF retain full content, styling and dimensions; image clipboard receives PNG and denied access offers download; sibling drafts survive navigation; both entry pages and mobile/light/dark layouts work; tests and production build pass.
- Chosen direction: sanitized GFM DOM with one export surface, a scaled preview, html2canvas PNG and client-side image PDF. The PDF preserves appearance and Unicode; it contains rasterized text on a page sized to the content.
- Trade-offs: a DOM capture assumes the local CSS can be rendered by the capture library; unsupported colors/shadows fail first, so the export surface uses supported colors and composites the missing shadow. A hand-drawn canvas renderer would avoid that dependency but would require separate Markdown layout, especially table alignment/wrapping. It fails first when new Markdown elements need parity. The same choices apply to a document containing headings, tasks and fenced code; the DOM route reuses the existing renderer.
- Better approaches: none — the requested Code to Image style is retained using its background presets, while DOM capture supplies rendered tables and other Markdown without duplicating layout logic.
- Verification: `node plans/20261211-markdown-preview/browser-check.mjs <artifact-directory> [base-url]`, with the root build served locally. Clipboard payload validation uses a mock; real permission-denied fallback was checked in the in-app browser.

## Completion

Implemented and verified: all 65 unit tests pass, production build passes, and the browser integration check passes. Checked PNG/PDF signatures and dimensions, full long-table exports, Vietnamese/emoji, GFM alignment and line breaks, raw HTML/URL sanitization, transparent alpha, exported shadow pixels, clipboard promise payload and denied fallback, source/canvas limits, draft/history/search behavior and both entry pages. Reviewed desktop/mobile and exported images; 10 light/dark layouts from 320 to 1440px have no page overflow. Static assets and owning docs/rules are updated. No commit, push or deployment.

Evidence: `C:/Users/admin/AppData/Local/Temp/opencode/markdown-preview-evidence`. Source/docs whitespace checks pass; generated `tools-page.js` retains a bundler-emitted trailing space in a pre-existing Prompt Forge literal.

## Compact workflow redesign

Accepted outcome: minimize the effort to paste a Markdown table and copy the resulting image. Keep current rendering, exports, appearance, privacy and in-memory drafts. Nearby work such as new editor features, new export formats or persistence is out of scope.

Apply the installed ak-ui-ux-pro-max principles of one primary action, progressive disclosure and content priority on mobile: make Copy image primary, group PNG/PDF in a native Download popover, move all style and scale settings into collapsed Customize below preview, focus the desktop source, and compact the phone editor. Show Copied/check on the action and direct PNG recovery for denied clipboard access.

Acceptance: paste/copy needs no settings or intermediate rendering step; short-table preview and Copy fit the initial phone portrait viewport; native Customize and Download support keyboard, dismissal and focus; desktop/search focus works without opening the phone keyboard; existing export, draft and appearance checks pass. Evidence belongs under `C:/Users/admin/AppData/Local/Temp/opencode/markdown-preview-compact-evidence`.

Completed: 65 unit tests and production build pass. Browser checks cover the default collapsed controls, direct desktop typing, both search motion modes, same-tool search selection, mobile no-autofocus, in-button Copied/reset without layout shift, direct PNG recovery, Download keyboard/light dismissal/focus/viewport placement, portrait and landscape layouts, existing exports and limits, drafts/navigation and both entry pages. Desktop/mobile/expanded-settings screenshots were reviewed. The test harness now checks actual visibility for native closed details and selects direct Search navigation results explicitly. Owning rules, usage docs and checked-in build are updated. No commit, push or deployment.

## Contextual style controls correction

The accepted workflow follows Code to Image: remove Customize, keep Copy/Download above Preview, open Background from the image background and Text style from the empty card edge, and retain labelled toolbar alternatives with Options and Canvas size inspectors. Preserve native content selection, source, exports and draft state.

The resumed browser check reproduced an Escape focus failure after a direct background click: the preview region retained focus instead of the Background toolbar alternative. Native popover dismissal restores the previously focused element; passing `source` alone does not change that return target. The shared inspector now focuses its designated opener before showing and follows visual viewport scroll/resize bounds. Verification also uses actual emulated touch input for phone and landscape interactions, with explicit keyboard entry, visible focus, dismissal, toggle/switch and focus restoration assertions.

Completed: 65 unit tests, production build and the expanded browser integration check pass. Verified direct background/card controls, keyboard entry and Tab focus, Escape/Close focus return, outside editor focus, touch toggle/switch/Download behavior at 320/375px, internal inspector scrolling after viewport shrink, shared Code to Image triggers on desktop/mobile, existing PNG/PDF/copy/safety/limits, 10 light/dark layouts, landscape, drafts/history/search and both entry pages. Reviewed responsive inspector screenshots and exported PNGs. The harness now hit-tests click points and waits for layout after viewport emulation; a fully covered phone Code to Image editor is not an outside-click target. Evidence: `C:/Users/admin/AppData/Local/Temp/opencode/markdown-context-evidence`. Touch was emulated in Chromium/Edge; physical devices were not tested. Rules, README and checked-in static assets are updated. No commit, push or deployment.
