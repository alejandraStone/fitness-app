# Implementation Plan: Home Weekly Dashboard

## 1. Technical Approach

- Follow `docs/architecture/overview.md`, `docs/architecture/database.md`, `docs/architecture/frontend.md`, `docs/desing/screens.md` and `docs/desing/design-system.md`.
- Treat `specs/004-home/spec.md` as the Home composition contract and keep scheduling, workout and recommendation rules in their existing feature modules.
- Add only the domain and application capabilities required by the weekly dashboard: week date utilities, weekly schedule resolution, weekly workout metrics and an aggregate read of pending recommendations.
- Do not add a database migration. Weekly metrics are derived from saved workouts; recommendations remain derived and keep-weight decisions remain the only persisted progression state.
- Reuse `ProgressionSection`, `IncreaseWeightDialog`, `AppButton`, the existing warm palette and Nunito tokens. Do not add a UI, chart, calendar or state-management dependency.
- Keep the global violet Paper theme. Home uses the warm palette through existing tokens and, where needed, the existing scoped Paper theme for the weight dialog.
- Keep code, identifiers, comments and tests in English. Every user-facing message is in Spanish.

## 2. Architecture

### 2.1 Domain

#### Week utilities

Extend `src/domain/routines/date-only.ts` with date-only week helpers:

- `addDays(date, offset): DateOnly`
- `startOfWeek(date): DateOnly`
- `endOfWeek(date): DateOnly`
- `listWeekDates(weekStart): DateOnly[]`
- `shiftWeek(weekStart, offset): DateOnly`
- `isDateInWeek(date, weekStart): boolean`

Rules:

- Weeks start on Monday and end on Sunday.
- Arithmetic uses UTC calendar components only. Do not parse `DateOnly` through local time.
- `startOfWeek` normalizes any valid date to its Monday.
- `shiftWeek` moves by whole weeks and rejects non-integer offsets.
- Results outside the supported `0000`–`9999` range are errors.

Add unit tests for Monday and Sunday inputs, month boundaries, year boundaries, leap years and invalid values.

#### Weekly metric rules

Add `src/domain/workouts/training-metrics.ts`:

- `computeSetVolumeKg(set): number` returning `weightKg * reps`.
- `computeWorkoutVolumeKg(workout): number`.
- `computeVolumeImprovementPercent(currentVolumeKg, previousVolumeKg): number | null`.

Rules:

- Volume uses recorded actual values only.
- Improvement returns `null` when `currentVolumeKg <= 0` or `previousVolumeKg <= 0`.
- Improvement is rounded to the nearest whole percentage.
- Normalize `-0` to `0`.
- Do not round the underlying volume before comparison; round only the displayed percentage.

Add unit tests for empty sets, zero weight, multiple sets, positive growth, decline, no change, either volume zero and rounding boundaries.

#### Aggregate pending recommendations

Extend `src/domain/progression/recommendations.ts` with:

- `findAllPendingRecommendations({ workouts, routinesById, keepWeightDecisionIds }): ProgressionRecommendation[]`

Implementation:

- Reuse `selectLatestExerciseSessions` and the existing `findPendingRecommendations` rules. Do not duplicate qualification, latest-session, routine-matching, weight-equality or keep-weight logic.
- Evaluate only the latest session per normalized exercise name.
- Resolve the source routine from `routinesById`.
- Return recommendations ordered deterministically: workout date descending, then workout exercise display order ascending, then normalized exercise name ascending.
- Return an empty array when no recommendation is pending.

Add unit tests for multiple pending exercises across workouts, older-session suppression, duplicate normalized names, missing routines, ambiguous routine matches, weight changes, keep-weight decisions and deterministic ordering.

#### Decision repository port

Extend `src/domain/progression/progression-decision-repository.ts` with:

- `findAllKeepWeightDecisionIds(): Promise<WorkoutExerciseId[]>`

This read supports the aggregate Home evaluation without issuing one query per workout.

