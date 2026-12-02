/**
 * Pure progression recommendation rules.
 *
 * A recommendation is based on the saved workout snapshot created when the
 * workout was recorded. It must never be reconstructed from the current
 * routine configuration.
 *
 * Requirements: `specs/003-progression/spec.md` FR-01 to FR-03.
 */

import type { Routine, RoutineId } from '../routines';
import {
  isMoreRecentWorkout,
  normalizeExerciseName,
  type Workout,
  type WorkoutExercise,
  type WorkoutExerciseId,
  type WorkoutSet,
} from '../workouts';
import type { ProgressionRecommendation } from './models';

/** A workout and one of its exercises selected by normalized name. */
export interface LatestExerciseSession {
  workout: Workout;
  exercise: WorkoutExercise;
}

/** Input required to calculate pending recommendations for one workout. */
export interface PendingRecommendationsInput {
  /** Saved workout currently displayed in Workout Detail. */
  workout: Workout;
  /** All saved workouts, used to determine the latest session per exercise name. */
  workouts: readonly Workout[];
  /** Current source routine, or `null` when it was deleted. */
  routine: Routine | null;
  /** Workout exercises with an explicit keep-weight decision. */
  keepWeightDecisionIds: ReadonlySet<WorkoutExerciseId>;
}

/** Input required to aggregate every pending recommendation. */
export interface AllPendingRecommendationsInput {
  /** Every saved workout, used to determine the latest session per exercise name. */
  workouts: readonly Workout[];
  /** Current routines indexed by their stable identifier. */
  routinesById: ReadonlyMap<RoutineId, Routine>;
  /** Workout exercises with an explicit keep-weight decision. */
  keepWeightDecisionIds: ReadonlySet<WorkoutExerciseId>;
}

/**
 * Returns whether one saved workout exercise reached its repetition target.
 *
 * Every planned set must be present and every set must reach at least the
 * maximum repetition target captured in the snapshot. Exceeding the maximum is
 * valid. Exercises with no planned external weight do not qualify.
 */
export function isQualifyingExercise(exercise: WorkoutExercise): boolean {
  return (
    exercise.plannedWeightKg > 0 &&
    exercise.sets.length === exercise.plannedSets &&
    exercise.sets.every((set) => set.reps >= exercise.plannedRepsMax)
  );
}

/**
 * Selects the latest saved session for every normalized exercise name.
 *
 * Newer workout dates win, then newer save timestamps, then the lower workout
 * identifier. Within one workout, the exercise with the lowest display order
 * wins; equal orders use the lower exercise identifier.
 */
export function selectLatestExerciseSessions(
  workouts: readonly Workout[],
): Map<string, LatestExerciseSession> {
  const latest = new Map<string, LatestExerciseSession>();

  for (const workout of workouts) {
    const exercisesByName = selectWorkoutExercisesByName(workout);
    for (const [normalizedName, exercise] of exercisesByName) {
      const current = latest.get(normalizedName);
      if (
        current === undefined ||
        isMoreRecentWorkout(workout, current.workout)
      ) {
        latest.set(normalizedName, { workout, exercise });
      }
    }
  }

  return latest;
}

/**
 * Returns the pending recommendations for the displayed workout.
 *
 * The displayed exercise must be the latest session for its normalized name,
 * must qualify, must have exactly one matching current routine exercise with
 * the same snapshot planned weight, and must not have a keep-weight decision.
 */
export function findPendingRecommendations(
  input: PendingRecommendationsInput,
): ProgressionRecommendation[] {
  const { workout, workouts, routine, keepWeightDecisionIds } = input;
  if (routine === null) {
    return [];
  }

  const latestSessions = selectLatestExerciseSessions(workouts);
  const recommendations: ProgressionRecommendation[] = [];

  for (const exercise of workout.exercises) {
    const normalizedName = normalizeExerciseName(exercise.nameSnapshot);
    const latest = latestSessions.get(normalizedName);

    if (
      latest === undefined ||
      latest.workout.id !== workout.id ||
      latest.exercise.id !== exercise.id
    ) {
      continue;
    }

    const recommendation = buildPendingRecommendation(
      exercise,
      routine,
      keepWeightDecisionIds,
    );
    if (recommendation !== null) {
      recommendations.push(recommendation);
    }
  }

  return recommendations;
}

