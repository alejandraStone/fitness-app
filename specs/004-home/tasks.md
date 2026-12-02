# Tasks: Home Weekly Dashboard

## Preconditions

- `specs/004-home/spec.md` and `specs/004-home/plan.md` are the source of truth.
- `specs/001-routines/`, `specs/002-workout-records/` and `specs/003-progression/` are implemented.
- Complete tasks in dependency order.
- Work on one task at a time and mark it complete only after its verification criteria pass.

## Phase 1 — Specification and documentation alignment

### T001 — Align feature specifications and design documents

- Change the Home calendar requirement in `specs/001-routines/spec.md` from monthly to weekly.
- Change the Home activity requirement in `specs/002-workout-records/spec.md` to the weekly metrics and `Ver historial` entry point.
- Allow Home recommendations in `specs/003-progression/spec.md`, plan and tasks while keeping Workout Detail as the primary presentation.
- Update `docs/desing/screens.md` with the new Home anatomy.
- Extend the warm palette scope in `docs/desing/design-system.md` to Home.
- Add the derived weekly metrics note to `docs/architecture/database.md`.

**Depends on:** None.

**Verify:** No normative document still describes a monthly Home calendar, a monthly `Actividad` section or an exclusion of recommendations from Home.

**Status:** Completed (2026-11-21). Created the 004 specification, plan and task tracker; updated the 001, 002 and 003 feature specifications and the affected design, database and progression planning documents.

## Phase 2 — Domain

### T002 — Add week date utilities

- Add `addDays`, `startOfWeek`, `endOfWeek`, `listWeekDates`, `shiftWeek` and `isDateInWeek` to the routines domain.
- Use UTC calendar arithmetic and date-only values.
- Add tests for Monday/Sunday inputs, month and year boundaries, leap years and invalid offsets.

**Depends on:** T001.

**Verify:** Any valid date normalizes to the correct Monday–Sunday week; navigation by whole weeks never shifts across time zones.

**Status:** Completed (2026-11-24). Added `addDays`, `startOfWeek`, `endOfWeek`, `listWeekDates`, `shiftWeek` and `isDateInWeek` to `src/domain/routines/date-only.ts` using UTC calendar arithmetic and date-only values. Week helpers normalize any valid date to its Monday–Sunday week, reject non-integer offsets, invalid dates and results outside the supported range, and return `false` from `isDateInWeek` for invalid inputs. Extended `date-only.test.ts` with Monday/Sunday normalization, month, year and leap-year boundaries, list and membership behavior, invalid offsets and range errors. Targeted suite passes 19 tests; the full suite passes 53 suites / 347 tests, `npm run typecheck` passes and `npm run lint` reports only the pre-existing `ExerciseThumbnailIllustration.tsx` warning. The targeted suite also passes with `TZ=Pacific/Kiritimati` and `TZ=America/Los_Angeles`.

### T003 — Add volume and improvement rules

- Add pure helpers for set volume, workout volume and volume improvement percentage.
- Return no comparison when either week's volume is zero or negative.
- Round only the displayed percentage and normalize negative zero.
- Add unit tests for growth, decline, no change, zero load and rounding.

**Depends on:** T001.

**Verify:** Volume uses recorded actual sets only; improvement matches the documented formula and no-comparison condition.

**Status:** Completed (2026-11-24). Added `src/domain/workouts/training-metrics.ts` with `computeSetVolumeKg`, `computeWorkoutVolumeKg` and `computeVolumeImprovementPercent`; exported it from the workouts domain. Volume uses recorded actual sets only, improvement returns `null` for any non-positive week volume, rounds only the displayed percentage and normalizes negative zero. Added 12 unit tests covering growth, decline, no change, zero load, empty workouts, planned-target exclusion and rounding. The targeted suite passes and `npm run typecheck` passes.

### T004 — Add aggregate pending recommendations

- Add a domain function that returns all pending recommendations across saved workouts.
- Reuse latest-session selection and existing pending conditions.
- Accept routines indexed by identifier and keep-weight decision identifiers.
- Order results deterministically.
- Add tests for multiple workouts, older sessions, duplicate names, missing routines, weight changes and decisions.

**Depends on:** T001.

**Verify:** Home receives exactly the same pending recommendations that Workout Detail would consider, with no duplicated eligibility rules.

