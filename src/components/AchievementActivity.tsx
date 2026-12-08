import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import ActivityDayDetails from "./ActivityDayDetails";

import { Link } from "react-router-dom";

import {
  CalendarDays,
  CalendarCheck,
  Flame,
  Zap,
  Trophy,
  Target,
  TrendingUp,
  History,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  BarChart3,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import type { Game } from "../types";

import {
  ACTIVITY_RANGES,
  getActivityEntries,
  getActivityEntriesByDay,
  getActivityCalendar,
  getAvailableActivityYears,
  getCalendarSummary,
  getDayKey,
  getActivityRecords,
  getActivityChart,
  filterActivityEntries,
  formatActivityDate,
  parseDayKey,
} from "../utils/activityUtils";

import type {
  ActivityRange,
  CalendarPeriod,
  ActivityDay,
  ActivityEntry,
} from "../utils/activityUtils";

import {
  getRarityPercent,
} from "../utils/achievementFilters";

import {
  getSafeUrl,
} from "../utils/achievementUtils";

import { useSettings } from "../hooks/useSettings";

import "../styles/activity.css";

interface Props {
  games: Game[];
}

const COLORS = [
  "#192b3c",
  "#294b39",
  "#3c7548",
  "#639d4d",
  "#91ba54",
];

const tooltipStyle = {
  backgroundColor: "#172635",
  border: "1px solid #354e65",
  borderRadius: "8px",
  color: "#e4edf5",
  fontSize: "12px",
};

const numberFormatter =
  new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 2,
  });

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatDay(key: string) {
  return new Intl.DateTimeFormat("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(parseDayKey(key));
}

function formatMonth(key: string) {
  return new Intl.DateTimeFormat("pl-PL", {
    month: "long",
    year: "numeric",
  }).format(parseDayKey(`${key}-01`));
}

function formatDays(value: number) {
  return `${value} ${value === 1 ? "dzień" : "dni"}`;
}

interface ActivityHoverState {
  date: string;
  x: number;
  y: number;
}

function ActivityCalendar({
  days,
  entries,
  period,
  years,
  onPeriodChange,
}: {
  days: ActivityDay[];
  entries: ActivityEntry[];
  period: CalendarPeriod;
  years: number[];
  onPeriodChange: (period: CalendarPeriod) => void;
}) {
  const [selectedDate, setSelectedDate] =
    useState<string | null>(null);

  const [hoveredDay, setHoveredDay] =
    useState<ActivityHoverState | null>(null);

  const entriesByDay = useMemo(
    () => getActivityEntriesByDay(entries),
    [entries]
  );

  useEffect(() => {
    if (!hoveredDay) return;

    const hidePreview = () => setHoveredDay(null);
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") hidePreview();
    };

    window.addEventListener("scroll", hidePreview, true);
    window.addEventListener("resize", hidePreview);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", hidePreview, true);
      window.removeEventListener("resize", hidePreview);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [hoveredDay]);

  function showPreview(date: string, element: HTMLButtonElement) {
    const rect = element.getBoundingClientRect();
    const tooltipWidth = Math.min(340, window.innerWidth - 24);
    const x = Math.max(12, Math.min(rect.left, window.innerWidth - tooltipWidth - 12));
    setHoveredDay({ date, x, y: rect.bottom + 12 });
  }

  const firstDay = days[0];

  const offset = firstDay
    ? (parseDayKey(firstDay.date).getDay() + 6) % 7
    : 0;

  const cells: (ActivityDay | null)[] = [
    ...Array.from(
      { length: offset },
      () => null
    ),
    ...days,
  ];

  const weeks = Math.ceil(
    cells.length / 7
  );

  const months: {
    label: string;
    column: number;
  }[] = [];

  let previousMonth = "";

  cells.forEach((day, index) => {
    if (!day) return;

    const month = day.date.slice(0, 7);

    if (month !== previousMonth) {
      months.push({
        label: new Intl.DateTimeFormat(
          "pl-PL",
          { month: "short" }
        ).format(parseDayKey(day.date)),

        column: Math.floor(index / 7) + 1,
      });

      previousMonth = month;
    }
  });

  const selected = days.find(
    (day) => day.date === selectedDate
  );

  const summary = getCalendarSummary(days);

  const currentYear = new Date().getFullYear();

  const todayKey = getDayKey(new Date());

  const earliestYear =
    years[years.length - 1] ?? currentYear;

  const canGoBack =
    period === "rolling"
      ? true
      : period > earliestYear;

  const canGoForward =
    period !== "rolling" && period < currentYear;

  function changePeriod(next: CalendarPeriod) {
    setSelectedDate(null);
    setHoveredDay(null);
    onPeriodChange(next);
  }

  return (
    <section className="statistics-panel">
      <div className="statistics-panel-heading">
        <div>
          <h2>Kalendarz aktywności</h2>

          <p>
            {formatNumber(summary.total)} osiągnięć{" "}
            {period === "rolling"
              ? "zdobytych w ostatnich 365 dniach"
              : `zdobytych w ${period} roku`}
          </p>
        </div>

        <CalendarDays
          className="statistics-panel-icon"
          size={22}
        />
      </div>

      <div className="activity-calendar-toolbar">
        <div className="activity-calendar-period">
          <button
            type="button"
            aria-label="Poprzedni rok"
            title="Poprzedni rok"
            disabled={!canGoBack}
            onClick={() =>
              changePeriod(
                period === "rolling"
                  ? currentYear
                  : period - 1
              )
            }
          >
            <ChevronLeft size={18} />
          </button>

          <select
            aria-label="Okres kalendarza aktywności"
            value={String(period)}
            onChange={(event) => {
              const value = event.target.value;

              changePeriod(
                value === "rolling"
                  ? "rolling"
                  : Number(value)
              );
            }}
          >
            <option value="rolling">
              Ostatnie 365 dni
            </option>

            {years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button
            type="button"
            aria-label="Następny rok"
            title="Następny rok"
            disabled={!canGoForward}
            onClick={() => {
              if (period !== "rolling") {
                changePeriod(period + 1);
              }
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <span className="activity-calendar-period-label">
          {period === "rolling"
            ? "Ruchomy okres"
            : `1 stycznia – 31 grudnia ${period}`}
        </span>
      </div>

      <div className="activity-calendar-summary">
        <div className="activity-calendar-summary-item">
          <Trophy size={19} />

          <div>
            <span>Zdobyte osiągnięcia</span>
            <strong>
              {formatNumber(summary.total)}
            </strong>
          </div>
        </div>

        <div className="activity-calendar-summary-item">
          <CalendarCheck size={19} />

          <div>
            <span>Aktywne dni</span>
            <strong>
              {formatNumber(summary.activeDays)}
            </strong>
          </div>
        </div>

        <div className="activity-calendar-summary-item">
          <Zap size={19} />

          <div>
            <span>Najlepszy dzień</span>
            <strong>
              {formatNumber(summary.bestDay)}
            </strong>
          </div>
        </div>
      </div>

      <div className="activity-calendar-scroll">
        <div className="activity-calendar-layout">
          <div className="activity-calendar-weekdays">
            <span>Pon</span>
            <span />
            <span>Śr</span>
            <span />
            <span>Pt</span>
            <span />
            <span />
          </div>

          <div className="activity-calendar-content">
            <div
              className="activity-calendar-months"
              style={{
                gridTemplateColumns:
                  `repeat(${weeks}, var(--activity-cell))`,
              }}
            >
              {months.map((month, index) => (
                <span
                  key={`${month.column}-${index}`}
                  style={{
                    gridColumn: month.column,
                  }}
                >
                  {month.label}
                </span>
              ))}
            </div>

            <div
              className="activity-calendar-grid"
              style={{
                gridTemplateColumns:
                  `repeat(${weeks}, var(--activity-cell))`,
              }}
            >
              {cells.map((day, index) => {
                if (!day) {
                  return (
                    <span
                      key={`empty-${index}`}
                      className="activity-calendar-blank"
                    />
                  );
                }

                if (day.date > todayKey) {
                  return (
                    <span
                      key={day.date}
                      className="activity-calendar-blank activity-calendar-future"
                      title={`${formatDay(day.date)} – przyszła data`}
                    />
                  );
                }

                const description =
                  `${formatDay(day.date)}: ${day.count} osiągnięć`;

                return (
                  <button
                    key={day.date}
                    type="button"
                    className={
                      `activity-calendar-cell ${
                        selectedDate === day.date
                          ? "selected"
                          : ""
                      }`
                    }
                    style={{
                      backgroundColor:
                        COLORS[day.level],
                    }}
                    aria-label={description}
                    aria-pressed={
                      selectedDate === day.date
                    }
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") {
                        showPreview(day.date, event.currentTarget);
                      }
                    }}
                    onPointerLeave={() => setHoveredDay(null)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(":focus-visible")) {
                        showPreview(day.date, event.currentTarget);
                      }
                    }}
                    onBlur={() => setHoveredDay(null)}
                    onClick={() => {
                      setHoveredDay(null);
                      setSelectedDate((previous) =>
                        previous === day.date ? null : day.date
                      );
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="activity-calendar-footer">
        <span>
          {selected
            ? `${formatDay(selected.date)} · Zdobyte: ${selected.count}`
            : "Najedź lub wybierz dzień, aby zobaczyć szczegóły"}
        </span>

        <div className="activity-calendar-legend">
          <span>Mniej</span>

          {COLORS.map((color, index) => (
            <i
              key={color}
              style={{
                backgroundColor: color,
              }}
              title={
                [
                  "0 osiągnięć",
                  "1–2 osiągnięcia",
                  "3–5 osiągnięć",
                  "6–10 osiągnięć",
                  "11+ osiągnięć",
                ][index]
              }
            />
          ))}

          <span>Więcej</span>
        </div>
      </div>
      {selected && (
        <ActivityDayDetails
          date={selected.date}
          entries={entriesByDay.get(selected.date) ?? []}
          onClose={() => setSelectedDate(null)}
        />
      )}

      {hoveredDay &&
        days.some((day) => day.date === hoveredDay.date) &&
        createPortal(
          <div
            className="activity-calendar-tooltip"
            role="tooltip"
            style={{
              left: hoveredDay.x,
              top: Math.min(hoveredDay.y, Math.max(12, window.innerHeight - 420)),
            }}
          >
            <ActivityDayDetails
              date={hoveredDay.date}
              entries={entriesByDay.get(hoveredDay.date) ?? []}
              preview
            />
          </div>,
          document.body
        )}
    </section>
  );
}

export default function AchievementActivity({
  games,
}: Props) {
  const { settings } = useSettings();

  const [calendarOverride, setCalendarOverride] =
    useState<CalendarPeriod | null>(null);

  const currentYear = new Date().getFullYear();

  const availableYears = useMemo(
    () => getAvailableActivityYears(
      getActivityEntries(games)
    ),
    [games]
  );

  const requestedPeriod =
    calendarOverride ??
    (settings.activity.defaultPeriod === "year"
      ? currentYear
      : "rolling");

  const calendarPeriod =
    requestedPeriod === "rolling" ||
    availableYears.includes(requestedPeriod)
      ? requestedPeriod
      : currentYear;

  const [range, setRange] =
    useState<ActivityRange>("30");

  const [gameId, setGameId] =
    useState("all");

  const [historyLimit, setHistoryLimit] =
    useState(10);

  const selectedGameId =
    games.some((game) => game.id === gameId)
      ? gameId
      : "all";

  const selectedGames = useMemo(
    () =>
      selectedGameId === "all"
        ? games
        : games.filter(
            (game) =>
              game.id === selectedGameId
          ),
    [games, selectedGameId]
  );

  const data = useMemo(() => {
    const now = new Date();

    const entries =
      getActivityEntries(
        selectedGames,
        now
      );

    const completed = selectedGames.reduce(
      (sum, game) =>
        sum +
        game.achievements.filter(
          (achievement) =>
            achievement.completed
        ).length,
      0
    );

    return {
      entries,

      calendar: getActivityCalendar(
        entries,
        now,
        calendarPeriod
      ),

      records: getActivityRecords(
        entries,
        now
      ),

      history: filterActivityEntries(
        entries,
        range,
        now
      ),

      chart: getActivityChart(
        entries,
        range,
        now
      ),

      missingDates:
        completed - entries.length,
    };
  }, [selectedGames, range, calendarPeriod]);

  const { records } = data;

  const metrics = [
    {
      title: "Aktualna seria",
      value: formatDays(
        records.currentStreak
      ),
      description:
        "Kolejne aktywne dni",
      icon: <Flame size={22} />,
      color: "#e8bd68",
    },
    {
      title: "Najdłuższa seria",
      value: formatDays(
        records.longestStreak
      ),
      description:
        "Twój rekord aktywności",
      icon: <Zap size={22} />,
      color: "#b49ae8",
    },
    {
      title: "Najlepszy dzień",
      value: records.bestDay?.[1] ?? 0,
      description: records.bestDay
        ? formatDay(records.bestDay[0])
        : "Brak aktywności",
      icon: <Trophy size={22} />,
      color: "#e8bd68",
    },
    {
      title: "Najlepszy miesiąc",
      value: records.bestMonth?.[1] ?? 0,
      description: records.bestMonth
        ? formatMonth(records.bestMonth[0])
        : "Brak aktywności",
      icon: <CalendarDays size={22} />,
      color: "#66c0f4",
    },
    {
      title: "Zdobyte dzisiaj",
      value: records.completedToday,
      description:
        "Osiągnięcia z dzisiejszego dnia",
      icon: <Target size={22} />,
      color: "#91ba54",
    },
    {
      title: "Aktywne dni",
      value: records.activeDaysLastYear,
      description:
        "W ostatnich 365 dniach",
      icon: <CalendarCheck size={22} />,
      color: "#56c9c1",
    },
  ];

  return (
    <div className="activity-page">
      <div className="activity-controls">
        <div className="activity-controls-heading">
          <Filter size={18} />

          <div>
            <strong>Filtry aktywności</strong>

            <span>
              Wybierz grę i zakres historii
            </span>
          </div>
        </div>

        <div className="activity-controls-fields">
          <select
            value={selectedGameId}
            aria-label="Wybierz grę"
            onChange={(event) => {
              setGameId(event.target.value);
              setHistoryLimit(10);
            }}
          >
            <option value="all">
              Wszystkie gry
            </option>

            {games.map((game) => (
              <option
                key={game.id}
                value={game.id}
              >
                {game.title}
              </option>
            ))}
          </select>

          <div className="activity-range-selector">
            {ACTIVITY_RANGES.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={
                  range === item.value
                }
                className={
                  range === item.value
                    ? "active"
                    : ""
                }
                onClick={() => {
                  setRange(item.value);
                  setHistoryLimit(10);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="activity-section-label">
        <h2>Rekordy aktywności</h2>

        <span>
          Cały okres dla wybranych gier
        </span>
      </div>

      <div className="activity-metrics-grid">
        {metrics.map((metric) => (
          <article
            className="statistics-metric"
            key={metric.title}
          >
            <div className="statistics-metric-heading">
              <span>{metric.title}</span>

              <div
                className="statistics-metric-icon"
                style={{
                  color: metric.color,
                }}
              >
                {metric.icon}
              </div>
            </div>

            <strong
              className="statistics-metric-value"
              style={{
                color: metric.color,
              }}
            >
              {metric.value}
            </strong>

            <span className="statistics-metric-description">
              {metric.description}
            </span>
          </article>
        ))}
      </div>

      <ActivityCalendar
        key={JSON.stringify([
          selectedGameId,
          selectedGames.map((game) => game.id),
          calendarPeriod,
        ])}
        days={data.calendar}
        entries={data.entries}
        period={calendarPeriod}
        years={availableYears}
        onPeriodChange={setCalendarOverride}
      />

      <section className="statistics-panel">
        <div className="statistics-panel-heading">
          <div>
            <h2>Zdobywane osiągnięcia</h2>

            <p>
              {formatNumber(data.history.length)}
              {" "}osiągnięć w wybranym okresie
            </p>
          </div>

          <BarChart3
            size={22}
            className="statistics-panel-icon"
          />
        </div>

        <div className="activity-chart">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <BarChart
              data={data.chart}
              margin={{
                top: 10,
                right: 10,
                bottom: 10,
                left: 0,
              }}
            >
              <CartesianGrid
                stroke="#354e65"
                strokeDasharray="3 4"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                stroke="#9ab3c9"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />

              <YAxis
                stroke="#9ab3c9"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={40}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{
                  color: "#e4edf5",
                }}
                cursor={{
                  fill: "#ffffff08",
                }}
              />

              <Bar
                dataKey="count"
                name="Zdobyte osiągnięcia"
                fill="#66c0f4"
                radius={[4, 4, 0, 0]}
                maxBarSize={38}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="statistics-panel">
        <div className="statistics-panel-heading">
          <div>
            <h2>Skumulowany postęp</h2>

            <p>
              Łączna liczba zdobytych osiągnięć
              z zapisaną datą
            </p>
          </div>

          <TrendingUp
            size={22}
            className="statistics-panel-icon"
          />
        </div>

        <div className="activity-chart">
          <ResponsiveContainer
            width="100%"
            height="100%"
          >
            <AreaChart
              data={data.chart}
              margin={{
                top: 10,
                right: 10,
                bottom: 10,
                left: 0,
              }}
            >
              <defs>
                <linearGradient
                  id="activityProgressGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="5%"
                    stopColor="#91ba54"
                    stopOpacity={0.35}
                  />

                  <stop
                    offset="95%"
                    stopColor="#91ba54"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="#354e65"
                strokeDasharray="3 4"
                vertical={false}
              />

              <XAxis
                dataKey="label"
                stroke="#9ab3c9"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />

              <YAxis
                stroke="#9ab3c9"
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
                width={40}
              />

              <Tooltip
                contentStyle={tooltipStyle}
                itemStyle={{
                  color: "#e4edf5",
                }}
              />

              <Area
                type="monotone"
                dataKey="cumulative"
                name="Łącznie zdobyte"
                stroke="#91ba54"
                strokeWidth={2}
                fill="url(#activityProgressGradient)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="statistics-panel">
        <div className="statistics-panel-heading">
          <div>
            <h2>Historia osiągnięć</h2>

            <p>
              Najnowsze zdobyte osiągnięcia
              w wybranym okresie
            </p>
          </div>

          <History
            size={22}
            className="statistics-panel-icon"
          />
        </div>

        {data.history.length === 0 ? (
          <div className="statistics-empty">
            <History size={32} />

            <p>
              Brak zdobytych osiągnięć
              w wybranym okresie.
            </p>
          </div>
        ) : (
          <>
            <div className="activity-history-list">
              {data.history
                .slice(0, historyLimit)
                .map((entry) => {
                  const {
                    game,
                    achievement,
                  } = entry;

                  const rarity =
                    getRarityPercent(
                      achievement
                    );

                  const iconUrl = getSafeUrl(
                    achievement.iconUrl ||
                    achievement.steamIconUrl ||
                    ""
                  );

                  return (
                    <Link
                      key={
                        `${game.id}/${achievement.id}`
                      }
                      to={`/library/${game.id}`}
                      className="activity-history-item"
                    >
                      <div className="activity-history-icon">
                        {iconUrl ? (
                          <img
                            src={iconUrl}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <Trophy size={23} />
                        )}
                      </div>

                      <div className="activity-history-info">
                        <strong>
                          {achievement.name}
                        </strong>

                        <span>
                          {game.title}
                        </span>

                        <small>
                          {formatActivityDate(
                            entry.timestamp
                          )}
                        </small>
                      </div>

                      {rarity !== null && (
                        <span className="activity-history-rarity">
                          {formatNumber(rarity)}%
                        </span>
                      )}
                    </Link>
                  );
                })}
            </div>

            <div className="activity-history-footer">
              <span>
                Wyświetlono{" "}
                {Math.min(
                  historyLimit,
                  data.history.length
                )}{" "}
                z {data.history.length}
              </span>

              {historyLimit <
                data.history.length && (
                <button
                  type="button"
                  className="activity-load-more"
                  onClick={() =>
                    setHistoryLimit(
                      (previous) =>
                        previous + 10
                    )
                  }
                >
                  Pokaż więcej

                  <ChevronDown size={16} />
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {data.missingDates > 0 && (
        <div className="activity-notice">
          <Info size={19} />

          <p>
            Pominięto {data.missingDates}
            {" "}zdobytych osiągnięć bez
            prawidłowej daty zdobycia.
            Nadal są one uwzględniane
            w ogólnych statystykach.
          </p>
        </div>
      )}

      <div className="statistics-bottom-note">
        <Info size={17} />

        Historia jest obliczana na podstawie
        aktualnie zapisanych osiągnięć.
      </div>
    </div>
  );
}