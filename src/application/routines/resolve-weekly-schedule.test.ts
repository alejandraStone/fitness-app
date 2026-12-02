import { describe, expect, it } from '@jest/globals';

import type {
  DateOnly,
  Routine,
  RoutineAssignment,
  RoutineExercise,
  RoutineRepository,
  SchedulingRepository,
} from '../../domain/routines';
import { resolveWeeklySchedule } from './resolve-weekly-schedule';

const CREATED = '2026-10-01T08:00:00.000Z';

function createExercise(
  routineId: string,
  id: string,
  name: string,
  order: number,
): RoutineExercise {
  return {
    id,
    routineId,
    name,
    order,
    targetSets: 3,
    targetRepsMin: 8,
    targetRepsMax: 10,
    targetWeightKg: 50,
  };
}

function createRoutine(
  id: string,
  weekdays: Routine['weekdays'],
  exercises?: RoutineExercise[],
): Routine {
  return {
    id,
    name: `Routine ${id}`,
    weekdays,
    exercises: exercises ?? [
      createExercise(id, `exercise-${id}`, 'Back Squat', 0),
    ],
    createdAt: CREATED,
    updatedAt: CREATED,
  };
}

interface InMemoryRoutineRepository extends RoutineRepository {
  findAllCalls: number;
}

