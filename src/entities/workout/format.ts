import type { DateOnly } from '../../domain/routines';
import type { WorkoutSet, WorkoutSummary } from '../../domain/workouts';
import { formatFullDate } from '../calendar/format';
import {
  formatRepRange,
  formatSetCount,
  formatWeightKg,
} from '../routine/format';

/** Formats a saved workout date as `lunes, 2 de noviembre de 2026`. */
export function formatWorkoutDate(date: DateOnly): string {
  return formatFullDate(date);
}

/** Formats an exercise count with the correct singular or plural noun. */
export function formatExerciseCount(count: number): string {
  return `${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}`;
}

/** Formats a recorded repetition count with the correct Spanish noun. */
export function formatRepCount(count: number): string {
  return formatRepRange(count, count);
}

/** Formats one recorded set as `80 kg · 8 repeticiones`. */
export function formatSetPerformance(weightKg: number, reps: number): string {
  return `${formatWeightKg(weightKg)} · ${formatRepCount(reps)}`;
}

/**
 * Formats the actual weight used across one exercise.
 *
 * A uniform weight is summarized directly; different weights stay explicit in
 * the expanded set rows.
 */
export function formatExerciseUsedWeight(
  sets: readonly WorkoutSet[],
): string {
  if (sets.length === 0) {
    return 'Sin peso registrado';
  }

  const firstWeight = sets[0].weightKg;
  return sets.every((set) => set.weightKg === firstWeight)
    ? formatWeightKg(firstWeight)
    : 'Varios pesos';
}

/**
 * Counts recorded sets that were actually completed.
 *
 * A set recorded with zero repetitions was attempted but not completed, so it
 * does not count toward exercise completion.
 */
export function countCompletedSets(sets: readonly WorkoutSet[]): number {
  return sets.filter((set) => set.reps > 0).length;
}

/** Formats the concise history summary `N ejercicios · N series`. */
export function formatWorkoutHistorySummary(
  summary: Pick<WorkoutSummary, 'exerciseCount' | 'totalSets'>,
): string {
  return `${formatExerciseCount(summary.exerciseCount)} · ${formatSetCount(
    summary.totalSets,
  )}`;
}

/** Copy shown when no week-over-week comparison is possible. */
export const NO_COMPARISON_LABEL = 'Sin comparación todavía';

/** Copy shown when a week has workouts but no recorded external load. */
export const NO_EXTERNAL_LOAD_LABEL = 'Sin carga externa';

const VOLUME_FORMATTER = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 2,
  useGrouping: true,
});

/** Formats a volume in kilograms with Spanish separators and no extra decimals. */
export function formatVolumeKg(volumeKg: number): string {
  return `${VOLUME_FORMATTER.format(volumeKg)} kg`;
}

/**
 * Formats the selected week's total volume.
 *
 * A week with saved workouts but no external load must not show `0 kg` as if
 * no training occurred. A week without saved workouts keeps `0 kg`.
 */
export function formatWeeklyVolume(
  volumeKg: number,
  workoutCount: number,
): string {
  if (workoutCount > 0 && volumeKg <= 0) {
    return NO_EXTERNAL_LOAD_LABEL;
  }

  return formatVolumeKg(volumeKg);
}

/** Formats the signed personal improvement, or the no-comparison copy. */
export function formatPersonalImprovement(percent: number | null): string {
  if (percent === null) {
    return NO_COMPARISON_LABEL;
  }

  return `${percent > 0 ? '+' : ''}${percent} %`;
}

