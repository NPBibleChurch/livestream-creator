import { DateTime } from "luxon";

// Luxon weekday: Monday = 1 ... Sunday = 7
const WEEKDAYS = {
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
  sunday: 7,
};

/**
 * Returns the next upcoming occurrence of the given day of week at the given local
 * start time, in the given timezone. If today already matches, rolls to next week
 * rather than returning a same-day time (this script is meant to run days ahead of
 * the service, not on the day itself).
 */
export function nextServiceDay(timezone, startTime, dayOfWeek) {
  const targetWeekday = WEEKDAYS[dayOfWeek.toLowerCase()];
  if (!targetWeekday) {
    throw new Error(`Invalid DAY_OF_WEEK "${dayOfWeek}" — must be one of: ${Object.keys(WEEKDAYS).join(", ")}`);
  }

  const [hour, minute] = startTime.split(":").map(Number);
  const now = DateTime.now().setZone(timezone);

  const daysUntilTarget = (targetWeekday - now.weekday + 7) % 7 || 7;

  return now
    .plus({ days: daysUntilTarget })
    .set({ hour, minute, second: 0, millisecond: 0 });
}

export function formatTitleDate(dateTime) {
  return dateTime.toFormat("LLLL d, yyyy");
}

export function applyTemplate(template, dateTime) {
  return template.replace("{date}", formatTitleDate(dateTime));
}
