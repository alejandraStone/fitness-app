import { StyleSheet, View } from "react-native";
import { Icon, Text, TouchableRipple } from "react-native-paper";

import type { Routine } from "../../domain/routines";
import { Card } from "../../shared/ui/Card";
import { colors, fonts, radii, spacing } from "../../shared/ui/theme";
import { formatWeekdays } from "./format";
import { RoutineThumbnailIllustration } from "./RoutineThumbnailIllustration";

export interface RoutineSummaryCardProps {
  routine: Routine;
  onPress: () => void;
  onDuplicate: () => void;
  onEditName: () => void;
  onDelete: () => void;
}

/**
 * Pressable summary of a routine with its routine-level actions.
 *
 * The card mirrors the Routines mockup: the shared routine thumbnail, the
 * routine name, its recurring schedule and exercise count, and the edit, copy
 * and delete actions.
 */
export function RoutineSummaryCard({
  routine,
  onPress,
  onDuplicate,
  onEditName,
  onDelete,
}: RoutineSummaryCardProps) {
  const exerciseCount = routine.exercises.length;

  return (
    <Card style={styles.card}>
      <View style={styles.cardHeader}>
        <TouchableRipple
          accessibilityLabel={`Abrir rutina ${routine.name}`}
          accessibilityRole="button"
          accessible
          onPress={onPress}
          style={styles.info}
        >
          <View style={styles.infoContent}>
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              pointerEvents="none"
              style={styles.thumbnail}
            >
              <RoutineThumbnailIllustration />
            </View>

            <View style={styles.textGroup}>
              <Text style={styles.name}>{routine.name}</Text>

              <View style={styles.metaRow}>
                <Icon
                  color={colors.textMuted}
                  size={15}
                  source="clock-outline"
                />
                <Text style={styles.metaText}>
                  {formatWeekdays(routine.weekdays)}
                </Text>
              </View>
              <View style={styles.metaRow}>
                <Icon color={colors.textMuted} size={15} source="dumbbell" />
                <Text style={styles.metaText}>
                  {exerciseCount}{" "}
                  {exerciseCount === 1 ? "ejercicio" : "ejercicios"}
                </Text>
              </View>
            </View>
          </View>
        </TouchableRipple>

        <View style={styles.actions}>
          <TouchableRipple
            accessibilityLabel={`Editar nombre de ${routine.name}`}
            accessibilityRole="button"
            borderless
            hitSlop={5}
            onPress={onEditName}
            style={styles.actionButton}
          >
            <Icon color={colors.primary} size={20} source="pencil" />
          </TouchableRipple>
          <TouchableRipple
            accessibilityLabel={`Duplicar rutina ${routine.name}`}
            accessibilityRole="button"
            borderless
            hitSlop={5}
            onPress={onDuplicate}
            style={styles.actionButton}
          >
            <Icon color={colors.primary} size={20} source="content-copy" />
          </TouchableRipple>
          <View style={styles.actionDivider} />

          <TouchableRipple
            accessibilityLabel={`Eliminar rutina ${routine.name}`}
            accessibilityRole="button"
            borderless
            hitSlop={5}
            onPress={onDelete}
            style={styles.actionButton}
          >
            <Icon
              color={colors.dangerText}
              size={20}
              source="trash-can-outline"
            />
          </TouchableRipple>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    elevation: 1,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  info: {
    flex: 1,
    minWidth: 0,
  },
  infoContent: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
  },
  thumbnail: {
    flexShrink: 0,
    height: 70,
    width: 70,
  },
  textGroup: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
  },
  name: {
    color: colors.text,
    fontFamily: fonts.extraBold,
    fontSize: 19,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  metaRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
  },
  metaText: {
    color: colors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: "normal",
    lineHeight: 18,
  },
  actions: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
  },
  actionButton: {
    alignItems: "center",
    borderRadius: radii.pill,
    height: 44,
    justifyContent: "center",
    width: 34,
  },
  actionDivider: {
    backgroundColor: colors.border,
    height: 28,
    marginHorizontal: spacing.xs,
    width: 1,
  },
});
