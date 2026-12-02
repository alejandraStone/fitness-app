/**
 * Loads saved-workout summaries for one visible date range.
 *
 * The query uses a half-open range `[startDate, endDateExclusive)` so the first
 * day is included and the exclusive end never leaks an adjacent day.
 * Scheduled routines are never part of the result.
 *
 * Requirements: `specs/004-home/spec.md` FR-04 and
 * `specs/004-home/plan.md` §2.2.
 */

import {
  validateDateOnly,
  type DateOnly,
} from '../../domain/routines';
import type { WorkoutRepository, WorkoutSummary } from '../../domain/workouts';
import {
  workoutLoadFailedError,
  type WorkoutError,
} from './workout-errors';
import { orderWorkoutSummaries } from './workout-summary-order';

/** External dependencies required to list workouts in a date range. */
export interface ListWorkoutsByDateRangeDependencies {
  workoutRepository: WorkoutRepository;
}

/** Outcome of listing saved workouts in a date range. */
export type ListWorkoutsByDateRangeResult =
  | { ok: true; summaries: WorkoutSummary[] }
  | { ok: false; errors: WorkoutError[] };

/**
 * Returns saved-workout summaries whose date is inside the half-open range,
 * newest first.
 *
 * Both boundaries must be valid date-only values. An empty or inverted range
 * is a valid read that returns no summaries.
 */
export async function listWorkoutsByDateRange(
  startDate: DateOnly,
  endDateExclusive: DateOnly,
  dependencies: ListWorkoutsByDateRangeDependencies,
): Promise<ListWorkoutsByDateRangeResult> {
  const startValidation = validateDateOnly(startDate);
  if (!startValidation.ok) {
    return { ok: false, errors: startValidation.errors };
  }

  const endValidation = validateDateOnly(endDateExclusive);
  if (!endValidation.ok) {
    return { ok: false, errors: endValidation.errors };
  }

  try {
    const summaries =
      await dependencies.workoutRepository.findSummariesByDateRange(
        startValidation.value,
        endValidation.value,
      );
    return { ok: true, summaries: orderWorkoutSummaries(summaries) };
  } catch {
    return {
      ok: false,
      errors: [
        workoutLoadFailedError(
          'No se pudieron cargar los entrenamientos de la semana. Inténtalo de nuevo.',
        ),
      ],
    };
  }
}
