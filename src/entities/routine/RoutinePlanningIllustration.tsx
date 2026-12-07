import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import { colors, workoutSummaryColors } from "../../shared/ui/theme";

export type RoutinePlanningIllustrationBadge = "clock" | "plus";

export interface RoutinePlanningIllustrationProps {
  /**
   * Badge shown over the calendar. The chooser step uses a plus to add an
   * existing routine; the scheduling step keeps the clock.
   */
  badge?: RoutinePlanningIllustrationBadge;
}

/**
 * Calendar-with-checks artwork for the routine planning card.
 *
 * A forest-green calendar rests over a soft sage blob with a clock or plus
 * badge, matching the flat, natural illustration language of the routine
 * surfaces.
 */
export function RoutinePlanningIllustration({
  badge = "clock",
}: RoutinePlanningIllustrationProps = {}) {
  return (
    <Svg height="100%" viewBox="0 0 160 150" width="100%">
      <Path
        d="M17 78C11 41 36 12 76 9C117 6 149 26 151 62C153 101 128 138 88 143C49 148 23 119 17 78Z"
        fill={colors.positive}
      />
      <Circle
        cx="132"
        cy="30"
        fill={workoutSummaryColors.infoSoft}
        opacity="0.9"
        r="18"
      />

      <G transform="rotate(-8 74 84)">
        <Rect
          fill={workoutSummaryColors.surface}
          height="88"
          rx="15"
          stroke={workoutSummaryColors.action}
          strokeWidth="4"
          width="98"
          x="23"
          y="34"
        />
        <Path
          d="M23 49C23 40.7 29.7 34 38 34H106C114.3 34 121 40.7 121 49V56H23V49Z"
          fill={workoutSummaryColors.actionSoft}
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="22"
          rx="7"
          width="14"
          x="40"
          y="23"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="22"
          rx="7"
          width="14"
          x="90"
          y="23"
        />

        <Path
          d="M40 72L44.5 76.5L53 68"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="6"
          rx="3"
          width="40"
          x="62"
          y="68"
        />

        <Path
          d="M40 92L44.5 96.5L53 88"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <Rect
          fill={workoutSummaryColors.accent}
          height="6"
          rx="3"
          width="30"
          x="62"
          y="88"
        />

        <Path
          d="M40 112L44.5 116.5L53 108"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="6"
          rx="3"
          width="36"
          x="62"
          y="108"
        />
      </G>

      <Circle
        cx="122"
        cy="112"
        fill={workoutSummaryColors.surface}
        r="29"
        stroke={workoutSummaryColors.action}
        strokeWidth="4"
      />
      {badge === "plus" ? (
        <G
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeWidth="4"
        >
          <Path d="M122 98V126" />
          <Path d="M108 112H136" />
        </G>
      ) : (
        <Path
          d="M122 96V113L133 120"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4"
        />
      )}

      <Path
        d="M134 45C135 48 135.8 48.8 138.8 49.8C135.8 50.8 135 51.6 134 54.6C133 51.6 132.2 50.8 129.2 49.8C132.2 48.8 133 48 134 45Z"
        fill={workoutSummaryColors.surface}
      />
    </Svg>
  );
}
