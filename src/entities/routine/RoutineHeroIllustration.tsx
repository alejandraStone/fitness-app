import Svg, { G, Path, Rect } from "react-native-svg";

import { colors, workoutSummaryColors } from "../../shared/ui/theme";

/**
 * Dumbbell artwork for the Routine Detail hero.
 *
 * A forest-green dumbbell rests over a soft sage blob, with short motion lines
 * that echo the natural illustration language used by the routines list.
 */
export function RoutineHeroIllustration() {
  return (
    <Svg height="100%" viewBox="0 0 140 140" width="100%">
      <Path
        d="M18 67C15 38 37 15 66 13C98 11 123 29 126 58C129 89 111 117 80 124C49 131 22 112 18 67Z"
        fill={colors.positive}
      />

      <G
        fill="none"
        stroke={workoutSummaryColors.info}
        strokeLinecap="round"
        strokeWidth={4}
      >
        <Path d="M93 24L101 14" />
        <Path d="M105 33L117 27" />
        <Path d="M83 18L85 6" />
      </G>

      <G transform="rotate(-18 70 76)">
        <Rect
          fill={workoutSummaryColors.action}
          height="8"
          rx="4"
          width="76"
          x="32"
          y="72"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="50"
          rx="8"
          width="22"
          x="22"
          y="51"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="36"
          rx="4"
          width="10"
          x="40"
          y="58"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="36"
          rx="4"
          width="10"
          x="90"
          y="58"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="50"
          rx="8"
          width="22"
          x="96"
          y="51"
        />

        <Rect
          fill={workoutSummaryColors.surface}
          height="28"
          opacity="0.18"
          rx="3"
          width="5"
          x="28"
          y="59"
        />
        <Rect
          fill={workoutSummaryColors.surface}
          height="28"
          opacity="0.18"
          rx="3"
          width="5"
          x="102"
          y="59"
        />
      </G>
    </Svg>
  );
}
