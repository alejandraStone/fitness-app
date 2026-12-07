import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type HostInstance,
  type ScrollViewInstance,
  type ViewInstance,
} from 'react-native';
import { Icon, Text } from 'react-native-paper';

import type {
  PreviousExercisePerformance,
  ValidatedWorkoutPerformance,
  WorkoutRecordingContext,
  WorkoutValidationError,
} from '../../domain/workouts';
import { RoutineWaveBackdrop } from '../../entities/routine/RoutineWaveBackdrop';
import { formatWorkoutDate } from '../../entities/workout';
import { ErrorBanner } from '../../shared/ui/ErrorBanner';
import {
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';
import { ExerciseRecordingCard } from './ExerciseRecordingCard';
import {
  createRecordingFormValues,
  validateWorkoutFormValues,
  type WorkoutFormValues,
  type WorkoutSetFormValues,
} from './workout-form-values';

export interface WorkoutRecordingFormHandle {
  submit: () => void;
}

export interface WorkoutRecordingFormProps {
  /** Immutable snapshot captured when recording began. */
  context: WorkoutRecordingContext;
  /** Previous result per exercise, aligned with `context.exercises`. */
  previousPerformances: readonly (PreviousExercisePerformance | null)[];
  /** Optional prefilled values; defaults to planned weights and empty reps. */
  initialValues?: WorkoutFormValues;
  /** Locks every input while a save is in progress. */
  submitting?: boolean;
  /** Recoverable persistence or duplicate message shown above the form. */
  submitError?: string | null;
  onSubmit: (performance: ValidatedWorkoutPerformance) => void;
}

/**
 * Gap kept between the top of the scroll viewport and the focused field.
 * Keeping the field near the top leaves the maximum visible room for the
 * following set rows while the keyboard is open.
 */
const FOCUSED_FIELD_TOP_OFFSET = spacing.lg;

/**
 * Shared recording and editing form.
 *
 * The form owns the in-memory draft and validates raw text only on submit.
 * It renders exactly one row per planned set and cannot add, remove or skip
 * exercises or sets. The parent owns persistence and navigation.
 */
export const WorkoutRecordingForm = forwardRef<
  WorkoutRecordingFormHandle,
  WorkoutRecordingFormProps
>(function WorkoutRecordingForm(
  {
    context,
    previousPerformances,
    initialValues,
    submitting = false,
    submitError = null,
    onSubmit,
  },
  ref,
) {
  const [values, setValues] = useState<WorkoutFormValues>(
    () => initialValues ?? createRecordingFormValues(context),
  );
  const [errors, setErrors] = useState<WorkoutValidationError[]>([]);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const focusedFieldRef = useRef<HostInstance | null>(null);
  const keyboardVisibleRef = useRef(false);
  const pendingKeyboardScrollRef = useRef<HostInstance | null>(null);
  const scrollFrameRef = useRef<number | null>(null);

  const scrollFieldToTop = useCallback((field: HostInstance) => {
    const scrollView = scrollRef.current;
    const contentView = scrollView?.getInnerViewRef() ?? null;
    if (scrollView == null || contentView == null) {
      return;
    }

    // Measure the field inside the scrollable content instead of relying on
    // the current offset, which may be out of date while the keyboard and the
    // platform layout are still settling.
    field.measureLayout(
      contentView,
      (_x, fieldTop) => {
        const targetY = fieldTop - FOCUSED_FIELD_TOP_OFFSET;
        if (targetY <= 0) {
          return;
        }

        scrollView.scrollTo({
          y: targetY,
          animated: true,
        });
      },
      () => {},
    );
  }, []);

  const scheduleFieldScroll = useCallback(
    (field: HostInstance) => {
      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
      }

      scrollFrameRef.current = requestAnimationFrame(() => {
        scrollFrameRef.current = null;
        scrollFieldToTop(field);
      });
    },
    [scrollFieldToTop],
  );

  const handleContentSizeChange = useCallback(() => {
    const pendingField = pendingKeyboardScrollRef.current;
    if (pendingField === null) {
      return;
    }

    // The extra space reserved for the keyboard changes the content size, so
    // retry once the scroll range is large enough to reach the target offset.
    pendingKeyboardScrollRef.current = null;
    scheduleFieldScroll(focusedFieldRef.current ?? pendingField);
  }, [scheduleFieldScroll]);

  const handleInputFocus = useCallback(
    (field: ViewInstance) => {
      focusedFieldRef.current = field;

      // While the keyboard is already open, the focused field can be scrolled
      // immediately. The first opening is handled by keyboardDidShow below.
      if (
        Platform.OS !== 'web' &&
        (keyboardVisibleRef.current || Keyboard.isVisible())
      ) {
        scheduleFieldScroll(field);
      }
    },
    [scheduleFieldScroll],
  );

  useEffect(() => {
    if (Platform.OS === 'web') {
      return;
    }

    keyboardVisibleRef.current = Keyboard.isVisible();

    // keyboardDidShow runs after the native keyboard and layout animations
    // finish, so this scroll is not overridden by the platform keyboard
    // avoidance. On Android keyboardDidShow is also the only reliable event.
    const showSubscription = Keyboard.addListener(
      'keyboardDidShow',
      (event) => {
        keyboardVisibleRef.current = true;

        const field =
          focusedFieldRef.current ?? TextInput.State.currentlyFocusedInput();
        if (field != null) {
          pendingKeyboardScrollRef.current = field;
        }

        // Reserving the keyboard height at the bottom keeps enough scroll
        // range to bring every set row to the top of the viewport. Without it
        // the last rows cannot be reached while the keyboard is open.
        setKeyboardInset(Math.max(event.endCoordinates.height, 0));

        if (field != null) {
          scheduleFieldScroll(field);
        }
      },
    );
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisibleRef.current = false;
      pendingKeyboardScrollRef.current = null;
      setKeyboardInset(0);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
      pendingKeyboardScrollRef.current = null;
      if (scrollFrameRef.current !== null) {
        cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, [scheduleFieldScroll]);

  const clearFieldError = useCallback(
    (exerciseIndex: number, setIndex: number, field: 'weightKg' | 'reps') => {
      const fieldPath = `exercises[${exerciseIndex}].sets[${setIndex}].${field}`;
      setErrors((current) =>
        current.filter((error) => error.field !== fieldPath),
      );
    },
    [],
  );

  const updateSet = useCallback(
    (
      exerciseIndex: number,
      setIndex: number,
      field: 'weightKg' | 'reps',
      value: string,
    ) => {
      setValues((current) =>
        current.map((exercise, currentExerciseIndex) => {
          if (currentExerciseIndex !== exerciseIndex) {
            return exercise;
          }

          return {
            sets: exercise.sets.map((set, currentSetIndex) => {
              if (currentSetIndex !== setIndex) {
                return set;
              }

              const updated: WorkoutSetFormValues = { ...set, [field]: value };
              return updated;
            }),
          };
        }),
      );
      clearFieldError(exerciseIndex, setIndex, field);
    },
    [clearFieldError],
  );

  const handleSubmit = useCallback(() => {
    if (submitting) {
      return;
    }

    Keyboard.dismiss();
    const result = validateWorkoutFormValues(context, values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }

    setErrors([]);
    onSubmit(result.value);
  }, [context, onSubmit, submitting, values]);

  useImperativeHandle(
    ref,
    () => ({
      submit: handleSubmit,
    }),
    [handleSubmit],
  );

  const generalErrors = errors.filter(
    (error) =>
      !/^exercises\[\d+\]\.sets\[\d+\]\.(weightKg|reps)$/.test(error.field),
  );
  const generalErrorMessage =
    generalErrors.length === 0
      ? null
      : generalErrors.map((error) => `• ${error.message}`).join('\n');
  const exerciseCount = context.exercises.length;
  const date = formatWorkoutDate(context.date);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.flex}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          keyboardInset > 0 && {
            paddingBottom: spacing.xxl + keyboardInset,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={handleContentSizeChange}
        ref={scrollRef}
      >
        {submitError !== null ? <ErrorBanner message={submitError} /> : null}
        {generalErrorMessage !== null ? (
          <ErrorBanner message={generalErrorMessage} />
        ) : null}

        <View style={styles.hero}>
          <RoutineWaveBackdrop variant="hero" />

          <View style={styles.heroContent}>
            <View style={styles.heroTopRow}>
              <View style={styles.heroIcon}>
                <Icon
                  color={workoutSummaryColors.action}
                  size={22}
                  source="dumbbell"
                />
              </View>

              <View
                accessibilityLabel={`Fecha del entrenamiento: ${date}`}
                accessible
                style={styles.dateChip}
              >
                <Icon
                  color={workoutSummaryColors.textMuted}
                  size={15}
                  source="calendar-blank-outline"
                />
                <Text numberOfLines={1} style={styles.date}>
                  {date}
                </Text>
              </View>
            </View>

            <Text accessibilityRole="header" style={styles.name}>
              {context.routineNameSnapshot}
            </Text>

            <View style={styles.hint}>
              <Icon
                color={workoutSummaryColors.action}
                size={17}
                source="information-outline"
              />
              <Text style={styles.hintText}>
                Registra el peso y las repeticiones de cada serie. Las reps
                parten del mínimo planificado; ajústalas con − y + o
                escríbelas. Usa 0 si no completaste la serie.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text accessibilityRole="header" style={styles.sectionTitle}>
              Ejercicios
            </Text>
            <View
              accessibilityLabel={`${exerciseCount} ${
                exerciseCount === 1 ? 'ejercicio' : 'ejercicios'
              }`}
              accessible
              style={styles.countBadge}
            >
              <Text style={styles.countText}>{exerciseCount}</Text>
            </View>
          </View>

          <View style={styles.exercises}>
            {context.exercises.map((exercise, exerciseIndex) => (
              <ExerciseRecordingCard
                editable={!submitting}
                errors={errors}
                exercise={exercise}
                index={exerciseIndex}
                key={exercise.order}
                onChangeReps={(setIndex, value) =>
                  updateSet(exerciseIndex, setIndex, 'reps', value)
                }
                onChangeWeightKg={(setIndex, value) =>
                  updateSet(exerciseIndex, setIndex, 'weightKg', value)
                }
                onInputFocus={handleInputFocus}
                previousPerformance={previousPerformances[exerciseIndex] ?? null}
                sets={values[exerciseIndex]?.sets ?? []}
              />
            ))}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  content: {
    gap: spacing.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    backgroundColor: workoutSummaryColors.infoSoft,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroContent: {
    gap: spacing.sm,
    padding: spacing.lg,
  },
  heroTopRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    justifyContent: 'space-between',
  },
  heroIcon: {
    alignItems: 'center',
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  dateChip: {
    alignItems: 'center',
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    flexShrink: 1,
    gap: 6,
    minHeight: 34,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  date: {
    color: workoutSummaryColors.textMuted,
    flexShrink: 1,
    fontFamily: fonts.bold,
    fontSize: 12,
    fontWeight: 'normal',
    lineHeight: 16,
  },
  name: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.title,
    fontWeight: 'normal',
    letterSpacing: -0.6,
    lineHeight: 34,
    marginTop: spacing.xs,
  },
  hint: {
    alignItems: 'flex-start',
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.lg,
    borderWidth: 1,
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
    padding: spacing.md,
  },
  hintText: {
    color: workoutSummaryColors.textMuted,
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  sectionTitle: {
    color: workoutSummaryColors.text,
    flex: 1,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: 'normal',
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  countBadge: {
    alignItems: 'center',
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    height: 28,
    justifyContent: 'center',
    minWidth: 28,
    paddingHorizontal: 7,
  },
  countText: {
    color: workoutSummaryColors.action,
    fontFamily: fonts.extraBold,
    fontSize: 13,
    fontWeight: 'normal',
  },
  exercises: {
    gap: spacing.md,
  },
});
