---
title: Move Code to Image controls into Preview
date: 2026-12-10
summary: "Direct title editing, contextual color/theme controls and compact Options within a single Preview panel."
---

# Move Code to Image controls into Preview

## Outcome

Moved every Code to Image control into the Preview panel. The window title now edits directly on the image with Enter commit and Escape rollback. Left-click/tap on the background opens its palette; empty window chrome opens code themes and font size. Toolbar alternatives preserve discoverability and keyboard access. Options groups language, line numbers, shadow, header and reset. Canvas dimensions open their own inspector. Removed the settings column and the requested resize-help paragraph.

## Implementation and review

Used the explicitly requested ak-find-skills local routing to select the installed ak-ui-ux-pro-max skill. Retained existing appearance tokens. Added native popovers bounded to the visual viewport with scrolling and focus restoration, validated three-stop custom gradients shared by preview/export, and unscaled 44px title hit targets. On phones, editing enlarges the image and scrolls the active field into view. Fixed same-trigger popover toggling by remembering the open panel before native light dismissal; ignored obsolete toggle events. Corrected the CDP Enter test to include carriage-return text for native button activation. Review performed inline.

## Verification

57 unit tests pass and the production build passes. The full extended production browser check passes for all controls within Preview, direct title edit/cancel, real left-click regions, custom colors, menu switching/toggling and keyboard dismissal/focus, all eight drag handles, touch, inline undo/wrapping, PNG download and clipboard at all scales/resized dimensions, permission failure, stale exports, transparency, source/export limits, sibling drafts/history/search, and both entry pages. Inspectors fit dark/light at 320/375/1440, plus short and landscape screens. Verified one-tap mobile title editing and inspected screenshots in the approved temporary code-image-contextual-final directory.

## Delivery

Updated owning rules, README and feature plan; rebuilt checked-in static assets. No commit, push or deployment. AgentWiki publish skipped.

## Subsequent correction

The user reported that title editing still obscures the image on mobile; that issue remains unresolved. The earlier one-tap check establishes focus and value updates only. Separately, background hover filled the entire canvas with the shared Tools button hover color. Scoped transparent hover styles now cover the background/window hit targets and resize handles. Actual hover and contextual clicks were verified in both appearance modes; 57/57 tests and the production build pass.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
