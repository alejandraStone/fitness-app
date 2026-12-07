import type {
  StyleProp,
  TextInputProps,
  TextStyle,
  ViewStyle,
} from 'react-native';
import { View } from 'react-native';
import { HelperText, TextInput, useTheme } from 'react-native-paper';

import { fonts, radii, spacing } from './theme';

type SupportedTextInputProps = Pick<
  TextInputProps,
  | 'accessibilityLabel'
  | 'autoFocus'
  | 'editable'
  | 'keyboardType'
  | 'maxLength'
  | 'onBlur'
  | 'onChangeText'
  | 'onFocus'
  | 'placeholder'
  | 'returnKeyType'
  | 'value'
>;

export interface AppTextInputProps extends SupportedTextInputProps {
  label: string;
  error?: string;
  /** Reduces the field height for compact, table-like rows. */
  dense?: boolean;
  /**
   * Keeps `label` as the accessibility fallback without rendering the visual
   * floating label. Use it when an adjacent element labels the column.
   */
  hideLabel?: boolean;
  /** Keeps the error outline but leaves the message to the parent layout. */
  hideErrorText?: boolean;
  /** Leading icon shown inside the field, such as a pencil. */
  icon?: string;
  multiline?: boolean;
  style?: StyleProp<TextStyle>;
  contentStyle?: StyleProp<TextStyle>;
  outlineStyle?: StyleProp<ViewStyle>;
}

/** Shared outlined text input with Paper styling and field-level feedback. */
export function AppTextInput({
  label,
  error,
  dense = false,
  hideLabel = false,
  hideErrorText = false,
  icon,
  style,
  contentStyle,
  outlineStyle,
  multiline = false,
  ...inputProps
}: AppTextInputProps) {
  const theme = useTheme();

  return (
    <View style={{ gap: spacing.xs }}>
      <TextInput
        activeOutlineColor={theme.colors.primary}
        accessibilityLabel={inputProps.accessibilityLabel ?? label}
        contentStyle={[{ fontFamily: fonts.regular }, contentStyle]}
        dense={dense}
        error={error !== undefined}
        label={hideLabel ? undefined : label}
        left={
          icon !== undefined ? (
            <TextInput.Icon color={theme.colors.primary} icon={icon} />
          ) : undefined
        }
        mode="outlined"
        multiline={multiline}
        outlineColor={theme.colors.outlineVariant}
        outlineStyle={[{ borderRadius: radii.md }, outlineStyle]}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        style={[
          { backgroundColor: theme.colors.surface },
          multiline && { minHeight: 112 },
          style,
        ]}
        textAlignVertical={multiline ? 'top' : 'center'}
        textColor={theme.colors.onSurface}
        {...inputProps}
      />
      {error !== undefined && !hideErrorText ? (
        <HelperText padding="none" type="error" visible>
          {error}
        </HelperText>
      ) : null}
    </View>
  );
}
