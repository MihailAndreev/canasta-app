# CAN-03-04 — Engine Regression & Edge-case Tests

22 December 2026 · Review / G3 pending owner acceptance · CAN-03-04
Base: `b72f83d18ad243bcb1a43ea723304bf6e8b042bf` on `feature/can-03-01-engine-foundation`.
Canonical inputs: Game Rules Specification v1.0 and Reference Tests v1.0, Library versions 3, G2 approved.

## Scope
Re-run existing engine tests, audit GR-001–113 traceability, add targeted assertions and deterministic integration simulation. No engine implementation changes, UI, networking, package installation, deployment, merge or rules changes. No new paid external resources; actual AI usage/EUR not measured. Previous branch checkpoint is rollback target (revert the tests/docs-only commit).

## Reproducible verification
Local Node v24.24.0. Retrieved source files and previous tests from GitHub at base SHA; every retrieved file's Git blob SHA matched the tree. No dependencies required.
```sh
find src/engine tests/engine -name '*.js' -print0 | xargs -0 -n1 node --check
node --test tests/engine/*.test.js
```

- Baseline 79/79 PASS.
- Final 90/90 PASS, 0 failures, skips, cancellations or TODO (24 setup, 37 FSM, 18 meld/scoring, 11 regression/integration).
- GR-001–113: 113/113 IDs mapped to passing executable test groups. Not 113 separately counted test invocations. See [traceability](can-03-04-traceability.md).
- 2,048 seeded setups; 5,120 prior draw/discard transitions; 128 N/W bit patterns in each context (12 valid mixed, 9 valid first mixed).
- New simulation: 64 seeds with up to 600 turns each; 61 reach ROUND_END and match independent score oracle, 3 hit the test driver's cap. All checked commands conserve 110 cards, preserve input, and accepted commands leave valid melds. The capped seeds are **not completed-round passes**. Draw/discard recycling and this limited strategy can continue indefinitely; no new termination rule introduced. Not a bot strength/liveness guarantee.
- New accepted command counts: DRAW 3941, TAKE 173, MELD 1180, ADD_TO_MELD 1128, UNDO 528, DISCARD 4114; total 11064. Includes closing/recycling and next-round checks; failed command attempts also check unchanged state but are not included in the counts.
- Added exact settlement component checks (including 7 A: M=140, B=1000, total canasta contribution=1140; C=100 separately), sequential two wild bonuses, opening at discard, no legal discard, rollback & locked Undo, invalid prepend, eight-card direct opening rejection, pile-dependent opening rejection, duplicate/foreign IDs and JSON snapshot Undo, post-canasta extensions, target tie and below-target continuation.
- Initial exploratory integration test incorrectly required every simplistic strategy to finish within a cap. Revised it to explicitly measure completion vs cap and require at least 32 settlements; actual 61. This is a test-driver scope correction, not an engine fix or a hidden failed rule test.

## Remaining checks
No engine defects demonstrated by these runs. This does not prove all possible game states or all sequences. Scenario groups mix isolated checks and full-state actions; traceability does not imply 100% branch coverage. No exhaustive liveness or adversarial network testing. UI, browser, Vite build, real multiplayer, persistence and device tests are outside this task. G3 remains Review, owner decides acceptance; consolidate Dashboard/Governance once G3 accepted, not per task (D-011).
