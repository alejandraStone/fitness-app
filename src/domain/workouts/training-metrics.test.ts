import { describe, expect, it } from '@jest/globals';

import type {
  Workout,
  WorkoutExercise,
  WorkoutSet,
  WorkoutSetPerformance,
} from './models';
import {
  computeSetVolumeKg,
  computeVolumeImprovementPercent,
  computeWorkoutVolumeKg,
} from './training-metrics';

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
    date: '2026-11-16',
    routineNameSnapshot: 'Pierna A',
    savedAt: '2026-11-16T18:00:00.000Z',
    exercises: [createExercise()],
    ...overrides,
  };
}

describe('computeSetVolumeKg', () => {
  it('multiplies actual weight by actual repetitions', () => {
    const set: WorkoutSetPerformance = {
      setNumber: 1,
      weightKg: 72.5,
      reps: 8,
    };

    expect(computeSetVolumeKg(set)).toBe(580);
  });

  it('returns zero for a set without external load', () => {
    expect(computeSetVolumeKg(createSet({ weightKg: 0, reps: 12 }))).toBe(0);
  });
});

describe('computeWorkoutVolumeKg', () => {
  it('returns zero for a workout without recorded sets', () => {
    expect(
      computeWorkoutVolumeKg(
        createWorkout({
          exercises: [createExercise({ sets: [] })],
        }),
      ),
    ).toBe(0);
  });

  it('sums every set across every exercise', () => {
    const workout = createWorkout({
      exercises: [
        createExercise({
          id: 'workout-exercise-1',
          sets: [
            createSet({ id: 'set-1', setNumber: 1, weightKg: 50, reps: 8 }),
            createSet({ id: 'set-2', setNumber: 2, weightKg: 50, reps: 8 }),
          ],
        }),
        createExercise({
          id: 'workout-exercise-2',
          nameSnapshot: 'Peso muerto',
          order: 1,
          sets: [
            createSet({ id: 'set-3', setNumber: 1, weightKg: 80, reps: 5 }),
          ],
        }),
      ],
    });

    expect(computeWorkoutVolumeKg(workout)).toBe(1200);
  });

  it('ignores planned targets and uses only recorded sets', () => {
    const workout = createWorkout({
      exercises: [
        createExercise({
          plannedSets: 5,
          plannedWeightKg: 150,
          sets: [
            createSet({ id: 'set-1', setNumber: 1, weightKg: 40, reps: 10 }),
          ],
        }),
      ],
    });

    expect(computeWorkoutVolumeKg(workout)).toBe(400);
  });

  it('adds zero-load sets without changing the volume', () => {
    const workout = createWorkout({
      exercises: [
        createExercise({
          sets: [
            createSet({ id: 'set-1', setNumber: 1, weightKg: 0, reps: 12 }),
            createSet({ id: 'set-2', setNumber: 2, weightKg: 20, reps: 10 }),
          ],
        }),
      ],
    });

    expect(computeWorkoutVolumeKg(workout)).toBe(200);
  });
});

describe('computeVolumeImprovementPercent', () => {
  it('returns positive growth rounded to a whole percentage', () => {
    expect(computeVolumeImprovementPercent(1200, 1000)).toBe(20);
    expect(computeVolumeImprovementPercent(1049, 1000)).toBe(5);
  });

  it('returns a negative percentage when volume declines', () => {
    expect(computeVolumeImprovementPercent(800, 1000)).toBe(-20);
    expect(computeVolumeImprovementPercent(970, 1000)).toBe(-3);
  });

  it('returns zero when volume does not change', () => {
    expect(computeVolumeImprovementPercent(1000, 1000)).toBe(0);
  });

  it('returns zero instead of negative zero for a tiny decline', () => {
    const improvement = computeVolumeImprovementPercent(999.99, 1000);

    expect(improvement).toBe(0);
    expect(Object.is(improvement, -0)).toBe(false);
  });

  it('returns no comparison when either volume is zero or negative', () => {
    expect(computeVolumeImprovementPercent(0, 1000)).toBeNull();
    expect(computeVolumeImprovementPercent(1000, 0)).toBeNull();
    expect(computeVolumeImprovementPercent(0, 0)).toBeNull();
    expect(computeVolumeImprovementPercent(-100, 1000)).toBeNull();
    expect(computeVolumeImprovementPercent(1000, -100)).toBeNull();
  });

  it('compares unrounded volumes before rounding the percentage', () => {
    expect(computeVolumeImprovementPercent(1000.4, 1000)).toBe(0);
    expect(computeVolumeImprovementPercent(1004.9, 1000)).toBe(0);
    expect(computeVolumeImprovementPercent(1005.1, 1000)).toBe(1);
  });
});
