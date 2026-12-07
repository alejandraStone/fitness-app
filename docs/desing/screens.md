# Screens

Screen responsibilities, content and navigation for V1. Business rules live in `docs/PRD.md`.

## Global Rules

These rules apply to every screen and are not repeated below.

1. **Scheduling, recording and history are separate concepts.**
   - A recurring weekday schedules a routine automatically.
   - A one-time assignment schedules a routine for one date without changing its recurring schedule.
   - A saved workout is an actual training record associated with a date.
2. Scheduling never creates a saved workout and never implies that a workout was completed or recorded. Opening Routine Detail, selecting a scheduled routine, or opening Record Workout without saving never creates a saved workout.
3. A routine scheduled for a date through both a recurring weekday and a one-time assignment appears once. Different routines may share a date.
4. History is shown from saved workouts and their snapshots, never reconstructed from the current routine configuration.
5. Editing a routine, renaming or removing an exercise entry, or permanently deleting a routine never modifies saved workouts.
6. Recorded weight never updates a routine's planned weight automatically. The app may recommend considering an increase; the user enters and confirms the new planned weight manually in Workout Detail or Home.
7. A saved workout cannot be deleted in V1. Editing one updates every derived metric, personal record and progression suggestion that depends on it.

---

## 1. Home

Weekly training dashboard. It gives an overview of the selected week and day, the routines planned for that day, actionable progression recommendations and the week's training metrics.

Contains, in this order:
1. A single short greeting: `Hola` until Profile is implemented, then `Hola, <name>`.
2. A Monday–Sunday weekly calendar with a week-range label, previous/next week actions and day selection.
3. The selected-date routines section, titled `Rutinas de hoy` when the selected date is today and `Rutinas del día` otherwise.
4. A `Tu progresión` block when at least one recommendation is pending.
5. A `Tu semana` metrics section with `Ver historial` in its header.

The greeting must not occupy most of the first viewport; the weekly calendar follows it directly. It contains no marketing tagline, long subtitle, avatar, notification bell or `Rutinas` shortcut; the bottom tab owns navigation to Routines. Until the Profile feature exists, the application must not fake or hardcode a user name or avatar.

### Weekly calendar

- Seven day cells in Monday-to-Sunday order, each with a short weekday label and day number. Home does not render the former six-week monthly grid.
- The week-range header identifies the displayed week. `Semana anterior` and `Semana siguiente` move exactly seven days and keep the selected date on the same weekday.
- Selecting a day changes only the selected date; it never changes scheduling assignments.
- The selected day uses a lime surface with dark brown content. Today keeps a subtle outline when it is not selected.
- Dates with scheduled routines show a dark brown dot. Dates with saved workouts show a sky-blue bar. A date with both shows both markers, so the distinction does not rely on color alone. The selected day renders both markers in the on-action color.
- A legend below the strip labels the dot as `Rutina programada` and the bar as `Entrenamiento guardado`.
- Calendar accessibility labels include the full date, the scheduled-routine count, the saved-workout count and the selected state.
- Saved workouts keep their marker even when their source routine is no longer scheduled or has been deleted.
- A scheduling failure shows `Calendario no disponible` and an inline retry in the selected-day section; it does not block weekly metrics or recommendations.

### Selected-day routines

Each scheduled routine card shows the routine name, its exercise count and one workout state:
- `Pendiente` when no saved workout exists for that routine and date.
- `Registrado` when a saved workout exists for that routine and date.

`Registrado` comes from a saved workout only. A scheduled routine is never presented as completed, and Home never shows per-exercise completion counts, progress bars or invented labels such as `3/4 completados`.

Each card shows one workout action:
- `Registrar mi entrenamiento` for a today or past date without a saved workout for that routine and date. It opens Record Workout for the selected date.
- `Ver entrenamiento` when a saved workout exists for that routine and date. It opens the saved Workout Detail instead of starting another recording.
- No workout action for a future date.

Tapping the card itself opens Routine Detail; tapping the workout action does not also open Routine Detail.

