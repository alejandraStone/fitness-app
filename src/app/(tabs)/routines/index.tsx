import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import Svg, { Path } from "react-native-svg";

import type { Routine } from "../../../domain/routines";
import { RoutineSummaryCard } from "../../../entities/routine/RoutineSummaryCard";
import { CompletedWorkoutIllustration } from "../../../features/workout-detail";
import { useRoutineServices } from "../../../providers/RoutineServicesProvider";
import { AppButton } from "../../../shared/ui/AppButton";
import { ConfirmDialog } from "../../../shared/ui/ConfirmDialog";
import { EmptyState } from "../../../shared/ui/EmptyState";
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

type LoadStatus = "loading" | "ready" | "error";

/** Routines main screen: list, empty state and creation entry point. */
export default function RoutinesScreen() {
  const router = useRouter();
  const services = useRoutineServices();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [pendingDelete, setPendingDelete] = useState<Routine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadRoutines = useCallback(async () => {
    setStatus("loading");
    try {
      const items = await services.listRoutines();
      setRoutines(items);
      setStatus("ready");
    } catch {
      setStatus("error");
    }
  }, [services]);

  useFocusEffect(
    useCallback(() => {
      void loadRoutines();
    }, [loadRoutines]),
  );

  const openCreate = () => router.push("/routines/new");

  const openDuplicate = (routineId: string) => {
    router.push({
      pathname: "/sheets/duplicate-routine",
      params: { routineId },
    });
  };

  const openEditName = (routineId: string) => {
    router.push({
      pathname: "/routines/[id]/edit",
      params: { id: routineId },
    });
  };

  const requestDelete = (routine: Routine) => {
    setDeleteError(null);
    setPendingDelete(routine);
  };

  const confirmDelete = async () => {
    if (pendingDelete === null || deleting) {
      return;
    }

    setDeleteError(null);
    setDeleting(true);
    try {
      const result = await services.deleteRoutine(pendingDelete.id);
      if (!result.ok) {
        setDeleteError(
          result.errors[0]?.message ?? "No se pudo eliminar la rutina.",
        );
        return;
      }

      setRoutines((current) =>
        current.filter((routine) => routine.id !== pendingDelete.id),
      );
      setPendingDelete(null);
    } catch {
      setDeleteError("No se pudo eliminar la rutina. Inténtalo de nuevo.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Screen edges={["top", "left", "right"]}>
        <ScrollView contentContainerStyle={styles.content}>
          <RoutineListHeader onCreate={openCreate} />
          <RoutinesIntroBanner />

          {status === "loading" ? (
            <LoadingState message="Cargando rutinas…" />
          ) : status === "error" ? (
            <ErrorState
              message="No se pudieron cargar tus rutinas."
              onRetry={() => {
                void loadRoutines();
              }}
            />
          ) : routines.length === 0 ? (
            <View style={styles.emptyState}>
              <EmptyState
                actionLabel="Crear rutina"
                message="Crea tu primera rutina y añade los ejercicios que quieres entrenar."
                onAction={openCreate}
                title="Aún no hay rutinas"
              />
            </View>
          ) : (
            routines.map((routine) => (
              <RoutineSummaryCard
                key={routine.id}
                onDelete={() => requestDelete(routine)}
                onDuplicate={() => openDuplicate(routine.id)}
                onEditName={() => openEditName(routine.id)}
                onPress={() =>
                  router.push({
                    pathname: "/routines/[id]",
                    params: { id: routine.id },
                  })
                }
                routine={routine}
              />
            ))
          )}
        </ScrollView>
      </Screen>

      <ConfirmDialog
        confirmLabel="Eliminar"
        errorMessage={deleteError}
        loading={deleting}
        message="Se eliminarán su configuración y sus fechas planificadas. Los entrenamientos guardados no cambian."
        onCancel={() => {
          if (!deleting) {
            setPendingDelete(null);
            setDeleteError(null);
          }
        }}
        onConfirm={() => {
          void confirmDelete();
        }}
        title="¿Eliminar esta rutina?"
        visible={pendingDelete !== null}
      />
    </>
  );
}

interface RoutineListHeaderProps {
  onCreate: () => void;
}

/** Routines screen header with the display title and the create action. */
function RoutineListHeader({ onCreate }: RoutineListHeaderProps) {
  return (
    <View style={styles.header}>
      <View style={styles.titleGroup}>
        <Text accessibilityRole="header" style={styles.title}>
          Rutinas
        </Text>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={styles.titleUnderline}
        >
          <RoutinesTitleUnderline />
        </View>
      </View>

      <AppButton
        accessibilityLabel="Crear una rutina"
        contentStyle={styles.createButtonContent}
        icon="plus"
        label="Nueva"
        onPress={onCreate}
        style={styles.createButton}
      />
    </View>
  );
}

/** Informational banner that explains the purpose of the routines screen. */
function RoutinesIntroBanner() {
  return (
    <View style={styles.introBanner}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.introWaveRight}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.introWaveRightAccent}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.introWaveLeft}
      />
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.introWaveLeftAccent}
      />

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.introIllustration}
      >
        <CompletedWorkoutIllustration />
      </View>

      <View style={styles.introText}>
        <Text style={styles.introTitle}>Tus rutinas{"\n"}a un clic</Text>
        <Text style={styles.introSubtitle}>
          Crea y gestiona tus rutinas de entrenamiento.
        </Text>
      </View>
    </View>
  );
}

