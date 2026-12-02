import { describe, expect, it } from '@jest/globals';

import type { ProgressionDecisionRepository } from '../../domain/progression';
import type {
  Routine,
  RoutineExercise,
  RoutineId,
  RoutineRepository,
} from '../../domain/routines';
import type {
  Workout,
  WorkoutExercise,
  WorkoutExerciseId,
  WorkoutId,
  WorkoutRepository,
  WorkoutSet,
  WorkoutSummary,
} from '../../domain/workouts';
import { getHomeProgression } from './get-home-progression';

const CREATED = '2026-11-01T08:00:00.000Z';

function createSet(overrides: Partial<WorkoutSet> = {}): WorkoutSet {
  return {
    id: 'set-1',
    setNumber: 1,
    weightKg: 50,
    reps: 8,
    ...overrides,
  };
}

function createExercise(
  overrides: Partial<WorkoutExercise> = {},
): WorkoutExercise {
  return {
    id: 'workout-exercise-1',
    nameSnapshot: 'Sentadilla',
    order: 0,
    plannedSets: 3,
    plannedRepsMin: 6,
    plannedRepsMax: 8,
    plannedWeightKg: 50,
    sets: [
      createSet({ id: 'set-1', setNumber: 1 }),
      createSet({ id: 'set-2', setNumber: 2 }),
      createSet({ id: 'set-3', setNumber: 3 }),
    ],
    ...overrides,
  };
}

function createWorkout(overrides: Partial<Workout> = {}): Workout {
  return {
    id: 'workout-1',
    routineId: 'routine-1',
    date: '2026-11-10',
    routineNameSnapshot: 'Pierna A',
    savedAt: '2026-11-10T18:00:00.000Z',
    exercises: [createExercise()],
    ...overrides,
  };
}

function createRoutineExercise(
  overrides: Partial<RoutineExercise> = {},
): RoutineExercise {
  return {
    id: 'routine-exercise-1',
    routineId: 'routine-1',
    name: 'Sentadilla',
    order: 0,
    targetSets: 3,
    targetRepsMin: 6,
    targetRepsMax: 8,
    targetWeightKg: 50,
    ...overrides,
  };
}

function createRoutine(overrides: Partial<Routine> = {}): Routine {
  return {
    id: 'routine-1',
    name: 'Pierna A',
    weekdays: [1],
    exercises: [createRoutineExercise()],
    createdAt: CREATED,
    updatedAt: CREATED,
    ...overrides,
  };
}

interface InMemoryWorkoutRepository extends WorkoutRepository {
  findAllCalls: number;
}