- No scheduling-source chips or `Planificada` labels; scheduling details live in Routine Detail.
- A one-time assignment can be removed from the card's overflow menu (`Quitar de este día`). The action always requires confirmation. If the routine also repeats on that weekday, the confirmation explains that the weekly recurrence remains. After removal, the card updates immediately.
- Recording is never started from Routine Detail or the Routines list.
- When the date has no routines: primary action `Usar una rutina` and secondary action `Crear rutina`.
- When the date already has routines: compact `Añadir` action in the section header.

### Pending recommendations

When at least one recommendation is pending, Home shows one `Tu progresión` block between the selected-day routines and the weekly metrics.

- The block reflects all pending recommendations, independent of the selected week. A recommendation is a current-state action about the current routine configuration, not a historical week metric.
- A single recommendation uses the full recommendation card on a lavender surface. Multiple recommendations share one compact lavender header and render separate expandable rows.
- The content, actions, validation, persistence and error messages are exactly those defined for Workout Detail in this document and in `specs/003-progression/spec.md`.
- A successful `Aumentar peso` or `Mantener peso` removes the affected recommendation immediately. `Decidir después` collapses the card or row and persists nothing.
- When no recommendation is pending, the block is omitted entirely. No empty card, placeholder or hint is rendered.
- The block is hidden during the initial load and when evaluation fails. During a refresh after Home regains focus, the current block may remain visible until the new result replaces it. Home remains usable.
- Workout Detail remains the primary recommendation presentation because it shows the recommendation next to the complete saved-workout context.

### Weekly metrics

The `Tu semana` section uses a 2+1 hierarchy and shows metrics for the selected Monday–Sunday week:

1. `Entrenamientos`: the number of saved workouts in the week.
2. `Volumen total`: the sum of `weightKg × reps` across every recorded set in the week, displayed in kilograms with Spanish thousands separators.
3. `Mejora personal`: the rounded percentage change in total volume compared with the immediately previous week.

Rules:
- Only saved workouts count. Scheduled routines, planned sessions, planned targets and calendar days never count as completed training.
- Workouts whose source routine was edited or deleted still count.
- When either the selected week or the previous week has no saved workouts or its total volume is zero, `Mejora personal` shows `Sin comparación todavía`.
- When the week has saved workouts but no recorded external load, `Volumen total` shows `Sin carga externa` instead of `0 kg`.
- A positive improvement uses the lime positive treatment. Zero and negative values use a neutral brown treatment; negative values never use red.
- When the week has no saved workouts, the section remains visible with zero values, `Sin comparación todavía` and a short Spanish empty message.
- `Ver historial` opens Workout History and remains available in both the empty and populated states.
- Changing weeks shows a loading state for the new week and never presents the previous week's values under the new week label.
- A metrics failure shows an inline Spanish error with retry in the `Tu semana` section and keeps `Ver historial` available; it does not block scheduling or recommendations.
- Metrics are derived from saved workouts and are never persisted as weekly aggregates.

### Assigning an existing routine (sheet S2)

Two steps:
1. Choose one of the user's routines.
2. Choose how to schedule it:
   - `Solo este día`: one-time assignment for the selected date.
   - `Repetir cada semana`: adds the selected date's weekday and any additional selected weekdays to the routine's recurring schedule.

Rules:
- The selected weekday is always included in a weekly repetition.
- Existing recurring weekdays are shown as already scheduled and preserved; the flow only adds days.
- If the routine is already planned for the selected date, the user can still open it to add other weekdays, but it must not appear twice on that date.
- The sheet handles one routine at a time and returns the user to the day's routines after a successful save.

Creating a routine from Home opens S5 with its name and optional planning. The selected date is not retained or assigned as a one-time assignment; the routine appears on its chosen recurring weekdays or remains unscheduled until assigned. Using an existing routine takes priority over creating one; `Crear rutina` remains available in the empty state and in the assignment sheet (S2).

## 2. Routines

Main screen for creating and managing routines.

