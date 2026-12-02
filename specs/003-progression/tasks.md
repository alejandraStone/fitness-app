# Tasks: Progression

## Preconditions

- `specs/003-progression/spec.md` and `specs/003-progression/plan.md` are the source of truth.
- Workout Records from `specs/002-workout-records/` is implemented.
- Complete tasks in dependency order.
- Work on one task at a time and mark it complete only after its verification criteria pass.

## Phase 1 — Domain

### T001 — Define progression models and decision repository port

- Define `ProgressionRecommendation` with the workout exercise identifier, exercise name, actual repetitions and planned maximum.
- Define the keep-weight decision repository port.
- Add the public progression domain exports.
- Keep the module independent of React Native and SQLite.

**Depends on:** None.

**Verify:** The model contains only fields required by the recommendation card and decision persistence; no recommendation copy is persisted.

**Status:** Completed (2026-11-12). Added `src/domain/progression/models.ts`, `progression-decision-repository.ts` and `index.ts`.

### T002 — Implement recommendation rules

- Qualify exercises with positive planned weight, exactly the planned number of sets and every set at or above the planned maximum.
- Select the latest session per normalized exercise name.
- Use the existing workout recency ordering and duplicate-name tie-breaking.
- Apply routine existence, unique normalized-name matching, exact planned-weight equality and keep-weight decisions.
- Reuse `normalizeExerciseName` and export the workout recency helper.

**Depends on:** T001.

**Verify:** A newer non-qualifying session suppresses an older recommendation; duplicate or missing routine matches hide the recommendation; restoring the snapshot weight restores eligibility.

**Status:** Completed (2026-11-12). Added `src/domain/progression/recommendations.ts` and exported `isMoreRecentWorkout` from the workouts domain.

### T003 — Add domain tests

- Cover qualification boundaries, zero weight, set-count mismatch, latest-session ordering, normalization, duplicate names, routine matching, weight equality, keep-weight suppression and restored eligibility.

**Depends on:** T002.

**Verify:** Domain tests pass without UI or SQLite dependencies.

**Status:** Completed (2026-11-12). `src/domain/progression/recommendations.test.ts` passes 17 tests.

## Phase 2 — Persistence

### T004 — Add keep-weight decision migration

- Add append-only migration version 4 named `add_progression_keep_weight_decisions`.
- Create the decision table keyed by `workout_exercise_id`, with a decision timestamp and cascading foreign key.
- Update migration tests and expected schema.

**Depends on:** T001.

**Verify:** A new database migrates to version 4; the table exists with the expected columns and foreign key.

**Status:** Completed (2026-11-12). Migration v4 added; migration tests cover the schema, version, foreign key and cascade behavior.

### T005 — Add complete workout reads

- Add `WorkoutRepository.findAll`.
- Implement ordered complete workout reads in `SqliteWorkoutRepository`.
- Update existing in-memory repository fakes.
- Add repository tests for ordering and completeness.

**Depends on:** T002.

**Verify:** `findAll` returns every workout with ordered exercises and sets, ordered by date, save timestamp and identifier.

**Status:** Completed (2026-11-12). `findAll` implemented with `date DESC, saved_at DESC, id ASC`; all workout repository fakes updated; ordering and completeness covered by tests.

### T006 — Implement decision persistence

- Implement `SqliteProgressionDecisionRepository`.
- Read decision identifiers scoped to one workout.
- Save decisions idempotently with a timestamp.
- Add persistence tests for scoping, duplicate writes, edit preservation, cascade deletion and restart.

**Depends on:** T004.

**Verify:** A decision survives a restart, is not duplicated and disappears only with its workout.

**Status:** Completed (2026-11-12). Added `SqliteProgressionDecisionRepository` and repository tests for scoping, idempotency, edit preservation, cascade deletion and file-backed restart.

## Phase 3 — Application and composition

### T007 — Implement progression read use case

- Load all saved workouts, the source routine and decision identifiers.
- Delegate eligibility to the domain.
- Return recommendations or a non-blocking load failure.

**Depends on:** T002, T005, T006.

**Verify:** Eligible workouts return recommendations; missing routine, missing matches, weight changes, newer sessions and decisions return no recommendations; read failures are translated.

