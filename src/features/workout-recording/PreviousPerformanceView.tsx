import { StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';

import type {
  PreviousExercisePerformance,
  WorkoutSetPerformance,
} from '../../domain/workouts';
import {
  formatSetPerformance,
  formatWorkoutDate,
} from '../../entities/workout/format';
import {
  fonts,
  radii,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';

export interface PreviousPerformanceViewProps {
  /** Previous result for the exercise; omit or pass null when none exists. */
  performance: PreviousExercisePerformance | null;
}

/**
 * Read-only summary of the most recent saved result for an exercise.
 *
 * Renders nothing when no previous result is available.
 */
export function PreviousPerformanceView({
  performance,
}: PreviousPerformanceViewProps) {
  if (performance === null) {
    return null;
  }

  const date = formatWorkoutDate(performance.date);
  const setsLabel = performance.sets
    .map(
      (set) =>
        `Serie ${set.setNumber}: ${formatSetPerformance(
          set.weightKg,
          set.reps,
        )}`,
    )
    .join('; ');

  return (
    <View
      accessibilityLabel={`Último registro del ${date}. ${setsLabel}`}
      accessible
      style={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.titleGroup}>
          <Icon
            color={workoutSummaryColors.action}
            size={15}
            source="history"
          />
          <Text style={styles.title}>Último registro</Text>
        </View>
        <Text style={styles.date}>{date}</Text>
      </View>

      <View style={styles.sets}>
        {performance.sets.map((set) => (
          <PreviousSetView key={set.setNumber} set={set} />
        ))}
      </View>
    </View>
  );
}

function PreviousSetView({ set }: { set: WorkoutSetPerformance }) {
  return (
    <View style={styles.setRow}>
      <Text style={styles.setNumber}>Serie {set.setNumber}</Text>
      <Text style={styles.setPerformance}>
        {formatSetPerformance(set.weightKg, set.reps)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderRadius: radii.lg,
    gap: spacing.sm,
    padding: spacing.md,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    justifyContent: 'space-between',
  },
  titleGroup: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
  },
  title: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: 'normal',
    letterSpacing: 0.1,
    lineHeight: 16,
  },
  date: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 16,
  },
  sets: {
    gap: 4,
  },
  setRow: {
    alignItems: 'center',
    backgroundColor: workoutSummaryColors.surface,
    borderRadius: radii.md,
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
    minHeight: 32,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  setNumber: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 16,
  },
  setPerformance: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 16,
    textAlign: 'right',
  },
});
