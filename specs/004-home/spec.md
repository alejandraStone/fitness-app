# Feature Specification: Home Weekly Dashboard

## 1. Purpose

Redefine Home as the user's weekly training dashboard. Home composes the existing scheduling, saved-workout, progression-recommendation and workout-history capabilities into one focused weekly view.

This specification owns the Home composition, weekly calendar presentation, selected-day routine cards and weekly training metrics. It does not redefine scheduling, workout recording or recommendation rules; those remain owned by `specs/001-routines`, `specs/002-workout-records` and `specs/003-progression`.

## 2. Scope

### In scope

- Present a Monday–Sunday week with previous/next week navigation and day selection.
- Distinguish dates with scheduled routines from dates with saved workouts.
- Present the routines scheduled for the selected date with their workout state.
- Present pending progression recommendations on Home.
- Present weekly training metrics for the selected week.
- Provide access to Workout History from the weekly metrics section.
- Apply the approved warm visual direction to Home.
- Keep every user-facing message in Spanish.
- Refresh Home after scheduling, workout and recommendation changes.

### Out of scope

- Redefining recurring scheduling, one-time assignments or schedule resolution.
- Redefining workout recording, eligibility, snapshots, editing or history.
- Redefining recommendation eligibility, actions, validation or persistence.
- A monthly Home calendar or a monthly `Actividad` summary.
- Progress-tab charts, exercise history screens and personal records.
- Editing or deleting saved workouts from Home.
- Free workouts not created from a routine.
- Profile name, avatar or personalized greeting. Until Profile exists, the greeting remains `Hola`.
- Notifications, badges, marketing content or fake user data.
- Backend services, authentication, cloud storage or synchronization.
- New dependencies, UI libraries or state-management solutions.

## 3. User Stories

- As a user, I want to see my current week and choose a day so that I can focus on that day's training.
- As a user, I want to move to the previous or next week so that I can review or plan around it.
- As a user, I want to distinguish scheduled routines from workouts I already saved.
- As a user, I want to know which scheduled routines are still pending and which ones are already registered.
- As a user, I want to record a workout or open an already saved one directly from the selected day.
- As a user, I want to see a pending progression recommendation on Home so that I can act on it while planning my week.
- As a user, I want to see how many workouts I completed, how much volume I moved and how I improved compared with the previous week.
- As a user, I want to open my full workout history from the weekly summary.

## 4. Definitions

- **Selected date**: The day currently selected in the Home week.
- **Selected week**: The Monday–Sunday week that contains the selected date.
- **Current week**: The Monday–Sunday week that contains today.
- **Saved workout**: A workout persisted by Workout Records. Scheduled routines, drafts and planned targets are never saved workouts.
- **Registered routine**: A routine that has a saved workout for the selected routine-and-date pair. It is represented by `Registrado`.
- **Pending routine**: A routine scheduled for the selected date without a saved workout for that routine-and-date pair. It is represented by `Pendiente`.
- **Pending recommendation**: A recommendation that satisfies the eligibility and pending conditions defined by `specs/003-progression/spec.md`. Home does not add or remove eligibility conditions.
- **Weekly workout count**: The number of saved workouts whose date falls inside the selected week.
- **Weekly total volume**: The sum of `weightKg × reps` across every recorded set of every saved workout in the selected week. Volume is external-load volume in kilograms.
- **Personal improvement**: The rounded percentage change between the selected week's total volume and the immediately previous week's total volume.
- **No comparison**: The state shown when either the selected week or the previous week has no saved workouts or its total volume is zero. It is represented by `Sin comparación todavía`.
- **External-load volume unavailable**: A week with saved workouts but no recorded external load. The metric must not display `0 kg` as if no training occurred; it shows `Sin carga externa`.

## 5. Functional Requirements

### FR-01: Weekly calendar

Home MUST present a Monday–Sunday week with day selection and previous/next week navigation.

The calendar MUST:

