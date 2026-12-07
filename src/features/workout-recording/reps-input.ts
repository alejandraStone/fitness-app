/**
 * Presentation helpers for the repetition stepper.
 *
 * Repetitions remain raw text until the form is submitted. The stepper only
 * produces non-negative integers, while direct entry is restricted to digits
 * so the domain validator remains the single owner of the final rules. Zero
 * represents an attempted set that was not completed.
 */

/** Whether the raw repetition text can be accepted by the numeric field. */
export function isValidRepsText(value: string): boolean {
  return /^\d*$/.test(value);
}

/**
 * Applies one stepper step to the current raw repetition text.
 *
 * An empty value starts from the planned minimum when increasing and from one
 * repetition below it when decreasing. Malformed values use the same planned
 * reference so the control always recovers to a non-negative integer. The
 * minimum is zero, which records an attempted set that was not completed.
 */
export function stepReps(
  current: string,
  delta: -1 | 1,
  plannedMin: number,
): string {
  const minimum = Math.max(0, Math.trunc(plannedMin));
  const trimmed = current.trim();

  if (!/^\d+$/.test(trimmed)) {
    return String(delta > 0 ? minimum : Math.max(0, minimum - 1));
  }

  return String(Math.max(0, Number(trimmed) + delta));
}
