import { describe, expect, it } from '@jest/globals';

import type { DateOnly } from '../../domain/routines';
import type {
  TrainingMetrics,
  Workout,
  WorkoutRepository,
  WorkoutSummary,
} from '../../domain/workouts';
import { getWeeklyTrainingMetrics } from './get-weekly-training-metrics';

interface DateRangeCall {
  startDate: DateOnly;
  endDateExclusive: DateOnly;
}

interface InMemoryWorkoutRepository extends WorkoutRepository {
  dateRangeCalls: DateRangeCall[];
}

function createRepository(
  metricsByRange: Record<string, TrainingMetrics> = {},
  error?: Error,
): InMemoryWorkoutRepository {
  const dateRangeCalls: DateRangeCall[] = [];

  return {
    dateRangeCalls,
    async create(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async findAll(): Promise<Workout[]> {
      throw new Error('Not used in this test.');
    },
    async findById(): Promise<Workout | null> {
      throw new Error('Not used in this test.');
    },
    async findByRoutineAndDate(): Promise<Workout | null> {
      throw new Error('Not used in this test.');
    },
    async findSummaries(): Promise<WorkoutSummary[]> {
      throw new Error('Not used in this test.');
    },
    async findSummariesByDateRange(): Promise<WorkoutSummary[]> {
      throw new Error('Not used in this test.');
    },
    async findTrainingMetricsByDateRange(
      startDate: DateOnly,
      endDateExclusive: DateOnly,
    ): Promise<TrainingMetrics> {
      dateRangeCalls.push({ startDate, endDateExclusive });
      if (error !== undefined) {
        throw error;
      }

      return (
        metricsByRange[`${startDate}|${endDateExclusive}`] ?? {
          workoutCount: 0,
          totalVolumeKg: 0,
        }
      );
    },
    async findPreviousPerformanceCandidates(): Promise<Workout[]> {
      throw new Error('Not used in this test.');
    },
    async updateActualSets(): Promise<void> {
      throw new Error('Not used in this test.');
    },
  };
}

const SELECTED_WEEK = '2026-10-19|2026-10-26';
const PREVIOUS_WEEK = '2026-10-12|2026-10-19';

describe('getWeeklyTrainingMetrics', () => {
  it('normalizes any date to its Monday–Sunday week and reads both weeks', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 2, totalVolumeKg: 1200 },
      [PREVIOUS_WEEK]: { workoutCount: 1, totalVolumeKg: 1000 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-21', {
      workoutRepository: repository,
    });

    expect(result).toEqual({
      ok: true,
      metrics: {
        weekStart: '2026-10-19',
        weekEnd: '2026-10-25',
        workoutCount: 2,
        totalVolumeKg: 1200,
        previousWeekWorkoutCount: 1,
        previousWeekVolumeKg: 1000,
        improvementPercent: 20,
      },
    });
    expect(repository.dateRangeCalls).toHaveLength(2);
    expect(repository.dateRangeCalls).toEqual(
      expect.arrayContaining([
        { startDate: '2026-10-19', endDateExclusive: '2026-10-26' },
        { startDate: '2026-10-12', endDateExclusive: '2026-10-19' },
      ]),
    );
  });

  it('returns zero values and no comparison for two empty weeks', async () => {
    const repository = createRepository();

    const result = await getWeeklyTrainingMetrics('2026-10-21', {
      workoutRepository: repository,
    });

    expect(result).toEqual({
      ok: true,
      metrics: {
        weekStart: '2026-10-19',
        weekEnd: '2026-10-25',
        workoutCount: 0,
        totalVolumeKg: 0,
        previousWeekWorkoutCount: 0,
        previousWeekVolumeKg: 0,
        improvementPercent: null,
      },
    });
  });

  it('returns the previous-week count when the selected week is empty', async () => {
    const repository = createRepository({
      [PREVIOUS_WEEK]: { workoutCount: 3, totalVolumeKg: 900 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics).toMatchObject({
        workoutCount: 0,
        totalVolumeKg: 0,
        previousWeekWorkoutCount: 3,
        previousWeekVolumeKg: 900,
        improvementPercent: null,
      });
    }
  });

  it('normalizes a Sunday to the week that started six days earlier', async () => {
    const repository = createRepository();

    const result = await getWeeklyTrainingMetrics('2026-11-01', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.weekStart).toBe('2026-10-26');
      expect(result.metrics.weekEnd).toBe('2026-11-01');
    }
    expect(repository.dateRangeCalls).toEqual(
      expect.arrayContaining([
        { startDate: '2026-10-26', endDateExclusive: '2026-11-02' },
        { startDate: '2026-10-19', endDateExclusive: '2026-10-26' },
      ]),
    );
  });

  it('keeps the week boundaries stable across a year change', async () => {
    const repository = createRepository({
      '2026-12-28|2027-01-04': { workoutCount: 1, totalVolumeKg: 500 },
      '2026-12-21|2026-12-28': { workoutCount: 1, totalVolumeKg: 400 },
    });

    const result = await getWeeklyTrainingMetrics('2026-12-31', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics).toMatchObject({
        weekStart: '2026-12-28',
        weekEnd: '2027-01-03',
        workoutCount: 1,
        totalVolumeKg: 500,
        previousWeekWorkoutCount: 1,
        previousWeekVolumeKg: 400,
        improvementPercent: 25,
      });
    }
    expect(repository.dateRangeCalls).toEqual(
      expect.arrayContaining([
        { startDate: '2026-12-28', endDateExclusive: '2027-01-04' },
        { startDate: '2026-12-21', endDateExclusive: '2026-12-28' },
      ]),
    );
  });

  it('reports growth as a positive rounded percentage', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 2, totalVolumeKg: 1234 },
      [PREVIOUS_WEEK]: { workoutCount: 2, totalVolumeKg: 1000 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.improvementPercent).toBe(23);
    }
  });

  it('reports decline as a negative percentage without a comparison error', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 1, totalVolumeKg: 750 },
      [PREVIOUS_WEEK]: { workoutCount: 2, totalVolumeKg: 1000 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.improvementPercent).toBe(-25);
    }
  });

  it('reports no change as zero', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 2, totalVolumeKg: 1000 },
      [PREVIOUS_WEEK]: { workoutCount: 2, totalVolumeKg: 1000 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.improvementPercent).toBe(0);
    }
  });

  it('returns no comparison when the selected week has no external load', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 1, totalVolumeKg: 0 },
      [PREVIOUS_WEEK]: { workoutCount: 1, totalVolumeKg: 800 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.totalVolumeKg).toBe(0);
      expect(result.metrics.improvementPercent).toBeNull();
    }
  });

  it('returns no comparison when the previous week has no external load', async () => {
    const repository = createRepository({
      [SELECTED_WEEK]: { workoutCount: 1, totalVolumeKg: 800 },
      [PREVIOUS_WEEK]: { workoutCount: 1, totalVolumeKg: 0 },
    });

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.metrics.previousWeekVolumeKg).toBe(0);
      expect(result.metrics.improvementPercent).toBeNull();
    }
  });

  it('rejects an invalid date before reading persistence', async () => {
    const repository = createRepository();

    const result = await getWeeklyTrainingMetrics('2026-02-30' as DateOnly, {
      workoutRepository: repository,
    });

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'date',
          code: 'schedule.date.invalid',
          message:
            'La fecha debe ser una fecha de calendario válida en formato AAAA-MM-DD.',
        },
      ],
    });
    expect(repository.dateRangeCalls).toEqual([]);
  });

  it('translates persistence failures into a Spanish recoverable error', async () => {
    const repository = createRepository(
      {},
      new Error('SQLITE_IOERR: read failed'),
    );

    const result = await getWeeklyTrainingMetrics('2026-10-19', {
      workoutRepository: repository,
    });

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'metrics',
          code: 'workout.metrics.load.failed',
          message: 'No se pudieron cargar tus métricas. Inténtalo de nuevo.',
        },
      ],
    });
  });
});
