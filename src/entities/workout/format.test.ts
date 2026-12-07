import { describe, expect, it } from '@jest/globals';

import type { WorkoutSet } from '../../domain/workouts';
import {
  countCompletedSets,
  formatExerciseUsedWeight,
  formatPersonalImprovement,
  formatRepCount,
  formatSetPerformance,
  formatVolumeKg,
  formatWeeklyVolume,
  formatWorkoutDate,
  formatWorkoutHistorySummary,
  NO_COMPARISON_LABEL,
  NO_EXTERNAL_LOAD_LABEL,
} from './format';

describe('workout presentation formatting', () => {
  it('formats a saved workout date in Spanish with its weekday and year', () => {
    expect(formatWorkoutDate('2026-11-02')).toBe(
      'lunes, 2 de noviembre de 2026',
    );
  });

  it('formats the concise history summary with singular and plural labels', () => {
    expect(
      formatWorkoutHistorySummary({ exerciseCount: 1, totalSets: 1 }),
    ).toBe('1 ejercicio · 1 serie');
    expect(
      formatWorkoutHistorySummary({ exerciseCount: 3, totalSets: 12 }),
    ).toBe('3 ejercicios · 12 series');
    expect(
      formatWorkoutHistorySummary({ exerciseCount: 0, totalSets: 0 }),
    ).toBe('0 ejercicios · 0 series');
  });

  it('formats recorded sets with decimals, zero kilograms and singular repetitions', () => {
    expect(formatSetPerformance(72.5, 8)).toBe('72.5 kg · 8 repeticiones');
    expect(formatSetPerformance(0, 1)).toBe('0 kg · 1 repetición');
    expect(formatRepCount(1)).toBe('1 repetición');
    expect(formatRepCount(8)).toBe('8 repeticiones');
  });

  it('summarizes a uniform used weight and marks varying set weights', () => {
    const set = (weightKg: number): WorkoutSet => ({
      id: `set-${weightKg}`,
      setNumber: 1,
      weightKg,
      reps: 8,
    });

    expect(formatExerciseUsedWeight([set(50), set(50)])).toBe('50 kg');
    expect(formatExerciseUsedWeight([set(50), set(52.5)])).toBe(
      'Varios pesos',
    );
    expect(formatExerciseUsedWeight([])).toBe('Sin peso registrado');
  });

  it('counts only sets completed with at least one repetition', () => {
    const set = (reps: number): WorkoutSet => ({
      id: `set-${reps}`,
      setNumber: 1,
      weightKg: 50,
      reps,
    });

    expect(countCompletedSets([set(8), set(0), set(10)])).toBe(2);
    expect(countCompletedSets([set(0), set(0)])).toBe(0);
    expect(countCompletedSets([])).toBe(0);
  });

  it('formats volume with Spanish separators and no unnecessary decimals', () => {
    expect(formatVolumeKg(0)).toBe('0 kg');
    expect(formatVolumeKg(72.5)).toBe('72,5 kg');
    expect(formatVolumeKg(1234)).toBe('1.234 kg');
  });

  it('distinguishes a week without external load from a week without workouts', () => {
    expect(formatWeeklyVolume(0, 1)).toBe(NO_EXTERNAL_LOAD_LABEL);
    expect(formatWeeklyVolume(0, 0)).toBe('0 kg');
    expect(formatWeeklyVolume(1234, 2)).toBe('1.234 kg');
  });

  it('formats signed improvement and the no-comparison copy', () => {
    expect(formatPersonalImprovement(12)).toBe('+12 %');
    expect(formatPersonalImprovement(-8)).toBe('-8 %');
    expect(formatPersonalImprovement(0)).toBe('0 %');
    expect(formatPersonalImprovement(null)).toBe(NO_COMPARISON_LABEL);
    expect(NO_COMPARISON_LABEL).toBe('Sin comparación todavía');
    expect(NO_EXTERNAL_LOAD_LABEL).toBe('Sin carga externa');
  });
});
