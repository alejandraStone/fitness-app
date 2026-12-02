import { useMemo } from "react";
import { StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Icon,
  IconButton,
  Surface,
  Text,
  TouchableRipple,
} from "react-native-paper";

import {
  isoWeekdayOf,
  listWeekDates,
  parseDateOnly,
  type DateOnly,
} from "../../domain/routines";
import {
  formatFullDate,
  formatMonthYear,
} from "../../entities/calendar/format";
import { WEEKDAY_OPTIONS } from "../../entities/routine/format";
import {
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../shared/ui/theme";

export interface WeeklyCalendarProps {
  /** Any date inside the displayed Monday–Sunday week. */
  weekStart: DateOnly;
  selectedDate: DateOnly;
  today: DateOnly;
  /** Scheduled routine counts by date. */
  scheduledCounts?: ReadonlyMap<DateOnly, number>;
  /** Saved-workout counts by date. */
  workoutCounts?: ReadonlyMap<DateOnly, number>;
  loading?: boolean;
  /** True when the schedule request failed and counts are unavailable. */
  scheduleUnavailable?: boolean;
  onSelectDate: (date: DateOnly) => void;
  onPreviousWeek: () => void;
  onNextWeek: () => void;
}

const NO_SCHEDULED_ROUTINES: ReadonlyMap<DateOnly, number> = new Map();
const NO_SAVED_WORKOUTS: ReadonlyMap<DateOnly, number> = new Map();

/**
 * Monday–Sunday week strip with day selection and separate markers for
 * scheduled routines and saved workouts.
 *
 * The calendar only renders the counts it receives and reports user intent
 * through callbacks. Planning and workout state stay in the application layer.
 */
export function WeeklyCalendar({
  weekStart,
  selectedDate,
  today,
  scheduledCounts = NO_SCHEDULED_ROUTINES,
  workoutCounts = NO_SAVED_WORKOUTS,
  loading = false,
  scheduleUnavailable = false,
  onSelectDate,
  onPreviousWeek,
  onNextWeek,
}: WeeklyCalendarProps) {
  const dates = useMemo(() => listWeekDates(weekStart), [weekStart]);

  return (
    <Surface elevation={0} style={styles.container}>
      <View style={styles.header}>
        <Icon
          color={workoutSummaryColors.action}
          size={28}
          source="calendar-month-outline"
        />
        <View style={styles.headerText}>
          <Text style={styles.weekRange}>
            {(() => {
              const parsed = parseDateOnly(weekStart);
              return parsed ? formatMonthYear(parsed.year, parsed.month) : "";
            })()}
          </Text>
          <View style={styles.summaryRow}>
            {loading ? (
              <ActivityIndicator color={workoutSummaryColors.text} size={12} />
            ) : null}
            <Text style={styles.summary}>
              {loading
                ? "Actualizando calendario…"
                : scheduleUnavailable
                  ? "Calendario no disponible"
                  : "Semana de entrenamiento"}
            </Text>
          </View>
        </View>
        <View style={styles.actions}>
          <IconButton
            accessibilityLabel="Semana anterior"
            containerColor={workoutSummaryColors.surface}
            icon="chevron-left"
            iconColor={workoutSummaryColors.action}
            mode="contained"
            onPress={onPreviousWeek}
            size={20}
            style={styles.action}
          />
          <IconButton
            accessibilityLabel="Semana siguiente"
            containerColor={workoutSummaryColors.surface}
            icon="chevron-right"
            iconColor={workoutSummaryColors.action}
            mode="contained"
            onPress={onNextWeek}
            size={20}
            style={styles.action}
          />
        </View>
      </View>

      <View style={styles.week}>
        {dates.map((date, index) => {
          const selected = date === selectedDate;
          const isToday = date === today;
          const routineCount = scheduledCounts.get(date) ?? 0;
          const savedWorkoutCount = workoutCounts.get(date) ?? 0;
          const weekday = WEEKDAY_OPTIONS[isoWeekdayOf(date) - 1];
          const accessibilityLabel = `${formatFullDate(date)}, ${
            routineCount === 0
              ? "sin rutinas programadas"
              : `${routineCount} ${
                  routineCount === 1
                    ? "rutina programada"
                    : "rutinas programadas"
                }`
          }, ${
            savedWorkoutCount === 0
              ? "sin entrenamientos guardados"
              : `${savedWorkoutCount} ${
                  savedWorkoutCount === 1
                    ? "entrenamiento guardado"
                    : "entrenamientos guardados"
                }`
          }${isToday ? ", hoy" : ""}${selected ? ", seleccionado" : ""}`;

          return (
            <TouchableRipple
              accessibilityLabel={accessibilityLabel}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              borderless
              key={date}
              onPress={() => onSelectDate(date)}
              style={styles.dayCell}
            >
              <View
                style={[
                  styles.dayContent,
                  isToday && styles.today,
                  selected && styles.selectedDay,
                ]}
              >
                <Text
                  style={[
                    styles.weekday,
                    isToday && styles.todayLabel,
                    selected && styles.selectedLabel,
                  ]}
                >
                  {weekday.short}
                </Text>
                <Text
                  style={[
                    styles.dayNumber,
                    isToday && styles.todayLabel,
                    selected && styles.selectedLabel,
                  ]}
                >
                  {Number(date.slice(8, 10))}
                </Text>
                {routineCount > 0 || savedWorkoutCount > 0 ? (
                  <View style={styles.markers}>
                    {routineCount > 0 ? (
                      <View
                        style={[styles.dot, selected && styles.selectedMarker]}
                      />
                    ) : null}
                    {savedWorkoutCount > 0 ? (
                      <View
                        style={[
                          styles.workoutMarker,
                          selected && styles.selectedMarker,
                        ]}
                      />
                    ) : null}
                  </View>
                ) : null}
                {index === 6}
              </View>
            </TouchableRipple>
          );
        })}
      </View>

      <View style={styles.footer}>
        <View style={styles.legend}>
          <View style={styles.legendDot} />
          <Text style={styles.legendLabel}>Rutina programada</Text>
        </View>
        <View style={styles.legend}>
          <View style={styles.legendWorkoutMarker} />
          <Text style={styles.legendLabel}>Entrenamiento guardado</Text>
        </View>
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderRadius: radii.xl,
    gap: spacing.md,
    padding: spacing.lg,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  weekRange: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.subheading,
    fontWeight: "normal",
    letterSpacing: -0.4,
    lineHeight: 22,
  },
  summaryRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  summary: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: fontSizes.tiny,
    fontWeight: "normal",
  },
  actions: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  action: {
    margin: 0,
  },
  week: {
    flexDirection: "row",
  },
  dayCell: {
    borderRadius: radii.md,
    padding: 2,
    width: `${100 / 7}%`,
  },
  dayContent: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: radii.md,
    borderWidth: 1,
    gap: 2,
    justifyContent: "center",
    minHeight: 66,
    paddingVertical: spacing.sm,
  },
  today: {
    borderColor: workoutSummaryColors.info,
  },
  selectedDay: {
    backgroundColor: workoutSummaryColors.action,
    borderColor: workoutSummaryColors.action,
  },
  weekday: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.bold,
    fontSize: 10.5,
    fontWeight: "normal",
    letterSpacing: 0.2,
  },
  dayNumber: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 19,
    fontWeight: "normal",
  },
  todayLabel: {
    color: workoutSummaryColors.text,
  },
  selectedLabel: {
    color: workoutSummaryColors.onAction,
  },
  markers: {
    alignItems: "center",
    flexDirection: "row",
    gap: 3,
    height: 5,
    justifyContent: "center",
  },
  dot: {
    backgroundColor: workoutSummaryColors.action,
    borderRadius: 3,
    height: 5,
    width: 5,
  },
  workoutMarker: {
    backgroundColor: workoutSummaryColors.info,
    borderRadius: 2,
    height: 3,
    width: 9,
  },
  selectedMarker: {
    backgroundColor: workoutSummaryColors.onAction,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingTop: spacing.sm,
  },
  legend: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xs,
  },
  legendDot: {
    backgroundColor: workoutSummaryColors.action,
    borderRadius: 3,
    height: 6,
    width: 6,
  },
  legendWorkoutMarker: {
    backgroundColor: workoutSummaryColors.info,
    borderRadius: 2,
    height: 4,
    width: 10,
  },
  legendLabel: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: 11,
    fontWeight: "normal",
  },
});