### 2.2 Application

#### Weekly schedule

Create `src/application/routines/resolve-weekly-schedule.ts`:

- `resolveWeeklySchedule(weekStart, dependencies)`.
- Normalize the input to the Monday of its week.
- Load routines and assignments for the Monday–Sunday range.
- Reuse `resolveScheduledRoutinesForDate` for each of the seven dates.
- Return all seven `ScheduledDay` entries, including days with an empty `routines` array, so the week strip and selected-day lookup have a complete, stable shape.
- Return `{ ok: true, days }` or `{ ok: false, errors }`.

Replace the Home use of `resolveMonthlySchedule` with this use case. Remove the monthly use case and its tests if no remaining consumer exists; keep the shared single-date resolution rules untouched.

Add tests for recurring and one-time assignments, duplicate suppression, empty weeks, month/year boundaries and invalid input.

#### Workout summaries for a date range

Create `src/application/workouts/list-workouts-by-date-range.ts`:

- Validate the start date and the exclusive end date.
- Return saved-workout summaries whose dates fall in `[startDate, endDateExclusive)`.
- Reuse the existing summary ordering.

Replace `listWorkoutsByMonth` in `WorkoutServices` with `listWorkoutsByDateRange`. The Home selected week uses the Monday-to-next-Monday range. Remove the monthly use case and its tests if no remaining consumer exists.

#### Weekly training metrics

Create `src/application/workouts/get-weekly-training-metrics.ts`:

- Normalize the input to the Monday of the selected week.
- Load the selected week and the immediately previous week through one repository aggregate read per week, or a combined aggregate read if that stays simple.
- Return:

```ts
interface WeeklyTrainingMetrics {
  weekStart: DateOnly;
  weekEnd: DateOnly;
  workoutCount: number;
  totalVolumeKg: number;
  previousWeekWorkoutCount: number;
  previousWeekVolumeKg: number;
  improvementPercent: number | null;
}
```

Rules:

- `workoutCount` and `totalVolumeKg` describe the selected week.
- `previousWeek*` values describe the immediately previous Monday–Sunday week.
- `improvementPercent` comes from `computeVolumeImprovementPercent`.
- A selected or previous week with no workouts or zero volume produces `null`.
- Invalid dates and repository failures return a Spanish application error; do not expose storage details.

Add tests for empty weeks, both week boundaries, adjacent weeks, multiple workouts, zero-load workouts, edited workouts, deleted source routines, growth, decline, no change and invalid input.

#### Home pending recommendations

Create `src/application/progression/get-home-progression.ts`:

- Load all saved workouts through `WorkoutRepository.findAll()`.
- Load all routines through `RoutineRepository.findAll()` and index them by identifier.
- Load all keep-weight decision identifiers through the new repository read.
- Delegate to `findAllPendingRecommendations`.
- Return `{ ok: true, recommendations }` or `{ ok: false, errors }`.
- Treat a missing routine as a normal resolution condition, not a load failure.

Add tests with in-memory fake repositories for pending results, empty results, missing routines, decisions and read failures.

#### Errors

Add Spanish application errors for the new reads:

- Weekly schedule failures reuse the existing planning message `No se pudo cargar tu planificación.`
- Weekly metrics failures use `No se pudieron cargar tus métricas. Inténtalo de nuevo.`
- Home recommendation read failures remain non-blocking; the block is omitted and Home stays usable.
- Do not expose repository or SQLite messages.

### 2.3 Persistence

Add to `WorkoutRepository` and `SqliteWorkoutRepository`:

- `findTrainingMetricsByDateRange(startDate, endDateExclusive): Promise<{ workoutCount: number; totalVolumeKg: number }>`

Implementation:

- Keep the SQL inside the Data layer.
- Count distinct saved workouts in the half-open date range.
- Sum `weight_kg * reps` across all sets belonging to those workouts.
- Use `COALESCE` so an empty range returns `0` volume.
- Include workouts whose source routine no longer exists.
- Do not count scheduled routines or planned targets.

