---
trigger: model_decision
---

# Games rules

- Games is a direct sidebar item in the chat portfolio, not a disclosure/submenu.
- Keep the one-page catalog layout consistent with Projects: concise intro, section heading and rows for real games.
- Maintain external multiplayer links in `onlineGames` in `chat-app/src/games-page.jsx`. Link directly to the game in a new tab and show its host.
- DOS Zone (`https://dos.zone/`) is an external DOS game library, not a single embeddable title: its CSP `frame-ancestors` blocks iframes, so link out in a new tab from Available games and show its host.
- En Bac opens its own same-tab route at `/games/ace7/` without an iframe or Fullscreen API. Embeddable games such as Tom’s Trap-o-Matic play directly in the catalog; do not create separate pages for them.
- The Tom row toggles a responsive 3:2 Internet Archive iframe. Mount it only while expanded, unmount on close/navigation, and retain source credit, optional fullscreen and an Archive fallback link. Do not bundle the SWF or claim verified touch support.
- 2048 and Minesweeper are built-in React games (`game-2048.jsx`, `minesweeper.jsx`) backed by pure logic modules (`game-2048.js`, `minesweeper.js`). They expand below their catalog rows; only one catalog panel (including Tom’s Trap-o-Matic) is open at a time, and each game unmounts when its row closes or the user leaves Games.
- 2048 supports arrow keys, W/A/S/D, board swipes and on-screen direction buttons. Best score persists in localStorage key `jayll-2048-best`; reaching 2048 offers Continue or New game, and a blocked board offers Retry.
- Minesweeper has three levels (9×9/10 mines, 12×12/24, 16×16/40), a safe first click including its neighbors, flood-fill opening, flags via right-click, touch long-press or the “Cắm cờ” mode, a timer and per-level best times in localStorage key `jayll-mines-best`. Large boards scroll horizontally on narrow phones.
- Keep both game logics pure and covered by `node --test` in `game-2048.test.js` and `minesweeper.test.js`; no backend and no persisted game state beyond scores/times.
- Use locally generated catalog illustrations and accurate control/platform claims. Do not copy console marks or claim Steam compatibility/gamepad support unless verified.
- En Bac source is the sibling private repository. Its master workflow runs tests/build and publishes only `games/ace7/` to Pages.