- Open on the current week with today selected.
- Show exactly seven day cells in Monday-to-Sunday order.
- Show each day's short weekday label and day number.
- Show a week-range label that identifies the displayed week.
- Provide `Semana anterior` and `Semana siguiente` actions.
- Move exactly seven days per navigation action.
- Keep the selected date on the same weekday when the week changes.
- Allow selecting any day in the displayed week.
- Mark dates with scheduled routines.
- Mark dates with saved workouts with a marker different from the scheduled-routine marker.
- Show both markers when a date has both states.
- Visually distinguish the selected date and today.
- Keep a saved-workout marker visible even when its source routine is no longer scheduled or has been deleted.
- Include the routine count and saved-workout count in each date's accessibility label.

Changing the week or the selected date MUST NOT modify scheduling assignments, create workouts or imply completion.

Home MUST NOT render the former monthly calendar grid.

### FR-02: Selected-day routines

The selected-day section MUST use the title `Rutinas de hoy` when the selected date is today and `Rutinas del día` otherwise.

Each scheduled routine card MUST show:

- The routine name.
- Its exercise count as `N ejercicios`.
- `Pendiente` when no saved workout exists for that routine and date.
- `Registrado` when a saved workout exists for that routine and date.
- The workout action defined by `specs/002-workout-records/spec.md`: `Registrar mi entrenamiento` for an eligible today or past date without a saved workout, `Ver entrenamiento` when a saved workout exists, and no recording action for a future date.

`Registrado` MUST be derived from a saved workout only. A scheduled routine MUST never be shown as registered because of its schedule.

Tapping the card MUST open Routine Detail. Tapping the workout action MUST perform only the workout action and MUST NOT also open Routine Detail.

Home MUST NOT show per-exercise completion counts, progress bars, `3/4 completados` or similar invented completion state. The data model does not track per-exercise completion for a scheduled routine.

When the selected date has no routines, Home MUST show the existing `Usar una rutina` primary action and `Crear rutina` secondary action. When routines are present, the section header MUST keep a compact `Añadir` action. One-time assignment removal remains governed by `specs/001-routines/spec.md`.

Home MUST NOT show scheduling-source chips, `Planificada` labels or recurrence summaries on routine cards.

### FR-03: Pending recommendations

Home MUST show a `Tu progresión` block only when at least one pending recommendation exists under `specs/003-progression/spec.md`.

The block MUST:

- Reflect all pending recommendations, not only recommendations from the selected week. A recommendation is a current-state action about the current routine configuration.
- Use one full recommendation card when exactly one recommendation is pending.
- Use one compact shared header and separate expandable rows when multiple recommendations are pending.
- Show the exercise name, current planned weight, `Objetivo cumplido` indicator, recorded repetitions and target, and a short explanation.
- Provide `Aumentar peso`, `Mantener peso` and `Decidir después` with exactly the behavior, validation, persistence and error messages defined by `specs/003-progression/spec.md`.
- Remove a recommendation immediately after a successful weight increase or keep-weight decision.
- Keep `Decidir después` local to the presentation and persist nothing.
- Be omitted entirely during the initial load, when evaluation fails, or when no recommendation is pending. During a refresh after Home regains focus, the current block MAY remain visible until the new result replaces it. No empty card, placeholder or hint is allowed.
- Refresh when Home regains focus and after a recommendation action.

Home MUST NOT introduce a separate recommendation algorithm, persist recommendations or duplicate recommendation records. Workout Detail remains the primary, full-context presentation of a recommendation; Home provides an additional actionable surface.

### FR-04: Weekly training metrics

Home MUST present a weekly metrics section titled `Tu semana` with a `Ver historial` action in its header.

The section MUST use a 2+1 hierarchy:

1. `Entrenamientos`: the selected week's saved-workout count.
2. `Volumen total`: the selected week's total volume in kilograms.
3. `Mejora personal`: the percentage change against the previous week.

