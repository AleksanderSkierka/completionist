import { useMemo, useState } from "react";
import type { ReactNode } from "react";


import { Link } from "react-router-dom";

import {
  Gamepad2,
  Trophy,
  Target,
  CircleCheck,
  ChartNoAxesCombined,
  Gem,
  AlertTriangle,
  Globe,
  ArrowRight,
  Layers,
  TrendingUp,
  BarChart3,
  Filter,
  CalendarDays,
  LayoutDashboard,
  Map,
} from "lucide-react";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

import { useGames } from "../context/GameContext";

import { PLATFORMS } from "../types";

import {
  getLibraryStatistics,
  getPlatformStatistics,
  getCategoryStatistics,
  getRarityStatistics,
  getDifficultyStatistics,
  getRarestAchievements,
  getClosestGames,
  getGameStatusStatistics,
  STATISTICS_COLORS,
} from "../utils/statisticsUtils";

import type {
  StatisticsGroup,
} from "../utils/statisticsUtils";

import {
  getRarityPercent,
} from "../utils/achievementFilters";

import {
  getSafeUrl,
} from "../utils/achievementUtils";

import AchievementActivity from
  "../components/AchievementActivity";

import RoadmapStatistics from "../components/RoadmapStatistics";

import "../styles/statistics.css";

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

function formatPercent(value: number) {
  return `${formatNumber(value)}%`;
}

interface MetricProps {
  title: string;
  value: string | number;
  description: string;
  icon: ReactNode;
  color?: string;
}

function Metric({
  title,
  value,
  description,
  icon,
  color = STATISTICS_COLORS.blue,
}: MetricProps) {
  return (
    <article className="statistics-metric">
      <div className="statistics-metric-heading">
        <span>{title}</span>

        <div
          className="statistics-metric-icon"
          style={{ color }}
        >
          {icon}
        </div>
      </div>

      <strong
        className="statistics-metric-value"
        style={{ color }}
      >
        {value}
      </strong>

      <span className="statistics-metric-description">
        {description}
      </span>
    </article>
  );
}