/** Decorative brush stroke under the routines screen title. */
function RoutinesTitleUnderline() {
  return (
    <Svg height="100%" viewBox="0 0 76 10" width="100%">
      <Path
        d="M3 6.5C19 3.5 45 2.5 73 5"
        fill="none"
        stroke={colors.positive}
        strokeLinecap="round"
        strokeWidth="4.5"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingTop: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 52,
    paddingHorizontal: spacing.xs,
  },
  titleGroup: {
    flexShrink: 1,
  },
  title: {
    color: colors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.display,
    fontWeight: "normal",
    letterSpacing: -0.8,
    lineHeight: 42,
  },
  titleUnderline: {
    bottom: 1,
    height: 8,
    left: 0,
    position: "absolute",
    width: 76,
  },
  createButton: {
    flexShrink: 0,
  },
  createButtonContent: {
    paddingHorizontal: spacing.md,
  },
  introBanner: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.xl,
    flexDirection: "row",
    gap: spacing.md,
    marginBottom: spacing.md,
    marginTop: spacing.md,
    minHeight: 108,
    overflow: "hidden",
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
  },
  introWaveRight: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderBottomLeftRadius: 95,
    borderTopLeftRadius: 40,
    height: 120,
    opacity: 0.9,
    position: "absolute",
    right: -40,
    top: -52,
    transform: [{ rotate: "-8deg" }],
    width: 190,
  },
  introWaveRightAccent: {
    backgroundColor: workoutSummaryColors.info,
    borderBottomLeftRadius: 75,
    borderTopLeftRadius: 30,
    height: 90,
    opacity: 0.1,
    position: "absolute",
    right: -25,
    top: -38,
    transform: [{ rotate: "-11deg" }],
    width: 160,
  },
  introWaveLeft: {
    backgroundColor: workoutSummaryColors.info,
    borderBottomRightRadius: 35,
    borderTopRightRadius: 95,
    bottom: -45,
    height: 100,
    left: -55,
    opacity: 0.2,
    position: "absolute",
    transform: [{ rotate: "5deg" }],
    width: 200,
  },
  introWaveLeftAccent: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderBottomRightRadius: 25,
    borderTopRightRadius: 70,
    bottom: -30,
    height: 75,
    left: -35,
    opacity: 0.6,
    position: "absolute",
    transform: [{ rotate: "9deg" }],
    width: 160,
  },
  introIllustration: {
    flexShrink: 0,
    height: 84,
    width: 124,
  },
  introText: {
    flexShrink: 1,
    gap: 2,
    minWidth: 0,
    width: "50%",
  },
  introTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 18,
    fontWeight: "normal",
    letterSpacing: -0.2,
    lineHeight: 22,
  },
  introSubtitle: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: "normal",
    lineHeight: 18,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
  },
});
