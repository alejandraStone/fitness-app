import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from "react-native-svg";

import { workoutSummaryColors } from "../../shared/ui/theme";

/**
 * Decorative backdrop for the Home scheduled-routine cards.
 *
 * The layered cream, lavender and sky gradients stay light enough to keep the
 * card copy readable while giving every routine card depth and movement.
 */
export function RoutineCardBackground() {
  return (
    <Svg
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      viewBox="0 0 360 180"
      width="100%"
    >
      <Defs>
        <LinearGradient id="routineCardBase" x1="0" x2="1" y1="0" y2="1">
          <Stop offset="0" stopColor={workoutSummaryColors.surface} />
          <Stop offset="0.46" stopColor={workoutSummaryColors.lavender} />
          <Stop offset="1" stopColor={workoutSummaryColors.infoSoft} />
        </LinearGradient>

        <LinearGradient id="routineCardHalo" x1="0" x2="1" y1="0" y2="1">
          <Stop
            offset="0"
            stopColor={workoutSummaryColors.accent}
            stopOpacity="0.55"
          />
          <Stop
            offset="1"
            stopColor={workoutSummaryColors.accent}
            stopOpacity="0"
          />
        </LinearGradient>

        <LinearGradient id="routineCardWave" x1="0" x2="1" y1="0" y2="1">
          <Stop
            offset="0"
            stopColor={workoutSummaryColors.info}
            stopOpacity="0.34"
          />
          <Stop
            offset="1"
            stopColor={workoutSummaryColors.accent}
            stopOpacity="0.08"
          />
        </LinearGradient>

        <LinearGradient id="routineCardLime" x1="0" x2="1" y1="1" y2="0">
          <Stop
            offset="0"
            stopColor={workoutSummaryColors.action}
            stopOpacity="0.38"
          />
          <Stop
            offset="1"
            stopColor={workoutSummaryColors.action}
            stopOpacity="0"
          />
        </LinearGradient>
      </Defs>

      <Rect fill="url(#routineCardBase)" height="180" width="360" />

      <Circle cx="330" cy="4" fill="url(#routineCardHalo)" r="112" />
      <Circle
        cx="330"
        cy="4"
        fill="none"
        r="70"
        stroke="#FFFFFF"
        strokeOpacity="0.38"
        strokeWidth="2"
      />
      <Circle
        cx="330"
        cy="4"
        fill="none"
        r="94"
        stroke={workoutSummaryColors.accent}
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      <Circle cx="18" cy="180" fill="url(#routineCardLime)" r="96" />

      <Path
        d="M-24 152 C 46 112, 106 176, 182 150 S 306 112, 392 148 L 392 200 L -24 200 Z"
        fill="url(#routineCardWave)"
      />
      <Path
        d="M-20 128 C 48 84, 118 138, 196 104 S 316 70, 392 104"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.46"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <Path
        d="M-20 166 C 56 132, 116 188, 198 160 S 318 128, 392 160"
        fill="none"
        stroke="#FFFFFF"
        strokeOpacity="0.3"
        strokeWidth="16"
        strokeLinecap="round"
      />
      <Path
        d="M-8 56 C 44 20, 104 58, 148 32"
        fill="none"
        stroke={workoutSummaryColors.accent}
        strokeOpacity="0.26"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      <Circle
        cx="48"
        cy="44"
        fill="none"
        r="24"
        stroke={workoutSummaryColors.accent}
        strokeOpacity="0.32"
        strokeWidth="2"
      />
      <Circle cx="48" cy="44" fill={workoutSummaryColors.accent} r="3" />
      <Circle
        cx="302"
        cy="150"
        fill="none"
        r="7"
        stroke={workoutSummaryColors.info}
        strokeOpacity="0.52"
        strokeWidth="2"
      />
      <Circle cx="320" cy="130" fill={workoutSummaryColors.action} r="4.5" />
      <Circle
        cx="112"
        cy="24"
        fill={workoutSummaryColors.accent}
        opacity="0.62"
        r="2.5"
      />

      <Path
        d="M326 56C327.6 61.4 328.2 62 333.6 63.6C328.2 65.2 327.6 65.8 326 71.2C324.4 65.8 323.8 65.2 318.4 63.6C323.8 62 324.4 61.4 326 56Z"
        fill="#FFFFFF"
        opacity="0.82"
      />
      <Path
        d="M258 30C259.1 33.4 259.5 33.8 262.9 34.9C259.5 36 259.1 36.4 258 39.8C256.9 36.4 256.5 36 253.1 34.9C256.5 33.8 256.9 33.4 258 30Z"
        fill={workoutSummaryColors.accent}
        opacity="0.5"
      />
    </Svg>
  );
}