Contains:
- a single native screen title `Rutinas`;
- a primary `Nueva` action in the header and `Crear rutina` in the empty state;
- access to the user's routines;
- recurring weekday assignments;
- access to routine details, name editing, duplication and deletion;
- access to each routine's exercise configuration.

Routine cards show the routine name, its exercise count and its recurring weekdays. A routine without recurring weekdays shows `Sin programar`; this label describes weekly recurrence, while any one-time dates appear in Routine Detail. Each card exposes duplicate and edit-name icon actions on the right. Tapping the card opens Routine Detail; the icon actions do not open it.

A routine has a name, zero or more recurring weekdays and an ordered list of exercise entries.

Each exercise entry belongs to one routine, is configured independently there, and has: exercise name, optional note, planned number of sets, target repetition range and planned external weight. Users create their own entries and name their own variations.

A new routine can start with zero or more recurring weekdays and no one-time assignments. The `Nueva` header action and every `Crear rutina` entry point open the routine creation sheet (S5). S5 first collects the routine name and optional planning (Monday–Sunday), with no exercise section, and has no navigation-header back button. It places `Cancelar` and `Continuar` on either side of the title and can be dismissed by dragging down. If no weekdays are selected, the routine will be saved as `Sin programar`. If `Continuar` is pressed with a valid name, S1 opens for the first exercise; the routine is not saved yet. Saving that exercise creates the routine with the selected weekdays and the exercise, closes S5 and opens Routine Detail. Additional exercises are added from Routine Detail. Cancelling or dismissing S1 returns to S5 with the name and weekdays intact; cancelling or dismissing S5 saves nothing. Routine names are edited from the routines list; planning is edited from `Se repite` (S4) and exercises from S1 in Routine Detail.

**Edit name:** the pencil icon on a routine card opens a dedicated screen that edits only the routine name. It never shows recurring weekdays or exercises. `Guardar` is a text action in the navigation header, next to the title. There is no Cancel action: the back action discards unsaved changes. `Eliminar rutina` is a borderless destructive text action at the bottom, matching exercise deletion. Saving changes only the name and returns to the routines list. Deletion requires explicit confirmation.

**Duplicate (sheet S3):** the copy icon on a routine card asks for a target date and creates an independent routine named `<original name> COPIA` with the same exercise configuration. The copy has no recurring weekdays; its only scheduling is a one-time assignment for the chosen date. Workout history is not copied. After a successful duplication, the sheet closes and the user returns to the Routines screen. The copy is not opened automatically.

**Delete:** the `Eliminar rutina` action at the bottom of the edit-name screen requires explicit confirmation and permanently removes the routine's active configuration and its scheduling assignments. Saved workouts remain available.

## 3. Routine Detail

Current configuration of a routine. It is a planning and configuration screen, not a historical record. Recording starts from the scheduled routine card on Home, not from here.

Contains:
- routine name;
- planned summary: exercise count, total planned sets and total planned repetitions;
- a scheduling section with two independent blocks:
  - `Se repite`: recurring weekdays with a compact edit action (sheet S4); with weekdays it shows `Todos los…`, otherwise `Sin programar`;
  - `Fechas puntuales`: one-time dates with a `Quitar` action per date; removal requires confirmation and never changes recurring weekdays; shows `Sin fechas puntuales` when there are none;
- ordered exercise entries, each with planned sets, target repetition range and planned external weight;
- `Añadir más ejercicios` action;
- no routine-level edit, duplicate or delete actions in the navigation header; those actions live on the Routines list.

The total planned repetitions is calculated conservatively as planned sets multiplied by the minimum target repetitions of each exercise. Individual entries show their full repetition range. Removing a one-time date updates Routine Detail immediately.

**Exercise entries (sheet S1):**
- `Añadir más ejercicios` opens S1 to add an entry.
- Tapping an entry opens S1 prefilled to edit its name, optional note, planned sets, target repetition range and planned weight.
- The edit mode offers removal, with explicit confirmation.
- During routine creation, S1 opens from S5 to collect the first exercise and is embedded so the unsaved routine name and planning are preserved. Its `Cancelar` and `Guardar` actions sit on either side of the title. Saving the first exercise creates the routine and opens Routine Detail; it never opens another exercise form automatically. `Cancelar` returns to S5 without discarding the name or weekdays. Embedded S1 covers S5 below the top safe area and can be closed by dragging its handle down.

