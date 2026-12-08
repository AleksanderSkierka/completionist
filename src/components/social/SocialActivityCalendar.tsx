import { useEffect, useMemo, useState } from "react";

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Trophy,
  Flame,
  Lock,
} from "lucide-react";

import { useSettings } from "../../hooks/useSettings";

import {
  readSocialActivity,
} from "../../services/socialProfileService";

import type {
  SocialReadResult,
} from "../../services/socialProfileService";

import type {
  SocialActivityDay,
} from "../../types/social";

import {
  getDayKey,
  getActivityLevel,
  getCalendarSummary,
} from "../../utils/activityUtils";

import type {
  CalendarPeriod,
} from "../../utils/activityUtils";

const MONTHS = [
  "Sty", "Lut", "Mar", "Kwi",
  "Maj", "Cze", "Lip", "Sie",
  "Wrz", "Paź", "Lis", "Gru",
];

const WEEKDAYS = [
  "Pon", "Wt", "Śr", "Czw",
  "Pt", "Sob", "Nd",
];

function formatDate(date: string) {
  return new Date(
    `${date}T12:00:00`
  ).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function buildCalendar(
  activity: SocialActivityDay[],
  period: CalendarPeriod
) {
  const now = new Date();
  const todayKey = getDayKey(now);

  const start = period === "rolling"
    ? new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - 364
      )
    : new Date(period, 0, 1);

  const end = period === "rolling"
    ? new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      )
    : new Date(period, 11, 31);

  const counts = new Map(
    activity.map(day => [
      day.date,
      day.count,
    ])
  );

  const days = [];

  const cursor = new Date(start);

  while (cursor <= end) {
    const date = getDayKey(cursor);

    const count = date <= todayKey
      ? counts.get(date) ?? 0
      : 0;

    days.push({
      date,
      count,
      level: getActivityLevel(count),
      future: date > todayKey,
    });

    cursor.setDate(cursor.getDate() + 1);
  }

  return {
    days,
    offset: (start.getDay() + 6) % 7,
  };
}

