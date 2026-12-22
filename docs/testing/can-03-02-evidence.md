# CAN-03-02 — Turn FSM and action validation / evidence

2026-12-22 | Review checkpoint; G3 still open.

## P-009 (proposed prompt register, v0.1)
- Baseline: CAN-03-01 owner accepted; feature/can-03-01-engine-foundation at 220be7d9677f5c1587dcb95ea28d1cb8425b1104, main remains d4d0212b0ced29f8bdb17c74a50a2fa1c086bd38.
- Canonical rules v1.0, G2 Approved; GR-001–113. Relevant RUL-03/06/07/09, E-03/05/06/08/10. Task: authoritative turn transitions, draw/take exclusivity, discard ends turn, card ownership/conservation and atomic rejection. Preserve UI and Sites First.
- Advanced model class; estimated 2–5 AI cycles; actual measured credits/EUR unavailable; no new paid resources.
- Deliverable: isolated feature branch, code/test evidence, no deploy/merge. Management documentation once CAN-03 is accepted.

## Mechanics
- `applyAction(state, {type, actorSeat, ...})` is the authoritative pure transition. Valid action returns `{ok:true,state:newState}`. Expected invalid player action returns `{ok:false,code,message,state:originalState}`. Corrupt authoritative state or engine invariant failure throws, rather than silently accepting or changing state.
- SETUP → DRAW (previous setup), DRAW → PLAY via DRAW or TAKE, PLAY → DISCARD (transient within atomic discard) → next player DRAW or ROUND_END. No explicit artificial "finish play" command required. Acquisition is stored as STOCK/PILE, exactly one per turn. ROUND_END carries reason, closing seat (or null for automatic end), and special-black-threes flag, not a computed score.
- DRAW chains mandatory red-three replacement, recycles stock oldest-first from all but the top of the discard pile and preserves red block. If no cards can be used, automatic ending has no closing seat. TAKE is an alternative acquisition; recycling happens when a stock draw/replacement is attempted, not when a legal pile acquisition is chosen.
- TAKE for already-open teams validates minimum pile size, red/black top/block, key physical-ID uniqueness/ownership, set/run/wild key. Mandatory cards move into meld zone; red threes taken from pile exposed without replacement; all remaining acquired cards move to hand. Same-rank set merged and unfinished wild meld completed before starting another. Where both run directions are legal (e.g. 8-9-10), caller chooses explicitly, otherwise infer the sole legal direction. For a required extra wild, caller may identify eligible card from hand or acquired pile. No mandatory TAKE that leaves no legal discard is accepted.
- DISCARD exactly one from own hand or own red-three zone. Red discard sets a three-turn block; each subsequent non-red discard consumes one, new red discard resets. Normal/exceptional closing records terminal cause. Four black threes remaining after legal discard trigger special closing; scoring deferred.
- New structural fields are `turn.acquisition` and `roundEnd`. Construct states through existing factories; there are no deployed saved gameplay states to migrate.

## Deliberate dependencies (CAN-03-03)
Opening-package legality, simultaneous atomic opening+TAKE, optional MELD/ADD_TO_MELD/UNDO, run prepend/extension, general meld validation, opening status finalization, canasta bonuses, scoring, match/round continuation are **not implemented**. They require the next task's rules. The action API fails closed with RULES_PENDING rather than fabricating permissive behavior. Discard in a closed-team state containing pending melds is likewise rejected until opening validation exists. No implied acceptance of these pending GR scenarios.

## T-023 (proposed register entry at CAN-03 gate)
Node v24.24.0, exact baseline package.json; native node:test. Run:
```sh
find src/engine tests/engine -name '*.js' -print0 | xargs -0 -n1 node --check
node --test tests/engine/*.test.js
```
Actual: **61/61 tests PASS**, 37 new + 24 regression, 0 failed, 0 skipped. The new simulation test exercises exactly 5,120 accepted transitions in 64 deterministic rounds (40 draw/discard turns each); every transition checks full invariants and unchanged input. CAN-03-01 regression includes 2,048 initial deals. First development run had 31/32 pass: a block test accidentally started with an undersized pile; corrected fixture and reran the expanded suite successfully.

| Reference | Actual evidence |
|---|---|
| GR-006 | Initial one-card red pile cannot be taken and block stays zero |
| GR-008,009,011,012,013,014,015,017 | Pass: mutually exclusive acquisitions, phase and actor, mandatory red replacement, ownership, duplicate ID rejection |
| GR-010 | Partial: DRAW→DISCARD→next turn; optional meld pending |
| GR-054–068 | Pass: set/run/wild keys, invalid key examples, pile sizes, blocks/covering, acquisition red threes |
| GR-109,112,113 | Pass for key/card-zone outcomes: existing set seven, wild split 7+3, optional neighboring card not used |
| GR-078,079,081–083,105 | Partial: round-end trigger and closing metadata; numerical scores pending |
| GR-095,096 | Pass: oldest-first recycle and red block preserved |
| GR-097,108 | Partial: automatic end and no closing seat; scoring pending |
| GR-016,069–077,080 and other remaining gameplay references | Not completed; no false PASS for deferred opening/undo/prepend/scoring |

Additional tests: ambiguous run direction, mandatory wild supplementation from hand and pile, malformed action payloads, duplicate ID across key/extra/top, closed-team rejection, no legal discard guard, acquisition with stock empty but eligible pile, optional actions fail closed. All reference fixtures contain the full 110-card inventory, with immutable input checks.

## Scope and next step
Seven changed/added files (engine action modules, state metadata, test suite and this report); existing card/setup modules, UI, rule docs and package remain unchanged. No Vite build/lockfile work, browser, deployment or E2E proof. Rollback: revert this additive/feature commit; main untouched.

Next CAN-03-03: implement shared rules and legal MELD, ADD_TO_MELD, UNDO and atomic open+take including §4–8; replace pending guards with validator, add scoring and relevant reference test fixtures. CAN-03-04 will consolidate complete regression GR-001–113 and identify any remaining gaps. G3 requires passed engine tests and owner acceptance, not this checkpoint.
