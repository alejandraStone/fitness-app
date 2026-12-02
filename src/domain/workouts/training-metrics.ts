/**
 * Pure weekly training metric rules.
 *
 * Volume is derived from recorded actual sets only. Planned targets, scheduled
 * routines and calendar days never contribute to these values.
 *
 * Requirements: `specs/004-home/spec.md` FR-04 and
 * `specs/004-home/plan.md` §2.1.
 */

import type { Workout, WorkoutSetPerformance } from './models';

/**
 * Returns the external volume of one recorded set in kilograms.
 *
 * The value is `weightKg × reps`. Zero weight represents an exercise without
 * external load and therefore contributes no volume.
 */
export function computeSetVolumeKg(set: WorkoutSetPerformance): number {
  return set.weightKg * set.reps;
}

/**
 * Returns the total external volume of one saved workout in kilograms.
 *
 * Every recorded set of every exercise contributes with its actual weight and
 * repetitions.
 */
export function computeWorkoutVolumeKg(workout: Workout): number {
  let totalVolumeKg = 0;

  for (const exercise of workout.exercises) {
    for (const set of exercise.sets) {
      totalVolumeKg += computeSetVolumeKg(set);
    }
  }

  return totalVolumeKg;
}

/**
 * Returns the rounded percentage change between two volumes.
 *
 * There is no comparison when either volume is zero or negative, because no
 * meaningful percentage can be derived from a missing external load. The
 * percentage is rounded to the nearest whole number and negative zero is
 * normalized to zero. Underlying volumes are never rounded before comparison.
 */
export function computeVolumeImprovementPercent(
  currentVolumeKg: number,
  previousVolumeKg: number,
): number | null {
  if (currentVolumeKg <= 0 || previousVolumeKg <= 0) {
    return null;
  }

  const improvement = ((currentVolumeKg - previousVolumeKg) / previousVolumeKg) * 100;
  const rounded = Math.round(improvement);

  return Object.is(rounded, -0) ? 0 : rounded;
}
