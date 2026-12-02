import {
  endOfWeek,
  listWeekDates,
  startOfWeek,
  validateDateOnly,
  type DateOnly,
  type RoutineAssignment,
  type RoutineRepository,
  type SchedulingRepository,
} from '../../domain/routines';
import {
  resolveScheduledRoutinesForDate,
  type ScheduledDay,
} from './schedule-resolution';
import type { SchedulingError } from './scheduling-errors';

export type { ScheduledDay } from './schedule-resolution';

/** External dependencies required to resolve a week of scheduling data. */
export interface ResolveWeeklyScheduleDependencies {
  routineRepository: RoutineRepository;
  schedulingRepository: SchedulingRepository;
}

/** Outcome of resolving one Monday–Sunday week of scheduled routines. */
export type ResolveWeeklyScheduleResult =
  | { ok: true; days: ScheduledDay[] }
  | { ok: false; errors: SchedulingError[] };

/**
 * Resolves every date in the Monday–Sunday week containing `weekStart`.
 *
 * Any valid date is normalized to its Monday. Recurring weekdays and
 * individual-date assignments are combined with the same rules as the
 * single-date use case. All seven days are returned, including days without
 * scheduled routines, so callers get a complete and stable week shape.
 */
export async function resolveWeeklySchedule(
  weekStart: DateOnly,
  dependencies: ResolveWeeklyScheduleDependencies,
): Promise<ResolveWeeklyScheduleResult> {
  const validation = validateDateOnly(weekStart);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors };
  }

  const startDate = startOfWeek(validation.value);
  const endDate = endOfWeek(validation.value);

  const [routines, assignments] = await Promise.all([
    dependencies.routineRepository.findAll(),
    dependencies.schedulingRepository.findAssignmentsInRange(
      startDate,
      endDate,
    ),
  ]);

  const assignmentsByDate = new Map<DateOnly, RoutineAssignment[]>();
  for (const assignment of assignments) {
    const dayAssignments = assignmentsByDate.get(assignment.date) ?? [];
    dayAssignments.push(assignment);
    assignmentsByDate.set(assignment.date, dayAssignments);
  }

  const days = listWeekDates(startDate).map((date) => ({
    date,
    routines: resolveScheduledRoutinesForDate(
      date,
      routines,
      assignmentsByDate.get(date) ?? [],
    ),
  }));

  return { ok: true, days };
}