Add persistence tests for empty ranges, one and multiple workouts, multiple sets, zero-weight sets, half-open boundaries and workouts with deleted routines.

Implement `findAllKeepWeightDecisionIds()` in `SqliteProgressionDecisionRepository` with a single read of the decision table. Add tests for empty, multiple and scoped decisions.

No migration is required. Update in-memory repository fakes and existing repository tests for the new methods.

### 2.4 Composition

Update the existing service factories over the same open database connection:

- `RoutineServices.resolveWeeklySchedule` replaces `resolveMonthlySchedule`.
- `WorkoutServices.listWorkoutsByDateRange` replaces `listWorkoutsByMonth`.
- `WorkoutServices.getWeeklyTrainingMetrics` is added.
- `ProgressionServices.getHomeProgression` is added.

Do not open a second SQLite connection. Keep the existing provider and database-initialization error handling.

### 2.5 Presentation

#### Weekly calendar

Create `src/features/scheduling/WeeklyCalendar.tsx`:

- Seven Monday-to-Sunday cells with short weekday label and day number.
- Week-range header with `Semana anterior` and `Semana siguiente` icon actions.
- `formatWeekRange` helper in `src/entities/calendar/format.ts`.
- Scheduled-routine marker and saved-workout marker with different shapes.
- Both markers when both states exist.
- Selected day on a lime surface with dark brown content.
- Today outline when it is not selected.
- Legend below the strip.
- Loading indicator and `Calendario no disponible` state.
- Accessibility labels with the full date, routine count, saved-workout count and selected state.
- No fixed six-week grid and no monthly navigation.

Add formatting tests for same-month, cross-month and cross-year week ranges.

Keep `MonthlyCalendar` as the date picker used by routine duplication (S3). Do not extend its schedule variant for Home.

#### Routine cards

Update `src/features/scheduling/ScheduledDayList.tsx`:

- Use warm palette tokens and Nunito.
- Add the `Pendiente` / `Registrado` state chip.
- Use the lime `summaryAction` variant for `Registrar mi entrenamiento`.
- Keep `Ver entrenamiento` as a secondary action.
- Keep no action for future dates.
- Keep card tap opening Routine Detail and the action not triggering the card.
- Keep the overflow menu and one-time assignment removal.
- Remove any visual language that implies per-exercise completion.
- Keep the empty state and `Añadir` behavior.

#### Weekly metrics

Replace `src/features/workout-history/WorkoutActivitySummary.tsx` with `WeeklyMetrics.tsx`:

- Section header `Tu semana` with `Ver historial`.
- Two primary tiles: `Entrenamientos` and `Volumen total`.
- One full-width secondary tile: `Mejora personal`.
- Large numeric values, small uppercase labels and short sublabels.
- `Sin comparación todavía` when applicable.
- `Sin carga externa` when the week has workouts but no external load.
- Spanish empty message when the week has no workouts.
- Positive improvement uses lime; zero and negative use neutral brown. Never red.
- Loading, error and retry states; `Ver historial` remains available.
- Accessibility labels include the metric, value and comparison period.

Add formatting helpers and tests for counts, volume, signed percentages and no-comparison copy. Remove `formatWorkoutActivityCount` if it has no remaining consumer.

#### Recommendation reuse

Reuse `src/features/progression/ProgressionSection.tsx` and `IncreaseWeightDialog.tsx` on Home.

Extract the recommendation action orchestration currently in `src/app/workouts/[id]/index.tsx` into a shared hook, for example `src/features/progression/useProgressionActions.ts`:

- Accept a recommendation loader.
- Own status, recommendations, loading, error, busy identifier and increase-dialog state.
- Reuse `keepCurrentWeight` and `saveRoutineExercise` exactly as Workout Detail does.
- Remove a recommendation immediately after a successful action.
- Preserve the exact Spanish error messages and retry behavior from `specs/003-progression/spec.md`.
- Prevent duplicate submissions.

