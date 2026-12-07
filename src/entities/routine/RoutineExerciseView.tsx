import { StyleSheet, View } from "react-native";
import { Icon, Text } from "react-native-paper";

import type { RoutineExercise } from "../../domain/routines";
import { Card } from "../../shared/ui/Card";
import {
  fonts,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../shared/ui/theme";
import { formatRepRange, formatSetCount, formatWeightKg } from "./format";
import { RoutineExerciseIllustration } from "./RoutineExerciseIllustration";

export interface RoutineExerciseViewProps {
  exercise: RoutineExercise;
  index: number;
  /** When provided, the card opens the exercise editor. */
  onPress?: () => void;
}

/**
 * Read-only presentation of one configured exercise entry.
 *
 * The card mirrors the Routine Detail mockup: a circular dumbbell thumbnail,
 * the numbered exercise name, its planned sets and repetition range, the
 * planned weight as a soft pill and a chevron when the entry is editable.
 */
export function RoutineExerciseView({
  exercise,
  index,
  onPress,
}: RoutineExerciseViewProps) {
  return (
    <Card
      accessibilityLabel={
        onPress === undefined ? undefined : `Editar ${exercise.name}`
      }
      onPress={onPress}
      style={styles.card}
    >
      <View style={styles.row}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.thumbnail}
        >
          <RoutineExerciseIllustration />
        </View>

        <View style={styles.textGroup}>
          <Text numberOfLines={2} style={styles.name}>
            {index + 1}. {exercise.name}
          </Text>
          <Text style={styles.meta}>
            {formatSetCount(exercise.targetSets)} ·{" "}
            {formatRepRange(exercise.targetRepsMin, exercise.targetRepsMax)}
          </Text>
          {exercise.notes !== undefined ? (
            <Text style={styles.notes}>Nota: {exercise.notes}</Text>
          ) : null}
        </View>

        <View style={styles.trailing}>
          <View style={styles.weightPill}>
            <Text style={styles.weight}>
              {formatWeightKg(exercise.targetWeightKg)}
            </Text>
          </View>
          {onPress === undefined ? null : (
            <Icon
              color={workoutSummaryColors.textMuted}
              size={20}
              source="chevron-right"
            />
          )}
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.xl,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  thumbnail: {
    flexShrink: 0,
    height: 60,
    width: 60,
  },
  textGroup: {
    flex: 1,
    gap: 3,
    minWidth: 0,
  },
  name: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 16,
    fontWeight: "normal",
    letterSpacing: -0.2,
    lineHeight: 21,
  },
  meta: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  notes: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 12,
    fontStyle: "italic",
    lineHeight: 17,
  },
  trailing: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: 4,
  },
  weightPill: {
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 30,
    paddingHorizontal: 10,
  },
  weight: {
    color: workoutSummaryColors.action,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: "normal",
    lineHeight: 16,
  },
});
