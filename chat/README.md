# ChatGPT inspired portfolio

The React/Vite source in [`chat-app/`](../chat-app/) is the default homepage at `/`. The same production build is also available at `/chat/`. The former terminal homepage is no longer loaded at `/`.

## UI mapping

| Familiar chat element | Portfolio role |
| --- | --- |
| New chat | Start at the portfolio welcome screen |
| Search icon / Ctrl K | Open direct navigation or ask the local model |
| Images | Jay's existing image gallery with filters, prompt details and copy controls |
| Library | Achievement image collection; currently empty until images are supplied |
| Projects | A searchable, filterable directory of 18 résumé projects and shipped products |
| Skills tab | Demonstrated capabilities, implementation summaries and project references from résumé records and inspected public repositories |
| Recent this visit | Views opened in this browser session |
| Conversation | Detail for a project, career stage or topic |
| Composer | A small browser model answers from curated résumé facts and links to relevant portfolio records; no server or API key |
| CV control | Work, education and community history in a visual timeline |
| Contact | Email, LinkedIn, GitHub, Facebook and Zalo links |
| Three-dot menu | Quick navigation to About, Work history, Projects and Contact |
| Share | Copy the selected view's URL |

The five-page PDF provided for this task was read locally and was not copied into the site. Jay later explicitly supplied the LinkedIn and Facebook profile URLs and confirmed the phone number used for the Zalo link. Four newer products come from the public Windhawk, Chrome Web Store and Unikorn pages supplied by Jay. Public project links are present only where a URL was supplied or already in the existing portfolio. Outcome numbers for earlier work are attributed to the supplied résumé.

## Build

From `chat-app/`, run `npm install` and `npm run build`. Vite writes the static output here and copies its built `index.html` to the repository root, so `/` and `/chat/` load the same chat app without a redirect. GitHub Pages serves the root of `main` at `https://jayll1303.github.io/`. Other portfolio routes remain plain HTML/CSS/JavaScript.

`npm test` checks the local fallback, record validation and résumé fact retrieval. Greetings and explicit unknown topics are handled immediately by the portfolio guide without loading the model. For documented topics, the guide shows a sourced résumé answer immediately while the model loads and may refine it. Transformers.js runs SmolLM2-135M-Instruct in a worker, using WebGPU where available and WASM otherwise. The quantized model requires a substantial first download (roughly 134–200 MB of weights, depending on device) and is cached by the browser. The worker retrieves relevant, short facts from `chat-app/src/resume-context.js` and feeds them to the model as prompt context. Only answer text copied from those vetted facts is accepted; otherwise the worker displays a deterministic fact answer. If the model cannot run, the portfolio guide keeps the retrieved answer. Unknown facts receive an explicit unknown response. A question about Microsoft Copilot distinguishes that undocumented product from Jay's documented Microsoft Agent Framework and Azure work. Relevant record IDs are checked against the curated data before links are shown. The model is mainly trained for English; Vietnamese matching can be less reliable. No visitor question is sent to a portfolio backend, though the browser fetches model files from Hugging Face on first use.

The chat layout follows the first user-provided dark screenshot: narrow black sidebar, centered conversation, compact answer content and a docked composer. The Projects directory adapts the later Plugins screenshot: top Projects/Skills tabs, wide search, scope and category filters, and two-column project rows. Featured and More projects use the existing portfolio data. The directory loads as a separate chunk, with a skeleton only during that first load; project icons shimmer until their image loads. The three-dot button opens a navigation menu, and Contact remains reachable there and from the project catalog. Project rows open the existing detail view. Project details show external sources as cards with destination hostnames, while internal follow-ups use quieter navigation rows and different icons. Chat answers reveal their text briefly word by word, and model progress disappears as soon as a sourced answer is available. These effects respect reduced-motion preferences. Images displays the existing `/prompts/` collection in a ChatGPT-style grid. One existing record, Urban Night Streetwear Editorial, has an image but its prompt text file is missing, so its detail view reports that the prompt is unavailable. Library has an empty achievement image manifest in `chat-app/src/achievements-library.jsx` for images Jay will add later. The sidebar lists Projects only once. Experience uses a connected timeline with locally bundled organization marks; [asset sources](../docs/organization-icon-sources.md) are recorded separately. Welcome, conversation and browsing content reveal on entry using IntersectionObserver, with reduced-motion support.