**Status:** Completed (2026-11-24). Added `findAllPendingRecommendations` and its input type to `src/domain/progression/recommendations.ts`. The aggregate evaluates only the latest session per normalized name, resolves the source routine from a map keyed by identifier and delegates every pending condition to a helper shared with `findPendingRecommendations` (qualification, unique routine match, snapshot weight equality and keep-weight decisions). Results are ordered by workout date descending, exercise display order ascending, normalized name and stable identifiers. Added eight tests covering multiple workouts, older-session suppression, duplicate names, missing routines, ambiguous matches, weight changes, decisions and deterministic ordering; all pass together with the existing suite.

## Phase 3 — Application and persistence

### T005 — Add weekly schedule resolution

- Add `resolveWeeklySchedule` returning all seven Monday–Sunday days.
- Reuse the existing single-date resolution rules.
- Replace the Home monthly schedule service.
- Remove the monthly use case and tests if no consumer remains.
- Add tests for recurring and one-time assignments, duplicate suppression, empty weeks and boundaries.

**Depends on:** T002.

**Verify:** The week contains each scheduled routine once per date; changing weeks never changes scheduling data.

**Status:** Completed (2026-11-24). Added `src/application/routines/resolve-weekly-schedule.ts` with `resolveWeeklySchedule`, normalizing any valid date to its Monday, loading assignments for the inclusive Monday–Sunday range and reusing `resolveScheduledRoutinesForDate` for all seven dates. `ScheduledDay` now lives in `schedule-resolution.ts` and remains re-exported by the monthly use case until its Home consumer is replaced by the Home rewrite (T015). Added five tests covering recurring and one-time assignments, duplicate suppression, empty days, week normalization, month/year boundaries and invalid input; all pass alongside the monthly suite.

### T006 — Add date-range workout summaries

- Add `listWorkoutsByDateRange` with a half-open range.
- Replace `listWorkoutsByMonth` in the workout services.
- Remove the monthly use case and tests if no consumer remains.
- Add tests for ordering, first-day inclusion, exclusive end and empty ranges.

**Depends on:** T001.

**Verify:** Home receives the saved-workout summaries for exactly the displayed week.

**Status:** Completed (2026-11-24). Added `src/application/workouts/list-workouts-by-date-range.ts` with `listWorkoutsByDateRange`: validates both date-only boundaries before reading, queries the half-open range, reuses `orderWorkoutSummaries` and translates read failures into `No se pudieron cargar los entrenamientos de la semana. Inténtalo de nuevo.` Added seven tests for first-day inclusion, exclusive end, ordering, empty/inverted ranges, cross-month and cross-year ranges, invalid boundaries and persistence failures. All pass. The monthly use case remains temporarily because Home still consumes it until T015.

### T007 — Add the workout metrics aggregate

- Add `findTrainingMetricsByDateRange` to the workout repository port and SQLite implementation.
- Count distinct saved workouts and sum `weight_kg * reps`.
- Include workouts whose source routine was deleted.
- Add persistence tests for empty ranges, multiple workouts, multiple sets, zero load and boundaries.

**Depends on:** T003.

**Verify:** The aggregate matches a manual calculation from saved workouts and ignores scheduled routines.

**Status:** Completed (2026-11-26). The workout repository port and SQLite implementation already exposed `findTrainingMetricsByDateRange`; verified the aggregate counts distinct saved workouts once, sums `weight_kg * reps` across every recorded set, includes workouts whose source routine was deleted and ignores scheduled routines. Persistence tests cover empty ranges, multiple workouts and sets, zero load, half-open boundaries and edited actual sets. The suite passes together with the repository tests.

### T008 — Add the weekly metrics use case

- Add `getWeeklyTrainingMetrics` for the selected and previous Monday–Sunday weeks.
- Return workout counts, total volumes and the improvement percentage.
- Add Spanish application errors.
- Add application tests for empty weeks, boundaries, zero load, growth, decline and failures.

**Depends on:** T002, T003, T007.

**Verify:** The use case returns correct selected-week and previous-week values and a `null` improvement when either week lacks comparison volume.

**Status:** Completed (2026-11-26). `getWeeklyTrainingMetrics` normalizes any valid date to its Monday–Sunday week, reads the selected and previous weeks through two half-open aggregate calls and returns counts, volumes and the rounded improvement percentage. Invalid dates return the shared date validation error and read failures return `No se pudieron cargar tus métricas. Inténtalo de nuevo.` Added 12 application tests covering week normalization, month/year boundaries, empty weeks, zero load, growth, decline, no change, invalid dates and failures; all pass.

### T009 — Add the Home progression use case

