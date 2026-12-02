/**
 * Public interface of the workout presentation entities.
 *
 * Other frontend segments use these exports instead of importing the
 * implementation files directly.
 */
export {
  formatExerciseCount,
  formatExerciseUsedWeight,
  formatPersonalImprovement,
  formatRepCount,
  formatSetPerformance,
  formatVolumeKg,
  formatWeeklyVolume,
  formatWorkoutDate,
  formatWorkoutHistorySummary,
  NO_COMPARISON_LABEL,
  NO_EXTERNAL_LOAD_LABEL,
} from './format';
export {
  WorkoutExerciseView,
  WorkoutSetView,
} from './WorkoutExerciseView';
export { WorkoutStatsView, type WorkoutStats } from './WorkoutStatsView';
