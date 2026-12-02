import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ProgressionRecommendation } from '../../../domain/progression';
import type {
  RoutineExerciseId,
  RoutineExerciseInput,
  RoutineId,
} from '../../../domain/routines';
import type { Workout, WorkoutExerciseId } from '../../../domain/workouts';
import {
  IncreaseWeightDialog,
  ProgressionSection,
  useProgressionActions,
} from '../../../features/progression';
import {
  WorkoutDetailHeader,
  WorkoutDetailView,
  WorkoutSummaryBackdrop,
} from '../../../features/workout-detail';
import {
  useProgressionServices,
  useRoutineServices,
  useWorkoutServices,
} from '../../../providers/RoutineServicesProvider';
import { EmptyState } from '../../../shared/ui/EmptyState';
import { ErrorState } from '../../../shared/ui/ErrorState';
import { LoadingState } from '../../../shared/ui/LoadingState';
import { workoutSummaryColors } from '../../../shared/ui/theme';

type LoadStatus = 'loading' | 'ready' | 'notFound' | 'error';

const LOAD_ERROR = 'No se pudo cargar el entrenamiento.';

/**
 * Route for a saved workout's historical record.
 *
 * Detail reloads on focus so edits, routine changes and progression decisions
 * appear immediately. The screen is readable even when the source routine no
 * longer exists because it only reads the saved snapshot.
 */
export default function WorkoutDetailScreen() {
  const router = useRouter();
  const services = useWorkoutServices();
  const routineServices = useRoutineServices();
  const progressionServices = useProgressionServices();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [errorMessage, setErrorMessage] = useState(LOAD_ERROR);

  const loadWorkout = useCallback(async () => {
    if (id === undefined) {
      setStatus('notFound');
      return;
    }

    setStatus((current) => (current === 'ready' ? current : 'loading'));

    try {
      const result = await services.getWorkoutDetail(id);
      if (result.ok) {
        setWorkout(result.workout);
        setStatus('ready');
        return;
      }

      if (result.errors.some((error) => error.code === 'workout.notFound')) {
        setWorkout(null);
        setStatus('notFound');
        return;
      }

      setErrorMessage(result.errors[0]?.message ?? LOAD_ERROR);
      setStatus('error');
    } catch {
      setErrorMessage(LOAD_ERROR);
      setStatus('error');
    }
  }, [id, services]);

  const loadRecommendations = useCallback(() => {
    if (id === undefined) {
      return Promise.resolve({ ok: true, recommendations: [] });
    }

    return progressionServices.getWorkoutProgression(id);
  }, [id, progressionServices]);

  const loadRoutine = useCallback(
    async (_recommendation: ProgressionRecommendation) => {
      if (workout === null) {
        return null;
      }

      return routineServices.getRoutine(workout.routineId);
    },
    [routineServices, workout],
  );

  const keepCurrentWeight = useCallback(
    (workoutExerciseId: WorkoutExerciseId) =>
      progressionServices.keepCurrentWeight(workoutExerciseId),
    [progressionServices],
  );

  const saveRoutineExercise = useCallback(
    (
      routineId: RoutineId,
      exercise: RoutineExerciseInput,
      exerciseId?: RoutineExerciseId,
    ) => routineServices.saveRoutineExercise(routineId, exercise, exerciseId),
    [routineServices],
  );

  const progression = useProgressionActions({
    loadRecommendations,
    loadRoutine,
    keepCurrentWeight,
    saveRoutineExercise,
  });
  const loadProgression = progression.load;

  useFocusEffect(
    useCallback(() => {
      void loadWorkout();
      void loadProgression();
    }, [loadProgression, loadWorkout]),
  );

  const leave = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/workouts/history');
    }
  }, [router]);

  const openEdit = useCallback(() => {
    if (workout === null) {
      return;
    }

    router.push({
      pathname: '/workouts/[id]/edit',
      params: { id: workout.id },
    });
  }, [router, workout]);

  const content =
    status === 'loading' ? (
      <View style={styles.state}>
        <LoadingState message="Cargando entrenamiento…" />
      </View>
    ) : status === 'notFound' ? (
      <View style={styles.state}>
        <EmptyState
          actionLabel="Volver"
          message="Este entrenamiento ya no existe."
          onAction={leave}
          title="Entrenamiento no encontrado"
        />
      </View>
    ) : status === 'error' || workout === null ? (
      <View style={styles.state}>
        <ErrorState
          message={errorMessage}
          onRetry={() => {
            void loadWorkout();
          }}
        />
      </View>
    ) : (
      <WorkoutDetailView
        onFinish={leave}
        progressionSection={
          <ProgressionSection
            errorMessage={progression.errorMessage}
            onIncreaseWeight={progression.openIncreaseWeight}
            onKeepWeight={progression.keepWeight}
            recommendations={progression.recommendations}
            savingWorkoutExerciseId={progression.savingWorkoutExerciseId}
            status={progression.status}
          />
        }
        workout={workout}
      />
    );

  return (
    <View style={styles.root}>
      <WorkoutSummaryBackdrop />
      <SafeAreaView
        edges={['top', 'left', 'right', 'bottom']}
        style={styles.safe}
      >
        <WorkoutDetailHeader
          onBack={leave}
          onEdit={status === 'ready' && workout !== null ? openEdit : undefined}
        />
        {content}
      </SafeAreaView>

      {progression.increaseTarget === null ? null : (
        <IncreaseWeightDialog
          errorMessage={progression.increaseError}
          key={progression.increaseTarget.workoutExerciseId}
          loading={
            progression.savingWorkoutExerciseId ===
            progression.increaseTarget.workoutExerciseId
          }
          onCancel={progression.closeIncreaseWeight}
          onClearError={progression.clearIncreaseError}
          onConfirm={(weightKg) => {
            void progression.increaseWeight(weightKg);
          }}
          recommendation={progression.increaseTarget}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: workoutSummaryColors.background,
    flex: 1,
  },
  safe: {
    flex: 1,
  },
  state: {
    flex: 1,
  },
});
