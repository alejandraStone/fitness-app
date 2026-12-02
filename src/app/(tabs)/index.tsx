import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import Svg, { Circle, Path } from 'react-native-svg';

import type { ScheduledDay } from '../../application/routines/resolve-weekly-schedule';
import type { WeeklyTrainingMetrics } from '../../application/workouts/get-weekly-training-metrics';
import type { ProgressionRecommendation } from '../../domain/progression';
import {
  addDays,
  shiftWeek,
  startOfWeek,
  todayDateOnly,
  type DateOnly,
  type RoutineExerciseId,
  type RoutineExerciseInput,
  type RoutineId,
} from '../../domain/routines';
import type {
  WorkoutExerciseId,
  WorkoutId,
  WorkoutSummary,
} from '../../domain/workouts';
import {
  IncreaseWeightDialog,
  ProgressionSection,
  useProgressionActions,
} from '../../features/progression';
import { ScheduledDayList, WeeklyCalendar } from '../../features/scheduling';
import { WeeklyMetrics } from '../../features/workout-history';
import {
  useProgressionServices,
  useRoutineServices,
  useWorkoutServices,
} from '../../providers/RoutineServicesProvider';
import { Screen } from '../../shared/ui/Screen';
import {
  fonts,
  fontSizes,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';

type LoadStatus = 'loading' | 'ready' | 'error';

const SCHEDULE_ERROR = 'No se pudo cargar tu planificación.';
const WORKOUTS_ERROR =
  'No se pudieron cargar los entrenamientos de la semana. Inténtalo de nuevo.';
const METRICS_ERROR = 'No se pudieron cargar tus métricas. Inténtalo de nuevo.';

/**
 * Home weekly training dashboard.
 *
 * Scheduling, saved workouts, weekly metrics and recommendations load
 * independently so one failure does not block the other sections. A scheduled
 * routine is a plan and is never presented as a completed workout.
 */
export default function HomeScreen() {
  const router = useRouter();
  const routineServices = useRoutineServices();
  const workoutServices = useWorkoutServices();
  const progressionServices = useProgressionServices();
  const [initial] = useState(() => {
    const currentToday = todayDateOnly();
    return {
      today: currentToday,
      weekStart: startOfWeek(currentToday),
      selectedDate: currentToday,
    };
  });
  const [today, setToday] = useState(initial.today);
  const [weekStart, setWeekStart] = useState(initial.weekStart);
  const [selectedDate, setSelectedDate] = useState(initial.selectedDate);
  const [days, setDays] = useState<ScheduledDay[]>([]);
  const [summaries, setSummaries] = useState<WorkoutSummary[]>([]);
  const [metrics, setMetrics] = useState<WeeklyTrainingMetrics | null>(null);
  const [scheduleStatus, setScheduleStatus] = useState<LoadStatus>('loading');
  const [workoutStatus, setWorkoutStatus] = useState<LoadStatus>('loading');
  const [metricsStatus, setMetricsStatus] = useState<LoadStatus>('loading');
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [workoutError, setWorkoutError] = useState<string | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const loadRequest = useRef(0);
  const loadedWeekRef = useRef<string | null>(null);

  const clearWeekData = useCallback(() => {
    setScheduleStatus('loading');
    setWorkoutStatus('loading');
    setMetricsStatus('loading');
    setDays([]);
    setSummaries([]);
    setMetrics(null);
    setScheduleError(null);
    setWorkoutError(null);
    setMetricsError(null);
  }, []);

  const loadWeek = useCallback(
    async (targetWeekStart: DateOnly) => {
      const requestId = loadRequest.current + 1;
      loadRequest.current = requestId;
      // Refreshing the same week keeps the current values visible. A real week
      // change replaces them with the loading state.
      const preserveData = loadedWeekRef.current === targetWeekStart;

      if (!preserveData) {
        clearWeekData();
      } else {
        setScheduleError(null);
        setWorkoutError(null);
        setMetricsError(null);
      }

      const [scheduleResult, workoutResult, metricsResult] =
        await Promise.allSettled([
          routineServices.resolveWeeklySchedule(targetWeekStart),
          workoutServices.listWorkoutsByDateRange(
            targetWeekStart,
            addDays(targetWeekStart, 7),
          ),
          workoutServices.getWeeklyTrainingMetrics(targetWeekStart),
        ]);

      if (loadRequest.current !== requestId) {
        return;
      }

      let successfulSources = 0;

      if (scheduleResult.status === 'fulfilled' && scheduleResult.value.ok) {
        setDays(scheduleResult.value.days);
        setScheduleStatus('ready');
        successfulSources += 1;
      } else {
        const message =
          scheduleResult.status === 'fulfilled' && !scheduleResult.value.ok
            ? (scheduleResult.value.errors[0]?.message ?? SCHEDULE_ERROR)
            : SCHEDULE_ERROR;
        setScheduleError(message);
        setScheduleStatus('error');
      }

      if (workoutResult.status === 'fulfilled' && workoutResult.value.ok) {
        setSummaries(workoutResult.value.summaries);
        setWorkoutStatus('ready');
        successfulSources += 1;
      } else {
        const message =
          workoutResult.status === 'fulfilled' && !workoutResult.value.ok
            ? (workoutResult.value.errors[0]?.message ?? WORKOUTS_ERROR)
            : WORKOUTS_ERROR;
        setWorkoutError(message);
        setWorkoutStatus('error');
      }

      if (metricsResult.status === 'fulfilled' && metricsResult.value.ok) {
        setMetrics(metricsResult.value.metrics);
        setMetricsStatus('ready');
        successfulSources += 1;
      } else {
        const message =
          metricsResult.status === 'fulfilled' && !metricsResult.value.ok
            ? (metricsResult.value.errors[0]?.message ?? METRICS_ERROR)
            : METRICS_ERROR;
        setMetricsError(message);
        setMetricsStatus('error');
      }

      if (successfulSources > 0) {
        loadedWeekRef.current = targetWeekStart;
      }
    },
    [clearWeekData, routineServices, workoutServices],
  );

  const loadRecommendations = useCallback(
    () => progressionServices.getHomeProgression(),
    [progressionServices],
  );

  const loadRoutine = useCallback(
    async (recommendation: ProgressionRecommendation) => {
      const routines = await routineServices.listRoutines();
      return (
        routines.find((routine) =>
          routine.exercises.some(
            (exercise) => exercise.id === recommendation.routineExerciseId,
          ),
        ) ?? null
      );
    },
    [routineServices],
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
      setToday(todayDateOnly());
      void loadWeek(weekStart);

      return () => {
        loadRequest.current += 1;
      };
    }, [loadWeek, weekStart]),
  );

  useFocusEffect(
    useCallback(() => {
      void loadProgression();
    }, [loadProgression]),
  );

  const selectedDay = days.find((day) => day.date === selectedDate);
  const entries = useMemo(
    () => selectedDay?.routines ?? [],
    [selectedDay],
  );
  const dayTitle =
    selectedDate === today ? 'Rutinas de hoy' : 'Rutinas del día';
  const scheduledCounts = useMemo(
    () =>
      new Map(
        days.map((day) => [day.date, day.routines.length] as const),
      ),
    [days],
  );
  const workoutCounts = useMemo(() => {
    const counts = new Map<DateOnly, number>();
    for (const workout of summaries) {
      counts.set(workout.date, (counts.get(workout.date) ?? 0) + 1);
    }
    return counts;
  }, [summaries]);
  const workoutsBySelectedDate = useMemo(() => {
    const byRoutine = new Map<RoutineId, WorkoutSummary>();
    for (const workout of summaries) {
      if (workout.date === selectedDate) {
        byRoutine.set(workout.routineId, workout);
      }
    }
    return byRoutine;
  }, [selectedDate, summaries]);
  const isFutureDate = selectedDate > today;
  const calendarLoading =
    scheduleStatus === 'loading' || workoutStatus === 'loading';
  const dayListError =
    (scheduleStatus === 'error' ? scheduleError : null) ??
    (workoutStatus === 'error' ? workoutError : null);

  const openCreateRoutine = () => {
    router.push('/routines/new');
  };

  const openRoutine = (routineId: RoutineId) => {
    router.push({
      pathname: '/routines/[id]',
      params: { id: routineId },
    });
  };

  const openRecordWorkout = (routineId: RoutineId) => {
    router.push({
      pathname: '/workouts/record',
      params: { routineId, date: selectedDate },
    });
  };

  const openWorkout = (workoutId: WorkoutId) => {
    router.push({
      pathname: '/workouts/[id]',
      params: { id: workoutId },
    });
  };

  const openHistory = () => {
    router.push('/workouts/history');
  };

  const openAssignSheet = () => {
    router.push({
      pathname: '/sheets/assign-routine',
      params: { date: selectedDate },
    });
  };

  const selectDate = (date: DateOnly) => {
    setSelectedDate(date);
  };

  const shiftVisibleWeek = (offset: number) => {
    loadRequest.current += 1;
    clearWeekData();
    setWeekStart((current) => shiftWeek(current, offset));
    setSelectedDate((current) => addDays(current, offset * 7));
  };

  return (
    <Screen
      edges={['top', 'left', 'right']}
      style={styles.screen}
    >
      <ScrollView
        automaticallyAdjustContentInsets={false}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
      >
        <View style={styles.greeting}>
          <View style={styles.greetingTitleRow}>
            <Text accessibilityRole="header" style={styles.greetingText}>
              Hola
            </Text>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={styles.greetingSparkles}
            >
              <GreetingSparkles />
            </View>
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.greetingRing}
          >
            <GreetingRing />
          </View>
        </View>

        <WeeklyCalendar
          loading={calendarLoading}
          onNextWeek={() => shiftVisibleWeek(1)}
          onPreviousWeek={() => shiftVisibleWeek(-1)}
          onSelectDate={selectDate}
          scheduleUnavailable={scheduleStatus === 'error'}
          scheduledCounts={scheduledCounts}
          selectedDate={selectedDate}
          today={today}
          weekStart={weekStart}
          workoutCounts={workoutCounts}
        />

        <ScheduledDayList
          entries={entries}
          errorMessage={dayListError}
          isFutureDate={isFutureDate}
          loading={calendarLoading}
          onAssignRoutine={openAssignSheet}
          onCreateRoutine={openCreateRoutine}
          onOpenRoutine={openRoutine}
          onOpenWorkout={openWorkout}
          onRecordWorkout={openRecordWorkout}
          onRetry={() => {
            void loadWeek(weekStart);
          }}
          title={dayTitle}
          workoutsAvailable={workoutStatus === 'ready'}
          workoutsByRoutine={workoutsBySelectedDate}
        />

        <ProgressionSection
          errorMessage={progression.errorMessage}
          onIncreaseWeight={progression.openIncreaseWeight}
          onKeepWeight={progression.keepWeight}
          recommendations={progression.recommendations}
          savingWorkoutExerciseId={progression.savingWorkoutExerciseId}
          status={progression.status}
        />

        <WeeklyMetrics
          errorMessage={metricsError}
          metrics={metrics}
          onOpenHistory={openHistory}
          onRetry={() => {
            void loadWeek(weekStart);
          }}
          status={metricsStatus}
        />
      </ScrollView>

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
    </Screen>
  );
}

