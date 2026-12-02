import { describe, expect, it } from '@jest/globals';

import type { DateOnly } from '../../domain/routines';
import { formatWeekRange } from './format';

describe('formatWeekRange', () => {
  it('formats a same-month week and normalizes any day to its Monday', () => {
    expect(formatWeekRange('2026-10-19')).toBe(
      '19 – 25 de octubre de 2026',
    );
    expect(formatWeekRange('2026-10-21')).toBe(
      '19 – 25 de octubre de 2026',
    );
    expect(formatWeekRange('2026-10-25')).toBe(
      '19 – 25 de octubre de 2026',
    );
  });

  it('formats a week that crosses a month boundary', () => {
    expect(formatWeekRange('2026-10-28')).toBe(
      '26 de octubre – 1 de noviembre de 2026',
    );
  });

  it('formats a week that crosses a year boundary', () => {
    expect(formatWeekRange('2026-12-31')).toBe(
      '28 de diciembre de 2026 – 3 de enero de 2027',
    );
  });

  it('formats a week that contains a leap day', () => {
    expect(formatWeekRange('2028-02-29')).toBe(
      '28 de febrero – 5 de marzo de 2028',
    );
  });

  it('rejects an invalid date-only value', () => {
    expect(() => formatWeekRange('2026-02-30' as DateOnly)).toThrow(
      'Invalid date-only value.',
    );
  });
});
