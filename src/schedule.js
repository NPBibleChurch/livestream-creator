import { DateTime } from "luxon";

/**
 * Returns the next upcoming Sunday at the given local start time, in the given timezone.
 * If today IS Sunday, rolls to next week rather than returning a same-day time
 * (this script is meant to run days ahead of the service, not on the day itself).
 */
export function nextSunday(timezone, startTime) {
  const [hour, minute] = startTime.split(":").map(Number);
  const now = DateTime.now().setZone(timezone);

  // Luxon weekday: Monday = 1 ... Sunday = 7
  const daysUntilSunday = (7 - now.weekday) % 7 || 7;

  return now
    .plus({ days: daysUntilSunday })
    .set({ hour, minute, second: 0, millisecond: 0 });
}

export function formatTitleDate(dateTime) {
  return dateTime.toFormat("LLLL d, yyyy");
}

export function applyTemplate(template, dateTime) {
  return template.replace("{date}", formatTitleDate(dateTime));
}
