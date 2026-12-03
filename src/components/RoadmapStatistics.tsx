import { useMemo, useState } from "react";

import { Link } from "react-router-dom";

import {
  Map,
  CircleCheck,
  Layers,
  TrendingUp,
  Target,
  AlertTriangle,
  Trophy,
  ArrowRight,
  Gamepad2,
  BarChart3,
  Search,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

import { useAuth } from "../context/AuthContext";

import {
  useAchievementRoadmaps,
} from "../hooks/useAchievementRoadmaps";

import type { Game } from "../types";

import {
  ROADMAP_PRIORITIES,
} from "../types/roadmap";

import {
  getRoadmapStatistics,
  ROADMAP_PRIORITY_COLORS,
} from "../utils/roadmapStatisticsUtils";

import {
  STATISTICS_COLORS,
} from "../utils/statisticsUtils";

import {
  getSafeUrl,
} from "../utils/achievementUtils";

interface RoadmapStatisticsProps {
  games: Game[];
}

type RoadmapStatus =
  | "all"
  | "completed"
  | "remaining";

const formatter = new Intl.NumberFormat(
  "pl-PL",
  {
    maximumFractionDigits: 1,
  }
);

function formatPercent(value: number) {
  return `${formatter.format(value)}%`;
}

function ProgressBar({
  value,
  color = STATISTICS_COLORS.green,
}: {
  value: number;
  color?: string;
}) {
  const safeValue = Math.max(
    0,
    Math.min(100, value)
  );

  return (
    <div
      className="statistics-progress-track"
      role="progressbar"
      aria-label="Postęp ukończenia"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safeValue}
    >
      <div
        className="statistics-progress-fill"
        style={{
          width: `${safeValue}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

export default function RoadmapStatistics({
  games,
}: RoadmapStatisticsProps) {
  const { user } = useAuth();

  const [search, setSearch] = useState("");

  const [status, setStatus] =
    useState<RoadmapStatus>("all");

  const [showAllStages, setShowAllStages] =
    useState(false);

  const {
    roadmaps,
    errors,
    loading,
  } = useAchievementRoadmaps(
    user?.uid,
    games,
    Boolean(user?.uid)
  );

  const data = useMemo(
    () => getRoadmapStatistics(games, roadmaps),
    [games, roadmaps]
  );

  const { summary } = data;

  const errorCount = Object.keys(errors).length;

  const filteredRoadmaps = useMemo(() => {
    const query = search.trim().toLowerCase();

    return data.items.filter((item) => {
      if (
        query &&
        !item.game.title
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }

      if (
        status === "completed" &&
        !item.isCompleted
      ) {
        return false;
      }

      if (
        status === "remaining" &&
        item.isCompleted
      ) {
        return false;
      }

      return true;
    });
  }, [data.items, search, status]);

  const metrics = [
    {
      title: "Utworzone roadmapy",
      value: summary.totalRoadmaps,
      description:
        `${summary.gamesWithoutRoadmaps} gier bez roadmapy`,
      icon: Map,
      color: STATISTICS_COLORS.blue,
    },
    {
      title: "Ukończone roadmapy",
      value: summary.completedRoadmaps,
      description:
        `Z ${summary.totalRoadmaps} utworzonych`,
      icon: CircleCheck,
      color: STATISTICS_COLORS.green,
    },
    {
      title: "Ukończone etapy",
      value:
        `${summary.completedStages}/${summary.totalStages}`,
      description: formatPercent(
        summary.stageProgress
      ),
      icon: Layers,
      color: STATISTICS_COLORS.green,
    },
    {
      title: "Średni postęp roadmap",
      value: formatPercent(
        summary.averageProgress
      ),
      description:
        "Średnia postępu roadmap z osiągnięciami",
      icon: TrendingUp,
      color: STATISTICS_COLORS.blue,
    },
    {
      title: "Pozostałe etapy",
      value: summary.remainingStages,
      description: "Jeszcze do ukończenia",
      icon: Target,
      color: STATISTICS_COLORS.gold,
    },
    {
      title: "Krytyczne etapy",
      value: summary.criticalStages,
      description: "Wymagają uwagi",
      icon: AlertTriangle,
      color: STATISTICS_COLORS.red,
    },
    {
      title: "Przypisane osiągnięcia",
      value: summary.totalAchievements,
      description:
        `${summary.completedAchievements} zdobytych`,
      icon: Trophy,
      color: STATISTICS_COLORS.purple,
    },
    {
      title: "Pozostałe osiągnięcia",
      value: summary.remainingAchievements,
      description: "Przypisane do roadmap",
      icon: Target,
      color: STATISTICS_COLORS.cyan,
    },
  ];

  const chartData = [
    {
      name: "Ukończone",
      value: summary.completedStages,
      color: STATISTICS_COLORS.green,
    },
    {
      name: "Pozostałe",
      value: summary.remainingStages,
      color: STATISTICS_COLORS.muted,
    },
  ].filter((item) => item.value > 0);

  const visibleStages = showAllStages
    ? data.upcomingStages
    : data.upcomingStages.slice(0, 5);

  if (!user?.uid) {
    return (
      <section className="statistics-panel">
        <div className="statistics-empty">
          <Map size={32} />

          <p>
            Zaloguj się, aby wyświetlić
            statystyki swoich roadmap.
          </p>
        </div>
      </section>
    );
  }

  if (loading) {
    return (
      <section className="statistics-panel">
        <div
          className="statistics-empty"
          role="status"
        >
          <div className="spinner" />

          <p>Ładowanie statystyk roadmap...</p>
        </div>
      </section>
    );
  }

  return (
    <div className="roadmap-statistics">
      {errorCount > 0 && (
        <div
          className="statistics-notice"
          role="alert"
        >
          <AlertTriangle size={18} />

          Nie udało się pobrać roadmap dla{" "}
          {errorCount} gier. Statystyki mogą
          być niepełne.
        </div>
      )}

      {summary.totalRoadmaps === 0 ? (
        <section className="statistics-panel">
          <div className="statistics-empty">
            <Map size={36} />

            <h2>
              {errorCount > 0
                ? "Brak dostępnych roadmap"
                : "Nie masz jeszcze roadmap"}
            </h2>

            <p>
              {errorCount > 0
                ? "Sprawdź połączenie z Firebase."
                : "Utwórz pierwszą roadmapę, aby śledzić realizację swoich celów."}
            </p>

            <Link
              to="/roadmaps"
              className="statistics-empty-link"
            >
              Przejdź do roadmap
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      ) : (
        <>
          <div className="statistics-metrics-grid">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <article
                  className="statistics-metric"
                  key={metric.title}
                >
                  <div className="statistics-metric-heading">
                    <span>{metric.title}</span>

                    <div
                      className="statistics-metric-icon"
                      style={{ color: metric.color }}
                    >
                      <Icon size={22} />
                    </div>
                  </div>

                  <strong
                    className="statistics-metric-value"
                    style={{ color: metric.color }}
                  >
                    {metric.value}
                  </strong>

                  <span className="statistics-metric-description">
                    {metric.description}
                  </span>
                </article>
              );
            })}
          </div>

          <section className="statistics-panel statistics-overall-panel">
            <div className="statistics-panel-heading">
              <div>
                <h2>Ogólny postęp roadmap</h2>

                <p>
                  Postęp wszystkich unikalnych
                  osiągnięć przypisanych do roadmap
                </p>
              </div>

              <Target
                className="statistics-panel-icon"
                size={24}
              />
            </div>

            <div className="statistics-overall-heading">
              <div>
                <strong>
                  {formatPercent(
                    summary.overallProgress
                  )}
                </strong>

                <p>
                  {summary.completedAchievements} z{" "}
                  {summary.totalAchievements} osiągnięć
                </p>
              </div>

              <div className="statistics-overall-remaining">
                <strong>
                  {summary.remainingAchievements}
                </strong>

                <span>Pozostało</span>
              </div>
            </div>

            <ProgressBar
              value={summary.overallProgress}
            />

            <div className="statistics-progress-labels">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </section>

          <div className="statistics-two-columns">
            <section className="statistics-panel">
              <div className="statistics-panel-heading">
                <div>
                  <h2>Realizacja etapów</h2>

                  <p>
                    Ukończone i pozostałe etapy
                  </p>
                </div>

                <Layers
                  size={22}
                  className="statistics-panel-icon"
                />
              </div>

              <div className="statistics-donut-layout">
                <div className="statistics-donut">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <PieChart>
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="68%"
                        outerRadius="90%"
                        paddingAngle={3}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {chartData.map((item) => (
                          <Cell
                            key={item.name}
                            fill={item.color}
                          />
                        ))}
                      </Pie>

                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#172635",
                          border: "1px solid #354e65",
                          borderRadius: "8px",
                          color: "#e4edf5",
                          fontSize: "12px",
                        }}
                        itemStyle={{
                          color: "#e4edf5",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="statistics-donut-center">
                    <strong>
                      {formatPercent(
                        summary.stageProgress
                      )}
                    </strong>

                    <span>Ukończono</span>
                  </div>
                </div>

                <div className="statistics-legend">
                  {[
                    {
                      name: "Ukończone",
                      value: summary.completedStages,
                      color: STATISTICS_COLORS.green,
                    },
                    {
                      name: "Pozostałe",
                      value: summary.remainingStages,
                      color: STATISTICS_COLORS.muted,
                    },
                  ].map((item) => (
                    <div
                      key={item.name}
                      className="statistics-legend-item"
                    >
                      <span
                        className="statistics-color-dot"
                        style={{
                          backgroundColor: item.color,
                        }}
                      />

                      <span>{item.name}</span>

                      <strong>{item.value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            <section className="statistics-panel">
              <div className="statistics-panel-heading">
                <div>
                  <h2>Etapy według priorytetu</h2>

                  <p>
                    Postęp realizacji poszczególnych
                    priorytetów
                  </p>
                </div>

                <BarChart3
                  size={22}
                  className="statistics-panel-icon"
                />
              </div>

              <div className="statistics-distribution">
                {data.priorities.map((item) => (
                  <div
                    key={item.value}
                    className="statistics-distribution-item"
                  >
                    <div className="statistics-distribution-heading">
                      <div className="statistics-distribution-name">
                        <span
                          className="statistics-color-dot"
                          style={{
                            backgroundColor: item.color,
                          }}
                        />

                        <span>{item.name}</span>
                      </div>

                      <strong>
                        {item.completed}/{item.total}
                      </strong>
                    </div>

                    <ProgressBar
                      value={item.percentage}
                      color={item.color}
                    />

                    <div className="statistics-distribution-footer">
                      <span>
                        Pozostało: {item.remaining}
                      </span>

                      <span>
                        {formatPercent(
                          item.percentage
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="statistics-panel">
            <div className="statistics-panel-heading">
              <div>
                <h2>Postęp poszczególnych roadmap</h2>

                <p>
                  Porównaj realizację celów
                  w swojej bibliotece
                </p>
              </div>

              <Map
                size={22}
                className="statistics-panel-icon"
              />
            </div>

            <div className="roadmap-statistics-filters">
              <label className="roadmap-statistics-search">
                <Search size={17} />

                <input
                  type="search"
                  placeholder="Szukaj gry..."
                  aria-label="Szukaj roadmapy gry"
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </label>

              <select
                aria-label="Status roadmapy"
                value={status}
                onChange={(event) =>
                  setStatus(
                    event.target.value as RoadmapStatus
                  )
                }
              >
                <option value="all">
                  Wszystkie roadmapy
                </option>

                <option value="completed">
                  Ukończone
                </option>

                <option value="remaining">
                  Nieukończone
                </option>
              </select>
            </div>

            {filteredRoadmaps.length === 0 ? (
              <div className="statistics-empty">
                <Search size={28} />

                <p>
                  Nie znaleziono pasujących roadmap.
                </p>
              </div>
            ) : (
              <div className="roadmap-statistics-list">
                {filteredRoadmaps.map((item) => {
                  const coverUrl = getSafeUrl(
                    item.game.coverUrl
                  );

                  return (
                    <Link
                      key={item.game.id}
                      to={`/library/${item.game.id}`}
                      className="roadmap-statistics-row"
                    >
                      <div className="statistics-game-cover">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <Gamepad2 size={22} />
                        )}
                      </div>

                      <div className="roadmap-statistics-row-content">
                        <div className="roadmap-statistics-row-heading">
                          <strong>
                            {item.game.title}
                          </strong>

                          <span
                            className={
                              item.isCompleted
                                ? "roadmap-statistics-completed"
                                : ""
                            }
                          >
                            {item.isCompleted
                              ? "Ukończona"
                              : formatPercent(
                                  item.progress.percentage
                                )}
                          </span>
                        </div>

                        <ProgressBar
                          value={
                            item.progress.percentage
                          }
                          color={
                            item.isCompleted
                              ? STATISTICS_COLORS.green
                              : STATISTICS_COLORS.blue
                          }
                        />

                        <div className="roadmap-statistics-row-meta">
                          <span>
                            Etapy:{" "}
                            {item.completedStages}/
                            {item.totalStages}
                          </span>

                          <span>
                            Osiągnięcia:{" "}
                            {item.progress.completed}/
                            {item.progress.total}
                          </span>
                        </div>
                      </div>

                      <ArrowRight
                        size={18}
                        className="roadmap-statistics-arrow"
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="statistics-panel">
            <div className="statistics-panel-heading">
              <div>
                <h2>Najważniejsze pozostałe etapy</h2>

                <p>
                  Posortowane według priorytetu
                  i stopnia ukończenia
                </p>
              </div>

              <AlertTriangle
                size={22}
                className="statistics-panel-icon"
              />
            </div>

            {visibleStages.length === 0 ? (
              <div className="statistics-empty">
                <CircleCheck size={32} />

                <p>
                  Wszystkie etapy zostały ukończone!
                </p>
              </div>
            ) : (
              <div className="roadmap-statistics-list">
                {visibleStages.map((item) => {
                  const priorityLabel =
                    ROADMAP_PRIORITIES.find(
                      (priority) =>
                        priority.value ===
                        item.stage.priority
                    )?.label;

                  const color =
                    ROADMAP_PRIORITY_COLORS[
                      item.stage.priority
                    ];

                  return (
                    <Link
                      key={JSON.stringify([
                        item.game.id,
                        item.stage.id,
                      ])}
                      to={`/library/${item.game.id}`}
                      className="roadmap-statistics-row"
                    >
                      <div
                        className="roadmap-statistics-stage-icon"
                        style={{ color }}
                      >
                        <Target size={21} />
                      </div>

                      <div className="roadmap-statistics-row-content">
                        <div className="roadmap-statistics-row-heading">
                          <strong>
                            {item.stage.title}
                          </strong>

                          <span style={{ color }}>
                            {priorityLabel}
                          </span>
                        </div>

                        <span className="roadmap-statistics-game-name">
                          {item.game.title}
                        </span>

                        <ProgressBar
                          value={
                            item.progress.percentage
                          }
                          color={color}
                        />

                        <div className="roadmap-statistics-row-meta">
                          <span>
                            {item.progress.total === 0
                              ? "Brak przypisanych osiągnięć"
                              : `${item.progress.completed}/${item.progress.total} osiągnięć`}
                          </span>

                          <span>
                            {formatPercent(
                              item.progress.percentage
                            )}
                          </span>
                        </div>
                      </div>

                      <ArrowRight
                        size={18}
                        className="roadmap-statistics-arrow"
                      />
                    </Link>
                  );
                })}
              </div>
            )}

            {data.upcomingStages.length > 5 && (
              <button
                type="button"
                className="secondary-button roadmap-statistics-show-more"
                onClick={() =>
                  setShowAllStages(
                    (previous) => !previous
                  )
                }
              >
                {showAllStages
                  ? "Pokaż mniej"
                  : `Pokaż wszystkie (${data.upcomingStages.length})`}
              </button>
            )}
          </section>

          {summary.emptyStages > 0 && (
            <div className="statistics-notice">
              <AlertTriangle size={18} />

              Liczba etapów bez dostępnych
              osiągnięć: {summary.emptyStages}.
              Takie etapy nie są uznawane
              za ukończone.
            </div>
          )}

          <p className="statistics-footnote">
            Osiągnięcie przypisane do kilku etapów
            tej samej roadmapy jest liczone tylko
            raz w ogólnym postępie. Każdy etap
            zachowuje jednak swój indywidualny
            postęp ukończenia.
          </p>
        </>
      )}
    </div>
  );
}