import { StyleSheet, View } from "react-native";

import { colors, workoutSummaryColors } from "../../shared/ui/theme";

export type RoutineWaveVariant = "banner" | "hero" | "planning";

export interface RoutineWaveBackdropProps {
  variant: RoutineWaveVariant;
}

/**
 * Decorative corner waves shared by routine surfaces.
 *
 * The routines banner keeps the waves on the top-right and bottom-left
 * corners. The detail hero mirrors the lower wave to the right and uses the
 * warm accent tone shown in its mockup. The planning variant frames the
 * creation card with soft sage shapes behind the calendar artwork.
 */
export function RoutineWaveBackdrop({ variant }: RoutineWaveBackdropProps) {
  const isHero = variant === "hero";

  if (variant === "planning") {
    return (
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <View style={styles.planningTopLeft} />
        <View style={styles.planningBottomRight} />
        <View style={styles.planningBottomRightAccent} />
      </View>
    );
  }

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <View style={[styles.topRight, isHero && styles.topRightHero]} />
      <View
        style={[styles.topRightAccent, isHero && styles.topRightAccentHero]}
      />

      {isHero ? (
        <>
          <View style={styles.bottomRight} />
          <View style={styles.bottomRightAccent} />
        </>
      ) : (
        <>
          <View style={styles.bottomLeft} />
          <View style={styles.bottomLeftAccent} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  planningTopLeft: {
    backgroundColor: colors.positive,
    borderRadius: 130,
    height: 210,
    left: -80,
    opacity: 0.72,
    position: "absolute",
    top: -95,
    transform: [{ rotate: "-12deg" }],
    width: 225,
  },
  planningBottomRight: {
    backgroundColor: colors.positivePressed,
    borderRadius: 150,
    bottom: -120,
    height: 235,
    opacity: 0.6,
    position: "absolute",
    right: -95,
    transform: [{ rotate: "8deg" }],
    width: 280,
  },
  planningBottomRightAccent: {
    backgroundColor: colors.positive,
    borderRadius: 120,
    bottom: -95,
    height: 165,
    opacity: 0.85,
    position: "absolute",
    right: -45,
    width: 205,
  },
  topRight: {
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
  topRightAccent: {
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
  topRightHero: {
    backgroundColor: colors.positive,
    height: 210,
    opacity: 0.9,
    right: -50,
    top: -85,
    width: 205,
  },
  topRightAccentHero: {
    backgroundColor: colors.positivePressed,
    height: 155,
    opacity: 0.55,
    right: -30,
    top: -60,
    width: 165,
  },
  bottomLeft: {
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
  bottomLeftAccent: {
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
  bottomRight: {
    backgroundColor: workoutSummaryColors.accentSoft,
    borderBottomLeftRadius: 35,
    borderTopLeftRadius: 95,
    bottom: -75,
    height: 175,
    opacity: 0.95,
    position: "absolute",
    right: -50,
    transform: [{ rotate: "-5deg" }],
    width: 205,
  },
  bottomRightAccent: {
    backgroundColor: workoutSummaryColors.accent,
    borderBottomLeftRadius: 25,
    borderTopLeftRadius: 70,
    bottom: -50,
    height: 130,
    opacity: 0.5,
    position: "absolute",
    right: -30,
    transform: [{ rotate: "-9deg" }],
    width: 165,
  },
});
