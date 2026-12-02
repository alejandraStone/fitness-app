import { useState } from "react";
import { StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Button,
  Icon,
  Surface,
  Text,
} from "react-native-paper";
import Svg, { Path } from "react-native-svg";

import type { WeeklyTrainingMetrics } from "../../application/workouts/get-weekly-training-metrics";
import {
  formatPersonalImprovement,
  formatWeeklyVolume,
  NO_COMPARISON_LABEL,
} from "../../entities/workout/format";
import { ErrorBanner } from "../../shared/ui/ErrorBanner";
import {
  fonts,
  fontSizes,
  radii,
  spacing,
  workoutSummaryColors,
} from "../../shared/ui/theme";

export type WeeklyMetricsStatus = "loading" | "ready" | "error";

export interface WeeklyMetricsProps {
  status: WeeklyMetricsStatus;
  metrics: WeeklyTrainingMetrics | null;
  errorMessage: string | null;
  onRetry: () => void;
  onOpenHistory: () => void;
}

/**
 * Weekly training metrics for the selected Monday–Sunday week.
 *
 * Only saved workouts contribute. The section always keeps `Ver historial`
 * available, including while loading, after a failure and for an empty week.
 */
export function WeeklyMetrics({
  status,
  metrics,
  errorMessage,
  onRetry,
  onOpenHistory,
}: WeeklyMetricsProps) {
  const [lastContentHeight, setLastContentHeight] = useState<number | null>(
    null,
  );

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>
          Tu semana
        </Text>
        <Button
          accessibilityLabel="Ver historial de entrenamientos"
          compact
          contentStyle={styles.historyContent}
          icon="history"
          labelStyle={styles.historyLabel}
          mode="text"
          onPress={onOpenHistory}
          textColor={workoutSummaryColors.action}
        >
          Ver historial
        </Button>
      </View>

      <View style={styles.panel}>
        {status === "loading" ? (
          <Surface
            elevation={0}
            style={[
              styles.loadingCard,
              lastContentHeight !== null && { minHeight: lastContentHeight },
            ]}
          >
            <ActivityIndicator color={workoutSummaryColors.text} size={20} />
            <Text style={styles.mutedText}>Cargando tu semana…</Text>
          </Surface>
        ) : status === "error" ? (
          <Surface elevation={0} style={styles.errorCard}>
            <ErrorBanner
              message={errorMessage ?? "No se pudieron cargar tus métricas."}
            />
            <Button
              compact
              icon="refresh"
              labelStyle={styles.retryLabel}
              mode="text"
              onPress={onRetry}
              textColor={workoutSummaryColors.text}
            >
              Reintentar
            </Button>
          </Surface>
        ) : metrics === null ? (
          <Surface
            elevation={0}
            style={[
              styles.loadingCard,
              lastContentHeight !== null && { minHeight: lastContentHeight },
            ]}
          >
            <Text style={styles.mutedText}>Cargando tu semana…</Text>
          </Surface>
        ) : (
          <View
            onLayout={(event) => {
              const nextHeight = event.nativeEvent.layout.height;
              if (nextHeight > 0 && nextHeight !== lastContentHeight) {
                setLastContentHeight(nextHeight);
              }
            }}
            style={styles.metrics}
          >
            <View style={styles.metricsRow}>
              <IconMetricTile
                accessibilityLabel={`Entrenamientos: ${metrics.workoutCount} ${
                  metrics.workoutCount === 1
                    ? "entrenamiento guardado"
                    : "entrenamientos guardados"
                } esta semana.`}
                compact
                icon="dumbbell"
                label="Entrenamientos"
                sublabel="esta semana"
                tone="sage"
                value={String(metrics.workoutCount)}
              />
              <IconMetricTile
                accessibilityLabel={`Volumen total: ${formatWeeklyVolume(
                  metrics.totalVolumeKg,
                  metrics.workoutCount,
                )} esta semana.`}
                compact
                icon="weight-kilogram"
                label="Volumen total"
                sublabel="carga externa"
                tone="sand"
                value={formatWeeklyVolume(
                  metrics.totalVolumeKg,
                  metrics.workoutCount,
                )}
              />
            </View>

            <IconMetricTile
              accessibilityLabel={`Mejora personal: ${
                metrics.improvementPercent === null
                  ? NO_COMPARISON_LABEL.toLowerCase()
                  : formatPersonalImprovement(metrics.improvementPercent)
              } respecto a la semana anterior.`}
              emphasis={
                metrics.improvementPercent !== null &&
                metrics.improvementPercent > 0
              }
              icon="chart-line"
              label="Mejora personal"
              sublabel="vs. semana anterior"
              tone="sage"
              value={formatPersonalImprovement(metrics.improvementPercent)}
            />

            {metrics.workoutCount === 0 ? (
              <Text style={styles.emptyMessage}>
                Aún no hay entrenamientos guardados esta semana.
              </Text>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

type MetricTone = "sage" | "sand";

interface IconMetricTileProps {
  accessibilityLabel: string;
  icon: string;
  label: string;
  value: string;
  sublabel: string;
  compact?: boolean;
  emphasis?: boolean;
  tone?: MetricTone;
}

function IconMetricTile({
  accessibilityLabel,
  icon,
  label,
  value,
  sublabel,
  compact = false,
  emphasis = false,
  tone = "sage",
}: IconMetricTileProps) {
  const longValue = value.length > 10;

  return (
    <Surface
      accessibilityLabel={accessibilityLabel}
      accessible
      elevation={0}
      style={[styles.iconMetricTile, compact && styles.compactMetricTile]}
    >
      <MetricTileDecoration tone={tone} />
      <View
        style={[
          styles.iconMetricIcon,
          compact && styles.compactIconMetricIcon,
          tone === "sand" && styles.sandIconMetricIcon,
        ]}
      >
        <Icon
          color={workoutSummaryColors.text}
          size={compact ? 22 : 28}
          source={icon}
        />
      </View>
      <View
        style={[
          styles.iconMetricContent,
          compact
            ? styles.compactIconMetricContent
            : styles.wideIconMetricContent,
        ]}
      >
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.85}
          numberOfLines={1}
          style={styles.iconMetricTitle}
        >
          {label}
        </Text>
        <View
          style={[
            styles.iconMetricValueWrap,
            emphasis && styles.iconMetricEmphasisPill,
          ]}
        >
          <Text
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            numberOfLines={1}
            style={[
              styles.iconMetricValue,
              compact && styles.compactIconMetricValue,
              longValue && styles.longIconMetricValue,
              emphasis && styles.iconMetricEmphasisValue,
            ]}
          >
            {value}
          </Text>
        </View>
        <Text style={styles.iconMetricSublabel}>{sublabel}</Text>
      </View>
    </Surface>
  );
}

function MetricTileDecoration({ tone }: { tone: MetricTone }) {
  const fill =
    tone === "sand"
      ? workoutSummaryColors.accentSoft
      : workoutSummaryColors.actionSoft;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.tileDecoration}
    >
      <Svg
        height="100%"
        preserveAspectRatio="none"
        viewBox="0 0 180 80"
        width="100%"
      >
        <Path
          d={
            tone === "sand"
              ? "M0 42C24 28 45 34 71 49C97 64 123 67 150 52C163 45 173 42 180 45V80H0Z"
              : "M0 48C28 32 50 42 76 55C102 68 124 64 148 49C163 39 173 35 180 38V80H0Z"
          }
          fill={fill}
        />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.md,
  },
  panel: {
    gap: spacing.md,
  },
  header: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: workoutSummaryColors.text,
    flexShrink: 1,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.heading,
    fontWeight: "normal",
    letterSpacing: -0.4,
    lineHeight: 28,
  },
  historyContent: {
    minHeight: 44,
  },
  historyLabel: {
    fontFamily: fonts.bold,
    fontWeight: "normal",
  },
  loadingCard: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "center",
    padding: spacing.xl,
  },
  errorCard: {
    alignItems: "flex-start",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  retryLabel: {
    fontFamily: fonts.bold,
    fontWeight: "normal",
  },
  mutedText: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: fontSizes.small,
    fontWeight: "normal",
  },
  metrics: {
    gap: spacing.md,
  },
  metricsRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  iconMetricTile: {
    alignItems: "center",
    alignSelf: "stretch",
    backgroundColor: workoutSummaryColors.surface,
    borderColor: workoutSummaryColors.border,
    borderRadius: radii.xl,
    borderWidth: 1,
    elevation: 1,
    flexDirection: "row",
    gap: spacing.md,
    minWidth: 0,
    overflow: "hidden",
    padding: spacing.lg,
    position: "relative",
    shadowColor: workoutSummaryColors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
  },
  compactMetricTile: {
    alignItems: "flex-start",
    flex: 1,
    flexDirection: "column",
    gap: spacing.sm,
    minHeight: 150,
    padding: spacing.md,
  },
  tileDecoration: {
    bottom: 0,
    height: 58,
    left: 0,
    position: "absolute",
    right: 0,
  },
  iconMetricIcon: {
    alignItems: "center",
    backgroundColor: workoutSummaryColors.actionSoft,
    borderRadius: radii.pill,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  compactIconMetricIcon: {
    height: 42,
    width: 42,
  },
  sandIconMetricIcon: {
    backgroundColor: workoutSummaryColors.accentSoft,
  },
  iconMetricContent: {
    gap: 1,
    minWidth: 0,
  },
  compactIconMetricContent: {
    alignSelf: "stretch",
    flex: 1,
    justifyContent: "flex-end",
  },
  wideIconMetricContent: {
    flex: 1,
  },
  iconMetricTitle: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.bold,
    fontSize: 14,
    fontWeight: "normal",
    lineHeight: 19,
  },
  iconMetricValueWrap: {
    alignSelf: "flex-start",
  },
  iconMetricValue: {
    color: workoutSummaryColors.text,
    fontFamily: fonts.extraBold,
    fontSize: fontSizes.display,
    fontWeight: "normal",
    letterSpacing: -0.8,
    lineHeight: 40,
  },
  compactIconMetricValue: {
    fontSize: 30,
    letterSpacing: -0.5,
    lineHeight: 36,
  },
  iconMetricEmphasisPill: {
    backgroundColor: workoutSummaryColors.action,
    borderRadius: radii.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 1,
  },
  iconMetricEmphasisValue: {
    color: workoutSummaryColors.onAction,
  },
  longIconMetricValue: {
    fontSize: fontSizes.body,
    letterSpacing: -0.2,
    lineHeight: 20,
  },
  iconMetricSublabel: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.semibold,
    fontSize: 11.5,
    fontWeight: "normal",
    lineHeight: 15,
  },
  emptyMessage: {
    color: workoutSummaryColors.textMuted,
    fontFamily: fonts.regular,
    fontSize: fontSizes.small,
    lineHeight: 20,
    paddingHorizontal: spacing.xs,
  },
});
