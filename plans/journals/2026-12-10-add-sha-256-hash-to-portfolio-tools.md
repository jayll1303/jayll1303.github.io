---
title: Add SHA-256 Hash to portfolio Tools
date: 2026-12-10
summary: "Add exact UTF-8 SHA-256 with 16-character output, clipboard support and verified responsive integration."
---

# Add SHA-256 Hash to portfolio Tools

Added SHA-256 Hash to the shared Tools registry at #tools/sha256, including sidebar and search. The browser hashes exact UTF-8 text with Web Crypto and displays the first 16 lowercase hex characters alongside the full digest. The supplied example produces 93b0680a289d46fa. No trimming, numeric conversion or appended newline; empty input hashes the empty string. Input is bounded to 100,000 characters without truncating drafts.

Drafts live in ToolsPage across sibling navigation. Async digest cleanup and input/result matching suppress stale hashes; existing clipboard invalidation suppresses obsolete feedback. Read-only fields remain selectable when clipboard access fails. Updated chat/README.md and the owning Tools rules, and regenerated checked-in static assets.

Verification: 61/61 unit tests and the production build pass. Browser checks passed the example, Unicode/whitespace/empty values, size-limit recovery, real short/full clipboard writes, denied-copy selection, out-of-order digests, unmount/late clipboard completion, sibling drafts/history, existing JSON/String/Code to Image, search and both entry pages. Ten viewport/theme combinations from 320px to 1440px passed overflow and mobile touch-size checks; screenshots were reviewed. Inline review found no outstanding feature issues.

The initial browser-check script had a selector quoting error; corrected the temporary harness and reran successfully. Standard git diff --check flags a pre-existing trailing space inside the generated converter example string; before/after inspection confirms the literal is unchanged. Source/doc changes have no whitespace errors. Temporary browser evidence is outside the repo. No commit, push or deployment. AgentWiki publish skipped.

> Historical work record — not durable authority. Prefer docs/specs/ADRs for current decisions.
