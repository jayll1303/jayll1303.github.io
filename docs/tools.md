# Tools collection

Open Tools in the sidebar or visit `#tools`. The chevron toggles the shortcuts. Each tool keeps its own `#tools/<id>` link. Unknown IDs open the collection.

Edit [tools-data.js](../chat-app/src/tools-data.js) to list, remove or reorder tools across the collection, sidebar and search. Keep IDs stable for bookmarks. Use `symbol` for the card and optionally `summary` when the full description is too long.

For a new utility, also connect its implementation in [ToolsPage](../chat-app/src/tools-page.jsx). Removing a listing leaves the implementation in the source tree.

Run `npm test` and `npm run build` in `chat-app/` to verify and refresh the static site.