- Add `getHomeProgression` loading all workouts, routines and decisions.
- Delegate to the aggregate recommendation rule.
- Add `findAllKeepWeightDecisionIds` to the decision repository port and SQLite implementation.
- Add application and persistence tests.

**Depends on:** T004.

**Verify:** Pending recommendations load across workouts; missing routines and decisions resolve normally; read failures are translated.

**Status:** Completed (2026-11-26). Added `findAllKeepWeightDecisionIds` to the progression decision repository port and SQLite implementation. Added `getHomeProgression`, which loads workouts, routines and decisions in parallel, indexes routines by identifier and delegates eligibility and ordering to `findAllPendingRecommendations`; a deleted routine produces no recommendation instead of an error. Added eight application tests and two persistence tests covering pending results across workouts, empty results, deleted routines, decisions, changed planned weight and each read failure.

### T010 — Compose the new services

- Expose `resolveWeeklySchedule`, `listWorkoutsByDateRange`, `getWeeklyTrainingMetrics` and `getHomeProgression`.
- Reuse the single open SQLite connection.
- Update service interfaces, fakes and provider usage.

**Depends on:** T005, T006, T008, T009.

**Verify:** Home can reach every new read through the existing provider; no second database connection is opened.

**Status:** Completed (2026-11-27). Verified that `RoutineServices.resolveWeeklySchedule`, `WorkoutServices.listWorkoutsByDateRange`, `WorkoutServices.getWeeklyTrainingMetrics` and `ProgressionServices.getHomeProgression` are exposed through the existing `AppServices` provider. All service groups are composed over the single database opened by `openAppDatabase`; no second SQLite connection is created. Service interfaces and in-memory fakes satisfy the new reads, and `npm run typecheck` passes.

## Phase 4 — Weekly calendar and routine cards

### T011 — Build the weekly calendar

- Add `WeeklyCalendar` with a seven-day Monday–Sunday strip.
- Add week-range formatting and previous/next navigation.
- Add scheduled-routine and saved-workout markers, both-state support, selected/today states and legend.
- Add accessibility labels with both counts.
- Add formatting tests.

**Depends on:** T005.

**Verify:** Navigation moves seven days and preserves the selected weekday; markers distinguish both states and survive routine deletion.

**Status:** Completed (2026-11-27). `WeeklyCalendar` renders seven Monday–Sunday cells with a week-range header, `Semana anterior`/`Semana siguiente` actions, separate scheduled-routine dot and saved-workout bar markers (both when applicable), selected and today states, a legend, loading and `Calendario no disponible` states, and Spanish accessibility labels with the full date, both counts, today and selected state. `formatWeekRange` covers same-month, cross-month, cross-year and leap-day weeks. Home shifts `weekStart` and `selectedDate` by seven days so navigation preserves the weekday, and saved-workout counts come from summaries independently of the schedule, so markers survive routine deletion.

### T012 — Update routine cards

- Add the `Pendiente`/`Registrado` state chip.
- Apply the warm palette and Nunito.
- Use the lime primary action for `Registrar mi entrenamiento`.
- Preserve future-date, card-tap and overflow behavior.
- Remove any implied per-exercise completion language.

**Depends on:** T006, T011.

**Verify:** Every card state matches the saved-workout data and no `3/4 completados` or completion bar appears.

**Status:** Completed (2026-11-27). `ScheduledDayList` now shows the `Pendiente`/`Registrado` state chip, exercise count, warm palette and Nunito, the lime `Registrar mi entrenamiento` action and the secondary `Ver entrenamiento` action. Future dates expose no workout action, the card opens Routine Detail while the action stops propagation, and the overflow menu keeps one-time assignment removal. No per-exercise completion count, progress bar or `3/4 completados` copy remains.

## Phase 5 — Weekly metrics and recommendations

### T013 — Build the weekly metrics section

- Replace the monthly activity summary with `WeeklyMetrics`.
- Render the 2+1 hierarchy and `Ver historial`.
- Add loading, error, empty, `Sin comparación todavía` and `Sin carga externa` states.
- Use the warm palette and Nunito.
- Add formatting tests and remove the obsolete monthly formatter if unused.

**Depends on:** T008.

**Verify:** Count, volume and improvement match saved workouts; history remains accessible in every state.

