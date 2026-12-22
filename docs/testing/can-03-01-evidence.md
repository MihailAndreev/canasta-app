# CAN-03-01 — Game engine foundation / test evidence

Date: 2026-12-22. Review checkpoint; G3 remains open.

## Inputs and task contract (P-008, v0.1)

- Repository: MihailAndreev/canasta-app, verified baseline main: d4d0212b0ced29f8bdb17c74a50a2fa1c086bd38.
- Canonical rules: Canastify Game Rules Specification v1.0, G2 Approved, RUL-01/02/03 and section 11.
- Reference baseline: Canastify Game Rules Reference Tests v1.0, GR-001–GR-113. No engine had previously been tested against these.
- Scope: pure JS state/cards/deck/hand, setup primitives, deterministic shuffle and physical-card zone invariants. No UI, transport, storage, bot, auth, hosting changes or paid resources. Sites First for later integration.
- Model class: Advanced. Estimate: 2–4 focused AI cycles. Actual measured model credits/EUR unavailable; no new paid service used.
- Acceptance: 110 physical IDs, valid faces/count, reproducible shuffle, four players/two opposite-seat teams, state invariants and test evidence. Keep historical UI untouched.

## Implementation contract

- `src/engine/index.js` is the export boundary; native JavaScript ESM, no third-party runtime imports.
- `model/cards.js`: immutable card catalog; `D1:H:A` and `D2:H:A` are distinct physical cards. Suit codes C/D/H/S; J = jack; JOKER:1…6 have no suit. Every serialized zone stores IDs only.
- `state/state.js`: explicit SETUP (pre-game only) and DRAW/PLAY/DISCARD/ROUND_END phases; seat numbers 0–3, players P1–P4, teams [0,2]/[1,3]. Signed integer match scores. Both stock and discard pile use the last array element as the top; remaining arrays retain their order.
- `indexCardZones` verifies every physical card occurs exactly once across stock, discard, individual hands, visible red threes, and team melds. It rejects unknown IDs, duplicate IDs, wrong zone type and malformed seat/team/phase metadata. It is not a meld-legality or command validator.
- `state/setup.js`: resolve dealer election from one draw per eligible seat; return tied eligible seats for a further draw without using suit as tie-breaker. Dealer rotation and seat order helpers. Atomic deal from ordered stock, explicit bottom-card selection and cut, compensation, red-three replacement, initial discard without a red-three block. No caller/transport auth, actual physical election draw orchestration, or hidden-info projection implemented.
- Pure operations return fresh state; invalid setup choices throw without mutating input. Seeded Fisher–Yates is reproducible and is intended for fixtures/simulation, not for adversarial online shuffling. Production randomness will need an appropriate source at integration.
- Meld containers reserve only structural identity/type and card lists, because rank/suit sequence legality, opening, canasta, scoring, and undo are later tasks. Block count field reserves state for upcoming FSM behavior.

Minimal usage:

```js
import {createDeck, shuffleDeck, createRoundState, dealRound, assertState} from './src/engine/index.js';
const ordered = shuffleDeck(createDeck(), 42); // explicit test seed
const setup = createRoundState({deck: ordered, dealerSeat: 3});
const round = dealRound(setup);
assertState(round); // true; four 13-card hands and one initial discard
```

## T-022 (proposed register entry at CAN-03 gate) — target test result

Execution environment: Node v24.24.0, native `node:test`, exact baseline package.json blob 4ca6d18ab288cf8a51557792d1945f2f3c56736d, no npm installation needed.

Command: `node --test tests/engine/can-03-01.test.js`

Actual: **24 tests, 24 pass, 0 fail, 0 skipped**. Also executed syntax checks for the engine modules. One test sweeps 128 seeds × 4 dealers × 4 preselection counts = **2,048 complete setups**, with rotating cut indices; all preserve 110 cards, the four 13-card hands, initial top and zero initial block.

| Reference | Verified aspects | Status for this task |
|---|---|---|
| GR-001 | exact 104 standard + 6 jokers, distinct physical IDs, 8 twos, 4 red and 4 black threes | Pass |
| GR-002 | Dealer rank comparator, JOKER beats A/K/10 | Pass for resolution primitive (not interactive election) |
| GR-003 | A tie, eligible seats only in repeated draw, duplicate/foreign draws rejected | Pass for resolution primitive (not interactive election) |
| GR-004 | k=0,1,2,3; exact compensating deal order, unselected bottom order; cut without shuffle | Pass for setup primitive |
| GR-005 | Initial red 3 and replacement red 3, then 8; final 13-card hand | Pass |
| GR-006 | Initial red 3 remains on top without setting block | Partial: TAKE rejection is deferred |
| GR-007 | Dealer/first-seat rotation and next-round setup helper | Partial: automatic round-end transition is deferred |
| GR-008–GR-113 | Other gameplay commands, melds, opening, scores, edge cases | Not run against a complete engine |

Other tests: exact seeded reproducibility (fixed expected prefix), invalid IDs/decks, invalid seat/team/phase, duplicate and missing cards within/across zones, malformed values, protected card catalog, JSON round-trip, input immutability, repeat deal rejection, red-three zone rules, first-player bottom-three/cut rejection. The state conservation test covers the structural part of GR-017; its repeated-ID command rejection is not implemented yet.

## Limits and next step

- No claim that all 113 scenarios pass, or that G3 is approved. No action dispatcher/FSM, take, scoring or end-to-end game exists yet; no live Site integration or browser test was attempted.
- Existing legacy Vite app build/lockfile issue is unchanged and outside target tests. No package, UI or legacy rule document changed.
- Next: CAN-03-02 turn FSM, atomic state transition and authoritative action validation. Implement per RUL-03/06/07/09; retain all conservation checks on accepted transitions and no mutation on rejection. Defer meld legality/opening/scoring dependencies to CAN-03-03 as planned.
- Rollback: discard the isolated feature branch / revert this additive commit; main is unchanged. No deployment.
- Management Dashboard and Governance will be updated once CAN-03 is completed and accepted, not after this subtask.