Metrics MUST be calculated from saved workouts only. Scheduled routines, planned sessions, planned targets and calendar days MUST NOT count as completed training.

Weekly workout count:

- Count each saved workout once.
- Include workouts whose source routine was edited or deleted.
- Exclude workouts outside the selected Monday–Sunday range.

Weekly total volume:

- Calculate each set as `weightKg × reps`.
- Sum every set of every saved workout in the selected week.
- Display the result in kilograms with Spanish thousands separators and no unnecessary decimals.
- Show `Sin carga externa` when the week has at least one saved workout but no recorded external load. Do not show `0 kg` in a way that implies no training occurred.
- Show `0 kg` when the week has no saved workouts.

Personal improvement:

- Compare the selected week with the immediately previous Monday–Sunday week.
- Calculate `(selectedWeekVolume - previousWeekVolume) / previousWeekVolume × 100`.
- Round to the nearest whole percentage.
- Show a signed value such as `+12 %`, `-8 %` or `0 %`.
- Show `Sin comparación todavía` when either the selected week or the previous week has no saved workouts or its total volume is zero.
- Use the lime positive treatment for a positive value and a neutral brown treatment for zero or negative values. Red MUST NOT be used for a negative improvement because red is reserved for errors and destructive actions.
- Present the value as volume variation, not as a personal record or a guarantee of physical progress.

When the selected week has no saved workouts, the section MUST remain visible with zero values, `Sin comparación todavía` and a short Spanish empty message. `Ver historial` MUST remain available.

Metrics MUST be derived on read. The application MUST NOT persist weekly aggregates.

### FR-05: Loading, refresh and errors

Home MUST load scheduling, saved workouts, weekly metrics and recommendations independently so that one failure does not block the other sections.

- The greeting and week header MUST remain visible during loading.
- Changing the week MUST show a loading state for the new week and MUST NOT display the previous week's values under the new week label.
- Refreshing the same week after a secondary screen closes MAY keep the current values visible while the refresh completes.
- A successful workout save, workout edit, schedule change or recommendation action MUST be reflected when Home regains focus. No manual reload or navigation away and back is required.
- A scheduling failure MUST show a Spanish inline error with retry and MUST NOT block weekly metrics or recommendations.
- A metrics failure MUST show a Spanish inline error with retry and MUST keep `Ver historial` available.
- A recommendation evaluation failure MUST hide the recommendation block and leave Home usable, consistent with `specs/003-progression/spec.md`.
- Errors MUST NOT expose repository, SQLite or stack details.
- Home MUST keep its current plan and scroll position while refreshing after a sheet or secondary screen closes.

### FR-06: Visual direction

Home MUST use the approved warm visual direction:

- Warm beige screen background.
- Cream surfaces for cards and panels.
- Dark brown primary and secondary text.
- Lime for primary actions, the selected day and positive states.
- Lavender for the recommendation block and its secondary actions.
- Sky blue for secondary information and saved-workout markers.
- Red only for errors and destructive actions.
- Nunito for all Home typography.
- Large numeric values and small uppercase metric labels.
- Wide corner radii, thin borders and soft shadows.
- Geometric accents such as rings, arcs and sparkles. They are decorative and MUST NOT carry meaning.
- No gradient backgrounds, overlays or text fills.
- No fake user name, avatar, notification bell, marketing tagline or placeholder data.

The greeting MUST remain the single neutral `Hola` until Profile exists. It MUST be followed immediately by the weekly calendar.

### FR-07: Spanish and accessibility

Every user-facing message MUST be written in Spanish: titles, labels, buttons, states, empty messages, errors, confirmations and accessibility labels.

Code, identifiers, comments, tests and technical documentation MUST remain in English.

The week MUST expose accessible labels that include the full date, the scheduled-routine count and the saved-workout count. Selected and today states MUST be exposed programmatically. Markers MUST NOT rely on color alone. Interactive controls MUST have clear labels and touch targets of at least 44 logical pixels where practical. Layouts MUST support Dynamic Type without fixed-height text containers.

