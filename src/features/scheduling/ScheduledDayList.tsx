import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Icon,
  IconButton,
  Surface,
  Text,
} from "react-native-paper";

import type { ScheduledRoutineEntry } from "../../application/routines/schedule-resolution";
import type { RoutineId } from "../../domain/routines";
import type { WorkoutId, WorkoutSummary } from "../../domain/workouts";
import { RoutineThumbnailIllustration } from "../../entities/routine/RoutineThumbnailIllustration";
import { AppButton } from "../../shared/ui/AppButton";
import { Card } from "../../shared/ui/Card";
import { ErrorBanner } from "../../shared/ui/ErrorBanner";
import {
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../shared/ui/theme";

export interface ScheduledDayListProps {
  title: string;
  entries: readonly ScheduledRoutineEntry[];
  loading: boolean;
  errorMessage: string | null;
  /** False hides workout-dependent actions when workout state is unavailable. */
  workoutsAvailable: boolean;
  /** True when the selected date is after today. */
  isFutureDate: boolean;
  /** Saved workout for each routine on the selected date. */
  workoutsByRoutine: ReadonlyMap<RoutineId, WorkoutSummary>;
  onRetry: () => void;
  onCreateRoutine: () => void;
  onAssignRoutine: () => void;
  onOpenRoutine: (routineId: RoutineId) => void;
  onRecordWorkout: (routineId: RoutineId) => void;
  onOpenWorkout: (workoutId: WorkoutId) => void;
}

/**
 * Selected-date schedule section.
 *
 * Routines are presented as plans, never as completed workouts. The card and
 * the open action lead to the routine summary; the full-width workout action
 * records or opens the saved workout for the selected date.
 */
export function ScheduledDayList({
  title,
  entries,
  loading,
  errorMessage,
  workoutsAvailable,
  isFutureDate,
  workoutsByRoutine,
  onRetry,
  onCreateRoutine,
  onAssignRoutine,
  onOpenRoutine,
  onRecordWorkout,
  onOpenWorkout,
}: ScheduledDayListProps) {
  const [lastContentHeight, setLastContentHeight] = useState<number | null>(
    null,
  );

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          {title}
        </Text>
        {!loading && errorMessage === null && entries.length > 0 ? (
          <Button
            compact
            contentStyle={styles.sectionAddContent}
            icon="plus"
            labelStyle={styles.sectionAddLabel}
            mode="outlined"
            onPress={onAssignRoutine}
            style={styles.sectionAddButton}
            textColor={workoutSummaryColors.action}
          >
            Añadir
          </Button>
        ) : null}
      </View>

      {errorMessage !== null ? (
        <View style={styles.errorGroup}>
          <ErrorBanner message={errorMessage} />
          <Button
            compact
            icon="refresh"
            labelStyle={styles.retryLabel}
            mode="text"
            onPress={onRetry}
            textColor={workoutSummaryColors.text}
          >
            Reintentar
          </Button>
        </View>
      ) : null}

      {loading ? (
        <Surface
          elevation={0}
          style={[
            styles.loadingCard,
            lastContentHeight !== null && { minHeight: lastContentHeight },
          ]}
        >
          <ActivityIndicator color={workoutSummaryColors.text} size={20} />
          <Text style={styles.mutedText}>Cargando este día…</Text>
        </Surface>
      ) : (
        <View
          onLayout={(event) => {
            const nextHeight = event.nativeEvent.layout.height;
            if (nextHeight > 0 && nextHeight !== lastContentHeight) {
              setLastContentHeight(nextHeight);
            }
          }}
        >
          {entries.length === 0 ? (
            errorMessage !== null ? null : (
              <Surface elevation={0} style={styles.emptyCard}>
                <Icon
                  color={workoutSummaryColors.text}
                  size={32}
                  source="calendar-remove-outline"
                />
                <Text style={styles.emptyTitle}>
                  No hay rutinas para este día
                </Text>
                <View style={styles.emptyActions}>
                  <AppButton
                    contentStyle={styles.actionButtonContent}
                    icon="clipboard-list"
                    label="Usar una rutina"
                    onPress={onAssignRoutine}
                    style={styles.actionButton}
                    variant="summaryAction"
                  />
                  <AppButton
                    contentStyle={styles.actionButtonContent}
                    icon="plus"
                    label="Crear rutina"
                    onPress={onCreateRoutine}
                    style={styles.actionButton}
                    variant="summaryAccent"
                  />
                </View>
              </Surface>
            )
          ) : (
            <View style={styles.list}>
              {entries.map((entry) => (
                <ScheduledRoutineCard
                  entry={entry}
                  isFutureDate={isFutureDate}
                  key={entry.routine.id}
                  onOpenRoutine={onOpenRoutine}
                  onRecordWorkout={onRecordWorkout}
                  onOpenWorkout={onOpenWorkout}
                  workoutsAvailable={workoutsAvailable}
                  workout={workoutsByRoutine.get(entry.routine.id)}
                />
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

interface ScheduledRoutineCardProps {
  entry: ScheduledRoutineEntry;
  workoutsAvailable: boolean;
  isFutureDate: boolean;
  workout: WorkoutSummary | undefined;
  onOpenRoutine: (routineId: RoutineId) => void;
  onRecordWorkout: (routineId: RoutineId) => void;
  onOpenWorkout: (workoutId: WorkoutId) => void;
}

function ScheduledRoutineCard({
  entry,
  workoutsAvailable,
  isFutureDate,
  workout,
  onOpenRoutine,
  onRecordWorkout,
  onOpenWorkout,
}: ScheduledRoutineCardProps) {
  const { routine } = entry;
  const exerciseCount = routine.exercises.length;
  const registered = workout !== undefined;
  const stateLabel = registered ? "Completado" : "Por hacer";
  const showWorkoutAction =
    workoutsAvailable && (workout !== undefined || !isFutureDate);

  // Scheduled routine card. The arrow action opens Routine Detail; the
  // full-width workout action records or opens the saved workout for the
  // selected date.
  return (
    <Card
      accessibilityLabel={`Abrir rutina ${routine.name}. ${exerciseCount} ${
        exerciseCount === 1 ? "ejercicio" : "ejercicios"
      }. ${stateLabel}.`}
      onPress={() => onOpenRoutine(routine.id)}
      style={styles.card}
    >
      <View style={styles.cardHeader}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.thumbnail}
        >
          <RoutineThumbnailIllustration />
        </View>

        <View style={styles.cardTitleGroup}>
          <Text numberOfLines={2} style={styles.cardTitle}>
            {routine.name}
          </Text>

          <View style={styles.metaRow}>
            <Icon
              color={workoutSummaryColors.textMuted}
              size={15}
              source="dumbbell"
            />
            <Text style={styles.metaText}>
              {exerciseCount} {exerciseCount === 1 ? "ejercicio" : "ejercicios"}
            </Text>
          </View>

          <View style={[styles.stateChip, registered && styles.registeredChip]}>
            <Icon
              color={
                registered
                  ? workoutSummaryColors.onPositive
                  : workoutSummaryColors.dangerText
              }
              size={14}
              source={registered ? "check" : "clock-outline"}
            />
            <Text
              style={[
                styles.stateChipText,
                registered && styles.registeredChipText,
              ]}
            >
              {stateLabel}
            </Text>
          </View>
        </View>

        <IconButton
          accessibilityLabel={`Ver rutina ${routine.name}`}
          containerColor={workoutSummaryColors.actionSoft}
          hitSlop={4}
          icon="arrow-top-right"
          iconColor={workoutSummaryColors.action}
          mode="contained"
          onPress={(event) => {
            event.stopPropagation();
            onOpenRoutine(routine.id);
          }}
          size={20}
          style={styles.routineAction}
        />
      </View>

      {showWorkoutAction ? (
        workout === undefined ? (
          <AppButton
            accessibilityLabel={`Registrar mi entrenamiento: ${routine.name}`}
            contentStyle={styles.workoutActionContent}
            icon="play"
            label="Registrar mi entrenamiento"
            onPress={(event) => {
              event.stopPropagation();
              onRecordWorkout(routine.id);
            }}
            style={styles.workoutAction}
            variant="summaryAction"
          />
        ) : (
          <AppButton
            accessibilityLabel={`Ver entrenamiento: ${routine.name}`}
            contentStyle={styles.workoutActionContent}
            icon="eye-outline"
            label="Ver entrenamiento"
            onPress={(event) => {
              event.stopPropagation();
              onOpenWorkout(workout.id);
            }}
            style={styles.workoutAction}
            variant="summaryAccent"
          />
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.lg,
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: workoutSummaryColors.text,
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: "normal",
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  sectionAddButton: {
    backgroundColor: "transparent",
    borderColor: workoutSummaryColors.action,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  sectionAddContent: {
    gap: 6,
    minHeight: 40,
    /*
     * Paper gives the icon an 8px start margin. The extra 4px on the left
     * and the 12px on the right keep the visual padding symmetric.
     */
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
  },
  sectionAddLabel: {
    fontFamily: fonts.bold,
    fontWeight: "normal",
    marginHorizontal: 0,
  },
  retryLabel: {
    fontFamily: fonts.bold,
    fontWeight: "normal",
  },
  errorGroup: {
    alignItems: "flex-start",
    gap: spacing.xs,
  },
  loadingCard: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.infoSoft,
    borderRadius: radii.xl,
    gap: spacing.md,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
  },
  emptyCard: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.xl,
  },
  emptyTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.bold,
    fontSize: fontSizes.body,
    fontWeight: "normal",
    textAlign: "center",
  },
  emptyActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginTop: spacing.sm,
    width: "100%",
  },
  actionButton: {
    borderRadius: radii.pill,
    flexGrow: 1,
  },
  actionButtonContent: {
    minHeight: 44,
  },
  list: {
    gap: spacing.md,
  },
  card: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    elevation: 1,
    shadowColor: workoutSummaryColors.shadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
  },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
  },
  thumbnail: {
    height: 70,
    width: 70,
  },
  cardTitleGroup: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  cardTitle: {
    color: workoutSummaryColors.text,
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
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: "normal",
    lineHeight: 18,
  },
  stateChip: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: workoutSummaryColors.dangerSoft,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: 5,
    minHeight: 26,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  registeredChip: {
    backgroundColor: workoutSummaryColors.actionSoft,
  },
  stateChipText: {
    color: workoutSummaryColors.dangerText,
    fontFamily: fonts.bold,
    fontSize: 11,
    fontWeight: "normal",
  },
  registeredChipText: {
    color: workoutSummaryColors.onPositive,
  },
  mutedText: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: fontSizes.tiny,
    fontWeight: "normal",
    lineHeight: 18,
  },
  routineAction: {
    alignSelf: "flex-start",
    margin: 0,
    /* Centers the 36px button with the 24px routine title line. */
    marginTop: -6,
  },
  workoutAction: {
    alignSelf: "stretch",
    borderRadius: radii.pill,
    marginTop: spacing.xs,
  },
  workoutActionContent: {
    minHeight: 44,
  },
});
