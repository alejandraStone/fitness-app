import { MD3LightTheme, type MD3Theme } from "react-native-paper";

/**
 * Application visual language.
 *
 * React Native Paper (MIT) provides the component primitives. The theme below
 * gives them a natural, warm fitness identity: an ivory canvas, forest-green
 * primary actions and navigation, warm sand accents for supporting details and
 * a soft red reserved for pending or attention states.
 *
 * Keep colors, spacing and typography centralized so screens do not encode
 * their own visual decisions.
 */
export const appTheme: MD3Theme = {
  ...MD3LightTheme,
  roundness: 16,
  colors: {
    ...MD3LightTheme.colors,
    primary: "#244B35",
    onPrimary: "#FFFFFF",
    primaryContainer: "#DDE8D8",
    onPrimaryContainer: "#173322",
    secondary: "#E8B982",
    onSecondary: "#244B35",
    secondaryContainer: "#F5E6D1",
    onSecondaryContainer: "#3F2A16",
    tertiary: "#5F7A4A",
    onTertiary: "#FFFFFF",
    tertiaryContainer: "#EDF0DC",
    onTertiaryContainer: "#2A3D22",
    error: "#B23A36",
    onError: "#FFFFFF",
    errorContainer: "#FBE7E4",
    onErrorContainer: "#7A2723",
    background: "#F7F3EA",
    onBackground: "#1E3A2A",
    surface: "#FFFDF8",
    onSurface: "#1E3A2A",
    surfaceVariant: "#EFEBDD",
    onSurfaceVariant: "#526759",
    outline: "#B9AF9D",
    outlineVariant: "#E5DCCB",
    shadow: "#244B35",
    scrim: "#000000",
    inverseSurface: "#244B35",
    inverseOnSurface: "#F7F3EA",
    inversePrimary: "#E8B982",
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: "transparent",
      level1: "#FFFDF8",
      level2: "#FBF8F0",
      level3: "#F7F2E7",
      level4: "#F3EDE0",
      level5: "#EFE8D8",
    },
  },
};

/** Semantic colors used by shared and feature components. */
export const colors = {
  background: appTheme.colors.background,
  surface: appTheme.colors.surface,
  surfaceMuted: "#F0ECDF",
  surfaceLavender: "#EDF0DC",
  surfaceSet: "#F4EBDD",
  text: appTheme.colors.onSurface,
  textMuted: appTheme.colors.onSurfaceVariant,
  border: appTheme.colors.outlineVariant,
  primary: appTheme.colors.primary,
  primaryPressed: "#1A3A28",
  primarySoft: appTheme.colors.primaryContainer,
  primarySoftStrong: "#CBDCC7",
  onPrimary: appTheme.colors.onPrimary,
  secondary: "#F5E6D1",
  secondaryPressed: "#EBD8BF",
  onSecondary: "#244B35",
  sage: "#5F7A4A",
  sageSoft: "#EDF0DC",
  positive: "#DCE7C6",
  positivePressed: "#CCDBAF",
  positiveSoft: "#F1F4E4",
  onPositive: "#244B35",
  sand: "#B07A44",
  sandSoft: "#F8E9D8",
  rose: "#C97C6A",
  roseSoft: "#FBE7E3",
  blush: "#FBE8E2",
  lavender: "#EDF0DC",
  lavenderStrong: "#DDE4C4",
  ink: "#183124",
  onInk: "#FFFFFF",
  peach: "#F8E3CC",
  gold: "#D9A05B",
  coral: "#D9534F",
  shadow: appTheme.colors.shadow,
  danger: "#B23A36",
  dangerPressed: "#8F2B28",
  dangerText: "#A8322E",
  onDanger: "#FFFFFF",
  disabled: "#B8B3A4",
  inputBackground: appTheme.colors.surface,
  errorBackground: appTheme.colors.errorContainer,
  errorBorder: "#E8B8B2",
  errorText: appTheme.colors.onErrorContainer,
  scrim: appTheme.colors.scrim,
  scrimOpacity: 0.45,
} as const;

/**
 * Palette used by the training surfaces (Workout Detail, Workout History and
 * Home).
 *
 * Forest green identifies primary actions, selected dates and active
 * navigation. Warm sand supports secondary information, iconography and
 * decorative details. Ivory and warm white provide the canvas and card
 * surfaces. Soft red is reserved for pending, warning and destructive states.
 *
 * Keep this object as the single source of truth for screen-level colors.
 */
