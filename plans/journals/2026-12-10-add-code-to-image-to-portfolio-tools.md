---
title: Add Code to Image to portfolio Tools
date: 2026-12-10
summary: Implement and verify a local Ray.so/Carbon-style code screenshot tool.
---

# Add Code to Image to portfolio Tools

## What changed

Added Code to Image at Tools -> Code to Image and #tools/code-image, with global search matching Ray.so/Carbon. The browser-local editor provides nine syntax grammars plus plain text, four code themes, five gradients and transparency, configurable image dimensions, font/padding/window chrome/line numbers/shadow, and PNG download or image clipboard at 1x-3x. The native canvas renderer is shared by preview and export; code remains literal and in memory. Drafts survive sibling tool navigation.

## Review and corrections

Separated presets from the lazy-loaded renderer so other tools do not load highlight.js. Bounded source and pixel allocation, wrapped Unicode graphemes, invalidated obsolete exports on edits/unmount, and kept clipboard errors beside export actions. Independent review fixed grapheme-safe title/filename truncation and proportional shadows at higher scales. Improved tablet controls, hit areas and display-density preview. Bundled the missing favicon exposed by the production render check.

## Verification

52 unit tests pass and production build passes. Browser integration verified ten theme/viewport combinations from 320 to 1440px, 44px controls and keyboard focus, actual PNG signature/dimensions, image clipboard at all three scales, clipboard denial fallback, stale encoding cancellation, transparent alpha, literal markup/Unicode/long lines, settings/reset, sibling drafts/history, source/export budget recovery, search, and both root and /chat/ entry pages. Inspected screenshots and the downloaded PNG. Render checker reports zero errors; eight existing shell warnings remain, documented in the feature plan. Safari/Firefox clipboard behavior is unverified.

## Delivery

Updated chat/README.md and .agent/rules/chat-tools.md; rebuilt the checked-in static site. No commit, push or deployment. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