function createWorkoutRepository(
  workouts: Workout[] = [],
  error?: Error,
): InMemoryWorkoutRepository {
  const repository: InMemoryWorkoutRepository = {
    findAllCalls: 0,
    async create(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async findAll(): Promise<Workout[]> {
      repository.findAllCalls += 1;
      if (error !== undefined) {
        throw error;
      }
      return workouts;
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

  return repository;
}

interface InMemoryRoutineRepository extends RoutineRepository {
  findAllCalls: number;
}

function createRoutineRepository(
  routines: Routine[] = [],
  error?: Error,
): InMemoryRoutineRepository {
  const repository: InMemoryRoutineRepository = {
    findAllCalls: 0,
    async create(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async findAll(): Promise<Routine[]> {
      repository.findAllCalls += 1;
      if (error !== undefined) {
        throw error;
      }
      return routines;
    },
    async findById(id: RoutineId): Promise<Routine | null> {
      throw new Error('Not used in this test.');
    },
    async update(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async delete(): Promise<boolean> {
      throw new Error('Not used in this test.');
    },
  };

  return repository;
}

interface InMemoryDecisionRepository extends ProgressionDecisionRepository {
  findAllCalls: number;
}

function createDecisionRepository(
  decisionIds: WorkoutExerciseId[] = [],
  error?: Error,
): InMemoryDecisionRepository {
  const repository: InMemoryDecisionRepository = {
    findAllCalls: 0,
    async findKeepWeightDecisionIds(
      _workoutId: WorkoutId,
    ): Promise<WorkoutExerciseId[]> {
      throw new Error('Not used in this test.');
    },
    async findAllKeepWeightDecisionIds(): Promise<WorkoutExerciseId[]> {
      repository.findAllCalls += 1;
      if (error !== undefined) {
        throw error;
      }
      return decisionIds;
    },
    async saveKeepWeightDecision(): Promise<void> {
      throw new Error('Not used in this test.');
    },
  };

  return repository;
}

function createDependencies(
  options: {
    workouts?: Workout[];
    workoutError?: Error;
    routines?: Routine[];
    routineError?: Error;
    decisions?: WorkoutExerciseId[];
    decisionError?: Error;
  } = {},
) {
  return {
    workoutRepository: createWorkoutRepository(
      options.workouts ?? [],
      options.workoutError,
    ),
    routineRepository: createRoutineRepository(
      options.routines ?? [createRoutine()],
      options.routineError,
    ),
    progressionDecisionRepository: createDecisionRepository(
      options.decisions ?? [],
      options.decisionError,
    ),
  };
}

describe('getHomeProgression', () => {
  it('returns pending recommendations across workouts ordered newest first', async () => {
    const squatWorkout = createWorkout();
    const benchWorkout = createWorkout({
      id: 'workout-2',
      routineId: 'routine-2',
      date: '2026-11-12',
      savedAt: '2026-11-12T18:00:00.000Z',
      routineNameSnapshot: 'Empuje A',
      exercises: [
        createExercise({
          id: 'workout-exercise-2',
          nameSnapshot: 'Press banca',
          order: 0,
        }),
      ],
    });
    const benchRoutine = createRoutine({
      id: 'routine-2',
      name: 'Empuje A',
      exercises: [
        createRoutineExercise({
          id: 'routine-exercise-2',
          routineId: 'routine-2',
          name: 'Press banca',
        }),
      ],
    });

    const dependencies = createDependencies({
      workouts: [squatWorkout, benchWorkout],
      routines: [createRoutine(), benchRoutine],
    });

    const result = await getHomeProgression(dependencies);

    expect(result).toEqual({
      ok: true,
      recommendations: [
        {
          workoutExerciseId: 'workout-exercise-2',
          routineExerciseId: 'routine-exercise-2',
          exerciseName: 'Press banca',
          repetitions: [8, 8, 8],
          plannedRepsMax: 8,
          plannedWeightKg: 50,
        },
        {
          workoutExerciseId: 'workout-exercise-1',
          routineExerciseId: 'routine-exercise-1',
          exerciseName: 'Sentadilla',
          repetitions: [8, 8, 8],
          plannedRepsMax: 8,
          plannedWeightKg: 50,
        },
      ],
    });
    expect(dependencies.workoutRepository.findAllCalls).toBe(1);
    expect(dependencies.routineRepository.findAllCalls).toBe(1);
    expect(dependencies.progressionDecisionRepository.findAllCalls).toBe(1);
  });

  it('returns no recommendations when there are no saved workouts', async () => {
    const result = await getHomeProgression(createDependencies());

    expect(result).toEqual({ ok: true, recommendations: [] });
  });

  it('skips workouts whose source routine was deleted', async () => {
    const deletedRoutineWorkout = createWorkout();
    const activeWorkout = createWorkout({
      id: 'workout-2',
      routineId: 'routine-2',
      date: '2026-11-12',
      savedAt: '2026-11-12T18:00:00.000Z',
      routineNameSnapshot: 'Empuje A',
      exercises: [
        createExercise({
          id: 'workout-exercise-2',
          nameSnapshot: 'Press banca',
        }),
      ],
    });
    const activeRoutine = createRoutine({
      id: 'routine-2',
      name: 'Empuje A',
      exercises: [
        createRoutineExercise({
          id: 'routine-exercise-2',
          routineId: 'routine-2',
          name: 'Press banca',
        }),
      ],
    });

    const result = await getHomeProgression(
      createDependencies({
        workouts: [deletedRoutineWorkout, activeWorkout],
        routines: [activeRoutine],
      }),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(
        result.recommendations.map(
          (recommendation) => recommendation.workoutExerciseId,
        ),
      ).toEqual(['workout-exercise-2']);
    }
  });

  it('omits recommendations with a keep-weight decision', async () => {
    const workout = createWorkout();

    const result = await getHomeProgression(
      createDependencies({
        workouts: [workout],
        decisions: ['workout-exercise-1'],
      }),
    );

    expect(result).toEqual({ ok: true, recommendations: [] });
  });

  it('omits recommendations when the current planned weight changed', async () => {
    const workout = createWorkout();
    const routine = createRoutine({
      exercises: [createRoutineExercise({ targetWeightKg: 55 })],
    });

    const result = await getHomeProgression(
      createDependencies({ workouts: [workout], routines: [routine] }),
    );

    expect(result).toEqual({ ok: true, recommendations: [] });
  });

  it('translates workout read failures without exposing storage details', async () => {
    const result = await getHomeProgression(
      createDependencies({ workoutError: new Error('SQLITE_IOERR') }),
    );

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'workoutId',
          code: 'progression.load.failed',
          message: 'No se pudieron cargar las recomendaciones.',
        },
      ],
    });
  });

  it('translates routine read failures without exposing storage details', async () => {
    const result = await getHomeProgression(
      createDependencies({ routineError: new Error('SQLITE_BUSY') }),
    );

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'workoutId',
          code: 'progression.load.failed',
          message: 'No se pudieron cargar las recomendaciones.',
        },
      ],
    });
  });

  it('translates decision read failures without exposing storage details', async () => {
    const result = await getHomeProgression(
      createDependencies({ decisionError: new Error('database is locked') }),
    );

    expect(result).toEqual({
      ok: false,
      errors: [
        {
          field: 'workoutId',
          code: 'progression.load.failed',
          message: 'No se pudieron cargar las recomendaciones.',
        },
      ],
    });
  });
});
