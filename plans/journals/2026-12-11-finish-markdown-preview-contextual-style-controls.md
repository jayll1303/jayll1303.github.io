---
title: Finish Markdown Preview contextual style controls
date: 2026-12-11
summary: "Restore contextual inspector focus and verify keyboard, touch and exports."
---

# Finish Markdown Preview contextual style controls

The resumed Markdown Preview browser check failed on direct background styling: Escape left focus on the preview region instead of the Background toolbar alternative. In the shared CodeImagePopover, showPopover({ source }) did not change the native previously focused element used for dismissal restoration.

Focus the designated opener before showing the shared inspector. Keep native outside-click focus, ignore obsolete toggle events, and bound/reposition the inspector using visual viewport resize/scroll events. Markdown Preview keeps contextual Background/Text style/Options/Canvas size inspectors, toolbar alternatives, and Copy/Download on Preview. Customize remains removed. Updated the owning rules, README and existing plan.

Expanded the production browser check with keyboard entry, Tab/visible focus, Escape/Close restoration, outside editor focus, actual CDP touch taps, panel toggling/switching, switching to Download, short-viewport internal scrolling, and shared Code to Image trigger checks. The harness now chooses unobscured click points and allows media-query/React layout to settle after viewport emulation. An editor entirely covered by the phone Code to Image inspector cannot be used as an outside-click target; that check runs on desktop.

Verification: 65 unit tests and production build pass. Production browser checks cover contextual controls, PNG/PDF signatures and dimensions, clipboard mock/denial recovery, transparency/shadow, limits/sanitization, 10 light/dark responsive layouts plus landscape, drafts/history/search and both entry pages. Screenshots and exported PNGs reviewed under C:/Users/admin/AppData/Local/Temp/opencode/markdown-context-evidence. Touch is emulated in Chromium/Edge; physical mobile devices were not checked. No commit, push or deployment.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
