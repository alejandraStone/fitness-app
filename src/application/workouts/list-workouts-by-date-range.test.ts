import { describe, expect, it } from '@jest/globals';

import type { DateOnly } from '../../domain/routines';
import type {
  Workout,
  WorkoutRepository,
  WorkoutSummary,
} from '../../domain/workouts';
import { listWorkoutsByDateRange } from './list-workouts-by-date-range';

interface DateRangeCall {
  startDate: DateOnly;
  endDateExclusive: DateOnly;
}

function createSummary(
  overrides: Partial<WorkoutSummary> = {},
): WorkoutSummary {
  return {
    id: 'workout-1',
    routineId: 'routine-1',
    date: '2026-10-19',
    routineNameSnapshot: 'Lower A',
    savedAt: '2026-10-19T18:00:00.000Z',
    exerciseCount: 2,
    totalSets: 4,
    totalReps: 28,
    ...overrides,
  };
}

interface InMemoryWorkoutRepository extends WorkoutRepository {
  dateRangeCalls: DateRangeCall[];
}

function createRepository(
  summaries: WorkoutSummary[] = [],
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
    async findSummariesByDateRange(
      startDate: DateOnly,
      endDateExclusive: DateOnly,
    ): Promise<WorkoutSummary[]> {
      dateRangeCalls.push({ startDate, endDateExclusive });
      if (error !== undefined) {
        throw error;
      }
      return summaries.filter(
        (summary) =>
          summary.date >= startDate && summary.date < endDateExclusive,
      );
    },
    async findTrainingMetricsByDateRange(): Promise<{
      workoutCount: number;
      totalVolumeKg: number;
    }> {
      throw new Error('Not used in this test.');
    },
    async findPreviousPerformanceCandidates(): Promise<Workout[]> {
      throw new Error('Not used in this test.');
    },
    async updateActualSets(): Promise<void> {
      throw new Error('Not used in this test.');
    },
  };
}

describe('listWorkoutsByDateRange', () => {
  it('includes the first day, excludes the exclusive end and orders newest first', async () => {
    const firstDay = createSummary({
      id: 'workout-first',
      date: '2026-10-19',
      savedAt: '2026-10-19T18:00:00.000Z',
    });
    const lastDay = createSummary({
      id: 'workout-last',
      date: '2026-10-25',
      savedAt: '2026-10-25T18:00:00.000Z',
    });
    const beforeRange = createSummary({
      id: 'workout-before',
      date: '2026-10-18',
      savedAt: '2026-10-18T18:00:00.000Z',
    });
    const exclusiveEnd = createSummary({
      id: 'workout-next-week',
      date: '2026-10-26',
      savedAt: '2026-10-26T18:00:00.000Z',
    });
    const repository = createRepository([
      firstDay,
      lastDay,
      beforeRange,
      exclusiveEnd,
    ]);

    const result = await listWorkoutsByDateRange(
      '2026-10-19',
      '2026-10-26',
      { workoutRepository: repository },
    );

    expect(result).toEqual({
      ok: true,
      summaries: [lastDay, firstDay],
    });
    expect(repository.dateRangeCalls).toEqual([
      { startDate: '2026-10-19', endDateExclusive: '2026-10-26' },
    ]);
  });

  it('returns an empty list for a week without saved workouts', async () => {
    const repository = createRepository([
      createSummary({ date: '2026-09-30' }),
    ]);

    const result = await listWorkoutsByDateRange(
      '2026-10-19',
      '2026-10-26',
      { workoutRepository: repository },
    );

    expect(result).toEqual({ ok: true, summaries: [] });
  });

  it('returns an empty list for an empty range', async () => {
    const repository = createRepository([
      createSummary({ date: '2026-10-20' }),
    ]);

    const result = await listWorkoutsByDateRange(
      '2026-10-26',
      '2026-10-19',
      { workoutRepository: repository },
    );

    expect(result).toEqual({ ok: true, summaries: [] });
    expect(repository.dateRangeCalls).toEqual([
      { startDate: '2026-10-26', endDateExclusive: '2026-10-19' },
    ]);
  });

  it('supports ranges across month and year boundaries', async () => {
    const repository = createRepository([
      createSummary({ id: 'workout-year-end', date: '2026-12-31' }),
      createSummary({ id: 'workout-new-year', date: '2027-01-03' }),
    ]);

    const result = await listWorkoutsByDateRange(
      '2026-12-28',
      '2027-01-04',
      { workoutRepository: repository },
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.summaries.map((summary) => summary.id)).toEqual([
        'workout-new-year',
        'workout-year-end',
      ]);
    }
  });

  it('rejects an invalid start date before reading persistence', async () => {
    const repository = createRepository();

    const result = await listWorkoutsByDateRange(
      '2026-02-30' as DateOnly,
      '2026-03-02',
      { workoutRepository: repository },
    );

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

  it('rejects an invalid exclusive end before reading persistence', async () => {
    const repository = createRepository();

    const result = await listWorkoutsByDateRange(
      '2026-10-19',
      'not-a-date' as DateOnly,
      { workoutRepository: repository },
    );

    expect(result.ok).toBe(false);
    expect(repository.dateRangeCalls).toEqual([]);
  });

  it('translates persistence failures into a Spanish recoverable error', async () => {
    const repository = createRepository(
      [],
      new Error('SQLITE_IOERR: read failed'),
    );

    const result = await listWorkoutsByDateRange(
      '2026-10-19',
      '2026-10-26',
      { workoutRepository: repository },
    );

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'workout',
          code: 'workout.load.failed',
          message:
            'No se pudieron cargar los entrenamientos de la semana. Inténtalo de nuevo.',
        },
      ],
    });
  });
});
