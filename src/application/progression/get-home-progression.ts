/**
 * Loads every pending progression recommendation for Home.
 *
 * Recommendations are derived from every saved workout, the current routines
 * and the persisted keep-weight decisions. A deleted routine is not an error:
 * it simply produces no recommendation.
 *
 * Requirements: `specs/004-home/spec.md` FR-05 and
 * `specs/004-home/plan.md` §2.2.
 */

import {
  findAllPendingRecommendations,
  type ProgressionDecisionRepository,
  type ProgressionRecommendation,
} from '../../domain/progression';
import type { RoutineId, RoutineRepository } from '../../domain/routines';
import type { WorkoutRepository } from '../../domain/workouts';
import {
  progressionLoadFailedError,
  type ProgressionError,
} from './progression-errors';

/** External dependencies required to evaluate every pending recommendation. */
export interface GetHomeProgressionDependencies {
  workoutRepository: WorkoutRepository;
  routineRepository: RoutineRepository;
  progressionDecisionRepository: ProgressionDecisionRepository;
}

/** Outcome of evaluating every pending recommendation. */
export type GetHomeProgressionResult =
  | { ok: true; recommendations: ProgressionRecommendation[] }
  | { ok: false; errors: ProgressionError[] };

/**
 * Returns every pending recommendation across saved workouts.
 *
 * The aggregate rule owns eligibility, latest-session selection and ordering.
 * Read failures are translated into a recoverable application error without
 * exposing storage details.
 */
export async function getHomeProgression(
  dependencies: GetHomeProgressionDependencies,
): Promise<GetHomeProgressionResult> {
  try {
    const [workouts, routines, decisionIds] = await Promise.all([
      dependencies.workoutRepository.findAll(),
      dependencies.routineRepository.findAll(),
      dependencies.progressionDecisionRepository.findAllKeepWeightDecisionIds(),
    ]);

    const routinesById = new Map<RoutineId, (typeof routines)[number]>(
      routines.map((routine) => [routine.id, routine]),
    );

    return {
      ok: true,
      recommendations: findAllPendingRecommendations({
        workouts,
        routinesById,
        keepWeightDecisionIds: new Set(decisionIds),
      }),
    };
  } catch {
    return { ok: false, errors: [progressionLoadFailedError()] };
  }
}
