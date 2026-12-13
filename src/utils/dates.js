const DAY_MS = 86_400_000;
const DEFAULT_TZ = 'America/New_York';

function safeTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return timeZone;
  } catch {
    return DEFAULT_TZ;
  }
}

// Calendar date ("YYYY-MM-DD") of `date` as seen in `timeZone`.
function dateKey(date = new Date(), timeZone = DEFAULT_TZ) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeTimeZone(timeZone),
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date(date));
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function keyToUtc(key) {
  const [year, month, day] = key.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

function daysBetween(fromKey, toKey) {
  return Math.round((keyToUtc(toKey) - keyToUtc(fromKey)) / DAY_MS);
}

function addDays(key, days) {
  return new Date(keyToUtc(key) + days * DAY_MS).toISOString().slice(0, 10);
}

// ISO-8601 week ("2026-W50") containing the given calendar date key.
function isoWeek(key) {
  const date = new Date(keyToUtc(key));
  const dayNumber = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNumber);
  const yearStart = Date.UTC(date.getUTCFullYear(), 0, 1);
  const week = Math.ceil(((date - yearStart) / DAY_MS + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function currentWeek(timeZone = DEFAULT_TZ, now = new Date()) {
  return isoWeek(dateKey(now, timeZone));
}

module.exports = { DEFAULT_TZ, addDays, currentWeek, dateKey, daysBetween, isoWeek };
