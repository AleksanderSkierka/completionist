
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

import {
  Gamepad2,
  Trophy,
  CircleCheck,
  Target,
  ArrowRight,
  AlertTriangle,
  Map,
  Library,
  ChartNoAxesColumn,
  ListChecks,
  UserCircle,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import StatCard from "../components/StatCard";
import GameProgressBar from "../components/GameProgressBar";
import DashboardScore from "../components/score/DashboardScore";

import { useGames } from "../context/GameContext";
import { useAuth } from "../context/AuthContext";

import {
  useAchievementRoadmaps,
} from "../hooks/useAchievementRoadmaps";

import {
  getLibraryStatistics,
  getClosestGames,
  getRarestAchievements,
  getAllAchievementItems,
} from "../utils/statisticsUtils";

import {
  getActivityEntries,
  getActivityChart,
  getActivityRecords,
  formatActivityDate,
} from "../utils/activityUtils";

import {
  getRoadmapStatistics,
  ROADMAP_PRIORITY_COLORS,
} from "../utils/roadmapStatisticsUtils";

import {
  getRarityPercent,
} from "../utils/achievementFilters";

import {
  getSafeUrl,
} from "../utils/achievementUtils";

import {
  ROADMAP_PRIORITIES,
} from "../types/roadmap";

import "../styles/dashboard.css";

const number = new Intl.NumberFormat(
  "pl-PL",
  { maximumFractionDigits: 1 }
);

function Panel({
  title,
  to,
  children,
}: {
  title: string;
  to: string;
  children: ReactNode;
}) {
  return (
    <section className="dash-panel">
      <div className="dash-panel-heading">
        <h2>{title}</h2>

        <Link
          className="text-link"
          to={to}
          aria-label={`Zobacz więcej: ${title}`}
        >
          <ArrowRight size={18} />
        </Link>
      </div>

      {children}
    </section>
  );
}

function Empty({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <p className="dash-empty">
      {children}
    </p>
  );
}

function Picture({
  url,
  trophy = false,
}: {
  url?: string;
  trophy?: boolean;
}) {
  const safe = getSafeUrl(url ?? "");

  const [failed, setFailed] = useState("");

  return (
    <span
      className={`dash-picture${
        trophy ? " dash-trophy-picture" : ""
      }`}
    >
      {safe && failed !== safe ? (
        <img
          src={safe}
          alt=""
          loading="lazy"
          onError={() => setFailed(safe)}
        />
      ) : trophy ? (
        <Trophy size={20} />
      ) : (
        <Gamepad2 size={20} />
      )}
    </span>
  );
}

function AchievementRows({
  items,
}: {
  items: ReturnType<
    typeof getAllAchievementItems
  >;
}) {
  return (
    <div className="dash-list">
      {items.map(({ game, achievement }) => {
        const rarity =
          getRarityPercent(achievement);

        return (
          <Link
            className="dash-row"
            key={JSON.stringify([
              game.id,
              achievement.id,
            ])}
            to={`/library/${game.id}`}
          >
            <Picture
              url={achievement.iconUrl}
              trophy={achievement.completed}
            />

            <div className="dash-row-body">
              <strong>{achievement.name}</strong>

              <small>
                {game.title}

                {achievement.completed &&
                achievement.completedAt &&
                Number.isFinite(
                  Date.parse(achievement.completedAt)
                )
                  ? ` · ${formatActivityDate(
                      Date.parse(
                        achievement.completedAt
                      )
                    )}`
                  : ""}
              </small>
            </div>

            {rarity !== null && (
              <span className="dash-rarity">
                {number.format(rarity)}%
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const {
    games,
    loading,
    error,
  } = useGames();

  const { user } = useAuth();

  const roadmapState =
    useAchievementRoadmaps(
      user?.uid,
      games,
      Boolean(user?.uid) && !loading
    );

  const stats = useMemo(
    () => getLibraryStatistics(games),
    [games]
  );

  const closest = useMemo(
    () => getClosestGames(games, 5),
    [games]
  );

  const entries = getActivityEntries(games);

  const chart = getActivityChart(entries, "7");

  const records = getActivityRecords(entries);

  const rarest = useMemo(
    () => getRarestAchievements(games, 5),
    [games]
  );

  const missable = useMemo(
    () =>
      getAllAchievementItems(games).filter(
        ({ achievement }) =>
          achievement.missable &&
          !achievement.completed
      ),
    [games]
  );

  const stages = useMemo(
    () =>
      getRoadmapStatistics(
        games,
        roadmapState.roadmaps
      )
        .upcomingStages
        .filter(
          (item) => item.progress.total > 0
        )
        .slice(0, 5),
    [games, roadmapState.roadmaps]
  );

  return (
    <div className="page completion-dashboard">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            TWÓJ PROFIL GRACZA
          </span>

          <h1>Dashboard</h1>

          <p>
            Każde osiągnięcie przybliża Cię do 100%.
          </p>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="dash-warning"
        >
          {error}
        </p>
      )}

      {loading ? (
        <p role="status">
          Ładowanie biblioteki…
        </p>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard
              title="Gry w bibliotece"
              value={stats.totalGames}
              icon={Gamepad2}
              description={`${stats.inProgressGames} w trakcie`}
            />

            <StatCard
              title="Osiągnięcia"
              value={`${stats.completedAchievements}/${stats.totalAchievements}`}
              icon={Trophy}
              description="Zdobyte osiągnięcia"
              color="#e8bd68"
            />

            <StatCard
              title="Ukończone gry"
              value={stats.completedGames}
              icon={CircleCheck}
              description="Gry ukończone w 100%"
              color="#91ba54"
            />

            <StatCard
              title="Ogólny postęp"
              value={`${number.format(
                stats.overallProgress
              )}%`}
              icon={Target}
              description="Wszystkie osiągnięcia"
            />
          </div>

          <section className="overview-panel">
            <div className="overview-heading">
              <div>
                <span className="eyebrow">
                  ROAD TO 100%
                </span>

                <h2>Twój ogólny postęp</h2>

                <p>
                  Pozostało{" "}
                  {stats.remainingAchievements}
                  {" "}osiągnięć do zdobycia.
                </p>
              </div>

              <div className="overview-percentage">
                {number.format(
                  stats.overallProgress
                )}%
              </div>
            </div>
<div
  className="overview-progress-track"
  role="progressbar"
  aria-label="Ogólny postęp osiągnięć"
  aria-valuemin={0}
  aria-valuemax={100}
  aria-valuenow={stats.overallProgress}
>
  <div
    className="overview-progress-fill"
    style={{
      width: `${stats.overallProgress}%`,
    }}
  />
</div>
          </section>

          <DashboardScore />

          {games.length === 0 && (
            <div className="dash-panel">
              <h2>
                Rozpocznij swoją bibliotekę
              </h2>

              <p>
                Dodaj pierwszą grę i zacznij
                śledzić osiągnięcia.
              </p>

              <Link
                className="text-link"
                to="/library"
              >
                Przejdź do biblioteki
                <ArrowRight size={16} />
              </Link>
            </div>
          )}

          <div className="dash-grid">
            <Panel
              title="Najbliżej ukończenia"
              to="/library"
            >
              {closest.length ? (
                <div className="dash-list">
                  {closest.map((item) => (
                    <Link
                      className="dash-row"
                      key={item.game.id}
                      to={`/library/${item.game.id}`}
                    >
                      <Picture
                        url={item.game.coverUrl}
                      />

                      <div className="dash-row-body">
                        <strong>
                          {item.game.title}
                        </strong>

                        <GameProgressBar
                          games={[item.game]}
                        />

                        <small>
                          {item.remaining} pozostało
                          {" · "}
                          {item.completed}/{item.total}
                        </small>
                      </div>

                      <strong className="dash-green">
                        {number.format(
                          item.percentage
                        )}%
                      </strong>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>
                  Brak rozpoczętych gier
                  z niezdobytymi osiągnięciami.
                </Empty>
              )}
            </Panel>

            <Panel
              title="Aktywność – ostatnie 7 dni"
              to="/statistics"
            >
              <div className="dash-activity-summary">
                <strong className="dash-green">
                  +{chart.reduce(
                    (sum, point) =>
                      sum + point.count,
                    0
                  )}
                </strong>

                <span>
                  osiągnięć · seria:{" "}
                  {records.currentStreak} dni
                </span>
              </div>

              <div className="dash-chart">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <BarChart
                    data={chart}
                    margin={{
                      top: 8,
                      right: 8,
                      bottom: 0,
                      left: 0,
                    }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#34495e"
                      strokeDasharray="3 3"
                    />

                    <XAxis
                      dataKey="label"
                      tick={{
                        fill: "#9aafc3",
                        fontSize: 11,
                      }}
                      tickLine={false}
                    />

                    <YAxis
                      allowDecimals={false}
                      width={30}
                      tick={{
                        fill: "#9aafc3",
                        fontSize: 11,
                      }}
                    />

                    <Tooltip
                      contentStyle={{
                        background: "#172635",
                        border: "1px solid #34495e",
                        color: "#e5edf5",
                      }}
                      cursor={{
                        fill: "#ffffff0a",
                      }}
                    />

                    <Bar
                      dataKey="count"
                      name="Osiągnięcia"
                      fill="#66c0f4"
                      radius={[4, 4, 0, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>

            <Panel
              title="Ostatnio zdobyte osiągnięcia"
              to="/achievements"
            >
              {entries.length ? (
                <AchievementRows
                  items={entries.slice(0, 5)}
                />
              ) : (
                <Empty>
                  Brak zdobytych osiągnięć
                  z poprawną datą ukończenia.
                </Empty>
              )}
            </Panel>

            <Panel
              title="Następne cele roadmap"
              to="/roadmaps"
            >
              {roadmapState.loading ? (
                <p role="status">
                  Ładowanie roadmap…
                </p>
              ) : (
                <>
                  {Object.keys(
                    roadmapState.errors
                  ).length > 0 && (
                    <p className="dash-warning">
                      Nie udało się pobrać
                      wszystkich roadmap.
                    </p>
                  )}

                  {stages.length ? (
                    <div className="dash-list">
                      {stages.map(
                        ({
                          game,
                          stage,
                          progress,
                        }) => (
                          <Link
                            className="dash-row"
                            key={JSON.stringify([
                              game.id,
                              stage.id,
                            ])}
                            to="/roadmaps"
                          >
                            <div className="dash-row-body">
                              <strong>
                                {stage.title}
                              </strong>

                              <small>
                                {game.title}
                                {" · "}
                                {progress.completed}
                                /
                                {progress.total}
                              </small>

                              <div className="dash-track">
                                <div
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        progress.percentage
                                      )
                                    )}%`,
                                    background:
                                      ROADMAP_PRIORITY_COLORS[
                                        stage.priority
                                      ],
                                  }}
                                />
                              </div>
                            </div>

                            <span
                              className="dash-priority"
                              style={{
                                color:
                                  ROADMAP_PRIORITY_COLORS[
                                    stage.priority
                                  ],
                              }}
                            >
                              {
                                ROADMAP_PRIORITIES.find(
                                  (p) =>
                                    p.value ===
                                    stage.priority
                                )?.label
                              }
                            </span>
                          </Link>
                        )
                      )}
                    </div>
                  ) : (
                    <Empty>
                      {user
                        ? "Brak dostępnych etapów do realizacji."
                        : "Zaloguj się, aby zobaczyć roadmapy."}
                    </Empty>
                  )}
                </>
              )}
            </Panel>

            <Panel
              title="Możliwe do pominięcia"
              to="/achievements"
            >
              <div className="dash-warning dash-activity-summary">
                <AlertTriangle size={22} />

                <strong>{missable.length}</strong>

                <span>
                  niezdobytych osiągnięć missable
                </span>
              </div>

              {missable.length ? (
                <AchievementRows
                  items={missable.slice(0, 5)}
                />
              ) : (
                <Empty>
                  Brak niezdobytych osiągnięć
                  oznaczonych jako missable.
                </Empty>
              )}
            </Panel>

            <Panel
              title="Najrzadsze osiągnięcia"
              to="/statistics"
            >
              {rarest.length ? (
                <AchievementRows
                  items={rarest}
                />
              ) : (
                <Empty>
                  Brak zdobytych osiągnięć
                  z danymi o rzadkości Steam.
                </Empty>
              )}
            </Panel>
          </div>

          <section className="dash-panel">
            <h2>Szybka nawigacja</h2>

            <div className="dash-nav">
              {[
                {
                  to: "/library",
                  label: "Biblioteka",
                  Icon: Library,
                },
                {
                  to: "/achievements",
                  label: "Osiągnięcia",
                  Icon: Trophy,
                },
                {
                  to: "/roadmaps",
                  label: "Roadmapy",
                  Icon: ListChecks,
                },
                {
                  to: "/statistics",
                  label: "Statystyki",
                  Icon: ChartNoAxesColumn,
                },
                {
                  to: "/library",
                  label: "Mapy gier",
                  Icon: Map,
                },
                {
                  to: "/profile",
                  label: "Mój profil",
                  Icon: UserCircle,
                },
              ].map(({ to, label, Icon }) => (
                <Link
                  key={label}
                  to={to}
                >
                  <Icon size={22} />

                  <span>{label}</span>

                  <ArrowRight size={15} />
                </Link>
              ))}
            </div>

            <p className="dash-note">
              Mapy są dostępne w szczegółach
              wybranej gry.
            </p>
          </section>
        </>
      )}
    </div>
  );
}
