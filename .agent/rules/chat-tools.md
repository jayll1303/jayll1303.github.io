---
trigger: model_decision
---

# React Tools rules

- The React portfolio at / and /chat/ owns the Tools sidebar. Register tools in chat-app/src/tools-data.js to inherit sidebar entries, search, title and hash navigation.
- Prompt Forge uses #tools/prompt-forge and is rendered by prompt-forge.jsx through ToolsPage. Preserve existing converter drafts across tool changes.
- Match existing appearance tokens in both light and dark modes. Use scoped CSS, native form labels, visible focus and the existing catalog scroll container. Stack columns at smaller widths and keep touch controls at least 44px tall on phones.
- Prompt placeholders use {{name}}, with trimmed, case-sensitive names. Substitute once through a callback; never interpret values as HTML, regex replacement syntax or recursive placeholders. Use Map for arbitrary variable names.
- Preserve unresolved tokens and show missing values or duplicate/invalid names. Do not silently choose one duplicate variable. Keep drag-and-drop and keyboard/touch arrow controls for row order.
- Config format: template string and variables array of key/value strings, with optional version. Accept legacy IDs but generate fresh local IDs. Validate all input before updating the draft; reject malformed files while preserving the current values. Do not persist prompt content or make network requests. Document export-before-leaving behavior.
- Keep file/template/variable/output limits in prompt-forge.js and enforce them during import, export and editing. Bound expansion before allocating large previews. Exports must pass the importer.
- Read imports asynchronously without overwriting a newer edit. Clipboard errors select the result for manual copying. Unmounts must invalidate pending copy/import feedback.
- Verify replacement edge cases, legacy JSON import/export, invalid file preservation, Tools/search/history navigation, both themes, 320px mobile layout and existing converters. Build static output into chat/ and root index.html through npm run build.

## Prompt Forge tabs, colors and bounded layout

- Template and Variables are separate native ARIA tabs with persistent mounted panels, roving focus and Left/Right/Home/End keyboard navigation. Hide inactive panels from both layout and accessibility.
- Each row gets a stable identity-based hue. Names use the stronger saturated/bold tone; values use a softer tone in the same family. Reordering or editing must not change the row color. Use the same mapping for placeholders and rendered substitutions.
- prompt-forge-editor.jsx layers a colored, aria-hidden text mirror beneath a native textarea. Preserve native selection, undo, IME and clipboard behavior. Keep fonts, padding, wrapping, gutters and scroll positions matched. Never insert HTML to highlight user input; render React text spans from the one-pass token segments. Forced-colors mode must expose native input text.
- Row reordering uses measured FLIP transforms through Web Animations (320ms) for both arrows and drag/drop. Cancel old animations before measurement, retain internal list position and honor live prefers-reduced-motion changes. Cancel animations on unmount.
- The Prompt Forge page fills its existing catalog viewport with min-height:0 flex/grid tracks. Variables and code editors scroll internally, including long lists and long text; ordinary desktop/mobile screens must not create a long outer page. On very short screens, allow a compact bounded fallback frame to scroll so controls remain usable.
- Test tab state/data retention, stable color after moves, animated versus reduced-motion moves, literal segment/text parity, mirror wrapping/scroll alignment, and many-variable overflow at 320/375/768/1024/1440 widths in both palettes.

## SHA-256 Hash

- Register `#tools/sha256` in tools-data.js and keep its text draft in ToolsPage. Use Web Crypto SHA-256 over exact UTF-8 input; preserve leading zeros, whitespace and Unicode without trimming, numeric conversion, normalization or an appended newline.
- Keep the default view compact and in one column: labelled text input, prominent 16-character result and one primary Copy action. Calculate as the user types; never require Generate or automatically read/write the clipboard. Focus the input on desktop entry (after an open search dialog closes), without automatically opening the mobile keyboard.
- Keep full lowercase hex in a collapsed native details disclosure with a separate copy action. Retain selectable read-only outputs on clipboard failure. Blank input shows an empty state and disables copy; hashing the empty string remains supported by the pure hash helper. Reject inputs above 100,000 characters without truncating the editor.
- Keep hashing local and in memory. Ignore obsolete async digests after edits or unmount, and disable copying until the displayed result matches the current input. Reuse ToolsPage's clipboard feedback invalidation on edits/navigation.
- Verify known vectors and the supplied example, Unicode, whitespace/newlines, size limits, denied clipboard selection, rapid edits, sibling draft retention, sidebar/search/history and both entry pages. Check desktop focus, mobile keyboard behavior, keyboard disclosure, and that the input/result/Copy fit the initial mobile viewport in both palettes at 320px; rebuild the checked-in static assets.

