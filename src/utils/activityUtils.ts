import type { Game } from "../types";

import {
  getCompletedTimestamp,
} from "./achievementFilters";

import {
  getAllAchievementItems,
} from "./statisticsUtils";

import type {
  AchievementItem,
} from "./achievementFilters";

export type ActivityRange =
  | "7"
  | "30"
  | "90"
  | "365"
  | "all";

export interface ActivityEntry
  extends AchievementItem {
  timestamp: number;
  dayKey: string;
}

export interface ActivityDay {
  date: string;
  count: number;
  level: number;
}

export type CalendarPeriod = "rolling" | number;

export interface ActivityChartPoint {
  label: string;
  count: number;
  cumulative: number;
}

export const ACTIVITY_RANGES: {
  value: ActivityRange;
  label: string;
}[] = [
  { value: "7", label: "7 dni" },
  { value: "30", label: "30 dni" },
  { value: "90", label: "90 dni" },
  { value: "365", label: "365 dni" },
  { value: "all", label: "Cały okres" },
];

export function getDayKey(date: Date): string {
  const year = date.getFullYear();

  const month = String(
    date.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    date.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [year, month, day] =
    key.split("-").map(Number);

  return new Date(year, month - 1, day);
}

function startOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
}

function addDays(
  date: Date,
  amount: number
): Date {
  const result = new Date(date);

  result.setDate(
    result.getDate() + amount
  );

  return result;
}