## 4. Record Workout

Records actual performance for an existing routine on a selected date.

- Recording starts only from a scheduled routine card on Home for the selected date. The date is today or in the past; future dates expose no recording action.
- The selected Home date becomes the workout date and cannot be changed on this screen or after saving.
- All of the routine's exercise entries are shown in configured order. Each shows: name and optional note, planned sets, target repetition range, planned weight, and one recording row per planned set.
- At the start of recording, the app captures a snapshot of the routine and exercise configuration. Later routine changes do not modify it.
- For every planned set, weight is prefilled from the planned weight and repetitions start at the planned minimum. Both are editable independently.
- Each exercise presents its sets as a compact table with one `Serie` / `Peso (kg)` / `Reps` column header and one row per planned set. Repetitions use a `−` / `+` stepper with 44-pixel touch targets and an optional direct numeric entry. Each set starts with the planned minimum; the stepper adjusts by one down to zero and never below it, and the value can be cleared and typed again.
- The previous saved result for the same exercise is shown when available, including its date, weights and repetitions. Matching uses the historical exercise-name snapshot, ignores leading/trailing whitespace and letter case, and considers only workouts strictly before the selected date. The most recently saved result wins when dates are equal.
- Every planned set must have a non-negative integer repetition value before saving. A value of `0` explicitly means the set was attempted but not completed; empty input remains invalid and is never converted to zero. Invalid weights and repetitions produce inline Spanish feedback below the affected set row.
- Not supported in V1: partial saves, skipping sets or exercises, adding or removing sets, editing the routine from this flow, and recording without an existing routine.
- Saving persists the workout and its historical exercise configuration together as one operation. If saving fails, nothing is left partially saved and the draft remains available for retry.
- A routine can have at most one saved workout per date. When one already exists, Home shows `Ver entrenamiento` instead of starting another recording.
- If the selected routine is permanently deleted before saving, the pending recording is cancelled and cannot be saved.
- The draft exists only in screen memory. Leaving by back navigation, gesture or hardware back discards it immediately without a confirmation dialog. Unfinished drafts never appear in history or count towards activity.
- A successful save opens Workout Detail. No success snackbar is shown.

## 5. Workout Detail

A saved workout's historical record. It is the destination right after a successful save and is also reachable from Workout History and from `Ver entrenamiento` on Home.

The screen uses a celebratory full-screen composition over a beige illustrated backdrop with geometric lime and sky-blue rings, speed arcs and brown botanical line art. Organic lavender stains are not used. The native navigation header is hidden and replaced by an in-screen header with a cream back circle, a centered `Resumen` title, safe-area support and an optional lime pencil action for editing the record. The screen uses the warm palette in `docs/desing/design-system.md` §3.

Contains:
- a celebratory cream hero panel with an original lime, lavender and sky-blue dumbbell illustration, the heading `¡Entrenamiento completado!` with `completado!` on a lime marker highlight, and one short supportive subtitle;
- a lavender date chip below the heading;
- one sky-blue statistics strip with the exercise, set and repetition totals, each with a cream icon circle, brown icon and brown label;
- a single progression block between the hero and the exercise list when recommendations are pending;
- the `Ejercicios realizados` heading with a lavender count badge;
- one cream, rounded exercise card per recorded exercise, in historical order and without numbering;
- in each collapsed exercise card: an original lime and lavender thumbnail, the exercise name, planned sets and repetition range, the weight actually used and a factual completion pill such as `3 de 3 series`; the pill counts only sets with repetitions greater than zero, so an exercise with a zero-repetition set shows `2 de 3 series` and never appears complete;
- expanding a card reveals its snapshot note and one soft-lavender set row per recorded set with the actual weight and repetitions; a set recorded with zero repetitions shows `No completada`;
- a sticky lime `Finalizar` action with a dark brown check, above the bottom safe area;
- no routine-level delete action and no editable workout date.