function ActivityCalendar({
  activity,
}: {
  activity: SocialActivityDay[];
}) {
  const { settings } = useSettings();

  const currentYear = new Date().getFullYear();

  const [period, setPeriod] =
    useState<CalendarPeriod>(
      settings.activity.defaultPeriod === "year"
        ? currentYear
        : "rolling"
    );

  const [selectedDate, setSelectedDate] =
    useState<string | null>(null);

  const years = useMemo(() => {
    const earliestYear = activity.reduce(
      (earliest, day) => {
        const year = Number(
          day.date.slice(0, 4)
        );

        return Number.isInteger(year) &&
          year >= 1900 &&
          year <= currentYear
          ? Math.min(earliest, year)
          : earliest;
      },
      currentYear
    );

    return Array.from(
      {
        length:
          currentYear - earliestYear + 1,
      },
      (_, index) => currentYear - index
    );
  }, [activity, currentYear]);

  const { days, offset } = useMemo(
    () => buildCalendar(activity, period),
    [activity, period]
  );

  const summary = getCalendarSummary(days);

  const columns = Math.ceil(
    (days.length + offset) / 7
  );

  const monthLabels = useMemo(() => {
    const labels: {
      month: string;
      column: number;
    }[] = [];

    days.forEach((day, index) => {
      const month = Number(
        day.date.slice(5, 7)
      );

      const dayNumber = Number(
        day.date.slice(8, 10)
      );

      if (index === 0 || dayNumber === 1) {
        labels.push({
          month: MONTHS[month - 1],
          column:
            Math.floor((index + offset) / 7) + 1,
        });
      }
    });

    return labels;
  }, [days, offset]);

  const selectedDay = days.find(
    day => day.date === selectedDate
  );

  function changePeriod(
    nextPeriod: CalendarPeriod
  ) {
    setPeriod(nextPeriod);
    setSelectedDate(null);
  }

  const yearIndex =
    typeof period === "number"
      ? years.indexOf(period)
      : -1;

  return (
    <div className="social-activity">
      <div className="social-activity-toolbar">
        <h2>Aktywność gracza</h2>

        <div className="social-activity-navigation">
          <button
            type="button"
            className="friends-button"
            aria-label="Poprzedni rok"
            disabled={
              yearIndex >= years.length - 1
            }
            onClick={() =>
              changePeriod(
                period === "rolling"
                  ? currentYear
                  : years[yearIndex + 1]
              )
            }
          >
            <ChevronLeft size={17} />
          </button>

          <select
            aria-label="Okres aktywności"
            value={period}
            onChange={event =>
              changePeriod(
                event.target.value === "rolling"
                  ? "rolling"
                  : Number(event.target.value)
              )
            }
          >
            <option value="rolling">
              Ostatnie 365 dni
            </option>

            {years.map(year => (
              <option
                key={year}
                value={year}
              >
                {year}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="friends-button"
            aria-label="Następny rok"
            disabled={period === "rolling"}
            onClick={() =>
              changePeriod(
                yearIndex <= 0
                  ? "rolling"
                  : years[yearIndex - 1]
              )
            }
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div className="social-activity-summary">
        <div>
          <Trophy size={21} />
          <strong>{summary.total}</strong>
          <span>Zdobyte osiągnięcia</span>
        </div>

        <div>
          <CalendarDays size={21} />
          <strong>{summary.activeDays}</strong>
          <span>Aktywne dni</span>
        </div>

        <div>
          <Flame size={21} />
          <strong>{summary.bestDay}</strong>
          <span>Najlepszy dzień</span>
        </div>
      </div>

      <div className="social-calendar-scroll">
        <div className="social-calendar-layout">
          <div className="social-calendar-weekdays">
            {WEEKDAYS.map(day => (
              <span key={day}>{day}</span>
            ))}
          </div>

          <div className="social-calendar-content">
            <div
              className="social-calendar-months"
              style={{
                gridTemplateColumns:
                  `repeat(${columns}, 13px)`,
              }}
            >
              {monthLabels.map(label => (
                <span
                  key={label.column}
                  style={{
                    gridColumn: label.column,
                  }}
                >
                  {label.month}
                </span>
              ))}
            </div>

            <div
              className="social-calendar-grid"
              style={{
                gridTemplateColumns:
                  `repeat(${columns}, 13px)`,
              }}
            >
              {Array.from(
                { length: offset },
                (_, index) => (
                  <span
                    key={`offset-${index}`}
                  />
                )
              )}

              {days.map(day => (
                <button
                  key={day.date}
                  type="button"
                  className={[
                    "social-calendar-day",
                    `level-${day.level}`,
                    day.date === selectedDate
                      ? "selected"
                      : "",
                    day.future ? "future" : "",
                  ].filter(Boolean).join(" ")}
                  disabled={day.future}
                  title={
                    `${formatDate(day.date)}: ` +
                    `${day.count} osiągnięć`
                  }
                  aria-label={
                    `${formatDate(day.date)}: ` +
                    `${day.count} osiągnięć`
                  }
                  aria-pressed={
                    day.date === selectedDate
                  }
                  onClick={() =>
                    setSelectedDate(day.date)
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="social-calendar-legend">
        <span>Mniej</span>

        {[0, 1, 2, 3, 4].map(level => (
          <span
            key={level}
            className={
              `social-calendar-day level-${level}`
            }
          />
        ))}

        <span>Więcej</span>
      </div>

      {selectedDay && (
        <div className="social-calendar-selection">
          <CalendarDays size={21} />

          <div>
            <strong>
              {formatDate(selectedDay.date)}
            </strong>

            <span>
              Liczba zdobytych osiągnięć:{" "}
              {selectedDay.count}
            </span>
          </div>
        </div>
      )}

      {summary.total === 0 && (
        <p className="friends-muted">
          Brak aktywności w wybranym okresie.
        </p>
      )}
    </div>
  );
}

function ActivitySession({
  userId,
}: {
  userId: string;
}) {
  const [result, setResult] =
    useState<
      SocialReadResult<SocialActivityDay[]> | null
    >(null);

  useEffect(() => {
    let active = true;

    void readSocialActivity(userId).then(
      response => {
        if (active) {
          setResult(response);
        }
      }
    );

    return () => {
      active = false;
    };
  }, [userId]);

  if (!result) {
    return (
      <p className="friends-muted">
        Ładowanie aktywności...
      </p>
    );
  }

  if (result.status === "private") {
    return (
      <div className="social-section-message">
        <Lock size={30} />

        <p>
          Użytkownik nie udostępnia
          swojej aktywności.
        </p>
      </div>
    );
  }

  if (result.status !== "available") {
    return (
      <div className="social-section-message">
        <p>
          Nie udało się pobrać aktywności.
        </p>
      </div>
    );
  }

  return (
    <ActivityCalendar activity={result.data} />
  );
}

export default function SocialActivityCalendar({
  userId,
}: {
  userId: string;
}) {
  return (
    <ActivitySession
      key={userId}
      userId={userId}
    />
  );
}