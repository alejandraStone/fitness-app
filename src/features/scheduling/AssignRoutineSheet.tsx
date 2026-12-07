import { useState, type ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Icon,
  Text,
  TouchableRipple,
} from "react-native-paper";

import type {
  DateOnly,
  IsoWeekday,
  Routine,
  RoutineId,
} from "../../domain/routines";
import { isoWeekdayOf } from "../../domain/routines";
import { formatLongDate } from "../../entities/calendar/format";
import { formatWeekdays, WEEKDAY_OPTIONS } from "../../entities/routine/format";
import { RoutineExerciseIllustration } from "../../entities/routine/RoutineExerciseIllustration";
import { RoutinePlanningIllustration } from "../../entities/routine/RoutinePlanningIllustration";
import { WeekdaySelector } from "../../entities/routine/WeekdaySelector";
import { AppButton } from "../../shared/ui/AppButton";
import { ErrorBanner } from "../../shared/ui/ErrorBanner";
import { SheetFooter, SheetScaffold } from "../../shared/ui/SheetScaffold";
import {
  colors,
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../shared/ui/theme";

/** How the user wants to add an existing routine to the selected date. */
export type RoutineScheduleChoice = "single" | "recurring";

export interface AssignRoutineSheetProps {
  date: DateOnly;
  routines: readonly Routine[];
  /** Routines already individually assigned to this date. */
  assignedRoutineIds: ReadonlySet<RoutineId>;
  /** Routines that repeat on this date through a recurring weekday. */
  recurringRoutineIds: ReadonlySet<RoutineId>;
  loading: boolean;
  errorMessage: string | null;
  assigningRoutineId: RoutineId | null;
  onClose: () => void;
  onCreateRoutine: () => void;
  /** Clears a previous assignment error when the user changes step. */
  onClearError: () => void;
  onAssign: (
    routineId: RoutineId,
    mode: RoutineScheduleChoice,
    weekdays: readonly IsoWeekday[],
  ) => void;
}

/**
 * Chooses an existing routine and how it should be scheduled on a date.
 *
 * The first step lists routines. The second step offers a one-time assignment
 * or a weekly repetition that always includes the selected weekday. Existing
 * recurring weekdays are shown as locked because this flow adds days; it never
 * silently removes the routine's current schedule.
 */
export function AssignRoutineSheet({
  date,
  routines,
  assignedRoutineIds,
  recurringRoutineIds,
  loading,
  errorMessage,
  assigningRoutineId,
  onClose,
  onCreateRoutine,
  onClearError,
  onAssign,
}: AssignRoutineSheetProps) {
  const [selectedRoutineId, setSelectedRoutineId] = useState<RoutineId | null>(
    null,
  );
  const [mode, setMode] = useState<RoutineScheduleChoice>("single");
  const [additionalWeekdays, setAdditionalWeekdays] = useState<IsoWeekday[]>(
    [],
  );

  const sortedRoutines = [...routines].sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  const selectedRoutine =
    sortedRoutines.find((routine) => routine.id === selectedRoutineId) ?? null;
  const busy = loading || assigningRoutineId !== null;

  const openScheduleStep = (routine: Routine) => {
    const alreadyOnDate =
      assignedRoutineIds.has(routine.id) || recurringRoutineIds.has(routine.id);

    onClearError();
    setSelectedRoutineId(routine.id);
    setMode(alreadyOnDate ? "recurring" : "single");
    setAdditionalWeekdays([]);
  };

  const closeScheduleStep = () => {
    if (busy) {
      return;
    }

    onClearError();
    setSelectedRoutineId(null);
    setAdditionalWeekdays([]);
  };

  if (selectedRoutine !== null) {
    const alreadyAssigned = assignedRoutineIds.has(selectedRoutine.id);
    const alreadyRecurring = recurringRoutineIds.has(selectedRoutine.id);
    const alreadyOnDate = alreadyAssigned || alreadyRecurring;
    const selectedWeekday = isoWeekdayOf(date);
    const selectedWeekdayLabel = WEEKDAY_OPTIONS[selectedWeekday - 1].long;
    const baseWeekdays = uniqueWeekdays([
      ...selectedRoutine.weekdays,
      selectedWeekday,
    ]);
    const weekdaySelection = uniqueWeekdays([
      ...baseWeekdays,
      ...additionalWeekdays,
    ]);
    const allWeekdaysScheduled = baseWeekdays.length === 7;
    const recurrenceHelper = allWeekdaysScheduled
      ? "Esta rutina ya se repite todos los días."
      : alreadyRecurring
        ? "Este día ya se repite. Añade otros días si quieres."
        : selectedRoutine.weekdays.length > 0
          ? `El ${selectedWeekdayLabel} se añadirá; los días ya programados se mantienen.`
          : `El ${selectedWeekdayLabel} se añadirá. Marca otros días si quieres.`;
    const nothingToAdd =
      mode === "recurring" &&
      alreadyRecurring &&
      additionalWeekdays.length === 0;
    const saving = assigningRoutineId === selectedRoutine.id;
    const canSubmit =
      !busy &&
      !nothingToAdd &&
      (mode === "recurring" ? !allWeekdaysScheduled : !alreadyOnDate);

    return (
      <SheetScaffold
        contentStyle={styles.sheetContent}
        dismissable={!busy}
        footer={
          <SheetFooter>
            <AppButton
              contentStyle={styles.footerButtonContent}
              disabled={busy}
              icon="arrow-left"
              label="Volver"
              labelStyle={styles.footerSecondaryLabel}
              onPress={closeScheduleStep}
              style={styles.footerSecondary}
              variant="outline"
            />
            <AppButton
              contentStyle={styles.footerButtonContent}
              disabled={!canSubmit}
              label={
                mode === "single" ? "Añadir a este día" : "Añadir y repetir"
              }
              labelStyle={styles.footerPrimaryLabel}
              loading={saving}
              onPress={() => {
                if (mode === "single") {
                  onAssign(selectedRoutine.id, "single", []);
                  return;
                }

                onAssign(selectedRoutine.id, "recurring", weekdaySelection);
              }}
              style={styles.footerPrimary}
            />
          </SheetFooter>
        }
        footerStyle={styles.footer}
        header={<PlanningHero date={date} />}
        onClose={onClose}
        title="Planificar rutina"
      >
        <View style={styles.planningCard}>
          <RoutineSummary routine={selectedRoutine} />

          <View style={styles.cardDivider} />

          <View style={styles.sectionHeader}>
            <Icon
              color={workoutSummaryColors.action}
              size={24}
              source="calendar-clock-outline"
            />
            <Text style={styles.sectionTitle}>Opciones de planificación</Text>
          </View>

          {errorMessage !== null ? (
            <ErrorBanner message={errorMessage} />
          ) : null}

          <View accessibilityRole="radiogroup" style={styles.options}>
            <PlanningOption
              description={
                alreadyOnDate
                  ? "Ya está planificada para este día."
                  : "Registrar tu entrenamiento el día seleccionado"
              }
              disabled={busy || alreadyOnDate}
              icon="calendar-blank-outline"
              onPress={() => setMode("single")}
              selected={mode === "single"}
              title="Solo este día"
            />

            <PlanningOption
              description="Programar tu entrenamiento semanalmente"
              disabled={busy}
              icon="calendar-refresh-outline"
              onPress={() => setMode("recurring")}
              selected={mode === "recurring"}
              title="Repetir cada semana"
            >
              {mode === "recurring" ? (
                <View style={styles.weekdaySection}>
                  <Text style={styles.weekdayHelper}>{recurrenceHelper}</Text>
                  <WeekdaySelector
                    disabled={busy}
                    disabledWeekdays={baseWeekdays}
                    onChange={(next) => {
                      setAdditionalWeekdays(
                        next.filter(
                          (weekday) => !baseWeekdays.includes(weekday),
                        ),
                      );
                    }}
                    value={weekdaySelection}
                    variant="planning"
                  />
                </View>
              ) : null}
            </PlanningOption>
          </View>
        </View>
      </SheetScaffold>
    );
  }

  return (
    <SheetScaffold
      contentStyle={styles.sheetContent}
      dismissable={!busy}
      footer={
        <>
          <PlanningFooterWaves />
          <SheetFooter>
            <AppButton
              contentStyle={styles.footerButtonContent}
              disabled={assigningRoutineId !== null}
              icon="plus"
              label="Crear rutina"
              labelStyle={styles.footerSecondaryLabel}
              onPress={onCreateRoutine}
              style={[styles.footerSecondary, styles.footerSecondaryWide]}
              variant="outline"
            />
            <AppButton
              contentStyle={styles.footerButtonContent}
              disabled={busy}
              label="Cerrar"
              labelStyle={styles.footerPrimaryLabel}
              onPress={onClose}
              style={[styles.footerPrimary, styles.footerPrimaryCompact]}
            />
          </SheetFooter>
        </>
      }
      footerStyle={[styles.footer, styles.chooserFooter]}
      header={<PlanningHero date={date} variant="choose" />}
      onClose={onClose}
      title="Planificar rutina"
    >
      <View style={styles.chooserContent}>
        {errorMessage !== null ? <ErrorBanner message={errorMessage} /> : null}

        <View style={styles.infoBanner}>
          <Icon
            color={workoutSummaryColors.action}
            size={24}
            source="information-outline"
          />
          <Text style={styles.infoBannerText}>
            Puedes añadir varias rutinas distintas al mismo día.
          </Text>
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={workoutSummaryColors.action} />
            <Text style={styles.helper}>Cargando rutinas…</Text>
          </View>
        ) : sortedRoutines.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Icon
                color={workoutSummaryColors.action}
                size={30}
                source="clipboard-text-outline"
              />
            </View>
            <Text style={styles.emptyTitle}>Aún no tienes rutinas</Text>
            <Text style={[styles.helper, styles.centeredHelper]}>
              Crea una rutina y luego vuelve aquí para planificarla en tu
              calendario.
            </Text>
          </View>
        ) : (
          <View style={styles.routineList}>
            {sortedRoutines.map((routine) => (
              <RoutineChoiceRow
                assigned={assignedRoutineIds.has(routine.id)}
                assigning={assigningRoutineId === routine.id}
                busy={busy}
                key={routine.id}
                onPress={() => openScheduleStep(routine)}
                recurring={recurringRoutineIds.has(routine.id)}
                routine={routine}
              />
            ))}
          </View>
        )}
      </View>
    </SheetScaffold>
  );
}