export function formatActivityDate(
  timestamp: number
): string {
  return new Intl.DateTimeFormat("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function getActivityEntries(
  games: Game[],
  now = new Date()
): ActivityEntry[] {
  return getAllAchievementItems(games)
    .flatMap((item) => {
      if (!item.achievement.completed) {
        return [];
      }

      const timestamp =
        getCompletedTimestamp(
          item.achievement
        );

      if (
        timestamp === null ||
        !Number.isFinite(timestamp) ||
        timestamp <= 0 ||
        timestamp > now.getTime()
      ) {
        return [];
      }

      return [
        {
          ...item,
          timestamp,
          dayKey: getDayKey(
            new Date(timestamp)
          ),
        },
      ];
    })
    .sort(
      (a, b) => b.timestamp - a.timestamp
    );
}

export function getRangeStart(
  range: ActivityRange,
  now = new Date()
): Date | null {
  if (range === "all") {
    return null;
  }

  return addDays(
    startOfDay(now),
    -(Number(range) - 1)
  );
}

export function filterActivityEntries(
  entries: ActivityEntry[],
  range: ActivityRange,
  now = new Date()
): ActivityEntry[] {
  const start = getRangeStart(range, now);

  return entries.filter(
    (entry) =>
      entry.timestamp <= now.getTime() &&
      (
        start === null ||
        entry.timestamp >= start.getTime()
      )
  );
}

export function getDailyActivity(
  entries: ActivityEntry[]
): Map<string, number> {
  const result = new Map<string, number>();

  for (const entry of entries) {
    result.set(
      entry.dayKey,
      (result.get(entry.dayKey) ?? 0) + 1
    );
  }

  return result;
}

export function getActivityLevel(
  count: number
): number {
  if (count === 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;

  return 4;
}

export function getAvailableActivityYears(
  entries: readonly ActivityEntry[],
  now = new Date()
): number[] {
  const currentYear = now.getFullYear();

  const earliestYear = entries.reduce(
    (earliest, entry) =>
      Math.min(
        earliest,
        new Date(entry.timestamp).getFullYear()
      ),
    currentYear
  );

  return Array.from(
    { length: currentYear - earliestYear + 1 },
    (_, index) => currentYear - index
  );
}

export function getActivityCalendar(
  entries: ActivityEntry[],
  now = new Date(),
  period: CalendarPeriod = "rolling"
): ActivityDay[] {
  const daily = getDailyActivity(entries);
  const today = startOfDay(now);

  const start =
    period === "rolling"
      ? addDays(today, -364)
      : new Date(period, 0, 1);

  const end =
    period === "rolling"
      ? today
      : new Date(period, 11, 31);

  const result: ActivityDay[] = [];

  for (
    let cursor = new Date(start);
    cursor <= end;
    cursor = addDays(cursor, 1)
  ) {
    const date = getDayKey(cursor);

    const count =
      cursor > today
        ? 0
        : daily.get(date) ?? 0;

    result.push({
      date,
      count,
      level: getActivityLevel(count),
    });
  }

  return result;
}

export function getCalendarSummary(
  days: readonly ActivityDay[]
) {
  return days.reduce(
    (summary, day) => ({
      total: summary.total + day.count,
      activeDays:
        summary.activeDays + (day.count > 0 ? 1 : 0),
      bestDay: Math.max(summary.bestDay, day.count),
    }),
    {
      total: 0,
      activeDays: 0,
      bestDay: 0,
    }
  );
}

export function getActivityRecords(
  entries: ActivityEntry[],
  now = new Date()
) {
  const daily = getDailyActivity(entries);

  const today = startOfDay(now);

  const todayKey = getDayKey(today);

  const yesterday = addDays(today, -1);

  const activeDays = [...daily.keys()].sort();

  let longestStreak = 0;
  let streak = 0;
  let previousDay: string | null = null;

  for (const day of activeDays) {
    const expectedPrevious = getDayKey(
      addDays(parseDayKey(day), -1)
    );

    if (previousDay === expectedPrevious) {
      streak += 1;
    } else {
      streak = 1;
    }

    longestStreak = Math.max(
      longestStreak,
      streak
    );

    previousDay = day;
  }

  let currentStreak = 0;

  let cursor = daily.has(todayKey)
    ? today
    : yesterday;

  while (daily.has(getDayKey(cursor))) {
    currentStreak += 1;

    cursor = addDays(cursor, -1);
  }

  const bestDay =
    [...daily.entries()].sort(
      (a, b) =>
        b[1] - a[1] ||
        b[0].localeCompare(a[0])
    )[0] ?? null;

  const monthly = new Map<string, number>();

  for (const entry of entries) {
    const month = entry.dayKey.slice(0, 7);

    monthly.set(
      month,
      (monthly.get(month) ?? 0) + 1
    );
  }

  const bestMonth =
    [...monthly.entries()].sort(
      (a, b) =>
        b[1] - a[1] ||
        b[0].localeCompare(a[0])
    )[0] ?? null;

  const yearStart = getDayKey(
    addDays(today, -364)
  );

  const activeDaysLastYear =
    activeDays.filter(
      (day) =>
        day >= yearStart &&
        day <= todayKey
    ).length;

  return {
    currentStreak,
    longestStreak,
    bestDay,
    bestMonth,
    activeDays: activeDays.length,
    activeDaysLastYear,
    completedToday: daily.get(todayKey) ?? 0,
    total: entries.length,
  };
}

export function getActivityChart(
  entries: ActivityEntry[],
  range: ActivityRange,
  now = new Date()
): ActivityChartPoint[] {
  const filtered = filterActivityEntries(
    entries,
    range,
    now
  );

  const daily = getDailyActivity(filtered);

  const today = startOfDay(now);

  const earliest = filtered.length > 0
    ? startOfDay(
        new Date(
          filtered[filtered.length - 1]
            .timestamp
        )
      )
    : today;

  const start =
    getRangeStart(range, now) ?? earliest;

  const points: ActivityChartPoint[] = [];

  // Osiągnięcia zdobyte przed początkiem
  // wybranego okresu stanowią punkt bazowy.
  let cumulative = entries.filter(
    (entry) =>
      entry.timestamp < start.getTime()
  ).length;

  const dailyMode =
    range === "7" || range === "30";

  const weeklyMode = range === "90";

  let cursor = new Date(start);

  while (cursor <= today) {
    let end: Date;
    let label: string;

    if (dailyMode) {
      end = addDays(cursor, 1);

      label = new Intl.DateTimeFormat(
        "pl-PL",
        {
          day: "numeric",
          month: "short",
        }
      ).format(cursor);
    } else if (weeklyMode) {
      end = addDays(cursor, 7);

      label = new Intl.DateTimeFormat(
        "pl-PL",
        {
          day: "numeric",
          month: "short",
        }
      ).format(cursor);
    } else {
      end = new Date(
        cursor.getFullYear(),
        cursor.getMonth() + 1,
        1
      );

      label = new Intl.DateTimeFormat(
        "pl-PL",
        {
          month: "short",
          year: "2-digit",
        }
      ).format(cursor);
    }

    let count = 0;

    for (
      let day = new Date(cursor);
      day < end && day <= today;
      day = addDays(day, 1)
    ) {
      count += daily.get(
        getDayKey(day)
      ) ?? 0;
    }

    cumulative += count;

    points.push({
      label,
      count,
      cumulative,
    });

    cursor = end;
  }

  return points;
}

export interface ActivityGameGroup {
  game: Game;
  entries: ActivityEntry[];
}

export function getActivityEntriesByDay(
  entries: readonly ActivityEntry[]
): Map<string, ActivityEntry[]> {
  const result = new Map<string, ActivityEntry[]>();

  for (const entry of entries) {
    const dayEntries = result.get(entry.dayKey);

    if (dayEntries) {
      dayEntries.push(entry);
    } else {
      result.set(entry.dayKey, [entry]);
    }
  }

  for (const dayEntries of result.values()) {
    dayEntries.sort(
      (a, b) => b.timestamp - a.timestamp
    );
  }

  return result;
}

export function groupActivityEntriesByGame(
  entries: readonly ActivityEntry[]
): ActivityGameGroup[] {
  const groups = new Map<string, ActivityGameGroup>();

  for (const entry of entries) {
    const existing = groups.get(entry.game.id);

    if (existing) {
      existing.entries.push(entry);
    } else {
      groups.set(entry.game.id, {
        game: entry.game,
        entries: [entry],
      });
    }
  }

  return [...groups.values()]
    .map((group) => ({
      ...group,
      entries: group.entries.sort(
        (a, b) => b.timestamp - a.timestamp
      ),
    }))
    .sort(
      (a, b) =>
        b.entries.length - a.entries.length ||
        a.game.title.localeCompare(
          b.game.title,
          "pl"
        )
    );
}

export function formatActivityTime(
  timestamp: number
): string {
  return new Intl.DateTimeFormat("pl-PL", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(timestamp));
}