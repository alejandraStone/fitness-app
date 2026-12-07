import { StyleSheet, View } from 'react-native';
import { Chip } from 'react-native-paper';

import type { IsoWeekday } from '../../domain/routines';
import {
  colors,
  fonts,
  radii,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';
import { WEEKDAY_OPTIONS } from './format';

export type WeekdaySelectorVariant = 'default' | 'planning';

export interface WeekdaySelectorProps {
  value: readonly IsoWeekday[];
  onChange: (weekdays: IsoWeekday[]) => void;
  disabled?: boolean;
  variant?: WeekdaySelectorVariant;
  /**
   * Weekdays that are already scheduled and must remain selected. The user can
   * add other weekdays without removing these existing assignments.
   */
  disabledWeekdays?: readonly IsoWeekday[];
}

/** Reusable weekday chips for recurring schedules. */
export function WeekdaySelector({
  value,
  onChange,
  disabled = false,
  variant = 'default',
  disabledWeekdays = [],
}: WeekdaySelectorProps) {
  const isPlanning = variant === 'planning';

  const toggleWeekday = (weekday: IsoWeekday) => {
    if (disabled || disabledWeekdays.includes(weekday)) {
      return;
    }

    const next = value.includes(weekday)
      ? value.filter((item) => item !== weekday)
      : [...value, weekday];
    onChange(next.sort((left, right) => left - right));
  };

  return (
    <View style={[styles.row, isPlanning && styles.planningRow]}>
      {WEEKDAY_OPTIONS.map((weekday) => {
        const selected = value.includes(weekday.value);
        const weekdayDisabled =
          disabled || disabledWeekdays.includes(weekday.value);

        return (
          <Chip
            accessibilityLabel={weekday.long}
            accessibilityState={{ disabled: weekdayDisabled, selected }}
            disabled={weekdayDisabled}
            hitSlop={6}
            key={weekday.value}
            mode="outlined"
            onPress={() => toggleWeekday(weekday.value)}
            selected={selected}
            showSelectedCheck={false}
            style={[
              styles.chip,
              isPlanning && styles.planningChip,
              selected &&
                (isPlanning
                  ? styles.planningChipSelected
                  : styles.chipSelected),
            ]}
            textStyle={[
              styles.label,
              isPlanning && styles.planningLabel,
              selected && styles.labelSelected,
            ]}
          >
            {weekday.short}
          </Chip>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  planningRow: {
    gap: spacing.sm,
    marginTop: 0,
  },
  chip: {
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  planningChip: {
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.pill,
    height: 42,
    justifyContent: 'center',
    minWidth: 52,
  },
  chipSelected: {
    backgroundColor: colors.primary,
  },
  planningChipSelected: {
    backgroundColor: workoutSummaryColors.action,
  },
  label: {
    color: colors.text,
    fontWeight: '600',
  },
  planningLabel: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.bold,
    fontSize: 15,
    fontWeight: 'normal',
    marginVertical: 0,
  },
  labelSelected: {
    color: colors.onPrimary,
  },
});