/**
 * Returns every pending recommendation across all saved workouts.
 *
 * Only the latest session of each normalized exercise name is evaluated, using
 * exactly the same eligibility rules as Workout Detail. The source routine is
 * resolved by the workout's historical routine identifier, so a deleted routine
 * simply produces no recommendation. Results are ordered deterministically by
 * workout date descending, exercise display order ascending and normalized
 * exercise name ascending.
 */
export function findAllPendingRecommendations(
  input: AllPendingRecommendationsInput,
): ProgressionRecommendation[] {
  const { workouts, routinesById, keepWeightDecisionIds } = input;
  const latestSessions = selectLatestExerciseSessions(workouts);
  const pending: {
    recommendation: ProgressionRecommendation;
    session: LatestExerciseSession;
  }[] = [];

  for (const session of latestSessions.values()) {
    const routine = routinesById.get(session.workout.routineId);
    if (routine === undefined) {
      continue;
    }

    const recommendation = buildPendingRecommendation(
      session.exercise,
      routine,
      keepWeightDecisionIds,
    );
    if (recommendation !== null) {
      pending.push({ recommendation, session });
    }
  }

  pending.sort(comparePendingRecommendations);

  return pending.map(({ recommendation }) => recommendation);
}

/**
 * Applies the shared pending conditions for one latest exercise session.
 *
 * The exercise must qualify, must have exactly one matching current routine
 * exercise with the same snapshot weight and must not have a keep-weight
 * decision. Returning `null` means the recommendation is not pending.
 */
function buildPendingRecommendation(
  exercise: WorkoutExercise,
  routine: Routine,
  keepWeightDecisionIds: ReadonlySet<WorkoutExerciseId>,
): ProgressionRecommendation | null {
  if (!isQualifyingExercise(exercise)) {
    return null;
  }

  const normalizedName = normalizeExerciseName(exercise.nameSnapshot);
  const routineMatches = routine.exercises.filter(
    (routineExercise) =>
      normalizeExerciseName(routineExercise.name) === normalizedName,
  );
  if (routineMatches.length !== 1) {
    return null;
  }

  if (routineMatches[0].targetWeightKg !== exercise.plannedWeightKg) {
    return null;
  }

  if (keepWeightDecisionIds.has(exercise.id)) {
    return null;
  }

  return {
    workoutExerciseId: exercise.id,
    routineExerciseId: routineMatches[0].id,
    exerciseName: exercise.nameSnapshot,
    repetitions: orderSets(exercise.sets).map((set) => set.reps),
    plannedRepsMax: exercise.plannedRepsMax,
    plannedWeightKg: exercise.plannedWeightKg,
  };
}

function comparePendingRecommendations(
  left: { session: LatestExerciseSession },
  right: { session: LatestExerciseSession },
): number {
  if (left.session.workout.date !== right.session.workout.date) {
    return left.session.workout.date < right.session.workout.date ? 1 : -1;
  }

  if (left.session.exercise.order !== right.session.exercise.order) {
    return left.session.exercise.order - right.session.exercise.order;
  }

  const normalizedNameOrder = normalizeExerciseName(
    left.session.exercise.nameSnapshot,
  ).localeCompare(normalizeExerciseName(right.session.exercise.nameSnapshot));
  if (normalizedNameOrder !== 0) {
    return normalizedNameOrder;
  }

  if (left.session.workout.id !== right.session.workout.id) {
    return left.session.workout.id < right.session.workout.id ? -1 : 1;
  }

  return compareIds(
    left.session.exercise.id,
    right.session.exercise.id,
  );
}

function selectWorkoutExercisesByName(
  workout: Workout,
): Map<string, WorkoutExercise> {
  const selected = new Map<string, WorkoutExercise>();

  for (const exercise of workout.exercises) {
    const normalizedName = normalizeExerciseName(exercise.nameSnapshot);
    const current = selected.get(normalizedName);

    if (current === undefined || isEarlierExercise(exercise, current)) {
      selected.set(normalizedName, exercise);
    }
  }

  return selected;
}

function isEarlierExercise(
  candidate: WorkoutExercise,
  current: WorkoutExercise,
): boolean {
  return (
    candidate.order < current.order ||
    (candidate.order === current.order && candidate.id < current.id)
  );
}

function orderSets(sets: readonly WorkoutSet[]): WorkoutSet[] {
  return [...sets].sort(
    (left, right) =>
      left.setNumber - right.setNumber || compareIds(left.id, right.id),
  );
}

function compareIds(left: string, right: string): number {
  if (left === right) {
    return 0;
  }

  return left < right ? -1 : 1;
}
