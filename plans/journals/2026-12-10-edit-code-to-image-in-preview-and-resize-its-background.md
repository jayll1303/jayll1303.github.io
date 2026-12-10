---
title: Edit Code to Image in preview and resize its background
date: 2026-12-10
summary: "Direct preview editing and mouse, touch and keyboard background resizing, verified against production output."
---

# Edit Code to Image in preview and resize its background

## What changed

Code to Image now edits directly in Preview through a native textarea over the canvas, using text geometry supplied by the renderer. Removed the separate source panel. Added eight background resize handles with pointer capture, stable scale during dragging, independent horizontal/vertical padding, exact numeric controls and 0-240 px bounds. Resizing retains code window width and wrapping. Added touch support, arrow-key increments, Shift steps and Escape rollback. Empty previews remain editable; tab source remains literal and wrapping uses two-column tab stops and break-spaces. Small screens enlarge the code while editing; tablet preview comes first.

## Verification and corrections

55 unit tests pass. The production build passes. The extended browser integration check passes for real inline typing and undo, native/canvas row alignment including whitespace/tabs/Unicode, all eight mouse handles, mobile touch, keyboard resizing, Escape, PNG dimensions after resize, both themes at 320/375/768/1024/1440, original clipboard/download/limits/navigation checks, and both static entry pages. Fixed whitespace wrapping after measuring native text height against canvas rows. Test harness corrections used an absolute Windows download directory and a static server supporting /chat/ directory indexes. Artifacts live under the approved temporary code-image-qa-inline-final directory. Review performed inline.

## Delivery

Updated owning rules, README and the existing feature plan; rebuilt checked-in output. No commit, push or deployment. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
