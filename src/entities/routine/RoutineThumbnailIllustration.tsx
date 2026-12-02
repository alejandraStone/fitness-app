import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import { workoutSummaryColors } from "../../shared/ui/theme";

/**
 * Miniature routine artwork used by the Home selected-day cards.
 *
 * A cream clipboard sits over a soft sage shape with a forest-green dumbbell,
 * matching the flat, natural illustration language of the new Home direction.
 */
export function RoutineThumbnailIllustration() {
  return (
    <Svg height="100%" viewBox="0 0 64 64" width="100%">
      <Path
        d="M8 23C8 11 18 5 32 7C46 9 58 17 56 31C54 47 44 59 29 57C15 55 8 40 8 23Z"
        fill={workoutSummaryColors.infoSoft}
      />
      <Circle
        cx={50}
        cy={16}
        fill={workoutSummaryColors.actionSoft}
        r={9}
      />

      <G transform="rotate(-7 31 32)">
        <Rect
          fill={workoutSummaryColors.surface}
          height="39"
          rx="8"
          stroke={workoutSummaryColors.border}
          strokeWidth="1.4"
          width="35"
          x="13"
          y="13"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="7"
          rx="3.5"
          width="15"
          x="23"
          y="9.5"
        />

        <Path
          d="M19 23L20.8 24.8L24 21.5"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="3"
          rx="1.5"
          width="18"
          x="26"
          y="22"
        />

        <Path
          d="M19 31L20.8 32.8L24 29.5"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <Rect
          fill={workoutSummaryColors.accent}
          height="3"
          rx="1.5"
          width="14"
          x="26"
          y="30"
        />

        <Path
          d="M19 39L20.8 40.8L24 37.5"
          fill="none"
          stroke={workoutSummaryColors.action}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.7"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="3"
          rx="1.5"
          width="16"
          x="26"
          y="38"
        />
      </G>

      <G transform="rotate(-17 32 44)">
        <Rect
          fill={workoutSummaryColors.action}
          height="4.5"
          rx="2.25"
          width="19"
          x="22.5"
          y="41.5"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="18"
          rx="2.5"
          width="6"
          x="17"
          y="34.5"
        />
        <Rect
          fill={workoutSummaryColors.accent}
          height="13"
          rx="2"
          width="4.5"
          x="22.5"
          y="37"
        />
        <Rect
          fill={workoutSummaryColors.accent}
          height="13"
          rx="2"
          width="4.5"
          x="37"
          y="37"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="18"
          rx="2.5"
          width="6"
          x="41"
          y="34.5"
        />
      </G>

      <Path
        d="M47 42C48 44.8 48.8 45.6 51.5 46.5C48.8 47.4 48 48.2 47 51C46 48.2 45.2 47.4 42.5 46.5C45.2 45.6 46 44.8 47 42Z"
        fill={workoutSummaryColors.surface}
      />
    </Svg>
  );
}