function GreetingSparkles() {
  return (
    <Svg height={30} viewBox="0 0 28 30" width={28}>
      <Path
        d="M5 17L16 5"
        stroke={workoutSummaryColors.action}
        strokeLinecap="round"
        strokeWidth={6}
      />
      <Path
        d="M16 23L25 19"
        stroke={workoutSummaryColors.info}
        strokeLinecap="round"
        strokeWidth={5}
      />
    </Svg>
  );
}

function GreetingRing() {
  return (
    <Svg height={62} viewBox="0 0 62 62" width={62}>
      <Circle
        cx={31}
        cy={31}
        fill="none"
        r={23}
        stroke={workoutSummaryColors.infoSoft}
        strokeWidth={5}
      />
      <Circle
        cx={31}
        cy={31}
        fill="none"
        r={23}
        stroke={workoutSummaryColors.action}
        strokeDasharray="105 40"
        strokeLinecap="round"
        strokeWidth={5}
        transform="rotate(-60 31 31)"
      />
      <Circle
        cx={50}
        cy={12}
        fill={workoutSummaryColors.info}
        r={5}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: workoutSummaryColors.background,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    paddingTop: spacing.md,
  },
  greeting: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 64,
    paddingHorizontal: spacing.xs,
  },
  greetingTitleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.xs,
  },
  greetingSparkles: {
    marginTop: spacing.xs,
  },
  greetingRing: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  greetingText: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.display,
    fontWeight: 'normal',
    letterSpacing: -0.8,
    lineHeight: 42,
  },
});