### FR-08: Boundaries and data integrity

- Home MUST obtain data through application services. UI components MUST NOT access SQLite or repositories directly.
- Home MUST NOT duplicate scheduling, workout-recording or recommendation business rules.
- Home MUST NOT create, edit or delete saved workouts.
- Editing or deleting a routine MUST NOT change saved workouts or weekly metrics derived from them.
- Weekly metrics and recommendations MUST recalculate from saved data after relevant changes.
- No schema migration is required for this feature.
- No backend, authentication, cloud storage or synchronization is introduced.

## 6. Acceptance Criteria

### AC-01: Open on the current week and navigate weeks

**Given** today is inside a Monday–Sunday week,

**When** Home opens,

**Then** the current week MUST be displayed with today selected.

**When** the user taps `Semana siguiente` or `Semana anterior`,

**Then** the displayed week MUST move by exactly seven days and the selected date MUST remain on the same weekday.

**When** the user selects another day in the displayed week,

**Then** the selected-day section MUST update without changing any scheduling assignment.

### AC-02: Distinguish scheduled routines from saved workouts

**Given** a date has scheduled routines and no saved workouts,

**Then** it MUST show the scheduled-routine marker only.

**Given** a date has saved workouts and no scheduled routines,

**Then** it MUST show the saved-workout marker only.

**Given** a date has both,

**Then** it MUST show both markers.

**Given** a saved workout's source routine is no longer scheduled or was deleted,

**Then** its marker MUST remain visible.

**And** each date's accessibility label MUST include both counts.

### AC-03: Show selected-day routine state and actions

**Given** a routine is scheduled for a selected today or past date and no saved workout exists,

**Then** its card MUST show `Pendiente` and `Registrar mi entrenamiento`.

**Given** a saved workout exists for the routine and selected date,

**Then** its card MUST show `Registrado` and `Ver entrenamiento`.

**Given** the selected date is in the future,

**Then** its card MUST show `Pendiente` and MUST NOT show a recording action.

**And** tapping the card MUST open Routine Detail, while tapping the action MUST NOT also open Routine Detail.

**And** no card MUST show `3/4 completados`, a per-exercise completion count or a completion progress bar.

### AC-04: Handle empty and populated dates

**Given** the selected date has no routines,

**Then** Home MUST show `Usar una rutina` as the primary action and `Crear rutina` as the secondary action.

**Given** the selected date has routines,

**Then** the section header MUST show `Añadir`.

**And** a scheduled routine MUST never be presented as completed without a saved workout.

### AC-05: Show a single pending recommendation

**Given** exactly one recommendation is pending,

**When** Home loads,

**Then** one `Tu progresión` full card MUST show the exercise name, current planned weight, `Objetivo cumplido`, the recorded repetitions and target, and the actions `Aumentar peso`, `Mantener peso` and `Decidir después`.

**And** no placeholder, empty card or recommendation hint MUST appear when none is pending.

### AC-06: Group multiple pending recommendations

**Given** multiple recommendations are pending,

**When** Home loads,

**Then** one compact `Tu progresión` header MUST show the number of exercises and one short explanation.

**And** each recommendation MUST render as a separate expandable row with its exercise name, `Objetivo cumplido`, recorded repetitions, current planned weight and an expand control.

**And** expanding one row MUST reveal its actions without repeating the long explanation or expanding the other rows.

### AC-07: Apply recommendation actions consistently

**Given** a pending recommendation is visible on Home,

**When** the user taps `Aumentar peso`,

**Then** the manual-entry dialog MUST open with an empty `Nuevo peso (kg)` field, MUST NOT suggest an increment and MUST reject empty, invalid or non-increasing values with Spanish feedback.

**When** the user confirms a valid increase,

**Then** only the matching current routine exercise's planned weight MUST change, the saved workout MUST remain unchanged and the recommendation MUST disappear immediately.