export const workoutSummaryColors = {
  background: "#F7F3EA",
  surface: "#FFFDF8",
  surfaceMuted: "#F0ECDF",
  text: "#1E3A2A",
  textMuted: "#526759",
  border: "#E5DCCB",
  action: "#244B35",
  actionPressed: "#1A3A28",
  actionSoft: "#E7ECD3",
  onAction: "#FFFFFF",
  accent: "#E8B982",
  accentPressed: "#D9A868",
  accentSoft: "#F8E3CC",
  lavender: "#F1EBDD",
  lavenderStrong: "#E4D5BE",
  onAccent: "#244B35",
  info: "#A8B883",
  infoSoft: "#F1F0E1",
  onInfo: "#244B35",
  danger: "#D9534F",
  coral: "#D9534F",
  coralSoft: "#F3B7B3",
  dangerSoft: "#FBE5E2",
  dangerText: "#A8322E",
  onDanger: "#2B0D0B",
  onPositive: "#244B35",
  divider: "rgba(30, 58, 42, 0.14)",
  shadow: "#244B35",
  pressOverlay: "rgba(30, 58, 42, 0.08)",
} as const;

/**
 * Paper theme scoped to training components that read theme defaults, such as
 * the weight dialog and its text input on Workout Detail and Home. It never
 * replaces the global provider.
 */
export const workoutSummaryTheme: MD3Theme = {
  ...appTheme,
  colors: {
    ...appTheme.colors,
    primary: workoutSummaryColors.action,
    onPrimary: workoutSummaryColors.onAction,
    primaryContainer: workoutSummaryColors.actionSoft,
    onPrimaryContainer: workoutSummaryColors.text,
    secondary: workoutSummaryColors.accent,
    onSecondary: workoutSummaryColors.onAccent,
    secondaryContainer: workoutSummaryColors.accentSoft,
    onSecondaryContainer: workoutSummaryColors.text,
    tertiary: workoutSummaryColors.info,
    onTertiary: workoutSummaryColors.onInfo,
    tertiaryContainer: workoutSummaryColors.infoSoft,
    onTertiaryContainer: workoutSummaryColors.text,
    /*
     * Paper uses `error` for text and outlines, so the scoped theme needs the
     * darker AA-compliant red. The brighter `danger` fill stays reserved for
     * badges and warning surfaces.
     */
    error: workoutSummaryColors.dangerText,
    onError: workoutSummaryColors.onAction,
    errorContainer: workoutSummaryColors.dangerSoft,
    onErrorContainer: workoutSummaryColors.dangerText,
    background: workoutSummaryColors.background,
    onBackground: workoutSummaryColors.text,
    surface: workoutSummaryColors.surface,
    onSurface: workoutSummaryColors.text,
    surfaceVariant: workoutSummaryColors.surfaceMuted,
    onSurfaceVariant: workoutSummaryColors.textMuted,
    outline: workoutSummaryColors.border,
    outlineVariant: workoutSummaryColors.border,
    shadow: workoutSummaryColors.shadow,
    inverseSurface: workoutSummaryColors.text,
    inverseOnSurface: workoutSummaryColors.surface,
    inversePrimary: workoutSummaryColors.accent,
    elevation: {
      ...MD3LightTheme.colors.elevation,
      level0: "transparent",
      level1: "#FFFDF8",
      level2: "#FBF8F1",
      level3: "#F8F3E9",
      level4: "#F5EEE2",
      level5: "#F2EADB",
    },
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

/**
 * Display typeface used by the redesigned workout summary.
 *
 * Nunito is distributed under the SIL Open Font License. Static weights are
 * bundled in `assets/fonts`, so the screen works offline and keeps the same
 * personality on iOS, Android and web.
 */
export const fonts = {
  regular: "Nunito_400Regular",
  semibold: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  extraBold: "Nunito_800ExtraBold",
} as const;

export const fontSizes = {
  display: 34,
  hero: 32,
  title: 28,
  heading: 22,
  subheading: 17,
  body: 16,
  small: 14,
  tiny: 12,
} as const;