**Status:** Completed (2026-11-12). Added `get-workout-progression.ts` with eligibility, missing-routine, weight-change, newer-session, decision and read-failure coverage.

### T008 — Implement keep-current-weight use case

- Persist the decision with the current timestamp.
- Return the exact Spanish failure message on persistence failure.
- Add application tests.

**Depends on:** T006.

**Verify:** A successful decision is persisted; a failed decision returns the documented message without exposing storage details.

**Status:** Completed (2026-11-12). Added `keep-current-weight.ts`; tests assert success persistence and the exact Spanish failure message.

### T009 — Compose progression services

- Add `ProgressionServices` and `createProgressionServices`.
- Extend `AppServices` and expose `useProgressionServices`.
- Reuse the single open SQLite connection.

**Depends on:** T007, T008.

**Verify:** Workout Detail can reach progression operations through the provider; no second database connection is opened.

**Status:** Completed (2026-11-12). Added `src/composition/progression-services.ts`, extended `AppServices` and exposed `useProgressionServices` from the existing provider.

## Phase 4 — Presentation

### T010 — Build recommendation card

- Add the recommendation card in `src/features/progression`.
- Render the title, message, recommendation rows, card-level `Revisar peso` and per-row `Mantener peso`.
- Use the sage support surface, existing shared components and 44-pixel touch targets.
- Add busy and error states.
- Add formatting and accessibility helper tests.

**Depends on:** T003.

**Verify:** The card matches the approved copy, hides when empty, exposes accessible row labels and shows the exact persistence error.

**Status:** Completed (2026-11-12). Added the card, formatting helpers and helper tests; actions use shared `AppButton` with 44-pixel content height.

### T011 — Integrate Workout Detail

- Add an optional progression card slot to `WorkoutDetailView`.
- Load recommendations on focus and hide the card while refreshing.
- Open Routine Detail from `Revisar peso`.
- Persist `Mantener peso`, remove the row immediately and prevent duplicate submissions.
- Keep Workout Detail usable when recommendation evaluation fails.

**Depends on:** T009, T010.

**Verify:** The card appears only between the summary and `Ejercicios`; no other screen changes; stale recommendations are not shown after routine or workout edits.

**Status:** Completed (2026-11-12). Added the optional card slot and wired Workout Detail to reload on focus, clear stale state, persist decisions, handle failures and open Routine Detail. Refresh behavior updated on 2026-11-27: the block remains visible during a same-surface refresh and is replaced when the new result arrives; see FR-04.

## Phase 5 — Documentation and verification

### T012 — Update documentation

- Update `docs/architecture/database.md` with the decision table and derived-data clarification.
- Update `docs/desing/screens.md` with the Workout Detail recommendation card.
- Update `docs/desing/design-system.md` with the card presentation.

**Depends on:** T011.

**Verify:** Documentation matches the implemented schema and UI behavior; no out-of-scope screens are documented as implemented.

**Status:** Completed (2026-11-12). Updated the database, screens and design-system documents, including the decision table, card placement, actions and advisory styling.

### T013 — Run automated checks

- Run type checking, linting, the test suite and a web export.
- Report actual results and distinguish existing warnings from regressions.

**Depends on:** T011, T012.

**Verify:** The commands complete without new errors.

**Status:** Completed (2026-11-12). `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` (52 suites / 331 tests) and `npx expo export --platform web` all completed successfully. No lint warnings were reported.

### T014 — Verify user flows

- Verify the final composition for one recommendation, multiple recommendations, no recommendations and incomplete exercise data.
- Verify `Mantener peso` persistence, `Aumentar peso` manual entry and validation, `Decidir después` collapse, workout-edit recalculation and routine deletion.
- Verify exercise cards, sticky `Finalizar` navigation, Spanish copy, accessibility labels and offline behavior.
- Run the web verification at 393×852 and responsive checks at 360×740 and 320×640.
- Verify on iOS or Android when a suitable device or emulator is available; otherwise document the blocker.

**Depends on:** T013.

**Verify:** Every acceptance criterion in `specs/003-progression/spec.md` is covered by automated tests and/or executed verification.

