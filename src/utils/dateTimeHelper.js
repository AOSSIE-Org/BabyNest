/**
 * Date and time helper utilities for BabyNest
 */

/**
 * Parses a time string in either 12-hour (e.g. "09:00 AM", "2:30 pm")
 * or 24-hour (e.g. "14:30", "09:00") format into normalized 24-hour {hours, minutes}.
 * Returns null if the format is invalid.
 */
export function parseTimeTo24Hour(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') {
    return null;
  }

  const trimmed = timeStr.trim();

  // 12-hour format e.g. "09:00 AM", "2:30pm", "11:15 AM", "12:00 PM", "12:30 AM"
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = parseInt(match12[2], 10);
    const meridian = match12[3].toUpperCase();

    if (hours < 1 || hours > 12 || minutes < 0 || minutes > 59) {
      return null;
    }

    if (meridian === 'PM' && hours < 12) {
      hours += 12;
    } else if (meridian === 'AM' && hours === 12) {
      hours = 0;
    }

    return {hours, minutes};
  }

  // 24-hour format e.g. "14:30", "09:00", "0:00"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = parseInt(match24[1], 10);
    const minutes = parseInt(match24[2], 10);

    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
      return null;
    }

    return {hours, minutes};
  }

  return null;
}

/**
 * Converts a time string (12-hour AM/PM or 24-hour) to total minutes from midnight.
 * Returns 0 if input is invalid or cannot be parsed.
 */
export function to_min(str) {
  const parsed = parseTimeTo24Hour(str);
  if (!parsed) {
    return 0;
  }
  return parsed.hours * 60 + parsed.minutes;
}
