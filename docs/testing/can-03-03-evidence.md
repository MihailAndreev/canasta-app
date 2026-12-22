# CAN-03-03 — Melds, opening, canastas and scoring

22 December 2026 · Review · P-010 v0.1 · T-024 proposed for the CAN-03 review

Base commit `a4b9df52ed37231c6b5190062b11fbec6da84291`, accepted CAN-03-02. Rules v1.0 G2, sections 4–10, GR-001 through GR-113. Advanced class, 3–6 AI cycles planned. Credits and EUR unmeasured. Changes limited to pure engine, tests and technical evidence.

## Command contract

Use applyAction with actorSeat and type. Each example uses physical IDs in final meld order.

- MELD takes meld with kind SET, RUN or WILD_ONLY and cards. Run direction follows the first natural ranks. A same-rank set is extended in place.
- ADD_TO_MELD takes meldId, cardIds and optional side END or PREPEND. PREPEND requires the run created by this turn's TAKE, with the top on the starting side. Select cards in their final order. When two hand cards form an alternative key, choose that key and extend normally. A maximum of one pre-acquisition hand card may be prepended across commands.
- UNDO restores the state just after acquisition, including the original hand order. The private snapshot contains historical references only. Never expose the authoritative turn or stock to other players.
- TAKE for a closed team takes openingPackage, an ordered array of meld specifications. The package must independently qualify before consuming a separate key. The transaction retains the qualifying points independently of later pile additions. Invalid commands leave the original state unchanged.
- DISCARD finalizes a qualifying opening. ROUND_END automatically adds one settlement per team. roundEnd.scores records M, H, B, R, K, C, delta, before and after. Repeated settleRound calls are idempotent. nextRound accepts a fresh ordered deck, rotates the dealer and carries scores forward. Ties at or above 10,000 give both teams 150 via the normal top threshold. A match winner prevents another round.

## Verification

Node v24.24.0, no dependencies added. Run from repository root.

```sh
find src/engine tests/engine -name '*.js' -print0 | xargs -0 -n1 node --check
node --test tests/engine/*.test.js
```

79 passing tests, zero failed or skipped. The suite contains 24 setup tests, 37 turn tests and 18 new grouped tests. The turn tests now check actual command rejection codes and final scores instead of temporary pending guards. Three old exact-object assertions initially failed on the new score fields. They now verify all prior terminal metadata alongside separate score tests.

- Exhaustive enumeration of 128 seven-position patterns against the 12 mixed patterns in section 4.3, including 9 legal opening patterns.
- Opening boundaries, 55 vs 60, 150 across melds, direct 35-point canasta vs incremental 3+4, atomic TAKE rollback and locked undo.
- Both prepend directions, optional hand and pile contributions, distinct physical copies, wild sequencing, extension and one-time bonuses.
- Signed examples −350 and +780, black-three penalties, ±2000 with separate closing bonus, red-three ownership, ties and continuation.
- Regression includes 2,048 deals and 5,120 draw/discard transitions.

Test headings group related references. Individual rule functions and full-state actions have different coverage. CAN-03-04 still needs a scenario-by-scenario coverage audit and regression run before G3. No UI, Vite build, multiplayer, deployment or device checks. Roll back by reverting this feature commit.
