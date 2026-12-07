import Svg, { Circle, G, Path, Rect } from "react-native-svg";

import { workoutSummaryColors } from "../../shared/ui/theme";

/**
 * Circular dumbbell artwork used by routine exercise rows.
 *
 * The peach disc and forest-green dumbbell match the routine detail palette
 * while keeping each exercise entry visually lighter than the hero panel.
 */
export function RoutineExerciseIllustration() {
  return (
    <Svg height="100%" viewBox="0 0 64 64" width="100%">
      <Circle
        cx="32"
        cy="32"
        fill={workoutSummaryColors.accentSoft}
        r="32"
      />

      <G transform="rotate(-16 32 32)">
        <Rect
          fill={workoutSummaryColors.action}
          height="5"
          rx="2.5"
          width="28"
          x="18"
          y="30"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="22"
          rx="3.5"
          width="9"
          x="11.5"
          y="21"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="16"
          rx="2.5"
          width="5"
          x="19.5"
          y="24"
        />
        <Rect
          fill={workoutSummaryColors.info}
          height="16"
          rx="2.5"
          width="5"
          x="39.5"
          y="24"
        />
        <Rect
          fill={workoutSummaryColors.action}
          height="22"
          rx="3.5"
          width="9"
          x="43.5"
          y="21"
        />

        <Rect
          fill={workoutSummaryColors.surface}
          height="12"
          opacity="0.2"
          rx="2"
          width="2.5"
          x="14"
          y="26"
        />
        <Rect
          fill={workoutSummaryColors.surface}
          height="12"
          opacity="0.2"
          rx="2"
          width="2.5"
          x="46"
          y="26"
        />
      </G>

      <Path
        d="M48 13C48.8 15 49.5 15.7 51.5 16.5C49.5 17.3 48.8 18 48 20C47.2 18 46.5 17.3 44.5 16.5C46.5 15.7 47.2 15 48 13Z"
        fill={workoutSummaryColors.surface}
      />
    </Svg>
  );
}