## Code to Image

- Register `#tools/code-image` through tools-data.js; keep its draft in ToolsPage so sibling tool navigation retains code and style. Load highlighting grammars and the UI lazily; presets can be shared with ToolsPage.
- Use the same bounded native canvas renderer for preview and PNG export. Keep source literal, including markup and entities; only parse spans emitted by highlight.js. Wrap long lines without dropping Unicode graphemes and keep continuation rows unnumbered.
- Enforce the source and pixel budgets before allocating large canvases. Transparent exports must keep alpha; checkerboard belongs to the preview stage only. Export dimensions must match the displayed dimensions at the selected scale.
- Clipboard image writes must start inside the user gesture; denied/unavailable access shows the Download PNG fallback. Invalidate pending feedback/downloads on edits and unmount. Revoke download object URLs after use.
- Keep code in memory only. Verify PNG signatures/dimensions, clipboard success/failure, transparency, input and export limits, sibling draft preservation, navigation/search and both entry pages. Rebuild checked-in static output after source changes.
- The preview is the source editor: overlay a labelled native textarea on canvas text using renderer-provided geometry. Preserve native selection, undo, composition and literal source (including tabs); match fonts, two-column tab stops, grapheme wrapping and whitespace wrapping. Keep an empty preview editable, and expose native text for render errors and forced-colors mode. On small screens, enlarge the preview while editing and scroll inside the stage.
- Eight pointer-captured handles resize the background symmetrically on either axis, retaining the code window's width and wrapping. Freeze preview scale during each drag; convert screen movement to image pixels and clamp each padding axis to 0–240 px. Ignore unrelated pointers, clear capture on completion/cancellation and support Escape rollback. Keep handles at 44px, with arrow-key increments (Shift: 10px) and labelled numeric padding alternatives.
- Export dimensions include the resized background. Preserve `paddingX`/`paddingY` with sibling drafts, accept legacy uniform `padding`, and reset both axes with Reset style. Check real typing/undo, caret row parity for whitespace/Unicode, all handle directions, touch dragging, keyboard resizing/cancellation and PNG dimensions after resizing.
- All Code to Image controls belong to the Preview panel. Keep the workspace one column; do not restore a settings sidebar or the removed resize-help paragraph. Edit the window title directly over the rendered header, with a 44px hit area outside the scaled surface, Enter to commit and Escape to restore its previous value. Hide the title input when the header is disabled.
- Left-click/tap the image background for Background and the empty window chrome for Code style; clicks on code/title must edit those native fields without opening a style menu. Provide labelled toolbar alternatives for keyboard and discovery. Keep language, line numbers, shadow and header grouped in Options; canvas dimensions open Canvas size. Export actions and scale stay in the Preview toolbar.
- Use the native popover top layer for contextual inspectors, bounded to the visual viewport with internal scrolling on short screens. Support light dismiss, Escape, trigger focus restoration and switching/toggling panels. Account for native light-dismiss occurring before click and ignore obsolete toggle events. Keep numeric padding, preset/custom gradient colors and theme/font controls inside their corresponding inspectors.
- Custom backgrounds accept exactly three validated hex color stops through `imageBackground`; preview and export must share them. Verify direct title editing and cancellation, context hit regions, native popover keyboard/pointer behavior, all inspector layouts in both palettes at 320px and landscape, mobile focus visibility and continued PNG/draft/resize behavior.
