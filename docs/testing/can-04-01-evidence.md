# CAN-04-01 — Screens & Reusable Components
22 December 2026 | Review | Base 47fe65913bdee648a894fe5f329b8c9f8aae5346

Owner explicitly approved evolution of original green-felt design. Scope: presentation components and demonstration states only; no gameplay transition, rule change, main merge, new hosting resources or deployment. Original page path and Vanilla JS preserved. CSS/HTML card faces are original typographic assets; no external asset dependency for this screen. Existing package.json and historical pages stay unchanged.

## Implementation
- pages/game/game.html + game.css: full-width responsive original board, three other seats, partner opposite, team panels, stock/pile, score, own hand and red-three zone. Dynamic melds rather than 40 placeholders. Visible selection order and keyboard-native buttons, focus ring, live feedback, dialog with Escape and focus return.
- src/ui/components.js: card/player/score/meld/pile/hand/action/score-breakdown presentation.
- src/ui/screens.js: home, setup, table, meld/add/discard and opening+key dialogs, round/match summary, concise canonical rules reference. Historical full rules page is not rewritten or treated as canonical.
- src/ui/fixtures.js: 11 explicit **demo** scenarios. Card IDs from approved card catalog, score helpers only used to construct demo display values; no state transition. Counts synthetic (not actual deals) and conserve 110. No opponent card faces, hidden pile/stock ordering or private undo snapshot in the view.
- scripts/pages/gamePage.js: selection, order, local sorting, drafts of opening groups, key and meld dialogs, preview intent event. No applyAction invocation. Preview commands do not change game data; engine rejection handling, dealer election workflow, additional wild-key cards (including hidden-pile handling), full setup/round progression remain CAN-04-02. User can select own exposed red 3 for DISCARD.
- Future projection should accept explicit capabilities/threshold/points/bonus, player-relative positions and authorized red-three/run/undo info from engine/controller; keep raw engine state private. UI does not validate game legality; mock scenario phase disables unavailable controls.

## Tests
Node v24.24.0, local retrieved G3 engine files (prior verified Git blobs).
- `node --test tests/ui/*.test.js tests/engine/*.test.js`: 98/98 PASS (8 UI unit/render tests + 90 engine groups), 0 failed/skipped. Includes all 11 screen/scenario renderings, 72 distinct cards untruncated in markup, physical IDs, phase states, opening/key separation, score components, privacy shape, count conservation.
- `node --check` new/updated JS: all pass.
- Local HTTP static smoke: game.html, game.css, page controller, three UI modules, card catalog and score module: 8/8 HTTP 200. This is not a browser runtime test. Reproduce from checkout with `python -m http.server 8765`, open http://localhost:8765/pages/game/game.html.
- Browser QA attempted with Playwright/Chromium: launch failed, /usr/lib/chromium/chromium missing. Desktop/mobile rendering, keyboard DOM interactions, dialog focus, physical-device checks not executed. Keep CAN-04-03 acceptance open. Additional manual steps: 1440x900/390x844, all scenarios, select same face distinct IDs, 72-card scroll last card, keyboard Space/Enter, modal Escape and focus restore, discard preview, opening package and key, visible blocked state, no horizontal page overflow.
- `npm run build` still blocked (vite not found, lockfile absent); game screen is directly static-servable without that build. R-006 remains open for whole-app MPA build and packaging.
- No new paid external resources; AI actual EUR/credits not measured. Rollback: revert this isolated commit, prior G3 checkpoint 47fe659. G4 not approved; Dashboard/Governance consolidated only at stage end (D-011).