Interface icons are a small, sanitized local SVG subset extracted from the user-supplied ChatGPT HTML and its referenced icon sprite. The source HTML and full sprite are not shipped. Project icons are bundled locally; their [sources and provenance](../docs/project-icon-sources.md) are recorded separately. The JayLL identity remains portfolio-specific.

The React component tree and the data in `chat-app/src/portfolio-data.js` provide extension points for future interactive projects, including Three.js. No 3D runtime or mini game is loaded in this version.

The Skills tab uses a separate evidence-backed catalog in `chat-app/src/skills-data.js`. Its search covers capabilities, technologies, project titles and work context; internal résumé records are distinguished from public code and product links. See the [Skills catalog guide](../docs/skills-catalog.md) for content and validation rules.

## AI studio motion

The existing chat layout uses an orchestrated welcome, word-by-word introduction, view entrances, card/icon feedback, timeline connector reveals and gallery zoom/detail transitions. Composer focus, enabled send, copy success, tab selection and mobile navigation provide motion feedback. Native Web Animations and CSS keep this dependency-free; `chat-app/src/portfolio-motion.js` owns viewport reveals and nested-scroll word triggers, while `portfolio-motion.css` owns interaction styling. Native dialogs retain Escape, focus restoration and a short exit. The mobile sidebar traps focus while open.

Motion uses transform and opacity, the shared deceleration curve and one-time viewport observation. Base content remains visible if animation is unavailable. Changing the system reduced-motion preference cancels active reveal animations and removes CSS spatial transitions. Hidden tabs cancel active reveal animations. Pointer hover effects are limited to fine pointers. No scroll hijacking or model-answer changes are introduced.

The desktop sidebar transitions its layout width on collapse and reopen. On mobile, the drawer slides and the backdrop fades. Tools and Games animate the height of each group as a unit, with closed links removed from keyboard navigation. Reduced motion switches all sidebar states immediately.

## Sidebar identity

The sidebar uses Jay's public [GitHub profile](https://github.com/jayll1303) avatar, verified by the account name and existing portfolio links. The image was retrieved from `https://avatars.githubusercontent.com/u/109547569?v=4&s=160` on 2026-10-29 and is bundled locally in `chat-app/src/profile-assets/jayll-avatar.jpg`; visitors do not fetch their avatar from GitHub. `sidebar-profile.jsx` reserves the image dimensions and falls back to the J monogram on image failure. The name and title use compact 16px line heights with a 2px gap.

## Appearance

The sidebar Appearance control offers Light, Dark and System. First visit follows the operating system; an explicit choice is remembered under the separate `jayll-color-mode` local preference. System mode follows live OS changes, and preference changes synchronize between browser tabs. If storage is unavailable, the current session can still switch modes. This preference applies to the React portfolio at `/` and `/chat/`.

`chat-app/src/appearance-init.js` resolves the palette before CSS and React paint. The Vite HTML hook inlines that same initializer into both production entry pages, avoiding a separate startup request. `appearance-toggle.jsx` provides labelled keyboard-accessible controls; `appearance.css` supplies semantic palette tokens and light-mode coverage for the home, answers, project/skills catalog, experience, images, library and dialogs. Theme changes optionally crossfade through native View Transitions; reduced motion uses an immediate switch. Images and organization logos retain their original colors.

## Selected products Spotlight

The default Projects view leads with the approved Spotlight layout: TiengNoi is the main product and Pondie Tab, Win+V Panel Tweaks and VoxCPM-VN appear as supporting cards. Coin & Stock Monitor remains in the full directory. Each card opens its existing portfolio detail; the voice-interface art is explicitly labelled as an illustration and makes no audio/API requests. `project-spotlight.jsx` reads the same curated project records and bundled icons as the directory, while its scoped CSS uses the appearance tokens and existing motion controller.

Spotlight is hidden when search text, Open source scope or a category filter is active, then returns when filters are cleared. The full 18-project directory, existing Featured/More projects grouping and Skills view are preserved. On phones, the voice illustration stacks above its description and the supporting cards stack vertically. Keyboard focus, reduced motion and both appearance modes remain supported.


