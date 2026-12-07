import { describe, expect, it } from '@jest/globals';

import { isValidRepsText, stepReps } from './reps-input';

describe('isValidRepsText', () => {
  it('accepts empty text and digits only', () => {
    expect(isValidRepsText('')).toBe(true);
    expect(isValidRepsText('0')).toBe(true);
    expect(isValidRepsText('12')).toBe(true);
  });

  it('rejects decimals, signs, letters and whitespace', () => {
    expect(isValidRepsText('1.5')).toBe(false);
    expect(isValidRepsText('-2')).toBe(false);
    expect(isValidRepsText('+2')).toBe(false);
    expect(isValidRepsText('dos')).toBe(false);
    expect(isValidRepsText(' 12 ')).toBe(false);
  });
});

describe('stepReps', () => {
  it('starts at the planned minimum when increasing an empty value', () => {
    expect(stepReps('', 1, 8)).toBe('8');
  });

  it('starts one below the planned minimum when decreasing an empty value', () => {
    expect(stepReps('', -1, 8)).toBe('7');
  });

  it('never starts below zero repetitions', () => {
    expect(stepReps('', 1, 1)).toBe('1');
    expect(stepReps('', -1, 1)).toBe('0');
    expect(stepReps('', 1, 0)).toBe('0');
    expect(stepReps('', -1, 0)).toBe('0');
  });

  it('increments and decrements an existing value', () => {
    expect(stepReps('12', 1, 8)).toBe('13');
    expect(stepReps('12', -1, 8)).toBe('11');
  });

  it('allows decrementing to zero and never below it', () => {
    expect(stepReps('1', -1, 8)).toBe('0');
    expect(stepReps('0', -1, 8)).toBe('0');
    expect(stepReps('0', 1, 8)).toBe('1');
  });

  it('normalizes leading zeros while stepping', () => {
    expect(stepReps('007', 1, 8)).toBe('8');
    expect(stepReps('007', -1, 8)).toBe('6');
  });

  it('recovers malformed text from the planned reference', () => {
    expect(stepReps('1.5', 1, 8)).toBe('8');
    expect(stepReps('dos', -1, 8)).toBe('7');
    expect(stepReps('   ', 1, 10)).toBe('10');
  });
});