interface PlanningHeroProps {
  date: DateOnly;
  /** The chooser introduces the routine list; the schedule step shows options. */
  variant?: "choose" | "schedule";
}

/** Sheet hero shared by both steps of the assignment flow. */
function PlanningHero({ date, variant = "schedule" }: PlanningHeroProps) {
  const isChooser = variant === "choose";

  return (
    <View style={styles.hero}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.heroPeach}
      />

      <View style={styles.heroCopy}>
        <Text accessibilityRole="header" style={styles.heroTitle}>
          Planificar rutina
        </Text>
        {isChooser ? (
          <Text style={styles.heroSubtitle}>
            Elige una rutina para el {formatLongDate(date)}.
          </Text>
        ) : (
          <View style={styles.heroDateRow}>
            <Icon
              color={workoutSummaryColors.action}
              size={18}
              source="calendar-blank-outline"
            />
            <Text style={styles.heroDate}>{formatLongDate(date)}</Text>
          </View>
        )}
      </View>

      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.heroIllustration}
      >
        <RoutinePlanningIllustration badge={isChooser ? "plus" : "clock"} />
      </View>
    </View>
  );
}

/** Decorative peach and sage corner waves behind the chooser footer. */
function PlanningFooterWaves() {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <View style={styles.footerWaveSage} />
      <View style={styles.footerWavePeach} />
    </View>
  );
}

