import {
  Trophy,
  Gamepad2,
  CircleCheck,
  Medal,
  Flame,
  Route,
  Puzzle,
  Gem,
  Target,
  CalendarDays,
  Layers,
  Zap,
} from "lucide-react";

import type {
  CompletionistScore,
} from "../../types/score";

import "../../styles/score.css";

interface ProfileStatisticsProps {
  score: CompletionistScore;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export default function ProfileStatistics({
  score,
}: ProfileStatisticsProps) {
  const { statistics, badges } = score;

  const metrics = [
    {
      title: "Zdobyte osiągnięcia",
      value: formatNumber(
        statistics.completedAchievements
      ),
      description:
        `Z ${formatNumber(statistics.totalAchievements)} dostępnych`,
      icon: Trophy,
      color: "#e8bd68",
    },
    {
      title: "Ukończone gry",
      value: formatNumber(
        statistics.completedGames
      ),
      description: "Gry ukończone w 100%",
      icon: CircleCheck,
      color: "#91ba54",
    },
    {
      title: "Zdobyte odznaki",
      value: `${badges.unlocked}/${badges.total}`,
      description: "Odznaki profilu gracza",
      icon: Medal,
      color: "#b49ae8",
    },
    {
      title: "Gry w bibliotece",
      value: formatNumber(
        statistics.totalGames
      ),
      description: "Wszystkie dodane gry",
      icon: Gamepad2,
      color: "#66c0f4",
    },
    {
      title: "Ukończone gry podstawowe",
      value: formatNumber(
        statistics.completedBaseGames
      ),
      description: "Bez wymagań DLC",
      icon: Layers,
      color: "#91ba54",
    },
    {
      title: "Ukończone DLC",
      value: formatNumber(
        statistics.completedDlc
      ),
      description: "Kompletne zestawy osiągnięć DLC",
      icon: Puzzle,
      color: "#66c0f4",
    },
    {
      title: "Ukończone roadmapy",
      value: formatNumber(
        statistics.completedRoadmaps
      ),
      description: "Wszystkie etapy zrealizowane",
      icon: Route,
      color: "#b49ae8",
    },
    {
      title: "Legendarne osiągnięcia",
      value: formatNumber(
        statistics.legendaryAchievements
      ),
      description: "Rzadkość poniżej 1%",
      icon: Gem,
      color: "#e8bd68",
    },
    {
      title: "Odkryte gry",
      value: formatNumber(
        statistics.gamesWithCompletedAchievements
      ),
      description: "Gry ze zdobytym osiągnięciem",
      icon: Target,
      color: "#56c9c1",
    },
    {
      title: "Aktualna seria",
      value: `${formatNumber(statistics.currentStreak)} dni`,
      description: "Kolejne dni aktywności",
      icon: Zap,
      color: "#f39c62",
    },
    {
      title: "Najdłuższa seria",
      value: `${formatNumber(statistics.longestStreak)} dni`,
      description: "Twój rekord aktywności",
      icon: Flame,
      color: "#f39c62",
    },
    {
      title: "Aktywne dni",
      value: formatNumber(
        statistics.activeDays
      ),
      description: "Dni ze zdobytym osiągnięciem",
      icon: CalendarDays,
      color: "#66c0f4",
    },
  ];

  return (
    <section
      className="score-profile-statistics"
      aria-label="Statystyki gracza"
    >
      <div className="score-section-heading">
        <div>
          <h2>Statystyki gracza</h2>

          <p>
            Podsumowanie Twojej drogi do 100%.
          </p>
        </div>
      </div>

      <div className="score-metrics-grid">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <article
              className="score-metric"
              key={metric.title}
            >
              <div className="score-metric-heading">
                <span>{metric.title}</span>

                <div
                  className="score-metric-icon"
                  style={{ color: metric.color }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <strong
                className="score-metric-value"
                style={{ color: metric.color }}
              >
                {metric.value}
              </strong>

              <span className="score-metric-description">
                {metric.description}
              </span>
            </article>
          );
        })}
      </div>
    </section>
  );
}