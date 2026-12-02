/**
 * Loads derived training metrics for one Monday–Sunday week.
 *
 * The selected week and the immediately previous week are read through one
 * repository aggregate per week. Nothing is persisted.
 *
 * Requirements: `specs/004-home/spec.md` FR-04 and
 * `specs/004-home/plan.md` §2.2.
 */

import {
  addDays,
  endOfWeek,
  shiftWeek,
  startOfWeek,
  validateDateOnly,
  type DateOnly,
} from '../../domain/routines';
import {
  computeVolumeImprovementPercent,
  type TrainingMetrics,
  type WorkoutRepository,
} from '../../domain/workouts';
import {
  workoutMetricsLoadFailedError,
  type WorkoutError,
} from './workout-errors';

/** External dependencies required to load weekly training metrics. */
export interface GetWeeklyTrainingMetricsDependencies {
  workoutRepository: WorkoutRepository;
}

/** Training metrics for a selected week and its comparison week. */
export interface WeeklyTrainingMetrics {
  /** Monday of the selected week. */
  weekStart: DateOnly;
  /** Sunday of the selected week. */
  weekEnd: DateOnly;
  /** Saved workouts in the selected week. */
  workoutCount: number;
  /** Recorded external volume in the selected week. */
  totalVolumeKg: number;
  /** Saved workouts in the immediately previous week. */
  previousWeekWorkoutCount: number;
  /** Recorded external volume in the immediately previous week. */
  previousWeekVolumeKg: number;
  /** Rounded volume variation, or `null` when no comparison is possible. */
  improvementPercent: number | null;
}

/** Outcome of loading weekly training metrics. */
export type GetWeeklyTrainingMetricsResult =
  | { ok: true; metrics: WeeklyTrainingMetrics }
  | { ok: false; errors: WorkoutError[] };

/**
 * Returns the training metrics for the Monday–Sunday week containing
 * `selectedDate`, compared with the immediately previous week.
 *
 * Any valid date is normalized to its week. The half-open reads use the Monday
 * and the following Monday, so both week boundaries are stable and no day is
 * counted twice. Invalid dates and repository failures return Spanish errors.
 */
export async function getWeeklyTrainingMetrics(
  selectedDate: DateOnly,
  dependencies: GetWeeklyTrainingMetricsDependencies,
): Promise<GetWeeklyTrainingMetricsResult> {
  const validation = validateDateOnly(selectedDate);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  let weekStart: DateOnly;
  let weekEnd: DateOnly;
  let nextWeekStart: DateOnly;
  let previousWeekStart: DateOnly;

  try {
    weekStart = startOfWeek(validation.value);
    weekEnd = endOfWeek(validation.value);
    nextWeekStart = addDays(weekEnd, 1);
    previousWeekStart = shiftWeek(weekStart, -1);
  } catch {
    return { ok: false, errors: [workoutMetricsLoadFailedError()] };
  }

  try {
    const [selectedWeek, previousWeek] = await Promise.all([
      dependencies.workoutRepository.findTrainingMetricsByDateRange(
        weekStart,
        nextWeekStart,
      ),
      dependencies.workoutRepository.findTrainingMetricsByDateRange(
        previousWeekStart,
        weekStart,
      ),
    ]);

    return {
      ok: true,
      metrics: {
        weekStart,
        weekEnd,
        workoutCount: selectedWeek.workoutCount,
        totalVolumeKg: selectedWeek.totalVolumeKg,
        previousWeekWorkoutCount: previousWeek.workoutCount,
        previousWeekVolumeKg: previousWeek.totalVolumeKg,
        improvementPercent: computeVolumeImprovementPercent(
          selectedWeek.totalVolumeKg,
          previousWeek.totalVolumeKg,
        ),
      },
    };
  } catch {
    return { ok: false, errors: [workoutMetricsLoadFailedError()] };
  }
}

/** Re-exported metric shape used by the aggregate repository read. */
export type { TrainingMetrics };