function RoutineSummary({ routine }: { routine: Routine }) {
  const exerciseCount = routine.exercises.length;

  return (
    <View style={styles.routineSummary}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={styles.routineAvatar}
      >
        <RoutineExerciseIllustration />
      </View>

      <View style={styles.routineSummaryCopy}>
        <Text numberOfLines={2} style={styles.routineName}>
          {routine.name}
        </Text>
        <Text style={styles.routineMeta}>
          {exerciseCount} {exerciseCount === 1 ? "ejercicio" : "ejercicios"}
        </Text>
      </View>
    </View>
  );
}

interface PlanningOptionProps {
  title: string;
  description: string;
  icon: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
  children?: ReactNode;
}

function PlanningOption({
  title,
  description,
  icon,
  selected,
  disabled = false,
  onPress,
  children,
}: PlanningOptionProps) {
  return (
    <View
      style={[
        styles.optionCard,
        selected ? styles.optionCardSelected : styles.optionCardIdle,
        disabled && !selected && styles.optionCardDisabled,
      ]}
    >
      <TouchableRipple
        accessibilityLabel={`${title}. ${description}`}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, disabled }}
        borderless
        disabled={disabled}
        onPress={onPress}
        style={styles.optionPress}
      >
        <View style={styles.optionRow}>
          {selected ? (
            <View style={styles.optionCheck}>
              <Icon
                color={workoutSummaryColors.onAction}
                size={24}
                source="check"
              />
            </View>
          ) : (
            <View style={styles.optionIcon}>
              <Icon
                color={workoutSummaryColors.action}
                size={28}
                source={icon}
              />
            </View>
          )}

          <View style={styles.optionCopy}>
            <Text style={styles.optionTitle}>{title}</Text>
            <Text style={styles.optionDescription}>{description}</Text>
          </View>

          {selected ? null : (
            <Icon
              color={workoutSummaryColors.text}
              size={24}
              source="chevron-right"
            />
          )}
        </View>
      </TouchableRipple>

      {children}
    </View>
  );
}