The VoxCPM-VN Spotlight includes the user-supplied [Mì AI voice-cloning video](https://www.youtube.com/watch?v=VyhSglcw8uo). The verified title/channel and video ID live on that project's `video` record in `portfolio-data.js`; its detail view also has a YouTube source link. The shared `project-video.jsx` / `project-video.css` component renders a lazy `youtube-nocookie.com` iframe below the supporting cards and immediately after the introduction/context in the VoxCPM-VN detail view with native controls, inline playback, fullscreen and no autoplay. A visible Watch on YouTube link remains available if embedding or playback is restricted. The iframe reserves a responsive 16:9 region with a 200px minimum height, meeting YouTube's minimum player dimensions on small screens. Opening/filtering away from Spotlight unmounts the player. This third-party player contacts YouTube when its lazy-loading threshold is reached; the local illustrative TiengNoi art still makes no requests.


The shared player renders only for projects with a video record. Each rendered instance has a React-generated unique heading ID, so repeated project answers in the chat keep valid accessible associations. The detail player and Spotlight player use the same source, responsive dimensions, native controls and fallback link.


## Tools: Prompt Forge

Open Tools → Prompt Forge from the sidebar or global search, or load /#tools/prompt-forge (/chat/#tools/prompt-forge also works). The tool adapts the user-supplied jayll-publics/jayll-prompt-forge reference into the portfolio appearance system. It runs locally without a backend or API key.

Write placeholders such as {{task}} in the template and assign values in Variables. Preview updates immediately. Names are case-sensitive and trimmed; repeated tokens are replaced together in one pass. Replacement text, markup and additional placeholder text inside a value stay literal. Missing or blank values remain visible as placeholders; duplicate or invalid names show inline errors. Detect variables adds missing names without removing existing values. Rows support drag handles and up/down buttons, plus multiline values, add and delete.

Import JSON accepts the original format with a template string and a variables array of key/value strings (legacy IDs are ignored). Export JSON downloads a versioned configuration with the same fields. Invalid imports keep the current draft. Names must be unique and contain no braces or line breaks. Limits are 1 MiB per configuration, 100,000 template characters, 200 variables, 100 characters per name, 20,000 per value and 1,000,000 rendered characters. No prompt data is uploaded or saved automatically; leaving the tool or reloading resets its draft. Export before leaving to keep your work. Copy falls back to selecting the result when clipboard access is denied.

Source owners: chat-app/src/prompt-forge.jsx (UI), prompt-forge.js (rendering and config validation), prompt-forge.css (scoped responsive styling) and tools-data.js (navigation/search registration). Existing JSON/String tools keep their drafts when switching among Tools. Run npm test and npm run build from chat-app after edits. See ../.agent/rules/chat-tools.md for maintenance rules.


Prompt Forge now separates Prompt template and Variables into keyboard-accessible tabs. Each variable has a stable color shared by its row, template placeholders and rendered values: the name is stronger/bold, the value is softer. Reordering uses a short FLIP animation and respects reduced-motion settings. The workspace fills the visible content area, with internal scrolling for long variable lists and code editors; short viewports keep a compact scrollable fallback. The native textarea and an aria-hidden colored mirror are owned by prompt-forge-editor.jsx, with literal text parts from prompt-forge.js.

## Timestamp Converter and Diff Checker

Tools exposes `#tools/timestamp` and `#tools/diff` through the sidebar, search, and direct links. All tools update as you work; Timestamp Converter and Diff Checker process data in the current tab. Drafts survive navigation between sibling tools; reload or leaving Tools resets them. Nothing is uploaded or saved.

Timestamp accepts Unix seconds/milliseconds and ISO dates/date-times and shows UTC, local time, ISO, and both Unix units. Use the unit selector for ambiguous numbers; dates without an offset use UTC. Copy results or use Now for the current instant.

Diff Checker compares Original and Modified text by line and highlights inline changes in replaced lines. Large inputs are bounded to protect responsiveness. It compares literal text, including whitespace and JSON key order.

Run `npm test` and `npm run build` from `chat-app/`; source modules own conversion and diff validation, while `timestamp-page.jsx` and `diff-page.jsx` own presentation. The checked-in `chat/assets/*` bundles must be regenerated with the build before the new tools appear on the static site.

## Tools: SHA-256 Hash

Open Tools → SHA-256 Hash, search for SHA-256, sha256 or shasum, or visit `/#tools/sha256` (`/chat/#tools/sha256` also works). Paste into the compact input to immediately see the first 16 lowercase hex characters, then press Copy hash. Desktop entry focuses the input; mobile waits for a tap before opening the keyboard. The complete 64-character digest and its Copy button are under Full SHA-256, collapsed by default. The example `5673353983859248` produces `93b0680a289d46fa`, matching `printf '%s' '5673353983859248' | shasum -a 256 | cut -c1-16`.

The tool hashes UTF-8 text exactly as entered, preserving spaces, line breaks, leading zeros and Unicode. It does not append a newline; blank input shows an empty state with Copy disabled. There is no Generate step or automatic clipboard access. Web Crypto requires HTTPS or localhost. Inputs above 100,000 characters show an error without truncation. Everything stays in memory in this tab; drafts survive switching between Tools, and reset on reload or leaving Tools. Denied clipboard access selects the output for manual copying.

Source owners: `chat-app/src/sha256.js` (hashing and input bound), `sha256-page.jsx` (UI and async lifecycle) and `sha256-page.css` (scoped appearance). Run `npm test` and `npm run build` in `chat-app/` to verify and regenerate static output.

## Games library

Games is a direct sidebar item in the chat portfolio and follows the Projects catalog row layout. En Bac opens at `/games/ace7/` as a separate viewport-filling web game. Its static artifact is refreshed automatically by the private En Bac source repository workflow.

2048 and Minesweeper are built-in React games that expand below their rows in Available games; only one catalog panel (either built-in game or Tom’s Trap-o-Matic) is open at a time. Both unmount when closed or when leaving Games. 2048 supports arrow keys, W/A/S/D, board swipes and on-screen direction buttons, and stores its best score in `localStorage` under `jayll-2048-best`. Minesweeper has three difficulty levels, a guaranteed-safe first click, flood fill, right-click/long-press flags with a touch flag-mode toggle, a timer and per-level best times under `jayll-mines-best`. Logic lives in `chat-app/src/game-2048.js` and `minesweeper.js` with unit tests; UI lives in the matching `.jsx` files and they share `games-page.css`.

DOS Zone links out to `https://dos.zone/` in a new tab from Available games: the site hosts a large DOS game library, and its CSP `frame-ancestors` blocks embedding, so no iframe is used.

Tom’s Trap-o-Matic plays directly below its catalog row through `https://archive.org/embed/toms_trap-o-matic`. Opening the row mounts a responsive 3:2 iframe; closing it or leaving Games stops playback by unmounting the player. It includes optional fullscreen, source credit and an always-visible Archive fallback link. Playback depends on Internet Archive availability and can take time to initialize; mouse controls are described and touch support is unverified. No SWF or Ruffle distribution is bundled. The local trap illustration is generic; game credits follow the [Archive record](https://archive.org/details/toms_trap-o-matic).

## Tools: Code to Image

Open Tools → Code to Image, search for Code to Image, Ray.so or Carbon, or load `/#tools/code-image` (`/chat/#tools/code-image` also works). All editing, styling and export controls are inside Preview. Click the code to type/paste directly into the image, or click the window title to edit it in place (Enter finishes; Escape restores the previous title). Native text selection, undo and composition remain available. Long lines wrap without dropping text; tabs use two-column stops. The preview and export use the same native canvas renderer. Clipboard support depends on the browser and permissions; Download PNG stays available if copying fails.

Left-click or tap the colored background to open its preset and custom gradient colors. Click the empty code-window chrome to choose a theme or font size. Background and Code style buttons in the Preview toolbar provide the same controls. Options groups language, line numbers, shadow, window header and Reset style; click the dimensions in the footer to change canvas width or padding. These contextual inspectors support keyboard access, Escape and click-outside dismissal. Export scale (1×–3×), Copy image and Download PNG are in the Preview header.

Drag any of the eight handles on the background border to adjust horizontal or vertical padding while keeping the code window centered and its wrapping unchanged. Both axes also have exact pixel inputs in the inspectors, bounded to 0–240 px. Keyboard users can focus a handle and use the arrow keys (Shift: 10 px); Escape cancels an active drag. Handles support touch, and small screens enlarge and scroll the code/title into view while editing. Export includes the resized background and custom colors; contextual controls, selection handles and editor focus outlines stay out of the PNG. Clear leaves an empty editable preview; Reset style restores both padding axes without changing code.

Code stays in memory in the current tab. Draft and style survive switching between Tools; leaving Tools or reloading resets them. Nothing is uploaded or persisted. Limits are 20,000 characters and 400 source lines, with an additional image budget of 24 million pixels and 16,384 pixels per edge at the selected export scale. Reduce the scale, widen the image or shorten the snippet if it exceeds that budget.

Source owners: `chat-app/src/code-image-page.jsx` (UI and export lifecycle), `code-image-popover.jsx` (contextual inspector placement and focus), `code-image.js` (highlighting, wrapping, color validation and canvas renderer), `code-image-presets.js` (languages, palettes and defaults), and `code-image-page.css` (scoped appearance and responsive controls). highlight.js and nine language grammars load only when this tool opens; code is never evaluated or inserted as HTML. Run `npm test` and `npm run build` from `chat-app/`. The production integration check is `node plans/20261210-code-image/browser-check.mjs <artifact-directory>` with the root static site served on port 5000 and local Chromium/Edge available (`CHROME_PATH` overrides the default).

## Tools: Markdown Preview

Open Tools → Markdown Preview, search for Markdown Preview, or visit `/#tools/markdown-preview` (`/chat/#tools/markdown-preview` also works). Paste GitHub-Flavored Markdown and copy the rendered image immediately; a gradient background, Paper theme and 2× image quality are selected by default. Copy image is the primary action and briefly shows Copied with a check when complete. Download opens PNG/PDF choices. Both actions stay above the preview. Click or tap the image background to change its preset or padding, or the empty card edge for Paper/Midnight theme and font size. Background and Text style toolbar buttons open the same inspectors; Options contains shadow, 1×–3× image scale and Reset style, while the footer dimensions open width and padding. Inspectors support keyboard entry, Escape/Close focus return and outside-click dismissal. Preview fits the panel without changing export dimensions.

The source accepts headings, lists, task lists, links, blockquotes, fenced code and tables with column alignment. Desktop entry focuses the source so you can paste immediately, including after opening the tool from Search; phones wait for a tap. The mobile source editor is compact to keep a short table preview and Copy in view. Try an example appears for an empty source; Clear appears once content is present. Source errors appear by the editor, copy/export feedback appears near the actions, and clipboard denial provides a direct Download PNG button.

The preview and exports use the same local export surface. Copy image uses the browser image clipboard when available; Download PNG is the fallback when clipboard permissions are denied. PDF contains the complete rendered surface as an image on one page sized to the content, so its text is not selectable. Simple inline HTML (br/sub/sup/kbd/mark) is supported; other raw HTML is displayed as text, pasted images are represented as links rather than fetched, and rendered markup is sanitized. Markdown is kept in memory only, with limits of 50,000 characters and 1,500 lines; exports also enforce a 24-million-pixel budget and 16,384 pixels per edge at the selected scale. Switching tools keeps the draft, while leaving Tools or reloading resets it.

Source owners: `chat-app/src/markdown-preview-page.jsx` (editor, preview and actions), `markdown-preview.js` (GFM parser, safety and limits), `markdown-preview-presets.js` (light defaults and palettes), `markdown-export.js` (canvas/PNG/PDF export), and `markdown-preview-page.css` (responsive styling). The tool loads lazily, with capture/PDF libraries deferred until export. Run `npm test` and `npm run build` from `chat-app/` after changes. Production browser checks: `node plans/20261211-markdown-preview/browser-check.mjs <artifact-directory> [base-url]` with the built root served locally; clipboard payload checks use a mock without writing to the system clipboard.