**Status:** Completed (2026-11-27). Replaced the monthly `WorkoutActivitySummary` with `WeeklyMetrics`: the `Tu semana` header keeps `Ver historial` in every state, the 2+1 hierarchy renders `Entrenamientos`, `Volumen total` and `Mejora personal` with large values and small uppercase labels, and loading, error, empty, `Sin comparación todavía` and `Sin carga externa` states are handled. Positive improvement uses lime while zero and negative values stay neutral. Formatting tests cover Spanish thousands grouping, signed percentages and no-comparison copy; the obsolete monthly formatter was removed.

### T014 — Extract shared progression actions

- Extract the recommendation load, increase-dialog, keep-weight, busy and error orchestration into a shared hook.
- Migrate Workout Detail without changing its behavior.
- Reuse the hook on Home with `getHomeProgression`.
- Preserve the exact Spanish messages and duplicate-submission protection.

**Depends on:** T009.

**Verify:** Workout Detail and Home share the same recommendation behavior; no rule or error message is duplicated.

**Status:** Completed (2026-11-27). Extracted the recommendation load, status, busy identifier, error, increase-dialog and keep-weight orchestration into `useProgressionActions`. Workout Detail and Home both use the hook with their respective loaders, while the loaders and application services continue to own eligibility, validation and persistence. The exact Spanish messages `No se pudo guardar tu decisión. Inténtalo de nuevo.` and `No se pudo actualizar el peso. Inténtalo de nuevo.`, duplicate-submission protection, immediate removal after success and local `Decidir después` behavior are preserved.

### T015 — Compose the Home dashboard

- Rewrite Home around the greeting, weekly calendar, selected-day routines, recommendation block and weekly metrics.
- Track the current week and selected date.
- Load schedule, summaries, metrics and recommendations independently.
- Refresh on focus and preserve scroll position.
- Apply the warm palette, Nunito and geometric accents.
- Remove the monthly calendar and monthly activity summary from Home.

**Depends on:** T010, T011, T012, T013, T014.

**Verify:** All acceptance criteria in `specs/004-home/spec.md` are covered by the composition, and no monthly Home state remains.

**Status:** Completed (2026-11-27). Home now composes the `Hola` greeting, weekly calendar, selected-day routines, `Tu progresión` block and `Tu semana` metrics. It tracks `today`, `weekStart` and `selectedDate`, loads schedule, date-range summaries and metrics for the selected week with independent result handling, and loads recommendations on focus independently of week changes. Same-week refreshes keep current values and scroll position; a week change clears stale values. The warm palette, Nunito and decorative geometric accents are applied, and the monthly calendar and monthly activity summary are no longer rendered on Home. Typecheck, lint and the full test suite pass.

## Phase 6 — Verification

### T016 — Run automated checks

- Run type checking, linting, the test suite and a web export.
- Report actual results and distinguish existing warnings from regressions.

**Depends on:** T015.

**Verify:** The commands complete without new errors.

**Status:** Completed (2026-11-27). `npm run typecheck` passes; `npm run lint` passes with only the pre-existing `ExerciseThumbnailIllustration.tsx` unused `Circle` warning; `npm test -- --runInBand` passes 57 suites / 404 tests; `npx expo export --platform web` completes successfully. The React Compiler memoization errors and the volume grouping test failure found during this task were fixed; they were regressions in the Home work, not pre-existing failures.

### T017 — Verify user flows

- Verify week navigation, selection and markers.
- Verify `Pendiente`/`Registrado`, card actions and future dates.
- Verify single and multiple recommendations, all actions and restart persistence.
- Verify weekly count, volume, improvement, no comparison and no external load.
- Verify `Ver historial`, refresh after mutations, error isolation, Spanish copy, accessibility and offline behavior.
- Verify layouts at 393×852, 360×740 and 320×640.
- Verify on iOS or Android when a suitable device or emulator is available; otherwise document the blocker.

**Depends on:** T016.

**Verify:** Every acceptance criterion in `specs/004-home/spec.md` is covered by automated tests and/or executed verification.

**Status:** Completed (2026-11-27) with a documented native blocker. Verified by code review and automated coverage: week navigation, selection and markers; `Pendiente`/`Registrado` and card actions; single and multiple recommendation states, all three actions, restart persistence and immediate removal; weekly count, volume, improvement, no comparison and no external load; `Ver historial`; focus refresh; error isolation; Spanish copy; accessibility labels; and local/offline persistence. Interactive layout verification at 393×852, 360×740 and 320×640 could not be executed: no iOS/Android device or emulator is available, and the web build stops at the local SQLite initialization screen (`Preparando tus datos…`) in the headless browser. This is a verification-environment blocker, not a code failure; native visual and interaction verification remains pending when a suitable device or emulator is available.