interface RoutineChoiceRowProps {
  routine: Routine;
  assigned: boolean;
  recurring: boolean;
  assigning: boolean;
  busy: boolean;
  onPress: () => void;
}

function RoutineChoiceRow({
  routine,
  assigned,
  recurring,
  assigning,
  busy,
  onPress,
}: RoutineChoiceRowProps) {
  const exerciseCount = routine.exercises.length;
  const statusLabel = recurring ? "Ya se repite" : assigned ? "Añadida" : null;
  const accessibilityDescription =
    statusLabel === null
      ? `Planificar ${routine.name} en esta fecha`
      : `${routine.name}, ya planificada. Abrir opciones para añadir otros días`;

  return (
    <View style={styles.routineCard}>
      <TouchableRipple
        accessibilityLabel={accessibilityDescription}
        accessibilityRole="button"
        disabled={busy}
        onPress={onPress}
        style={styles.routineCardPress}
      >
        <View style={styles.routineCardContent}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={styles.routineRowAvatar}
          >
            <RoutineExerciseIllustration />
          </View>

          <View style={styles.routineRowCopy}>
            <Text numberOfLines={2} style={styles.routineRowName}>
              {routine.name}
            </Text>
            <View style={styles.routineRowMetaLine}>
              <Icon
                color={workoutSummaryColors.textMuted}
                size={18}
                source="dumbbell"
              />
              <Text style={styles.routineRowMeta}>
                {exerciseCount}{" "}
                {exerciseCount === 1 ? "ejercicio" : "ejercicios"} ·{" "}
                {formatWeekdays(routine.weekdays)}
              </Text>
            </View>
            {statusLabel === null ? null : (
              <View style={styles.routineStatus}>
                <Icon
                  color={workoutSummaryColors.onPositive}
                  size={12}
                  source={recurring ? "refresh" : "check"}
                />
                <Text style={styles.routineStatusText}>{statusLabel}</Text>
              </View>
            )}
          </View>

          {assigning ? (
            <ActivityIndicator color={workoutSummaryColors.action} size={20} />
          ) : (
            <View style={styles.routineAddButton}>
              <Icon
                color={workoutSummaryColors.action}
                size={26}
                source="plus"
              />
            </View>
          )}
        </View>
      </TouchableRipple>
    </View>
  );
}

function uniqueWeekdays(weekdays: readonly IsoWeekday[]): IsoWeekday[] {
  return [...new Set(weekdays)].sort((left, right) => left - right);
}

