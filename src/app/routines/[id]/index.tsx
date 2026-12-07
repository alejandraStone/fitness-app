import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, View } from "react-native";
import { Button, Icon, Text, TouchableRipple } from "react-native-paper";

import type { Routine, RoutineAssignment } from "../../../domain/routines";
import { isoWeekdayOf } from "../../../domain/routines";
import { formatLongDate } from "../../../entities/calendar/format";
import {
  formatRecurringWeekdays,
  formatWeekdays,
} from "../../../entities/routine/format";
import { RoutineExerciseView } from "../../../entities/routine/RoutineExerciseView";
import { RoutineHeroIllustration } from "../../../entities/routine/RoutineHeroIllustration";
import { RoutineWaveBackdrop } from "../../../entities/routine/RoutineWaveBackdrop";
import { summarizeRoutine } from "../../../entities/routine/summary";
import { getAssignmentRemovalCopy } from "../../../features/scheduling";
import { useRoutineServices } from "../../../providers/RoutineServicesProvider";
import { AppButton } from "../../../shared/ui/AppButton";
import { Card } from "../../../shared/ui/Card";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { EmptyState } from "../../../shared/ui/EmptyState";
import { ErrorBanner } from "../../../shared/ui/ErrorBanner";
import { ErrorState } from "../../../shared/ui/ErrorState";
import { LoadingState } from "../../../shared/ui/LoadingState";
import { Screen } from "../../../shared/ui/Screen";
import {
  colors,
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../../shared/ui/theme";

type LoadStatus = "loading" | "ready" | "notFound" | "error";

/**
 * Routine detail screen with recurring schedule management, one-time dates
 * and the shared exercise editor.
 */
export default function RoutineDetailScreen() {
  const router = useRouter();
  const services = useRoutineServices();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [routine, setRoutine] = useState<Routine | null>(null);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [assignments, setAssignments] = useState<RoutineAssignment[] | null>(
    null,
  );
  const [assignmentsError, setAssignmentsError] = useState<string | null>(null);
  const [pendingRemoval, setPendingRemoval] =
    useState<RoutineAssignment | null>(null);
  const [removingAssignmentId, setRemovingAssignmentId] = useState<
    string | null
  >(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const loadRoutine = useCallback(async () => {
    setStatus((current) => (current === "ready" ? current : "loading"));

    if (id === undefined) {
      setStatus("notFound");
      return;
    }

    try {
      const loaded = await services.getRoutine(id);
      if (loaded === null) {
        setStatus("notFound");
      } else {
        setRoutine(loaded);
        setStatus("ready");
      }
    } catch {
      setStatus("error");
    }
  }, [id, services]);

  const loadAssignments = useCallback(async () => {
    if (id === undefined) {
      return;
    }

    setAssignmentsError(null);
    try {
      const loaded = await services.listRoutineAssignments(id);
      setAssignments(loaded);
    } catch {
      setAssignmentsError("No se pudieron cargar las fechas puntuales.");
    }
  }, [id, services]);

  useFocusEffect(
    useCallback(() => {
      void loadRoutine();
      void loadAssignments();
    }, [loadAssignments, loadRoutine]),
  );

  const confirmRemoval = async () => {
    if (pendingRemoval === null || routine === null) {
      return;
    }

    const assignment = pendingRemoval;
    setRemoveError(null);
    setRemovingAssignmentId(assignment.id);
    try {
      const result = await services.removeRoutineAssignment(assignment.id);
      if (!result.ok) {
        setRemoveError(
          result.errors[0]?.message ??
            "No se pudo quitar la rutina de este día.",
        );
        return;
      }

      setPendingRemoval(null);
      await loadAssignments();
    } catch {
      setRemoveError(
        "No se pudo quitar la rutina de este día. Inténtalo de nuevo.",
      );
    } finally {
      setRemovingAssignmentId(null);
    }
  };

  if (status === "loading") {
    return (
      <Screen>
        <LoadingState message="Cargando rutina…" />
      </Screen>
    );
  }

  if (status === "notFound") {
    return (
      <Screen>
        <EmptyState
          actionLabel="Volver a rutinas"
          message="Esta rutina ya no existe."
          onAction={() => router.dismissTo("/routines")}
          title="Rutina no encontrada"
        />
      </Screen>
    );
  }

  if (status === "error" || routine === null) {
    return (
      <Screen>
        <ErrorState
          message="No se pudo cargar la rutina."
          onRetry={() => {
            void loadRoutine();
          }}
        />
      </Screen>
    );
  }

  const summary = summarizeRoutine(routine.exercises);
  const uniqueWeekdays = new Set(routine.weekdays);
  const recurrenceSummary =
    uniqueWeekdays.size === 0
      ? "Sin repetir"
      : uniqueWeekdays.size === 7
        ? "Todos los días"
        : formatWeekdays(routine.weekdays);
  const removalCopy =
    pendingRemoval === null
      ? null
      : getAssignmentRemovalCopy(
          routine.weekdays.includes(isoWeekdayOf(pendingRemoval.date)),
        );

  return (
    <>
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.heroCard}>
            <RoutineWaveBackdrop variant="hero" />

            <View style={styles.heroContent}>
              <View style={styles.heroRow}>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={styles.heroIllustration}
                >
                  <RoutineHeroIllustration />
                </View>

                <View style={styles.heroText}>
                  <Text style={styles.heroName}>{routine.name}</Text>
                  <Text style={styles.heroSubtitle}>
                    Tu rutina de entrenamiento personalizada
                  </Text>
                </View>
              </View>

              <View style={styles.statsRow}>
                <SummaryStat
                  icon="dumbbell"
                  label="Ejercicios"
                  value={summary.exerciseCount}
                />
                <SummaryStat
                  icon="layers-outline"
                  label="Series"
                  value={summary.totalSets}
                />
                <SummaryStat
                  accessibilityLabel={`Reps planificadas: ${summary.totalReps}, calculadas con el mínimo de cada ejercicio`}
                  icon="repeat"
                  label="Reps"
                  value={summary.totalReps}
                />
              </View>
            </View>
          </View>

          <View style={styles.scheduleCard}>
            <View style={styles.scheduleHeader}>
              <View style={styles.scheduleHeaderTitle}>
                <Text style={styles.scheduleTitle}>Programación</Text>
              </View>

              <TouchableRipple
                accessibilityHint="Abre la edición de días recurrentes"
                accessibilityLabel={`Se repite: ${formatRecurringWeekdays(routine.weekdays)}. Editar días recurrentes`}
                accessibilityRole="button"
                hitSlop={4}
                onPress={() => {
                  router.push({
                    pathname: "/sheets/recurring-days",
                    params: { routineId: routine.id },
                  });
                }}
                style={styles.recurrencePill}
              >
                <View style={styles.recurrencePillContent}>
                  <Icon
                    color={workoutSummaryColors.action}
                    size={15}
                    source="calendar-sync-outline"
                  />
                  <Text numberOfLines={1} style={styles.recurrencePillText}>
                    {recurrenceSummary}
                  </Text>
                  <Icon
                    color={workoutSummaryColors.action}
                    size={13}
                    source="pencil-outline"
                  />
                </View>
              </TouchableRipple>
            </View>

            <View style={styles.scheduleDivider} />

            <View style={styles.assignmentsHeader}>
              <Icon
                color={workoutSummaryColors.action}
                size={19}
                source="calendar-edit"
              />
              <Text style={styles.assignmentsTitle}>Fechas puntuales</Text>
            </View>

            {assignmentsError !== null ? (
              <>
                <ErrorBanner message={assignmentsError} />
                <Button
                  accessibilityLabel="Reintentar carga de fechas puntuales"
                  contentStyle={styles.compactAction}
                  icon="refresh"
                  mode="text"
                  onPress={() => {
                    void loadAssignments();
                  }}
                >
                  Reintentar
                </Button>
              </>
            ) : assignments === null ? (
              <View style={styles.assignmentsStatus}>
                <ActivityIndicator
                  color={workoutSummaryColors.action}
                  size={18}
                />
                <Text style={styles.helper}>Cargando fechas…</Text>
              </View>
            ) : assignments.length === 0 ? (
              <Text style={styles.emptyAssignments}>Sin fechas puntuales.</Text>
            ) : (
              <View style={styles.assignments}>
                {assignments.map((assignment, index) => {
                  const recurring = routine.weekdays.includes(
                    isoWeekdayOf(assignment.date),
                  );

                  return (
                    <View
                      key={assignment.id}
                      style={[
                        styles.assignmentRow,
                        index > 0 && styles.assignmentRowDivider,
                      ]}
                    >
                      <View style={styles.assignmentText}>
                        <Text style={styles.assignmentDate}>
                          {formatLongDate(assignment.date)}
                        </Text>
                        {recurring ? (
                          <Text style={styles.assignmentHelper}>
                            También se repite este día.
                          </Text>
                        ) : null}
                      </View>
                      <Button
                        accessibilityLabel={`Quitar la rutina del ${formatLongDate(assignment.date)}`}
                        buttonColor={workoutSummaryColors.dangerSoft}
                        contentStyle={styles.removeButtonContent}
                        disabled={removingAssignmentId !== null}
                        labelStyle={styles.removeButtonLabel}
                        loading={removingAssignmentId === assignment.id}
                        mode="contained"
                        onPress={() => {
                          setRemoveError(null);
                          setPendingRemoval(assignment);
                        }}
                        style={styles.removeButton}
                        textColor={workoutSummaryColors.dangerText}
                      >
                        Quitar
                      </Button>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.exercisesHeader}>
              <View style={styles.exercisesTitleGroup}>
                <Text style={styles.exercisesTitle}>Ejercicios</Text>
              </View>

              <Text
                accessibilityLabel={`${routine.exercises.length} ${
                  routine.exercises.length === 1 ? "ejercicio" : "ejercicios"
                }`}
                accessible
                style={styles.exercisesCount}
              >
                {routine.exercises.length}
              </Text>
            </View>

            {routine.exercises.length === 0 ? (
              <Card>
                <Text style={styles.emptyText}>
                  Esta rutina no tiene ejercicios configurados.
                </Text>
              </Card>
            ) : (
              routine.exercises.map((exercise, index) => (
                <RoutineExerciseView
                  exercise={exercise}
                  index={index}
                  key={exercise.id}
                  onPress={() => {
                    router.push({
                      pathname: "/sheets/exercise",
                      params: {
                        routineId: routine.id,
                        exerciseId: exercise.id,
                      },
                    });
                  }}
                />
              ))
            )}

            <AppButton
              contentStyle={styles.addExerciseContent}
              icon="plus"
              label="Añadir más ejercicios"
              onPress={() => {
                router.push({
                  pathname: "/sheets/exercise",
                  params: { routineId: routine.id },
                });
              }}
            />
          </View>
        </ScrollView>
      </Screen>

      <ConfirmDialog
        confirmAccessibilityHint={removalCopy?.accessibilityHint}
        confirmLabel="Quitar"
        errorMessage={removeError}
        loading={removingAssignmentId !== null}
        message={removalCopy?.helper ?? ""}
        onCancel={() => {
          if (removingAssignmentId === null) {
            setPendingRemoval(null);
            setRemoveError(null);
          }
        }}
        onConfirm={() => {
          void confirmRemoval();
        }}
        title="¿Quitar esta fecha?"
        visible={pendingRemoval !== null}
      />
    </>
  );
}

interface SummaryStatProps {
  icon: string;
  label: string;
  value: number;
  accessibilityLabel?: string;
}

function SummaryStat({
  icon,
  label,
  value,
  accessibilityLabel,
}: SummaryStatProps) {
  return (
    <View
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}`}
      accessible
      style={styles.stat}
    >
      <View style={styles.statIcon}>
        <Icon color={workoutSummaryColors.action} size={17} source={icon} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  heroCard: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderColor: colors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  heroContent: {
    gap: spacing.lg,
    padding: spacing.lg,
  },
  heroRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  heroIllustration: {
    flexShrink: 0,
    height: 118,
    width: 122,
  },
  heroText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  heroName: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.title,
    fontWeight: "normal",
    letterSpacing: -0.5,
    lineHeight: 32,
  },
  heroSubtitle: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 21,
  },
  statsRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  stat: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flex: 1,
    gap: 1,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
  },
  statIcon: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.accentSoft,
    borderRadius: radii.pill,
    height: 30,
    justifyContent: "center",
    marginBottom: 4,
    width: 30,
  },
  statValue: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 21,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 25,
  },
  statLabel: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 11,
    fontWeight: "normal",
    lineHeight: 14,
    textAlign: "center",
  },
  section: {
    gap: spacing.md,
  },
  exercisesHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  exercisesTitleGroup: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  exercisesIconCircle: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.accentSoft,
    borderRadius: radii.pill,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  exercisesTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 26,
    marginLeft: spacing.lg,
  },
  exercisesCount: {
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    color: workoutSummaryColors.action,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 19,
    minWidth: 36,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    textAlign: "center",
    marginRight: spacing.lg,
  },
  addExerciseContent: {
    minHeight: 52,
  },
  scheduleCard: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.lg,
  },
  scheduleHeader: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  scheduleHeaderTitle: {
    alignItems: "center",
    flexDirection: "row",
    flexShrink: 0,
    gap: spacing.sm,
    minWidth: 0,
  },
  scheduleIconCircle: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.accentSoft,
    borderRadius: radii.pill,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  scheduleTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  recurrencePill: {
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    flexShrink: 0,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 10,
  },
  recurrencePillContent: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
  },
  recurrencePillText: {
    color: workoutSummaryColors.action,
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: "normal",
    lineHeight: 16,
  },
  scheduleDivider: {
    borderTopColor: workoutSummaryColors.border,
    borderTopWidth: 1,
  },
  assignmentsHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  assignmentsTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.subheading,
    fontWeight: "normal",
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  helper: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
  },
  compactAction: {
    minHeight: 44,
  },
  assignmentsStatus: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  assignments: {
    gap: 0,
  },
  assignmentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  assignmentRowDivider: {
    borderTopColor: workoutSummaryColors.border,
    borderTopWidth: 1,
  },
  assignmentText: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  assignmentDate: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.semibold,
    fontSize: 15,
    fontWeight: "normal",
    lineHeight: 20,
  },
  assignmentHelper: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
  },
  emptyAssignments: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
  },
  removeButton: {
    borderRadius: radii.pill,
    elevation: 0,
  },
  removeButtonContent: {
    minHeight: 40,
    paddingHorizontal: spacing.md,
  },
  removeButtonLabel: {
    fontFamily: fonts.bold,
    fontSize: 13,
    fontWeight: "normal",
    marginVertical: 0,
  },
  emptyText: {
    color: colors.textMuted,
    lineHeight: 20,
  },
});
