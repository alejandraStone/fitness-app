import { Stack, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  RoutineForm,
  type RoutineFormHandle,
} from '../../features/routine-management/RoutineForm';
import { toRoutineFormErrors } from '../../features/routine-management/routine-form-values';
import type {
  RoutineFormSubmitResult,
  RoutineFormValues,
} from '../../features/routine-management/types';
import { useRoutineServices } from '../../providers/RoutineServicesProvider';
import { AppButton } from '../../shared/ui/AppButton';
import { SheetHeaderAction } from '../../shared/ui/SheetHeaderAction';
import { SheetScaffold } from '../../shared/ui/SheetScaffold';
import {
  colors,
  fonts,
  fontSizes,
  spacing,
  workoutSummaryColors,
} from '../../shared/ui/theme';

/**
 * Creates a routine with its optional recurring weekdays and first exercise.
 *
 * The form is presented as a full-height sheet. Step 1 collects the name and
 * planning; saving it opens the first exercise sheet. Saving that exercise
 * persists the routine and opens its detail. Creating a routine never assigns
 * the selected date or a one-time assignment.
 */
export default function NewRoutineScreen() {
  const router = useRouter();
  const services = useRoutineServices();
  const [submitting, setSubmitting] = useState(false);
  // The decorative footer is tall, so it yields while typing to keep the
  // planning card visible; the header keeps the Continuar action available.
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const formRef = useRef<RoutineFormHandle>(null);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSubscription = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSubscription = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const close = useCallback(() => {
    if (!submitting) {
      router.back();
    }
  }, [router, submitting]);

  const save = useCallback(() => {
    formRef.current?.submit();
  }, []);

  const handleSubmit = useCallback(
    async (values: RoutineFormValues): Promise<RoutineFormSubmitResult> => {
      const result = await services.createRoutine({
        name: values.name,
        weekdays: values.weekdays,
        exercises: values.exercises,
      });

      if (result.ok) {
        router.replace({
          pathname: '/routines/[id]',
          params: { id: result.routine.id },
        });
        return { ok: true };
      }

      return { ok: false, errors: toRoutineFormErrors(result.errors) };
    },
    [router, services],
  );

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: !submitting }} />
      <SheetScaffold
        dismissable={!submitting}
        footer={
          keyboardVisible ? undefined : (
            <View style={styles.footer}>
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                pointerEvents="none"
                style={StyleSheet.absoluteFill}
              >
                <RoutineFormFooterBackdrop />
              </View>

              <AppButton
                contentStyle={styles.footerButtonContent}
                icon="chevron-right"
                label="Continuar"
                labelStyle={styles.footerButtonLabel}
                loading={submitting}
                onPress={save}
              />
            </View>
          )
        }
        footerStyle={styles.footerContainer}
        headerLeft={
          <SheetHeaderAction
            disabled={submitting}
            label="Cancelar"
            onPress={close}
          />
        }
        headerRight={
          <AppButton
            contentStyle={styles.headerButtonContent}
            disabled={submitting}
            label="Continuar"
            loading={submitting}
            onPress={save}
          />
        }
        onClose={close}
        title="Nueva rutina"
        titleStyle={styles.sheetTitle}
      >
        <RoutineForm
          creationMode
          onCancel={close}
          onSubmit={handleSubmit}
          onSubmittingChange={setSubmitting}
          presentation="sheet"
          ref={formRef}
          submitLabel="Continuar"
        />
      </SheetScaffold>
    </>
  );
}

/** Soft sage waves framing the sticky creation action. */
function RoutineFormFooterBackdrop() {
  return (
    <Svg
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 390 180"
      width="100%"
    >
      <Path
        d="M0 92C56 64 112 128 178 108C244 88 306 52 390 84V180H0Z"
        fill={colors.positive}
        opacity="0.85"
      />
      <Path
        d="M0 132C66 100 128 154 204 132C280 110 334 122 390 142V180H0Z"
        fill={colors.positivePressed}
        opacity="0.7"
      />
      <Path
        d="M0 118C60 92 120 138 190 120C260 102 326 88 390 112"
        fill="none"
        stroke={workoutSummaryColors.surface}
        strokeLinecap="round"
        strokeOpacity="0.45"
        strokeWidth="2"
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  sheetTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: 'normal',
    letterSpacing: -0.3,
  },
  headerButtonContent: {
    paddingHorizontal: spacing.md,
  },
  footerContainer: {
    borderTopWidth: 0,
    padding: 0,
  },
  footer: {
    justifyContent: 'flex-end',
    minHeight: 156,
    overflow: 'hidden',
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    width: '100%',
  },
  footerButtonContent: {
    flexDirection: 'row-reverse',
    minHeight: 56,
    paddingHorizontal: spacing.lg,
  },
  footerButtonLabel: {
    fontSize: fontSizes.subheading,
    letterSpacing: 0.1,
  },
});
