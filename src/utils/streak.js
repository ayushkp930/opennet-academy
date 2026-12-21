/**
 * Pure local-timezone Daily Learning Streak helper.
 * Uses YYYY-MM-DD in the user's local timezone (safe for IST +05:30, UTC, US zones, etc.).
 */
export const EMPTY_STREAK = {
  current: 0,
  longest: 0,
  lastActiveDate: null,
  activeDates: [],
};

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateKey(daysOffset, date = new Date()) {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() + daysOffset);
  return getLocalDateKey(copy);
}

export function normalizeStreak(raw) {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_STREAK };
  const activeDates = Array.isArray(raw.activeDates)
    ? Array.from(new Set(raw.activeDates.filter((d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)))).sort().slice(-30)
    : [];
  return {
    current: Math.max(0, Number(raw.current) || 0),
    longest: Math.max(0, Number(raw.longest) || 0),
    lastActiveDate: typeof raw.lastActiveDate === 'string' ? raw.lastActiveDate : activeDates[activeDates.length - 1] || null,
    activeDates,
  };
}

/**
 * Records a meaningful learning event for today (slide view, quiz attempt, challenge pass).
 */
export function recordDailyActivity(prevStreak, date = new Date()) {
  const cur = normalizeStreak(prevStreak);
  const today = getLocalDateKey(date);
  const yesterday = getOffsetDateKey(-1, date);

  if (cur.lastActiveDate === today && cur.activeDates.includes(today)) {
    return cur;
  }

  let nextCurrent = 1;
  if (cur.lastActiveDate === today) {
    nextCurrent = Math.max(1, cur.current);
  } else if (cur.lastActiveDate === yesterday) {
    nextCurrent = Math.max(1, cur.current) + 1;
  }

  const nextDates = Array.from(new Set([...cur.activeDates, today])).sort().slice(-30);
  const nextLongest = Math.max(cur.longest, nextCurrent);

  return {
    current: nextCurrent,
    longest: nextLongest,
    lastActiveDate: today,
    activeDates: nextDates,
  };
}

/**
 * Computes live streak display state (streak resets to 0 visually if learner missed yesterday).
 */
export function getEffectiveStreak(rawStreak, date = new Date(), daysToShow = 14) {
  const cur = normalizeStreak(rawStreak);
  const today = getLocalDateKey(date);
  const yesterday = getOffsetDateKey(-1, date);
  const dateSet = new Set(cur.activeDates);

  const activeToday = cur.lastActiveDate === today || dateSet.has(today);
  const alive = cur.lastActiveDate === today || cur.lastActiveDate === yesterday;
  const current = alive ? cur.current : 0;

  const days = [];
  for (let offset = -(daysToShow - 1); offset <= 0; offset += 1) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    d.setDate(d.getDate() + offset);
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'narrow' });
    days.push({
      key,
      label,
      dayNum: d.getDate(),
      active: dateSet.has(key),
      isToday: offset === 0,
    });
  }

  return {
    current,
    longest: Math.max(cur.longest, current),
    activeToday,
    totalActiveDays: cur.activeDates.length,
    days,
  };
}
