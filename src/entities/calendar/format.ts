import {
  endOfWeek,
  isoWeekdayOf,
  parseDateOnly,
  startOfWeek,
  type DateOnly,
} from "../../domain/routines";
import { WEEKDAY_OPTIONS } from "../routine/format";

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

/** Formats a calendar month as `octubre de 2026`. */
export function formatMonthYear(year: number, month: number): string {
  const monthName = MONTH_NAMES[month - 1];
  if (monthName === undefined) {
    throw new Error("Invalid calendar month.");
  }

  return `${monthName} de ${year}`;
}

/** Formats a date as `lunes, 19 de octubre`. */
export function formatLongDate(date: DateOnly): string {
  const parsed = parseDateOnly(date);
  if (parsed === null) {
    throw new Error("Invalid date-only value.");
  }

  return `${WEEKDAY_OPTIONS[isoWeekdayOf(date) - 1].long}, ${parsed.day} de ${
    MONTH_NAMES[parsed.month - 1]
  }`;
}

/** Formats a date as `lunes, 19 de octubre de 2026`. */
export function formatFullDate(date: DateOnly): string {
  const parsed = parseDateOnly(date);
  if (parsed === null) {
    throw new Error("Invalid date-only value.");
  }

  return `${formatLongDate(date)} de ${parsed.year}`;
}

/**
 * Formats the Monday–Sunday week containing `date`.
 *
 * Same-month weeks read `19 – 25 de octubre de 2026`, cross-month weeks read
 * `26 de octubre – 1 de noviembre de 2026` and cross-year weeks repeat both
 * years. The date is normalized to its Monday, so any day of the week can be
 * passed.
 */
export function formatWeekRange(date: DateOnly): string {
  const start = parseDateOnly(startOfWeek(date));
  const end = parseDateOnly(endOfWeek(date));
  if (start === null || end === null) {
    throw new Error("Invalid date-only value.");
  }

  if (start.year !== end.year) {
    return `${start.day} de ${MONTH_NAMES[start.month - 1]} de ${
      start.year
    } – ${end.day} de ${MONTH_NAMES[end.month - 1]} de ${end.year}`;
  }

  if (start.month !== end.month) {
    return `${start.day} de ${MONTH_NAMES[start.month - 1]} – ${
      end.day
    } de ${MONTH_NAMES[end.month - 1]} de ${end.year}`;
  }

  return `${start.day} – ${end.day} de ${
    MONTH_NAMES[end.month - 1]
  } de ${end.year}`;
}