**When** the user taps `Mantener peso`,

**Then** the keep-weight decision MUST persist, the recommendation MUST disappear immediately and it MUST remain hidden after a restart.

**When** the user taps `Decidir después`,

**Then** the card or row MUST collapse, the recommendation MUST remain pending and nothing MUST be persisted.

**And** the exact error messages and retry behavior defined by `specs/003-progression/spec.md` MUST apply.

### AC-08: Calculate weekly metrics

**Given** the selected week contains two saved workouts,

**When** Home loads,

**Then** `Entrenamientos` MUST show `2` and `Volumen total` MUST show the sum of `weightKg × reps` across every recorded set in those workouts.

**And** scheduled routines and planned targets MUST NOT be counted.

**And** a saved workout whose source routine was deleted MUST still count.

**When** a saved workout in that week is edited,

**Then** the weekly metrics MUST reflect the edited values when Home regains focus.

**Given** the week has saved workouts but every recorded weight is zero,

**Then** `Volumen total` MUST show `Sin carga externa` instead of `0 kg`.

### AC-09: Show week-over-week improvement

**Given** the selected week and the previous week both have saved workouts with total volume greater than zero,

**Then** `Mejora personal` MUST show the signed, rounded percentage change against that volume.

**Given** either week has no saved workouts or its total volume is zero,

**Then** `Mejora personal` MUST show `Sin comparación todavía`.

**And** a zero or negative value MUST use a neutral treatment, never red.

### AC-10: Open Workout History

**Given** Home is showing any week,

**When** the user taps `Ver historial` in the `Tu semana` header,

**Then** Workout History MUST open as defined by `specs/002-workout-records/spec.md`.

**And** `Ver historial` MUST remain available when the selected week has no saved workouts.

### AC-11: Refresh without manual reload

**Given** the user saves or edits a workout, changes scheduling or resolves a recommendation,

**When** Home regains focus,

**Then** the affected routine card, markers, weekly metrics and recommendation block MUST reflect the change without a manual reload or navigating away and back.

**And** stale values from the previous state MUST NOT remain visible.

### AC-12: Isolate section failures

**Given** scheduling fails to load,

**Then** Home MUST show a Spanish inline error with retry and MUST keep weekly metrics and recommendations usable.

**Given** weekly metrics fail to load,

**Then** Home MUST show a Spanish inline error with retry and MUST keep `Ver historial` available.

**Given** recommendation evaluation fails,

**Then** the recommendation block MUST be hidden and Home MUST remain usable.

**And** no raw repository, SQLite or stack details MUST be shown.

### AC-13: Use Spanish and accessible interactions

**Given** any Home state or interaction,

**Then** every visible message and accessibility label MUST be written in Spanish.

**And** week days MUST expose their full date, routine count and saved-workout count.

**And** selected, today and expanded states MUST be exposed programmatically.

**And** interactive controls MUST have usable touch targets and MUST NOT rely on color alone.

### AC-14: Apply the approved visual direction

**Given** Home is rendered,

**Then** it MUST use the warm beige, cream, dark brown, lime, lavender and sky-blue palette, Nunito typography, large numeric values, small uppercase labels, wide radii, thin borders, soft shadows and geometric accents.

**And** it MUST NOT use gradient backgrounds or fake user data.

**And** red MUST be reserved for errors and destructive actions.

**And** the greeting MUST be exactly `Hola` until Profile exists.

### AC-15: Work offline and preserve data

**Given** the device has no Internet connection,

**When** the user navigates weeks, records a workout or resolves a recommendation,

**Then** the operation MUST complete locally.

**And** saved workouts, keep-weight decisions and scheduling data MUST persist after restarting the application.

**And** weekly metrics MUST be recalculated from the persisted data.

### AC-16: Respect feature boundaries

**Given** the Home implementation,

**Then** UI components MUST NOT access SQLite or repositories directly.