The completion pill uses the lime action color when every planned set has a recorded result with at least one repetition and a quiet cream surface with a brown outline otherwise. A zero-repetition set is still part of the statistics strip's recorded-set total but is never presented as completed. The pill never duplicates a recommendation or prescribes an increment. Exercise cards expose no `Aumentar peso`, `Mantener peso` or `Decidir después` actions.

The detail stays readable if the source routine was edited or permanently deleted, because every displayed value comes from the saved snapshot. The screen reloads on focus so edits and routine changes appear immediately, and provides Spanish loading, not-found and retryable error states. `Finalizar` reuses the screen's leave behavior: it returns to the previous screen when possible and otherwise opens Workout History.

### Progression recommendations

When pending recommendations exist, one `Tu progresión` block appears between the hero and `Ejercicios realizados`. It starts with the progress badge and section heading.

- A single recommendation uses the full recommendation card on a lavender surface with lime and cream sparkles and a lime trophy. It shows the exercise name, current planned weight, `¡Superaste tu meta!`, a lime `Objetivo cumplido` indicator, a short explanation with the recorded repetitions and target, and the actions `Aumentar peso`, `Mantener peso` and `Decidir después` inside a cream action panel. The primary action is lime, the secondary action is lavender and the postponed action uses brown text.
- Multiple recommendations share one compact lavender header (`¡Superaste tus metas!`, the number of exercises and one short explanation) followed by cream expandable rows. Each collapsed row shows the exercise name, `Objetivo cumplido`, the recorded repetitions, the current planned weight and an expand control. Expanding a row reveals the available actions without repeating the long explanation.
- `Aumentar peso` opens an in-app dialog with an empty weight field. The dialog shows the current weight, asks for the new weight and confirms it before saving. The application never suggests, pre-fills or calculates an increment. The entered value must be a valid number greater than the current weight.
- Confirming `Aumentar peso` updates only the matching current routine exercise's planned weight, preserving its name, sets, target repetitions, notes, order and schedule. The saved workout snapshot is never modified. The recommendation disappears immediately because the current planned weight no longer matches the snapshot.
- `Mantener peso` stores the keep-weight decision for that saved exercise, removes the recommendation immediately and survives restarts.
- `Decidir después` collapses the single card or the affected row and leaves the recommendation pending. It persists nothing and changes neither the routine nor the workout.
- When no recommendation is pending, the block is omitted entirely. No empty card, placeholder, hint or protagonist section is rendered.
- The block is hidden during the initial load and when evaluation fails. During a refresh after Workout Detail regains focus, the current block may remain visible until the new result replaces it. It also stays hidden when the source routine was deleted, the current planned weight differs from the snapshot, the routine has no unique matching exercise, a newer session exists or a keep-weight decision was already made.
- A keep-weight failure keeps the recommendation visible, shows the inline message `No se pudo guardar tu decisión. Inténtalo de nuevo.` and allows retry. An increase failure keeps the dialog open with `No se pudo actualizar el peso. Inténtalo de nuevo.` No success snackbar, modal confirmation or badge is used.
- Recommendations are not shown on Workout History, Record Workout, Routine Detail or Progress. Home shows the same pending recommendations in its weekly dashboard block, with Workout Detail remaining the primary presentation.

### Editing a saved workout

- Only actual weights and repetitions can change.
- The workout date, routine name snapshot, exercise names and order, exercise notes, planned sets, repetition range, planned weight and set count remain unchanged.
- The edit form reuses the recording form and validation. Actual values are prefilled from the saved workout.
- Previous performance excludes the workout being edited and uses the same normalized exercise-name matching as recording.
- Saving uses the same transactional guarantees as recording, prevents duplicate submissions and shows inline Spanish validation or persistence errors. A deleted source routine does not block editing.
- A successful edit returns to Workout Detail with the updated values. No success snackbar is shown.

## 6. Workout History