interface PanelProps {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

function Panel({
  title,
  description,
  icon,
  children,
  className = "",
}: PanelProps) {
  return (
    <section
      className={`statistics-panel ${className}`}
    >
      <div className="statistics-panel-heading">
        <div>
          <h2>{title}</h2>

          {description && <p>{description}</p>}
        </div>

        {icon && (
          <div className="statistics-panel-icon">
            {icon}
          </div>
        )}
      </div>

      {children}
    </section>
  );
}

function EmptyMessage({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="statistics-empty">
      <BarChart3 size={30} />
      <p>{children}</p>
    </div>
  );
}

function ProgressBar({
  value,
  color = STATISTICS_COLORS.blue,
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

function DistributionList({
  items,
}: {
  items: (
    StatisticsGroup & {
      color?: string;
      range?: string;
    }
  )[];
}) {
  return (
    <div className="statistics-distribution">
      {items.map((item) => (
        <div
          className="statistics-distribution-item"
          key={item.name}
        >
          <div className="statistics-distribution-heading">
            <div className="statistics-distribution-name">
              <span
                className="statistics-color-dot"
                style={{
                  backgroundColor:
                    item.color ??
                    STATISTICS_COLORS.blue,
                }}
              />

              <span>{item.name}</span>

              {item.range && (
                <small>{item.range}</small>
              )}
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
              {formatPercent(item.percentage)}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Statistics() {
  const { games, loading, error } = useGames();

  const [platform, setPlatform] =
    useState("all");

const [activeTab, setActiveTab] =
  useState<"overview" | "activity" | "roadmaps">(
    "overview"
  );

  const selectedGames = useMemo(
    () =>
      platform === "all"
        ? games
        : games.filter(
            (game) => game.platform === platform
          ),
    [games, platform]
  );

  const data = useMemo(
    () => ({
      summary:
        getLibraryStatistics(selectedGames),

      platforms:
        getPlatformStatistics(selectedGames),

      categories:
        getCategoryStatistics(selectedGames),

      rarity:
        getRarityStatistics(selectedGames),

      difficulty:
        getDifficultyStatistics(selectedGames),

      rarest:
        getRarestAchievements(selectedGames),

      closest:
        getClosestGames(selectedGames),

      statuses:
        getGameStatusStatistics(selectedGames),
    }),
    [selectedGames]
  );

  const { summary } = data;

  const statusChartData =
    data.statuses.filter(
      (item) => item.value > 0
    );

  const categoryChartData =
    data.categories.filter(
      (item) => item.total > 0
    );

  const rarityChartData =
    data.rarity.filter(
      (item) => item.completed > 0
    );

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <p>Ładowanie statystyk...</p>
      </div>
    );
  }

  return (
    <div className="page statistics-page">
      <div className="page-heading statistics-heading">
        <div>
          <span className="eyebrow">
            COMPLETIONIST ANALYTICS
          </span>

          <h1>Statystyki</h1>

          <p>
            Analizuj swoje osiągnięcia,
            rekordy i postęp ukończenia gier.
          </p>
        </div>

        <label className="statistics-platform-filter">
          <Filter size={17} />

          <select
            value={platform}
            aria-label="Filtr platformy"
            onChange={(event) =>
              setPlatform(event.target.value)
            }
          >
            <option value="all">
              Wszystkie platformy
            </option>

            {PLATFORMS.map((item) => (
              <option key={item} value={item}>
                {item === "Other" ? "Inne" : item}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
  className="statistics-tabs"
  aria-label="Widok statystyk"
>
  <button
    type="button"
    aria-pressed={activeTab === "overview"}
    className={
      `statistics-tab ${
        activeTab === "overview"
          ? "active"
          : ""
      }`
    }
    onClick={() =>
      setActiveTab("overview")
    }
  >
    <LayoutDashboard size={18} />

    Podsumowanie
  </button>

  <button
    type="button"
    aria-pressed={activeTab === "activity"}
    className={
      `statistics-tab ${
        activeTab === "activity"
          ? "active"
          : ""
      }`
    }
    onClick={() =>
      setActiveTab("activity")
    }
  >
    <CalendarDays size={18} />

    Historia i aktywność
  </button>

  <button
    type="button"
    aria-pressed={activeTab === "roadmaps"}
    className={`statistics-tab ${activeTab === "roadmaps" ? "active" : ""}`}
    onClick={() => setActiveTab("roadmaps")}
  >
    <Map size={18} />
    Roadmapy
  </button>
</div>

      {error && (
        <div
          className="statistics-notice"
          role="alert"
        >
          <AlertTriangle size={18} />

          Dane mogą być niepełne z powodu
          problemu z synchronizacją biblioteki.
        </div>
      )}

      {games.length === 0 && (
        <Panel
          title="Twoja przygoda dopiero się zaczyna"
          icon={<Gamepad2 size={22} />}
        >
          <EmptyMessage>
            Dodaj pierwszą grę do biblioteki,
            aby rozpocząć zbieranie statystyk.
          </EmptyMessage>

          <Link
            to="/library"
            className="statistics-empty-link"
          >
            Przejdź do biblioteki
            <ArrowRight size={16} />
          </Link>
        </Panel>
      )}

      {games.length > 0 &&
        selectedGames.length === 0 && (
          <Panel title="Brak gier">
            <EmptyMessage>
              Nie masz jeszcze gier na
              wybranej platformie.
            </EmptyMessage>

            <button
              className="secondary-button"
              onClick={() => setPlatform("all")}
            >
              Pokaż wszystkie platformy
            </button>
          </Panel>
        )}

      {selectedGames.length > 0 &&
  activeTab === "activity" && (
    <AchievementActivity
      games={selectedGames}
    />
  )}

{selectedGames.length > 0 &&
  activeTab === "roadmaps" && (
    <RoadmapStatistics games={selectedGames} />
  )}

{selectedGames.length > 0 &&
  activeTab === "overview" && (
  <>
    <div className="statistics-metrics-grid">
            <Metric
              title="Gry w bibliotece"
              value={formatNumber(
                summary.totalGames
              )}
              description="Wszystkie wybrane gry"
              icon={<Gamepad2 size={22} />}
            />

            <Metric
              title="Ukończone na 100%"
              value={summary.completedGames}
              description={
                `${formatPercent(
                  summary.perfectGamePercentage
                )} biblioteki`
              }
              icon={<CircleCheck size={22} />}
              color={STATISTICS_COLORS.green}
            />

            <Metric
              title="Zdobyte osiągnięcia"
              value={formatNumber(
                summary.completedAchievements
              )}
              description={
                `Z ${formatNumber(
                  summary.totalAchievements
                )} dostępnych`
              }
              icon={<Trophy size={22} />}
              color={STATISTICS_COLORS.gold}
            />

            <Metric
              title="Pozostałe osiągnięcia"
              value={formatNumber(
                summary.remainingAchievements
              )}
              description="Jeszcze do zdobycia"
              icon={<Target size={22} />}
            />

            <Metric
              title="Średnie ukończenie gier"
              value={formatPercent(
                summary.averageGameProgress
              )}
              description="Średnia postępu gier"
              icon={<TrendingUp size={22} />}
              color={STATISTICS_COLORS.green}
            />

            <Metric
              title="Średnia rzadkość"
              value={
                summary.averageRarity === null
                  ? "—"
                  : formatPercent(
                      summary.averageRarity
                    )
              }
              description="Zdobyte z danymi Steam"
              icon={<Gem size={22} />}
              color={STATISTICS_COLORS.purple}
            />

            <Metric
              title="Do pominięcia"
              value={summary.missableAchievements}
              description="Niezdobyte missable"
              icon={<AlertTriangle size={22} />}
              color={STATISTICS_COLORS.red}
            />

            <Metric
              title="Osiągnięcia online"
              value={summary.onlineAchievements}
              description="Niezdobyte online"
              icon={<Globe size={22} />}
              color={STATISTICS_COLORS.cyan}
            />
          </div>

          <Panel
            title="Twój ogólny postęp"
            description="Droga do ukończenia całej biblioteki"
            icon={<Target size={24} />}
            className="statistics-overall-panel"
          >
            <div className="statistics-overall-heading">
              <div>
                <strong>
                  {formatPercent(
                    summary.overallProgress
                  )}
                </strong>

                <p>
                  {formatNumber(
                    summary.completedAchievements
                  )}{" "}
                  z{" "}
                  {formatNumber(
                    summary.totalAchievements
                  )}{" "}
                  osiągnięć
                </p>
              </div>

              <div className="statistics-overall-remaining">
                <strong>
                  {formatNumber(
                    summary.remainingAchievements
                  )}
                </strong>

                <span>Pozostało</span>
              </div>
            </div>

            <ProgressBar
              value={summary.overallProgress}
              color={STATISTICS_COLORS.green}
            />

            <div className="statistics-progress-labels">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </Panel>

          <div className="statistics-two-columns">
            <Panel
              title="Stan biblioteki"
              description="Podział według statusu ukończenia"
              icon={<Gamepad2 size={21} />}
            >
              <div className="statistics-donut-layout">
                <div className="statistics-donut">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <PieChart>
                      <Pie
                        data={statusChartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="68%"
                        outerRadius="90%"
                        paddingAngle={3}
                        stroke="none"
                        isAnimationActive={false}
                      >
                        {statusChartData.map(
                          (item) => (
                            <Cell
                              key={item.name}
                              fill={item.color}
                            />
                          )
                        )}
                      </Pie>

                      <Tooltip
                        contentStyle={tooltipStyle}
                        itemStyle={{
                          color: "#e4edf5",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="statistics-donut-center">
                    <strong>
                      {summary.totalGames}
                    </strong>
                    <span>Gry</span>
                  </div>
                </div>

                <div className="statistics-legend">
                  {data.statuses.map((item) => (
                    <div
                      className="statistics-legend-item"
                      key={item.name}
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

              {summary.gamesWithoutAchievements > 0 && (
                <p className="statistics-footnote">
                  Gry bez osiągnięć:{" "}
                  {summary.gamesWithoutAchievements}.
                  Są zaliczane do nierozpoczętych.
                </p>
              )}
            </Panel>

            <Panel
              title="Rzadkość zdobytych osiągnięć"
              description="Rozkład według globalnych danych Steam"
              icon={<Gem size={21} />}
            >
              {rarityChartData.length > 0 ? (
                <div className="statistics-donut-layout">
                  <div className="statistics-donut">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <PieChart>
                        <Pie
                          data={rarityChartData}
                          dataKey="completed"
                          nameKey="name"
                          innerRadius="68%"
                          outerRadius="90%"
                          paddingAngle={3}
                          stroke="none"
                          isAnimationActive={false}
                        >
                          {rarityChartData.map(
                            (item) => (
                              <Cell
                                key={item.name}
                                fill={item.color}
                              />
                            )
                          )}
                        </Pie>

                        <Tooltip
                          contentStyle={tooltipStyle}
                          itemStyle={{
                            color: "#e4edf5",
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>

                    <div className="statistics-donut-center">
                      <strong>
                        {summary.completedAchievements}
                      </strong>
                      <span>Zdobyte</span>
                    </div>
                  </div>

                  <div className="statistics-legend">
                    {data.rarity.map((item) => (
                      <div
                        className="statistics-legend-item"
                        key={item.name}
                      >
                        <span
                          className="statistics-color-dot"
                          style={{
                            backgroundColor: item.color,
                          }}
                        />

                        <span>{item.name}</span>

                        <strong>
                          {item.completed}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyMessage>
                  Nie zdobyto jeszcze żadnych
                  osiągnięć.
                </EmptyMessage>
              )}
            </Panel>
          </div>

          <Panel
            title="Osiągnięcia według kategorii"
            description="Zdobyte i pozostałe osiągnięcia"
            icon={<Layers size={22} />}
          >
            {categoryChartData.length > 0 ? (
              <>
                <div
                  className="statistics-bar-chart"
                  role="img"
                  aria-label="Wykres osiągnięć według kategorii"
                >
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <BarChart
                      data={categoryChartData}
                      margin={{
                        top: 10,
                        right: 10,
                        bottom: 20,
                        left: 0,
                      }}
                    >
                      <CartesianGrid
                        stroke="#354e65"
                        strokeDasharray="3 4"
                        vertical={false}
                      />

                      <XAxis
                        dataKey="name"
                        stroke="#9ab3c9"
                        tick={{ fontSize: 11 }}
                        tickLine={false}
                        axisLine={false}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={45}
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
                        dataKey="completed"
                        name="Zdobyte"
                        stackId="achievements"
                        fill={STATISTICS_COLORS.green}
                        maxBarSize={48}
                        isAnimationActive={false}
                      />

                      <Bar
                        dataKey="remaining"
                        name="Pozostałe"
                        stackId="achievements"
                        fill="#3c566e"
                        radius={[4, 4, 0, 0]}
                        maxBarSize={48}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="statistics-chart-legend">
                  <span>
                    <i
                      style={{
                        backgroundColor:
                          STATISTICS_COLORS.green,
                      }}
                    />
                    Zdobyte
                  </span>

                  <span>
                    <i
                      style={{
                        backgroundColor: "#3c566e",
                      }}
                    />
                    Pozostałe
                  </span>
                </div>
              </>
            ) : (
              <EmptyMessage>
                Brak osiągnięć do wyświetlenia.
              </EmptyMessage>
            )}
          </Panel>

          <div className="statistics-two-columns">
            <Panel
              title="Postęp według rzadkości"
              description="Ile osiągnięć zdobyto w każdej grupie"
              icon={<Gem size={21} />}
            >
              <DistributionList
                items={data.rarity}
              />
            </Panel>

            <Panel
              title="Postęp według trudności"
              description="Realizacja poszczególnych poziomów"
              icon={<Target size={21} />}
            >
              <DistributionList
                items={data.difficulty}
              />
            </Panel>
          </div>

          <Panel
            title="Statystyki platform"
            description="Porównanie postępu na różnych platformach"
            icon={<Gamepad2 size={21} />}
          >
            <div className="statistics-platforms">
              {data.platforms.map((item) => (
                <div
                  className="statistics-platform-row"
                  key={item.name}
                >
                  <div className="statistics-platform-name">
                    <div className="statistics-platform-icon">
                      <Gamepad2 size={22} />
                    </div>

                    <div>
                      <strong>{item.name}</strong>

                      <span>
                        Gry: {item.games} · Ukończone:{" "}
                        {item.completedGames}
                      </span>
                    </div>
                  </div>

                  <div className="statistics-platform-progress">
                    <div>
                      <span>
                        {item.completed}/{item.total}{" "}
                        osiągnięć
                      </span>

                      <strong>
                        {formatPercent(
                          item.percentage
                        )}
                      </strong>
                    </div>

                    <ProgressBar
                      value={item.percentage}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <div className="statistics-two-columns">
            <Panel
              title="Najrzadsze osiągnięcia"
              description="Twoje pięć najrzadszych zdobytych osiągnięć"
              icon={<Trophy size={22} />}
            >
              {data.rarest.length > 0 ? (
                <div className="statistics-ranking">
                  {data.rarest.map(
                    ({ game, achievement }, index) => {
                      const rarity =
                        getRarityPercent(achievement);

                      const iconUrl = getSafeUrl(
                        achievement.iconUrl ||
                        achievement.steamIconUrl ||
                        ""
                      );

                      return (
                        <Link
                          key={`${game.id}/${achievement.id}`}
                          to={`/library/${game.id}`}
                          className="statistics-ranking-item"
                        >
                          <span className="statistics-ranking-position">
                            {index + 1}
                          </span>

                          <div className="statistics-achievement-icon">
                            {iconUrl ? (
                              <img
                                src={iconUrl}
                                alt=""
                                loading="lazy"
                              />
                            ) : (
                              <Trophy size={22} />
                            )}
                          </div>

                          <div className="statistics-ranking-name">
                            <strong>
                              {achievement.name}
                            </strong>

                            <span>{game.title}</span>
                          </div>

                          <strong className="statistics-rarity-value">
                            {rarity === null
                              ? "—"
                              : formatPercent(rarity)}
                          </strong>
                        </Link>
                      );
                    }
                  )}
                </div>
              ) : (
                <EmptyMessage>
                  Brak zdobytych osiągnięć
                  z informacją o rzadkości Steam.
                </EmptyMessage>
              )}
            </Panel>

            <Panel
              title="Najbliżej 100%"
              description="Gry z najmniejszą liczbą pozostałych osiągnięć"
              icon={<Target size={22} />}
            >
              {data.closest.length > 0 ? (
                <div className="statistics-closest-games">
                  {data.closest.map((item) => {
                    const coverUrl = getSafeUrl(
                      item.game.coverUrl
                    );

                    return (
                      <Link
                        key={item.game.id}
                        to={`/library/${item.game.id}`}
                        className="statistics-closest-game"
                      >
                        <div className="statistics-game-cover">
                          {coverUrl ? (
                            <img
                              src={coverUrl}
                              alt=""
                              loading="lazy"
                            />
                          ) : (
                            <Gamepad2 size={24} />
                          )}
                        </div>

                        <div className="statistics-closest-content">
                          <div className="statistics-closest-heading">
                            <strong>
                              {item.game.title}
                            </strong>

                            <span>
                              {item.percentage}%
                            </span>
                          </div>

                          <ProgressBar
                            value={item.percentage}
                            color={STATISTICS_COLORS.green}
                          />

                          <div className="statistics-closest-footer">
                            <span>
                              {item.completed}/{item.total}
                            </span>

                            <span>
                              Pozostało: {item.remaining}
                            </span>
                          </div>
                        </div>

                        <ArrowRight
                          size={16}
                          className="statistics-game-arrow"
                        />
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <EmptyMessage>
                  Brak rozpoczętych gier,
                  które oczekują na ukończenie.
                </EmptyMessage>
              )}
            </Panel>
          </div>

          <div className="statistics-bottom-note">
            <ChartNoAxesCombined size={17} />

            Statystyki są obliczane na podstawie
            aktualnych danych Twojej biblioteki.
          </div>
        </>
      )}
    </div>
  );
}