function createRoutineRepository(
  routines: Routine[] = [],
): InMemoryRoutineRepository {
  let findAllCalls = 0;

  return {
    get findAllCalls(): number {
      return findAllCalls;
    },
    async create(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async findAll(): Promise<Routine[]> {
      findAllCalls += 1;
      return routines;
    },
    async findById(id: string): Promise<Routine | null> {
      return routines.find((routine) => routine.id === id) ?? null;
    },
    async update(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async delete(): Promise<boolean> {
      throw new Error('Not used in this test.');
    },
  };
}

interface InMemorySchedulingRepository extends SchedulingRepository {
  findAssignmentsInRangeCalls: { startDate: DateOnly; endDate: DateOnly }[];
}

function createSchedulingRepository(
  assignments: RoutineAssignment[] = [],
): InMemorySchedulingRepository {
  const findAssignmentsInRangeCalls: {
    startDate: DateOnly;
    endDate: DateOnly;
  }[] = [];

  return {
    findAssignmentsInRangeCalls,
    async findAssignment(
      routineId: string,
      date: DateOnly,
    ): Promise<RoutineAssignment | null> {
      return (
        assignments.find(
          (assignment) =>
            assignment.routineId === routineId && assignment.date === date,
        ) ?? null
      );
    },
    async findAssignmentsByDate(date: DateOnly): Promise<RoutineAssignment[]> {
      return assignments.filter((assignment) => assignment.date === date);
    },
    async findAssignmentsByRoutine(
      routineId: string,
    ): Promise<RoutineAssignment[]> {
      return assignments.filter(
        (assignment) => assignment.routineId === routineId,
      );
    },
    async findAssignmentsInRange(
      startDate: DateOnly,
      endDate: DateOnly,
    ): Promise<RoutineAssignment[]> {
      findAssignmentsInRangeCalls.push({ startDate, endDate });
      return assignments.filter(
        (assignment) =>
          assignment.date >= startDate && assignment.date <= endDate,
      );
    },
    async createAssignment(): Promise<void> {
      throw new Error('Not used in this test.');
    },
    async deleteAssignment(): Promise<boolean> {
      throw new Error('Not used in this test.');
    },
  };
}

describe('resolveWeeklySchedule', () => {
  it('combines recurring and individual assignments across all seven days', async () => {
    const routineA = createRoutine('routine-a', [1], [
      createExercise('routine-a', 'exercise-2', 'Leg Press', 1),
      createExercise('routine-a', 'exercise-1', 'Back Squat', 0),
    ]);
    const routineB = createRoutine('routine-b', []);
    const routineC = createRoutine('routine-c', [2]);
    const assignments: RoutineAssignment[] = [
      { id: 'assignment-a', routineId: 'routine-a', date: '2026-10-19' },
      { id: 'assignment-b', routineId: 'routine-b', date: '2026-10-21' },
      { id: 'assignment-outside', routineId: 'routine-b', date: '2026-10-26' },
      { id: 'assignment-ghost', routineId: 'ghost', date: '2026-10-22' },
    ];
    const schedulingRepository = createSchedulingRepository(assignments);

    const result = await resolveWeeklySchedule('2026-10-21', {
      routineRepository: createRoutineRepository([routineA, routineB, routineC]),
      schedulingRepository,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) {
      throw new Error('Expected weekly schedule resolution to succeed.');
    }

    expect(result.days.map((day) => day.date)).toEqual([
      '2026-10-19',
      '2026-10-20',
      '2026-10-21',
      '2026-10-22',
      '2026-10-23',
      '2026-10-24',
      '2026-10-25',
    ]);
    expect(schedulingRepository.findAssignmentsInRangeCalls).toEqual([
      { startDate: '2026-10-19', endDate: '2026-10-25' },
    ]);
    expect(
      result.days.map((day) => day.routines.map((entry) => entry.routine.id)),
    ).toEqual([
      ['routine-a'],
      ['routine-c'],
      ['routine-b'],
      [],
      [],
      [],
      [],
    ]);

    const monday = result.days[0];
    expect(
      monday.routines.map((entry) => ({
        id: entry.routine.id,
        recurring: entry.recurring,
        assignmentId: entry.assignment?.id,
      })),
    ).toEqual([
      { id: 'routine-a', recurring: true, assignmentId: 'assignment-a' },
    ]);
    expect(
      monday.routines[0].routine.exercises.map((exercise) => exercise.name),
    ).toEqual(['Back Squat', 'Leg Press']);
  });

  it('normalizes any date to the Monday–Sunday week', async () => {
    const result = await resolveWeeklySchedule('2026-10-25', {
      routineRepository: createRoutineRepository([
        createRoutine('routine-a', [1]),
      ]),
      schedulingRepository: createSchedulingRepository(),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.days).toHaveLength(7);
      expect(result.days[0].date).toBe('2026-10-19');
      expect(result.days[6].date).toBe('2026-10-25');
    }
  });

  it('resolves weeks across month boundaries', async () => {
    const schedulingRepository = createSchedulingRepository();

    const result = await resolveWeeklySchedule('2026-05-01', {
      routineRepository: createRoutineRepository(),
      schedulingRepository,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.days.map((day) => day.date)).toEqual([
        '2026-04-27',
        '2026-04-28',
        '2026-04-29',
        '2026-04-30',
        '2026-05-01',
        '2026-05-02',
        '2026-05-03',
      ]);
    }
    expect(schedulingRepository.findAssignmentsInRangeCalls).toEqual([
      { startDate: '2026-04-27', endDate: '2026-05-03' },
    ]);
  });

  it('resolves weeks across year boundaries', async () => {
    const result = await resolveWeeklySchedule('2027-01-01', {
      routineRepository: createRoutineRepository(),
      schedulingRepository: createSchedulingRepository(),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.days.map((day) => day.date)).toEqual([
        '2026-12-28',
        '2026-12-29',
        '2026-12-30',
        '2026-12-31',
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
      ]);
    }
  });

  it('rejects an invalid date before loading schedule data', async () => {
    const routineRepository = createRoutineRepository();
    const schedulingRepository = createSchedulingRepository();

    const result = await resolveWeeklySchedule('2026-02-30' as DateOnly, {
      routineRepository,
      schedulingRepository,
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
    expect(routineRepository.findAllCalls).toBe(0);
    expect(schedulingRepository.findAssignmentsInRangeCalls).toEqual([]);
  });
});