Migrate Workout Detail to the hook without changing its behavior. Home uses the same hook with `getHomeProgression`. Do not duplicate recommendation rules or action validation in the Home route.

#### Home composition

Rewrite `src/app/(tabs)/index.tsx` around the weekly dashboard:

1. `Hola` greeting.
2. Weekly calendar strip and legend.
3. Selected-day routines.
4. `Tu progresión` block when pending recommendations exist.
5. `Tu semana` metrics with `Ver historial`.

State and loading:

- Track `today`, `selectedDate` and `weekStart`.
- Initialize to the current week and today.
- Previous/next week shifts both `weekStart` and `selectedDate` by seven days.
- Selecting a day changes only `selectedDate`.
- Load weekly schedule, date-range summaries and weekly metrics for the selected week with independent result handling.
- Load Home recommendations on focus, independently of week changes.
- Keep current data while refreshing the same week; clear it when the week changes.
- Refresh on focus after recording, editing, scheduling or recommendation actions.
- Preserve scroll position and current plan while refreshing after a secondary screen closes.

Presentation:

- Warm background through `workoutSummaryColors.background`.
- Nunito and shared font tokens throughout.
- Decorative geometric accents only; no gradients.
- No fake name, avatar, notification bell or marketing copy.
- No `3/4 completados` or invented completion data.

### 2.6 Removals and exports

- Remove `resolveMonthlySchedule`, `listWorkoutsByMonth`, `WorkoutActivitySummary` and `formatWorkoutActivityCount` when no consumer remains.
- Update feature public indexes and service interfaces.
- Keep `MonthlyCalendar` only for the S3 date picker.
- Do not remove unrelated scheduling, workout or progression behavior.

## 3. Implementation Phases

### Phase 1 — Domain and application reads

- Add week utilities and tests.
- Add volume and improvement rules and tests.
- Add aggregate pending recommendations and tests.
- Add weekly schedule, date-range summaries and weekly metrics use cases.
- Add Home progression use case.
- Add application errors and tests.

### Phase 2 — Persistence and composition

- Add the workout metrics aggregate query.
- Add the all-decisions read.
- Update repository fakes and tests.
- Update service interfaces and composition.
- Confirm no migration is required.

### Phase 3 — Weekly calendar and routine cards

- Build `WeeklyCalendar` and `formatWeekRange`.
- Update `ScheduledDayList` with the state chip and warm palette.
- Replace the Home monthly calendar.
- Verify markers, selection, navigation and accessibility.

### Phase 4 — Weekly metrics

- Build `WeeklyMetrics`.
- Replace the monthly `Actividad` summary.
- Wire loading, error, empty and comparison states.
- Verify metric formatting and history access.

### Phase 5 — Recommendation reuse and Home composition

- Extract the shared progression actions hook.
- Migrate Workout Detail without behavior changes.
- Compose Home recommendations.
- Rewrite the Home route around the weekly dashboard.
- Apply the warm palette, Nunito and geometric accents.

### Phase 6 — Documentation and verification

- Update `docs/desing/screens.md` and `docs/desing/design-system.md` with the final Home anatomy and palette scope.
- Update `docs/architecture/database.md` with the derived weekly metrics note.
- Update the affected feature specs and this task tracker.
- Run type checking, linting, the automated test suite and a web export.
- Verify the main flows interactively at 393×852, 360×740 and 320×640.
- Verify on iOS or Android when a device or emulator is available; otherwise document the blocker.

## 4. Testing Strategy

- Domain:
  - Monday and Sunday week boundaries, month and year transitions, leap years.
  - Volume with multiple sets, zero weight and empty input.
  - Improvement growth, decline, no change, either week's volume zero and rounding.
  - Aggregate recommendations across workouts, latest-session suppression, duplicate names, missing routines, ambiguous matches, weight changes and decisions.
