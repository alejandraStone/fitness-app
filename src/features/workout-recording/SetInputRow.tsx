import { useRef, useState } from 'react';
import {
  Keyboard,
  StyleSheet,
  TextInput,
  View,
  type ViewInstance,
} from 'react-native';
import { Icon, Text, TouchableRipple } from 'react-native-paper';

import { formatRepRange } from '../../entities/routine/format';
import { AppTextInput } from '../../shared/ui/AppTextInput';
import {
  fonts,
  radii,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';
import { isValidRepsText, stepReps } from './reps-input';

/** Shared column measurements keep the set header aligned with every row. */
export const SET_ROW_GAP = spacing.sm;
export const SET_ROW_SET_COLUMN_WIDTH = 34;
export const SET_ROW_REPS_COLUMN_WIDTH = 130;
/** Keeps the visible controls above the 44-pixel minimum touch target. */
const SET_ROW_CONTROL_HEIGHT = 46;

export interface SetInputRowProps {
  setNumber: number;
  plannedRepsMin: number;
  plannedRepsMax: number;
  weightKg: string;
  reps: string;
  weightError?: string;
  repsError?: string;
  editable?: boolean;
  /** Called with the focused field container so the parent can scroll it. */
  onInputFocus?: (field: ViewInstance) => void;
  onChangeWeightKg: (value: string) => void;
  onChangeReps: (value: string) => void;
}

/**
 * One planned set with a compact weight field and repetition stepper.
 *
 * The component is controlled and never changes the number of planned sets.
 * Repetitions start at the planned minimum and can be adjusted with the
 * stepper or typed directly; the domain validator remains responsible for the
 * final values.
 */
export function SetInputRow({
  setNumber,
  plannedRepsMin,
  plannedRepsMax,
  weightKg,
  reps,
  weightError,
  repsError,
  editable = true,
  onInputFocus,
  onChangeWeightKg,
  onChangeReps,
}: SetInputRowProps) {
  const [repsFocused, setRepsFocused] = useState(false);
  const weightFieldRef = useRef<ViewInstance>(null);
  const repsFieldRef = useRef<ViewInstance>(null);

  const focusField = (field: ViewInstance | null) => {
    if (field !== null) {
      onInputFocus?.(field);
    }
  };

  const repsGoal = formatRepRange(plannedRepsMin, plannedRepsMax);

  const handleStepReps = (delta: -1 | 1) => {
    onChangeReps(stepReps(reps, delta, plannedRepsMin));
  };

  const handleRepsChange = (value: string) => {
    if (isValidRepsText(value)) {
      onChangeReps(value);
    }
  };

  return (
    <View style={styles.rowWrapper}>
      <View style={styles.row}>
        <View
          accessibilityLabel={`Serie ${setNumber}`}
          accessible
          style={styles.setBadge}
        >
          <Text style={styles.setNumber}>{setNumber}</Text>
        </View>

        <View ref={weightFieldRef} style={styles.weightField}>
          <AppTextInput
            accessibilityLabel={`Peso de la serie ${setNumber} en kilogramos`}
            contentStyle={styles.weightInputContent}
            dense
            editable={editable}
            error={weightError}
            hideErrorText
            hideLabel
            keyboardType="decimal-pad"
            label="Peso (kg)"
            onChangeText={onChangeWeightKg}
            onFocus={() => focusField(weightFieldRef.current)}
            style={styles.weightInput}
            value={weightKg}
          />
        </View>

        <View ref={repsFieldRef} style={styles.repsField}>
          <View
            style={[
              styles.stepper,
              repsFocused && styles.stepperFocused,
              repsError !== undefined && styles.stepperError,
              !editable && styles.stepperDisabled,
            ]}
          >
            <TouchableRipple
              accessibilityLabel={`Disminuir repeticiones de la serie ${setNumber}`}
              accessibilityRole="button"
              disabled={!editable}
              onPress={() => handleStepReps(-1)}
              rippleColor={workoutSummaryColors.pressOverlay}
              style={styles.stepButton}
            >
              <Icon
                color={
                  editable
                    ? workoutSummaryColors.text
                    : workoutSummaryColors.textMuted
                }
                size={18}
                source="minus"
              />
            </TouchableRipple>

            <TextInput
              accessibilityHint={`Objetivo: ${repsGoal}`}
              accessibilityLabel={`Repeticiones de la serie ${setNumber}`}
              editable={editable}
              keyboardType="number-pad"
              onBlur={() => setRepsFocused(false)}
              onChangeText={handleRepsChange}
              onFocus={() => {
                setRepsFocused(true);
                focusField(repsFieldRef.current);
              }}
              onSubmitEditing={() => Keyboard.dismiss()}
              returnKeyType="done"
              selectTextOnFocus
              style={styles.repsInput}
              underlineColorAndroid="transparent"
              value={reps}
            />

            <TouchableRipple
              accessibilityLabel={`Aumentar repeticiones de la serie ${setNumber}`}
              accessibilityRole="button"
              disabled={!editable}
              onPress={() => handleStepReps(1)}
              rippleColor={workoutSummaryColors.pressOverlay}
              style={styles.stepButton}
            >
              <Icon
                color={
                  editable
                    ? workoutSummaryColors.text
                    : workoutSummaryColors.textMuted
                }
                size={18}
                source="plus"
              />
            </TouchableRipple>
          </View>
        </View>
      </View>

      {weightError !== undefined || repsError !== undefined ? (
        <View style={styles.errors}>
          {weightError !== undefined ? (
            <Text style={styles.errorText}>Peso: {weightError}</Text>
          ) : null}
          {repsError !== undefined ? (
            <Text style={styles.errorText}>Reps: {repsError}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  rowWrapper: {
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: SET_ROW_GAP,
  },
  setBadge: {
    alignItems: 'center',
    height: SET_ROW_CONTROL_HEIGHT,
    justifyContent: 'center',
    width: SET_ROW_SET_COLUMN_WIDTH,
  },
  setNumber: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: 16,
    fontWeight: 'normal',
    lineHeight: 20,
  },
  weightField: {
    flex: 1,
    minWidth: 0,
  },
  weightInput: {
    minHeight: SET_ROW_CONTROL_HEIGHT,
  },
  weightInputContent: {
    fontFamily: fonts.bold,
    fontSize: 16,
    fontWeight: 'normal',
    textAlign: 'center',
  },
  repsField: {
    flexShrink: 0,
    width: SET_ROW_REPS_COLUMN_WIDTH,
  },
  stepper: {
    alignItems: 'center',
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    height: SET_ROW_CONTROL_HEIGHT,
    overflow: 'hidden',
  },
  stepperFocused: {
    borderColor: workoutSummaryColors.action,
  },
  stepperError: {
    borderColor: workoutSummaryColors.dangerText,
  },
  stepperDisabled: {
    opacity: 0.55,
  },
  stepButton: {
    alignItems: 'center',
    height: SET_ROW_CONTROL_HEIGHT,
    justifyContent: 'center',
    width: 44,
  },
  repsInput: {
    color: workoutSummaryColors.text,
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: 17,
    fontWeight: 'normal',
    minWidth: 0,
    paddingHorizontal: 0,
    paddingVertical: 0,
    textAlign: 'center',
  },
  errors: {
    gap: 2,
    paddingLeft: SET_ROW_SET_COLUMN_WIDTH + SET_ROW_GAP,
  },
  errorText: {
    color: workoutSummaryColors.dangerText,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 17,
  },
});