Saved workouts in chronological order. It is a secondary stack screen, not a bottom-tab destination. Its entry point is the `Tu semana` section on Home through `Ver historial`.

Items are ordered from most recent to oldest and grouped by month. Each item shows:
- workout date;
- routine name as preserved in the historical record;
- concise `N ejercicios · N series` summary.

Selecting an item opens Workout Detail, where the user can review and edit it. Only saved workouts appear here; scheduled routines that have not been recorded never appear as completed workouts. Saved workouts remain available after their source routine is edited or deleted. The screen provides Spanish loading, empty and retryable error states.

## 7. Progress

Main screen for reviewing training progression over time.

Metrics, charts, summaries and layout are pending product decisions (see Pending Decisions). The presentation of progression recommendations on Progress is also pending; Workout Detail and Home currently show them. It uses saved workouts as its only source of performance; scheduled routines and planned targets are never counted as performance. Detailed requirements must be defined before full implementation, but this does not block unrelated features.

## 8. Exercise Progress

Historical performance of an exercise identified by its saved historical information. Its name and results stay meaningful if the entry is later renamed or removed, or its routine is deleted.

May display:
- exercise name;
- historical performance;
- weight progression;
- repetition progression;
- external workload volume, when applicable;
- personal records and achievement dates;
- progression status and suggestions, when applicable.

Presentation and metrics follow the progression rules in the PRD. Progression is calculated from saved performance and the applicable historical target configuration. Missing or unrecorded sets are never treated as completed.

## 9. Profile and Settings

V1 includes:
- user name;
- body weight;
- preferred weight unit: kilograms or pounds;
- relevant application settings.

Changing the preferred unit changes only how weights are displayed and entered, not stored values or historical performance. Training analytics belong in Progress, not in Profile. Account registration, login and account management are outside V1.

The profile name is used for the Home greeting once Profile is implemented: `Hola, <name>`. Until then, Home shows the neutral greeting `Hola`.

## 10. Navigation

Persistent bottom navigation with four destinations: Inicio, Rutinas, Progreso and Perfil. The tab bar is visible on these top-level screens and hidden on secondary stack screens so back behavior and focus remain clear.

Until Progress and Profile are implemented, their tabs show a consistent temporary `Disponible próximamente` state. This placeholder must be replaced by the real screen when each feature is delivered.

**Inicio**
- See a short greeting above the weekly calendar.
- Select a day and navigate between weeks.
- Create a routine.
- Assign a routine to a date (S2).
- Open a scheduled routine's details.
- Record a workout.
- View the saved workout detail.
- Review pending progression recommendations.
- Review weekly metrics and open Workout History through `Ver historial`.

**Rutinas**
- Create a routine.
- Edit a routine's name.
- Open routine details.
- Add, edit or remove exercise entries (S1).
- Duplicate a routine to a chosen date (S3).
- Delete a routine with confirmation.

**Workout History**
- Secondary stack screen opened from Home `Tu semana`.
- Open a saved workout.
- Review or edit it.

**Progreso**
- Review overall progression once its requirements are defined.
- Open exercise progression when applicable.

**Perfil**
- View or edit profile information.
- Open application settings.

Shared screens (Routine Detail, Record Workout, Workout Detail, Workout History, Exercise Progress, Profile edit) must be reusable regardless of the path used to reach them. Navigation must preserve the context the destination needs: selected date, routine or saved workout.

## 11. Bottom Sheets

Bottom sheets are used only where this section lists them.

### Usage rule

A task uses a sheet only if all three hold:
- **Short:** one decision, or a short form of at most six fields. A two-step flow with one decision per step is allowed only where the inventory says so (S2).
- **Contextual:** the user stays "inside" the originating screen.
- **Dismissible:** closing it loses nothing important.

Routine creation (S5) is an explicitly approved exception: it is a full-height sheet because it coordinates a short draft and the embedded S1 exercise flow. Everything else is a full screen. Destructive confirmations (delete routine, remove exercise entry, `Quitar de este día`) use the shared in-app Paper confirmation dialog, never a sheet and never a platform alert. The same dialog works on native and web.