**Status:** Partially completed (2026-11-16). Automated coverage passes (53 suites / 339 tests). Interactive Chrome verification at 393×852 covered the single-card, multi-row, zero-recommendation, incomplete-set, dialog validation, keep-weight, increase-weight, postpone, collapsed/expanded and final-navigation flows. Layouts at 360×740 and 320×640 have no horizontal overflow. Native iOS/Android verification remains blocked because no emulator or connected device is available in this environment.

## Phase 6 — Workout Detail redesign

### T015 — Redesign Workout Detail and add manual weight increase

- Replace the previous summary composition with the warm celebratory hero, illustrated backdrop, in-screen header, blush statistics strip, date and sticky `Finalizar` action.
- Present a single recommendation as the full trophy card; present multiple recommendations with one compact header and separate expandable rows. Omit the block entirely when no recommendation is pending.
- Add `Aumentar peso` through a manual-entry dialog, plus `Mantener peso` and `Decidir después`.
- Update the current routine exercise through the existing `saveRoutineExercise` use case without changing historical snapshots.
- Convert exercise results into white expandable cards with thumbnail, planned sets/reps, used weight, factual completion pill, note and per-set results. Do not repeat recommendation actions in exercise cards.
- Add `routineExerciseId` and `plannedWeightKg` to the derived recommendation model.
- Add the `outline` and `dark` button variants, Nunito font tokens and bundled weights, and original SVG illustrations.
- Add `react-native-svg` `15.16.0` and the SIL OFL 1.1 license file.
- Update the progression spec, plan, PRD and design documents.

**Depends on:** T011.

**Verify:** All composition states render coherently; the manual weight increase validates and persists correctly; no snapshot, schema or algorithm rule changes; existing actions still work.

**Status:** Completed (2026-11-16). Implemented the final celebratory composition, illustrations, typography, single-card/multi-row progression states, manual increase dialog and exercise cards. `npm test -- --runInBand` passes 53 suites / 339 tests; `npm run typecheck` and `npm run lint` pass. Web verification is complete. Native visual verification remains blocked under T014 because no emulator or connected device is available.

**Design revision (2026-11-18):** Workout Detail now uses the screen-scoped beige, cream, lime, lavender and sky-blue palette documented in `docs/desing/design-system.md` §3. The composition and behavior are unchanged; the backdrop, hero, statistics strip, progression block, dialog, exercise cards and illustrations were recolored, and the global application palette remains untouched. `npm test -- --runInBand` passes 53 suites / 339 tests; `npm run typecheck` and `npm run lint` pass. Web visual verification was completed at 390×1400 with a temporary mock route covering the single-recommendation, multi-recommendation, expanded-recommendation, expanded-exercise and weight-dialog validation-error states; the route was removed afterwards and no data was persisted. Native visual verification remains blocked under T014 because no emulator or connected device is available.

## Phase 7 — Home recommendations

### T016 — Add aggregate Home recommendations

- Add `findAllPendingRecommendations` to the progression domain.
- Add `getHomeProgression` and `findAllKeepWeightDecisionIds`.
- Expose `getHomeProgression` through the existing progression services.
- Reuse `ProgressionSection` and `IncreaseWeightDialog` on Home.
- Extract the shared progression action orchestration into a reusable hook and migrate Workout Detail without behavior changes.
- Do not add a second recommendation algorithm or persisted recommendation state.

**Depends on:** T015, `specs/004-home/plan.md` T009.

**Verify:** Home shows exactly the same pending recommendations as Workout Detail; all three actions behave identically; the block is omitted when none are pending.

**Status:** Pending.

### T017 — Verify Home recommendation behavior

- Verify single and multiple recommendation states on Home.
- Verify `Aumentar peso`, `Mantener peso` and `Decidir después`, including restart persistence and immediate removal.
- Verify recommendation refresh after workout and routine edits.
- Verify that Home remains usable when evaluation fails and that no recommendation content appears on excluded screens.

**Depends on:** T016.

**Verify:** AC-14 and AC-15 in `specs/003-progression/spec.md` pass, and Workout Detail behavior is unchanged.

**Status:** Pending.
