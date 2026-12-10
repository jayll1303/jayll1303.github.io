---
title: Simplify SHA-256 tool to paste and copy
date: 2026-12-10
summary: "Compact hash UI with one primary Copy action, collapsed full digest and verified desktop/mobile focus."
---

# Simplify SHA-256 tool to paste and copy

Redesigned SHA-256 Hash around paste -> immediate 16-character result -> Copy hash, following the installed ak-ui-ux-pro-max skill selected through the explicitly invoked ak-find-skills. No external skill installation was needed.

Replaced the large dual-pane editor with a compact single-column input and prominent result. Removed example/command chrome and routine counters; kept a short whitespace hint, contextual Clear, and one primary Copy action with Copied feedback. Full SHA-256 uses native details/summary, collapsed by default. Blank input now shows an empty state and disables copying; the pure helper still supports the empty-string vector. No automatic clipboard reads/writes were introduced.

Desktop entry focuses the input, including after native search-dialog exit and sidebar focus restoration; mobile waits for an explicit tap. Verification exposed the sidebar stealing focus after search, fixed by scheduling focus on the next frame after the close event. Added sha256sum to searchable registry text so plain sha256 queries also find the tool. Updated the owning Tools rules and README and rebuilt static output.

Validation: 61/61 unit tests pass; production build passes. Browser integration checks pass native short/full copying, denied clipboard selection, keyboard disclosure, desktop direct typing, mobile no-autofocus, Clear, empty/Unicode/whitespace/limits, out-of-order digest and clipboard completion, sibling drafts/history, JSON/String/Code to Image, sidebar/search and both entry pages. Fourteen theme/viewport combinations (320???1440px, including landscape) have no overflow; input/result/Copy fit the initial phone viewport and visible actions meet 44px targets. Reduced and normal motion search focus both pass. Text-token contrast exceeds 4.5:1 in both palettes. Reviewed mobile and desktop screenshots. Temporary harness issues with synthetic Enter and compact hex-color parsing were corrected before the passing run.

Browser evidence is local under C:/Users/admin/AppData/Local/Temp/opencode/sha256-compact-evidence. Source/docs whitespace checks pass. No commit, push or deployment. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