Only the sheets in the inventory exist. If the implementer believes another one is needed, it records the proposal in its report and does not implement it.

### Technical contract

- Independent sheets (S2, S3, S4) are Expo Router routes with `presentation: 'formSheet'`. S2 and S5 use a full-height detent; S3 and S4 fit their content.
- S1 is a route sheet when opened from Routine Detail. During routine creation it uses the same content embedded in S5 so unsaved input is preserved; this is the only approved embedded-sheet exception.
- Do not install `@gorhom/bottom-sheet` or any other bottom-sheet library. The only manual drag gesture is the embedded S1 handle, approved so the draft form can be dismissed like a native sheet. It is limited to the handle area and must not compete with the form's scroll gesture.
- Before coding, check the Expo Router documentation for the installed SDK and confirm the options used: `sheetAllowedDetents`, `sheetGrabberVisible`, `sheetCornerRadius`.
- The grabber is visible. Corner radius, colors, spacing and typography come from design-system tokens; nothing is hardcoded in the screen.
- `SheetScaffold` owns the header, body and footer margins. Header actions align with body content horizontally, and iOS form-sheet headers reserve space above the title for the native grabber.
- Dragging down dismisses route sheets and the embedded S1. No sheet has a navigation-header back button.
- Multi-step sheets use an in-content `Volver` action; this is not a navigation back button.
- Dismissing by dragging discards unsaved changes without confirmation; only the sheet's primary action saves.
- After a successful save, the sheet closes and the user returns to the originating screen. S3 never opens the copy automatically.
- Do not use a centered dialog for a task flow. If `formSheet` cannot provide acceptable web behavior, the implementation may document a web-only fallback that reuses the same content and actions; it must be recorded before implementation.
- **Recorded web fallback (2026-10-26):** Expo Router's native stack does not implement `formSheet` on web, where it would replace the origin with a full screen. Sheet routes therefore use `presentation: 'transparentModal'` on web and render the same sheet content and actions in a centered Paper dialog. iOS and Android continue to use `formSheet`.
- **Web-only accessibility limitation (2026-10-26):** Paper's web dialog fallback does not expose a dialog role (`role="dialog"` or `role="alertdialog"`) or trap keyboard focus. This limitation is recorded for the web fallback only; V1 targets iOS and Android, where Paper's modal marks its content as modal for assistive technologies.

### Inventory

| ID | Origin | Trigger | Content | Detents |
|----|--------|---------|---------|---------|
| S1 | Routine Detail (route sheet); routine creation (embedded sheet) | `Añadir más ejercicios` (create) or tapping an entry (edit, prefilled) | Exercise name, optional note, planned sets, target repetition range, planned weight. In edit mode, a remove action confirmed with the in-app dialog. `Cancelar` and `Guardar` sit on either side of the title. During creation, saving the first exercise creates the routine and opens Routine Detail; `Cancelar` returns to S5. | `[0.6, 1]` |
| S2 | Home | `Usar una rutina` (date without routines) or `Añadir` (date with routines) | Step 1: choose a routine, with `Crear rutina` available. Step 2: `Solo este día` or `Repetir cada semana` with weekday selection. Rules are defined in Home. | `[1]` |
| S3 | Routines list | Duplicate icon on a routine card | Target date. Creates `<original name> COPIA` as defined in Routines. The target-date content scrolls on small screens. After saving, returns to Routines without opening the copy. | `fitToContents` |
| S4 | Routine Detail | Edit recurring weekdays | Seven weekday selections. Saves only the routine's recurring weekdays and never changes one-time dates. | `fitToContents` |
| S5 | Home, Routines and `Crear rutina` in S2 | `Nueva` or `Crear rutina` | Routine name and optional planning (Monday–Sunday) with `Cancelar`/`Continuar` on either side of the title; no exercise section. `Continuar` opens S1 for the first exercise; saving it creates the routine and opens Routine Detail. Creating a routine never assigns the selected date or a one-time assignment. | `[1]` |

### Acceptance criteria (all sheets)

