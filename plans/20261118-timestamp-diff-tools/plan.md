---
status: completed
---

﻿# Timestamp Converter and Diff Checker

Issue: #5
Merged PR: https://github.com/jayll1303/jayll1303.github.io/pull/10

## Confirmed contract
Outcome: Add Timestamp Converter and Diff Checker with automatic results and minimal interaction.
Constraints: Existing React/Vite appearance tokens, light/dark, keyboard, mobile, local processing, bounded inputs, drafts retained between sibling tools. Preserve unrelated Prompt Forge changes in original checkout.
Non-goals: Backend, persistence, uploads, structural JSON diff, merge/deployment.
Done means: Timestamp accepts seconds/milliseconds and ISO dates, outputs UTC/local/Unix with Copy/Now/Clear. Diff shows additions/removals/inline edits and identical state. Tests/build/browser pass; independent review clean; issue + PR created; worktree and started processes removed.

## Execution
- [x] Isolate dedicated worktree and implement conversion/diff engines.
- [x] Register navigation and add responsive live tool screens.
- [x] Fix independent review findings; tests, build and browser verification pass.
- [x] Independent review clean, PR created, issue updated, preview server stopped, worktree removed.

## Decisions
Use existing tool registry and preserve drafts in ToolsPage, no new dependencies. Plain text line diff with bounded inline highlighting; large input reports a limit instead of freezing. Numeric unit override handles ambiguous timestamps. ISO values without offsets are interpreted as UTC. Accepted ISO offsets are bounded to +/-14:00.

## Source-only PR
PR #10 excluded generated bundles by request because Windows newline conversion affected minified output. The checked-in `chat/assets/tools-page.js` now includes both tools.
