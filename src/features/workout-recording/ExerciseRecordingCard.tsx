import { StyleSheet, View, type ViewInstance } from 'react-native';
import { Text } from 'react-native-paper';

import type {
  PreviousExercisePerformance,
  WorkoutExerciseSnapshot,
  WorkoutValidationError,
} from '../../domain/workouts';
import { RoutineExerciseIllustration } from '../../entities/routine/RoutineExerciseIllustration';
import {
  formatRepRange,
  formatSetCount,
  formatWeightKg,
} from '../../entities/routine/format';
import {
  fonts,
  radii,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';
import { PreviousPerformanceView } from './PreviousPerformanceView';
import {
  SET_ROW_GAP,
  SET_ROW_REPS_COLUMN_WIDTH,
  SET_ROW_SET_COLUMN_WIDTH,
  SetInputRow,
} from './SetInputRow';
import type { WorkoutSetFormValues } from './workout-form-values';

export interface ExerciseRecordingCardProps {
  exercise: WorkoutExerciseSnapshot;
  /** Zero-based position in the captured snapshot. */
  index: number;
  /** Raw text values for each planned set, aligned by set position. */
  sets: readonly WorkoutSetFormValues[];
  previousPerformance?: PreviousExercisePerformance | null;
  errors?: readonly WorkoutValidationError[];
  editable?: boolean;
  /** Called with the focused field container so the parent can scroll it. */
  onInputFocus?: (field: ViewInstance) => void;
  onChangeWeightKg: (setIndex: number, value: string) => void;
  onChangeReps: (setIndex: number, value: string) => void;
}

/**
 * Recording card for one planned exercise.
 *
 * Shows the captured plan, the previous result when available and exactly one
 * input row per planned set. The parent owns the draft, validation and
 * persistence; this component cannot add, remove or skip sets.
 */
export function ExerciseRecordingCard({
  exercise,
  index,
  sets,
  previousPerformance = null,
  errors = [],
  editable = true,
  onInputFocus,
  onChangeWeightKg,
  onChangeReps,
}: ExerciseRecordingCardProps) {
  const fieldError = (
    setIndex: number,
    field: 'weightKg' | 'reps',
  ): string | undefined =>
    errors.find(
      (error) =>
        error.field === `exercises[${index}].sets[${setIndex}].${field}`,
    )?.message;

  const plannedWeight = formatWeightKg(exercise.plannedWeightKg);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.thumbnail}
        >
          <RoutineExerciseIllustration />
        </View>

        <View style={styles.heading}>
          <Text numberOfLines={2} style={styles.name}>
            {index + 1}. {exercise.nameSnapshot}
          </Text>
          <Text style={styles.meta}>
            {formatSetCount(exercise.plannedSets)} ·{' '}
            {formatRepRange(exercise.plannedRepsMin, exercise.plannedRepsMax)}
          </Text>
        </View>

        <View
          accessibilityLabel={`Peso planificado: ${plannedWeight}`}
          accessible
          style={styles.weightPill}
        >
          <Text style={styles.weight}>{plannedWeight}</Text>
        </View>
      </View>

      {exercise.notesSnapshot !== undefined ? (
        <View style={styles.note}>
          <Text style={styles.noteLabel}>Nota</Text>
          <Text style={styles.noteText}>{exercise.notesSnapshot}</Text>
        </View>
      ) : null}

      <PreviousPerformanceView performance={previousPerformance} />

      <View style={styles.sets}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.setColumns}
        >
          <Text style={[styles.columnLabel, styles.setColumn]}>Serie</Text>
          <Text style={[styles.columnLabel, styles.weightColumn]}>
            Peso (kg)
          </Text>
          <Text style={[styles.columnLabel, styles.repsColumn]}>Reps</Text>
        </View>

        {Array.from({ length: exercise.plannedSets }, (_, setIndex) => {
          const set = sets[setIndex] ?? { weightKg: '', reps: '' };

          return (
            <SetInputRow
              editable={editable}
              key={setIndex}
              onChangeReps={(value) => onChangeReps(setIndex, value)}
              onChangeWeightKg={(value) => onChangeWeightKg(setIndex, value)}
              onInputFocus={onInputFocus}
              plannedRepsMax={exercise.plannedRepsMax}
              plannedRepsMin={exercise.plannedRepsMin}
              reps={set.reps}
              repsError={fieldError(setIndex, 'reps')}
              setNumber={setIndex + 1}
              weightError={fieldError(setIndex, 'weightKg')}
              weightKg={set.weightKg}
            />
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    elevation: 1,
    gap: spacing.md,
    padding: spacing.lg,
    shadowColor: workoutSummaryColors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.md,
  },
  thumbnail: {
    flexShrink: 0,
    height: 56,
    width: 56,
  },
  heading: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  name: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 17,
    fontWeight: 'normal',
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  meta: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: 'normal',
    lineHeight: 18,
  },
  weightPill: {
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    flexShrink: 0,
    justifyContent: 'center',
    minHeight: 30,
    paddingHorizontal: 10,
  },
  weight: {
    color: workoutSummaryColors.action,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 16,
  },
  note: {
    backgroundColor: workoutSummaryColors.surfaceMuted,
    borderRadius: radii.md,
    gap: 2,
    padding: spacing.md,
  },
  noteLabel: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 10,
    fontWeight: 'normal',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  noteText: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontStyle: 'italic',
    fontWeight: 'normal',
    lineHeight: 19,
  },
  sets: {
    borderTopColor: workoutSummaryColors.divider,
    borderTopWidth: 1,
    gap: spacing.sm,
    paddingTop: spacing.md,
  },
  setColumns: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: SET_ROW_GAP,
    paddingHorizontal: spacing.sm,
  },
  columnLabel: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 10,
    fontWeight: 'normal',
    letterSpacing: 0.4,
    lineHeight: 12,
    textTransform: 'uppercase',
  },
  setColumn: {
    textAlign: 'center',
    width: SET_ROW_SET_COLUMN_WIDTH,
  },
  weightColumn: {
    flex: 1,
    textAlign: 'center',
  },
  repsColumn: {
    textAlign: 'center',
    width: SET_ROW_REPS_COLUMN_WIDTH,
  },
});