- Dragging down closes route sheets and the embedded S1.
- The keyboard never covers an input, on iOS and Android.
- Content respects the top and bottom safe areas. Embedded S1 stays below the top safe area and does not reach the notch.
- Opens in one tap from its trigger.
- Uses only design-system tokens and shared components.
- A successful save closes the sheet and returns to the originating screen.
- S1 uses the same fields, validation and title-flanking actions from Routine Detail and routine creation.
- S5 has no navigation-header back button, keeps `Cancelar` and `Continuar` on either side of the title, and dismisses to the originating screen by dragging down.
- `Continuar` in S5 with a valid name opens S1 for the first exercise. Saving that exercise creates the routine and opens Routine Detail; S5 never displays an exercise list or `Añadir otro`. `Cancelar` in S1 returns to S5 without discarding the name or weekdays.
- Task flows never use a centered page dialog, except for a documented web-only fallback after technical validation; Paper dialogs are otherwise reserved for confirmations and brief acknowledgements.
- TypeScript compiles without errors.

## 12. Scope and Design Constraints

- Outside V1: live workout logging, rest timers, exercise videos, challenges, social features, nutrition tracking, AI coaching. Users may enter results after training.
- There is no separate exercise library or global exercise catalog; exercises are configured within individual routines.
- The app is for personal routine planning, workout recording and progression tracking.
- Visual references must not introduce functionality outside V1.
- Any UI component library introduced during implementation must be compatible with React Native, Expo, iOS and Android.
- The approved visual direction, palette, typography and UI component library are defined in `docs/desing/design-system.md`. Treat them as the current baseline and use shared tokens and components instead of screen-specific styling.

Reference documents:
- Product behavior and business rules: `docs/PRD.md`
- Architecture and technical decisions: `docs/architecture/overview.md`
- Database structure, relationships and integrity constraints: `docs/architecture/database.md`
- Frontend organization and dependency rules: `docs/architecture/frontend.md`

## 13. Pending Decisions

These are open and must not be treated as finalized requirements. They must not block features whose requirements are already defined.

- Define the metrics, charts, summaries and detailed behavior of Progress.
- Finalize the presentation of progression suggestions on the Progress tab and Exercise Progress. Home and Workout Detail are defined.

Resolved decisions:

- Navigation uses four persistent bottom tabs: Inicio, Rutinas, Progreso and Perfil; secondary screens live in the stack above them.
- Workout History opens from the Home `Tu semana` section through `Ver historial`; it is not a bottom-tab destination.
- Home is a weekly Monday–Sunday dashboard with previous/next week navigation, day selection, pending recommendations and weekly metrics. `specs/004-home/spec.md` defines its composition.
- Home routine cards show `Pendiente` or `Registrado` and never invent per-exercise completion counts such as `3/4 completados`.
- Home shows the same pending recommendations as Workout Detail. Workout Detail remains the primary presentation; Home provides an additional actionable surface.
- Weekly metrics show workout count, total volume and week-over-week volume variation. `Ver historial` lives in the `Tu semana` header.
- S1–S5 are the only sheets. S1 is shared with routine creation through the approved embedded-draft exception; S5 is the approved full-height routine creation sheet.
- S5 has no navigation-header back button and places `Cancelar`/`Continuar` on either side of its title. It collects only the routine name and optional planning. `Continuar` opens the first S1; saving that exercise creates the routine and opens Routine Detail. S5 never displays an exercise list, and `Cancelar` in S1 returns to the S5 draft.
- Embedded S1 is the only manually draggable sheet because it must preserve the S5 name and planning draft; it covers S5 below the top safe area and dismisses from its handle.
- Home keeps its current plan and scroll position while refreshing after a sheet or secondary screen closes.
- Routine Detail shows both recurring weekdays and one-time dates, and one-time dates can be removed without changing recurrence.
- Duplicating a routine returns to the Routines screen and does not open the copy automatically.
- Destructive confirmations use the in-app Paper dialog on native and web.
- The Home greeting is `Hola` until Profile is implemented, then `Hola, <name>`.