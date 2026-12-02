import { useCallback, useRef, useState } from 'react';

import type { ProgressionRecommendation } from '../../domain/progression';
import type {
  Routine,
  RoutineExerciseId,
  RoutineExerciseInput,
  RoutineId,
} from '../../domain/routines';
import type { WorkoutExerciseId } from '../../domain/workouts';
import type { ProgressionStatus } from './ProgressionSection';

const DECISION_ERROR =
  'No se pudo guardar tu decisión. Inténtalo de nuevo.';
const INCREASE_ERROR = 'No se pudo actualizar el peso. Inténtalo de nuevo.';

interface ProgressionErrorLike {
  message: string;
}

/** Structurally compatible with the progression load use cases. */
export interface ProgressionLoadOutcome {
  ok: boolean;
  recommendations?: readonly ProgressionRecommendation[];
  errors?: readonly ProgressionErrorLike[];
}

/** Structurally compatible with the progression action use cases. */
export interface ProgressionActionOutcome {
  ok: boolean;
  errors?: readonly ProgressionErrorLike[];
}

export interface UseProgressionActionsOptions {
  /** Loads the recommendations for the current surface. */
  loadRecommendations: () => Promise<ProgressionLoadOutcome>;
  /** Resolves the current routine that owns the recommendation's exercise. */
  loadRoutine: (
    recommendation: ProgressionRecommendation,
  ) => Promise<Routine | null>;
  keepCurrentWeight: (
    workoutExerciseId: WorkoutExerciseId,
  ) => Promise<ProgressionActionOutcome>;
  saveRoutineExercise: (
    routineId: RoutineId,
    exercise: RoutineExerciseInput,
    exerciseId?: RoutineExerciseId,
  ) => Promise<ProgressionActionOutcome>;
}

/**
 * Shared recommendation load and action orchestration.
 *
 * Workout Detail and Home use the same status, busy, error and dialog state.
 * The hook never re-implements recommendation eligibility or validation; the
 * loaders and application services own those rules.
 */
export function useProgressionActions({
  loadRecommendations,
  loadRoutine,
  keepCurrentWeight,
  saveRoutineExercise,
}: UseProgressionActionsOptions) {
  const [status, setStatus] = useState<ProgressionStatus>('loading');
  const [recommendations, setRecommendations] = useState<
    ProgressionRecommendation[]
  >([]);
  const [savingWorkoutExerciseId, setSavingWorkoutExerciseId] =
    useState<WorkoutExerciseId | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [increaseTarget, setIncreaseTarget] =
    useState<ProgressionRecommendation | null>(null);
  const [increaseError, setIncreaseError] = useState<string | null>(null);
  const request = useRef(0);

  const load = useCallback(async () => {
    const requestId = request.current + 1;
    request.current = requestId;
    // A ready block stays visible during a refresh; the initial load, an error
    // state and an empty result still hide it through ProgressionSection.
    setStatus((current) => (current === 'ready' ? current : 'loading'));
    setErrorMessage(null);

    try {
      const result = await loadRecommendations();
      if (request.current !== requestId) {
        return;
      }

      if (result.ok) {
        setRecommendations([...(result.recommendations ?? [])]);
        setStatus('ready');
        return;
      }

      setRecommendations([]);
      setStatus('error');
    } catch {
      if (request.current === requestId) {
        setRecommendations([]);
        setStatus('error');
      }
    }
  }, [loadRecommendations]);

  const keepWeight = useCallback(
    async (workoutExerciseId: WorkoutExerciseId) => {
      if (savingWorkoutExerciseId !== null) {
        return;
      }

      // A refresh started before this action must not re-add the resolved
      // recommendation when its older result arrives.
      request.current += 1;
      setSavingWorkoutExerciseId(workoutExerciseId);
      setErrorMessage(null);

      try {
        const result = await keepCurrentWeight(workoutExerciseId);
        if (result.ok) {
          // Invalidate any refresh that started while this action was saving.
          request.current += 1;
          setRecommendations((current) =>
            current.filter(
              (recommendation) =>
                recommendation.workoutExerciseId !== workoutExerciseId,
            ),
          );
          return;
        }

        setErrorMessage(result.errors?.[0]?.message ?? DECISION_ERROR);
      } catch {
        setErrorMessage(DECISION_ERROR);
      } finally {
        setSavingWorkoutExerciseId(null);
      }
    },
    [keepCurrentWeight, savingWorkoutExerciseId],
  );

  const openIncreaseWeight = useCallback(
    (recommendation: ProgressionRecommendation) => {
      setIncreaseTarget(recommendation);
      setIncreaseError(null);
    },
    [],
  );

  const closeIncreaseWeight = useCallback(() => {
    setIncreaseTarget(null);
    setIncreaseError(null);
  }, []);

  const clearIncreaseError = useCallback(() => {
    setIncreaseError(null);
  }, []);

  const increaseWeight = useCallback(
    async (weightKg: number) => {
      if (increaseTarget === null || savingWorkoutExerciseId !== null) {
        return;
      }

      // Invalidate any in-flight refresh so its older recommendation snapshot
      // cannot overwrite the local result of this action.
      request.current += 1;
      const target = increaseTarget;
      setSavingWorkoutExerciseId(target.workoutExerciseId);
      setIncreaseError(null);

      try {
        const routine = await loadRoutine(target);
        if (routine === null) {
          setIncreaseError(INCREASE_ERROR);
          return;
        }

        const routineExercise = routine.exercises.find(
          (exercise) => exercise.id === target.routineExerciseId,
        );
        if (routineExercise === undefined) {
          setIncreaseError(INCREASE_ERROR);
          return;
        }

        const result = await saveRoutineExercise(
          routine.id,
          {
            name: routineExercise.name,
            targetSets: routineExercise.targetSets,
            targetRepsMin: routineExercise.targetRepsMin,
            targetRepsMax: routineExercise.targetRepsMax,
            targetWeightKg: weightKg,
            ...(routineExercise.notes === undefined
              ? {}
              : { notes: routineExercise.notes }),
          },
          routineExercise.id,
        );

        if (!result.ok) {
          setIncreaseError(INCREASE_ERROR);
          return;
        }

        // Invalidate any refresh that started while this action was saving.
        request.current += 1;
        setRecommendations((current) =>
          current.filter(
            (recommendation) =>
              recommendation.workoutExerciseId !== target.workoutExerciseId,
          ),
        );
        setIncreaseTarget(null);
      } catch {
        setIncreaseError(INCREASE_ERROR);
      } finally {
        setSavingWorkoutExerciseId(null);
      }
    },
    [
      increaseTarget,
      loadRoutine,
      saveRoutineExercise,
      savingWorkoutExerciseId,
    ],
  );

  return {
    status,
    recommendations,
    savingWorkoutExerciseId,
    errorMessage,
    increaseTarget,
    increaseError,
    load,
    keepWeight,
    openIncreaseWeight,
    closeIncreaseWeight,
    clearIncreaseError,
    increaseWeight,
  };
}