**And** scheduling, workout-recording and recommendation rules MUST remain owned by their feature specifications.

**And** no weekly aggregate or recommendation record MUST be persisted.

**And** no schema migration, backend, authentication, cloud storage or synchronization MUST be introduced.

## 7. Error Handling

The application MUST provide understandable Spanish feedback when scheduling, saved workouts, weekly metrics or recommendations cannot be loaded.

Failed reads MUST NOT leave stale values presented as current data for a different week. Retry MUST be available for scheduling and metrics. Recommendation failures remain silent in the sense defined by `specs/003-progression/spec.md`: the block is omitted and Home remains usable.

Persistence failures during recommendation actions MUST follow the exact messages and retry behavior defined by `specs/003-progression/spec.md`.

## 8. Dependencies and Assumptions

- `specs/001-routines/spec.md` defines recurring and one-time scheduling, selected-day resolution, routine creation and one-time assignment removal.
- `specs/002-workout-records/spec.md` defines saved workouts, card workout states, recording eligibility, Workout Detail and Workout History.
- `specs/003-progression/spec.md` defines recommendation eligibility, pending conditions, presentation patterns, actions, validation, persistence and error messages.
- `docs/PRD.md` defines the product scope, recommendation rule, volume formula and advisory behavior.
- `docs/architecture/database.md` defines saved-workout data and derived volume.
- `docs/desing/screens.md` defines the Home anatomy and navigation.
- `docs/desing/design-system.md` defines the warm palette, Nunito typography, spacing, radii and component conventions.
- Saved workouts contain all planned sets with valid repetitions, as guaranteed by Workout Records.
- Workout dates are date-only values and MUST NOT shift across time zones.
- Profile does not exist yet; Home MUST NOT fake a user name or avatar.
- No new dependency is required.

## 9. References and Constraints

The following documents are authoritative for their respective concerns:

- `docs/constitution.md` — global development constraints.
- `docs/PRD.md` — product scope and shared business requirements.
- `docs/architecture/overview.md` — architectural layers and module boundaries.
- `docs/architecture/database.md` — database relationships, derived data and integrity rules.
- `docs/architecture/frontend.md` — frontend organization and dependency rules.
- `docs/desing/screens.md` — screen content and navigation.
- `docs/desing/design-system.md` — visual tokens and component conventions.
- `specs/001-routines/spec.md` — scheduling and routine behavior.
- `specs/002-workout-records/spec.md` — saved workouts and history.
- `specs/003-progression/spec.md` — recommendation rules and actions.

Implementation MUST follow these documents. Home MUST remain a composition surface rather than a second source of business rules.

## 10. Resolved Decisions

- Home uses a Monday–Sunday week. Previous/next navigation moves seven days and preserves the selected weekday.
- Weekly metrics describe the selected week. Personal improvement compares it with the immediately previous week.
- Total volume is the sum of `weightKg × reps` across saved workouts. Weeks with saved training but no external load show `Sin carga externa`.
- Personal improvement is a volume variation, not a personal record. It shows `Sin comparación todavía` when either week has no saved workouts or zero volume. Negative values never use red.
- `Ver historial` replaces the former monthly `Actividad` entry point and lives in the `Tu semana` section header.
- Routine cards show `Pendiente` or `Registrado` and never invent per-exercise completion counts such as `3/4 completados`.
- The existing card action copy `Registrar mi entrenamiento` is retained.
- Home shows all pending recommendations, independent of the selected week, because a recommendation is a current-state action about the current routine. Workout Detail remains the primary recommendation presentation.
- Home reuses the `ProgressionSection` presentation patterns and the same recommendation actions rather than defining a second recommendation experience.
- The warm palette previously scoped to Workout Detail is extended to Home. The rest of the application keeps the violet baseline until a global migration is approved.
- Home keeps the neutral greeting `Hola` and shows no avatar, notification bell or fake user data until Profile exists.