const styles = StyleSheet.create({
  sheetContent: {
    backgroundColor: workoutSummaryColors.background,
    flexGrow: 1,
    paddingBottom: 0,
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  hero: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.background,
    flexDirection: "row",
    gap: spacing.md,
    overflow: "hidden",
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: Platform.OS === "ios" ? spacing.xxl : spacing.lg,
    position: "relative",
  },
  heroPeach: {
    backgroundColor: workoutSummaryColors.accentSoft,
    borderTopLeftRadius: 90,
    bottom: -42,
    height: 112,
    position: "absolute",
    right: -42,
    transform: [{ rotate: "-7deg" }],
    width: 160,
  },
  heroCopy: {
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
    zIndex: 1,
  },
  heroTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 27,
  },
  heroDateRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  heroDate: {
    color: workoutSummaryColors.textMuted,
    flexShrink: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 19,
  },
  heroSubtitle: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 19,
  },
  heroIllustration: {
    flexShrink: 0,
    height: 112,
    width: 112,
  },
  planningCard: {
    backgroundColor: workoutSummaryColors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    flexGrow: 1,
    gap: spacing.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
  },
  routineSummary: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
  },
  routineAvatar: {
    height: 64,
    width: 64,
  },
  routineSummaryCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  routineName: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 19,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  routineMeta: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: "normal",
    lineHeight: 18,
  },
  cardDivider: {
    backgroundColor: workoutSummaryColors.divider,
    height: 1,
  },
  sectionHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  sectionTitle: {
    color: workoutSummaryColors.text,
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.subheading,
    fontWeight: "normal",
    letterSpacing: -0.2,
    lineHeight: 24,
  },
  options: {
    gap: spacing.md,
  },
  optionCard: {
    borderRadius: radii.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  optionCardSelected: {
    backgroundColor: workoutSummaryColors.actionSoft,
    borderColor: workoutSummaryColors.actionSoft,
  },
  optionCardIdle: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.accentSoft,
  },
  optionCardDisabled: {
    opacity: 0.62,
  },
  optionPress: {
    padding: spacing.lg,
  },
  optionRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
  },
  optionCheck: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.action,
    borderRadius: radii.pill,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  optionIcon: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  optionCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  optionTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.subheading,
    fontWeight: "normal",
    letterSpacing: -0.2,
    lineHeight: 23,
  },
  optionDescription: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 20,
  },
  weekdaySection: {
    gap: spacing.sm,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  weekdayHelper: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 20,
  },
  footer: {
    backgroundColor: workoutSummaryColors.background,
    borderTopWidth: 0,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  chooserFooter: {
    borderTopColor: workoutSummaryColors.divider,
    borderTopWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  footerWaveSage: {
    backgroundColor: colors.positive,
    borderRadius: 120,
    bottom: -145,
    height: 160,
    left: -58,
    position: "absolute",
    transform: [{ rotate: "7deg" }],
    width: 220,
  },
  footerWavePeach: {
    backgroundColor: workoutSummaryColors.accentSoft,
    borderRadius: 130,
    bottom: -165,
    height: 190,
    right: -68,
    position: "absolute",
    transform: [{ rotate: "-6deg" }],
    width: 240,
  },
  footerButtonContent: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
  },
  footerSecondary: {
    borderColor: workoutSummaryColors.border,
    flex: 1,
  },
  footerSecondaryWide: {
    flex: 1.35,
  },
  footerSecondaryLabel: {
    color: workoutSummaryColors.action,
    marginHorizontal: 20,
  },
  footerPrimary: {
    flex: 1.35,
  },
  footerPrimaryCompact: {
    flex: 1,
  },
  footerPrimaryLabel: {
    marginHorizontal: 0,
  },
  chooserContent: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingTop: spacing.md,
  },
  infoBanner: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.infoSoft,
    borderRadius: radii.lg,
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  infoBannerText: {
    color: workoutSummaryColors.text,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 20,
  },
  helper: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    fontWeight: "normal",
    lineHeight: 20,
  },
  centeredHelper: {
    textAlign: "center",
  },
  loading: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.accentSoft,
    borderRadius: radii.lg,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  emptyIcon: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.infoSoft,
    borderRadius: radii.pill,
    height: 60,
    justifyContent: "center",
    width: 60,
  },
  emptyTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.subheading,
    fontWeight: "normal",
    lineHeight: 23,
    textAlign: "center",
  },
  routineList: {
    gap: spacing.md,
  },
  routineCard: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.accentSoft,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: "hidden",
  },
  routineCardPress: {
    padding: spacing.lg,
  },
  routineCardContent: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    minHeight: 64,
  },
  routineRowAvatar: {
    height: 64,
    width: 64,
  },
  routineRowCopy: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  routineRowName: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 19,
    fontWeight: "normal",
    letterSpacing: -0.3,
    lineHeight: 24,
  },
  routineRowMetaLine: {
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    minWidth: 0,
  },
  routineRowMeta: {
    color: workoutSummaryColors.textMuted,
    flexShrink: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    fontWeight: "normal",
    lineHeight: 18,
  },
  routineAddButton: {
    alignItems: "center",
    borderColor: workoutSummaryColors.action,
    borderRadius: radii.pill,
    borderWidth: 2,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  routineStatus: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: 4,
    marginTop: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  routineStatusText: {
    color: workoutSummaryColors.onPositive,
    fontFamily: fonts.bold,
    fontSize: 11,
    fontWeight: "normal",
    lineHeight: 14,
  },
});