- Application:
  - Weekly schedule with recurring and one-time assignments, duplicate suppression and empty weeks.
  - Date-range summaries include the first day and exclude the exclusive end.
  - Weekly metrics count and volume for selected and previous weeks.
  - Home progression results and read failures.
  - Exact Spanish error messages.
- Persistence:
  - Metrics aggregate query boundaries, zero load and deleted routines.
  - All-decisions read.
  - No schema/version change.
- Presentation helpers:
  - Week range formatting for same-month, cross-month and cross-year weeks.
  - Count, volume, signed percentage and no-comparison formatting.
  - Routine state labels and accessibility copy.
- Manual flows:
  - Open on the current week, navigate forward and back, and select days.
  - Confirm scheduled and saved-workout markers, including both on one date.
  - Confirm `Pendiente`/`Registrado` and the correct card action for today, past and future dates.
  - Confirm card tap opens Routine Detail and the action does not.
  - Confirm no `3/4 completados` or completion bar appears.
  - Record and edit a workout; confirm cards, markers and weekly metrics refresh on return.
  - Confirm weekly count, volume and improvement against a seeded previous week.
  - Confirm `Sin comparación todavía` and `Sin carga externa`.
  - Confirm `Ver historial` works from an empty and a populated week.
  - Confirm single and multiple recommendation states, all three actions, restart persistence, and immediate removal.
  - Confirm a schedule failure, metrics failure and recommendation failure do not block the other sections.
  - Confirm Spanish copy, accessibility labels, 44-pixel targets and Dynamic Type.
  - Verify layouts at 393×852, 360×740 and 320×640 without horizontal overflow.
  - Run without network access.
- Commands:
  - `npm run typecheck`
  - `npm run lint`
  - `npm test -- --runInBand`
  - `npx expo export --platform web`

## 5. Completion Criteria

- All acceptance criteria in `specs/004-home/spec.md` pass.
- Home shows a Monday–Sunday week with previous/next navigation and day selection.
- The former monthly calendar and monthly `Actividad` summary are no longer rendered on Home.
- Routine cards show `Pendiente`/`Registrado` and never invent per-exercise completion counts.
- Pending recommendations on Home use the same rules, actions, persistence and error messages as Workout Detail.
- Weekly count, volume and improvement are derived from saved workouts only.
- `Sin comparación todavía` and `Sin carga externa` are handled correctly.
- `Ver historial` remains available in every weekly metrics state.
- Home uses the warm palette and Nunito without changing the global violet theme.
- No schema migration, persisted aggregate or recommendation record is introduced.
- No UI component accesses SQLite or repositories directly.
- No backend, authentication, cloud storage or synchronization is introduced.
- `npm run typecheck`, `npm run lint`, `npm test -- --runInBand` and `npx expo export --platform web` pass without new errors.
- Native iOS/Android verification is completed when a suitable device or emulator is available; otherwise the blocked status is documented explicitly.

## 6. Dependencies and Risks

- Weekly metrics add a read aggregate over workouts and sets. For personal local data volume this is acceptable; do not add a persisted cache or a new read model without measured need.
- Date-only arithmetic must never use local `Date` parsing, or week boundaries can shift across time zones.
- The aggregate recommendation read loads all saved workouts and routines, consistent with the existing progression read. Keep it simple for V1.
- The shared progression actions hook must preserve Workout Detail behavior exactly. Migrate it with the existing tests and verify both screens.
- `ProgressionSection` already uses the warm palette and `summaryAction`/`summaryAccent` variants, so Home can reuse it without a second visual implementation.
- The Home recommendation block is intentionally not week-scoped. Do not add a week filter without an approved product decision.
- `MonthlyCalendar` remains necessary for S3. Do not remove the picker while removing the Home schedule variant.
- The global application theme remains violet. Home must use scoped warm tokens rather than changing the provider.
- Native visual and interaction verification remains necessary after automated checks pass and may be blocked when no device or emulator is available.
