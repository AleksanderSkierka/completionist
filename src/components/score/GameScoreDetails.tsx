
import {
  Zap,
  Trophy,
  Gamepad2,
  Puzzle,
  Route,
  CheckCircle2,
  Lock,
  Minus,
} from "lucide-react";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import {
  SCORE_BONUSES,
} from "../../config/scoreConfig";

import type {
  ScoreBonusType,
} from "../../types/score";

import "../../styles/card-score.css";

interface GameScoreDetailsProps {
  gameId: string;
}

const formatter = new Intl.NumberFormat("pl-PL");

const bonusIcons = {
  base_game: Gamepad2,
  dlc: Puzzle,
  full_game: Trophy,
  roadmap: Route,
};

function formatNumber(value: number): string {
  return formatter.format(value);
}

export default function GameScoreDetails({
  gameId,
}: GameScoreDetailsProps) {
  const {
    getGameScore,
    loading,
    error,
    isReady,
  } = useCompletionistScore();

  if (loading) {
    return (
      <section
        className="game-score-details"
        role="status"
      >
        Obliczanie punktacji gry...
      </section>
    );
  }

  if (error || !isReady) {
    return (
      <section
        className="game-score-details"
        role="status"
      >
        Punktacja gry jest niedostępna.
      </section>
    );
  }

  const score = getGameScore(gameId);

  if (!score) {
    return null;
  }

  const achievementPercentage =
    score.totalXP > 0
      ? (score.achievementXP / score.totalXP) * 100
      : 0;

  const bonusPercentage =
    score.totalXP > 0
      ? (score.bonusXP / score.totalXP) * 100
      : 0;

  function getBonusStatus(
    type: ScoreBonusType,
    count: number
  ): string {
    if (type === "dlc") {
      if (score!.totalDlc === 0) {
        return "Brak zapisanych DLC";
      }

      return (
        `${score!.completedDlc} / ` +
        `${score!.totalDlc} ukończonych DLC`
      );
    }

    return count > 0
      ? "Bonus zdobyty"
      : "Bonus niezdobyty";
  }

  return (
    <section
      className="game-score-details"
      aria-label="Punktacja gry"
    >
      <div className="game-score-details-heading">
        <div>
          <span className="game-score-eyebrow">
            COMPLETIONIST SCORE
          </span>

          <h2>Doświadczenie z gry</h2>

          <p>
            Punkty zdobyte za osiągnięcia
            i bonusy za ukończenie.
          </p>
        </div>

        <div className="game-score-heading-icon">
          <Zap size={28} aria-hidden="true" />
        </div>
      </div>

      <div className="game-score-total">
        <span>Łącznie zdobyte doświadczenie</span>

        <strong>
          {formatNumber(score.totalXP)} XP
        </strong>
      </div>

      <div
        className="game-score-stacked-track"
        role="img"
        aria-label={
          `Osiągnięcia: ${score.achievementXP} XP, ` +
          `bonusy: ${score.bonusXP} XP`
        }
      >
        <div
          className="game-score-stacked-achievements"
          style={{
            width: `${achievementPercentage}%`,
          }}
        />

        <div
          className="game-score-stacked-bonuses"
          style={{
            width: `${bonusPercentage}%`,
          }}
        />
      </div>

      <div className="game-score-totals-grid">
        <div className="game-score-total-card">
          <Zap size={21} aria-hidden="true" />

          <div>
            <span>XP za osiągnięcia</span>

            <strong>
              {formatNumber(score.achievementXP)} XP
            </strong>
          </div>
        </div>

        <div className="game-score-total-card game-score-total-card--bonus">
          <Trophy size={21} aria-hidden="true" />

          <div>
            <span>XP za bonusy</span>

            <strong>
              {formatNumber(score.bonusXP)} XP
            </strong>
          </div>
        </div>
      </div>

      <div className="game-score-details-grid">
        <section className="game-score-subsection">
          <h3>XP według rzadkości</h3>

          <div className="game-score-rarity-list">
            {score.rarities.map((rarity) => {
              const percentage =
                score.achievementXP > 0
                  ? (
                      rarity.totalXP /
                      score.achievementXP
                    ) * 100
                  : 0;

              return (
                <div
                  className="game-score-rarity-row"
                  key={rarity.rarity}
                >
                  <div className="game-score-rarity-heading">
                    <span
                      className="game-score-rarity-name"
                      style={{ color: rarity.color }}
                    >
                      <span
                        className="game-score-rarity-dot"
                        style={{
                          backgroundColor: rarity.color,
                        }}
                      />

                      {rarity.name}
                    </span>

                    <strong>
                      {formatNumber(rarity.totalXP)} XP
                    </strong>
                  </div>

                  <div className="game-score-rarity-track">
                    <div
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: rarity.color,
                      }}
                    />
                  </div>

                  <span className="game-score-rarity-caption">
                    {formatNumber(rarity.count)}
                    {" × "}
                    {rarity.xpPerAchievement} XP
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="game-score-subsection">
          <h3>Bonusy za ukończenie</h3>

          <div className="game-score-bonus-list">
            {score.bonuses.map((bonus) => {
              const definition =
                SCORE_BONUSES[bonus.type];

              const Icon =
                bonusIcons[bonus.type];

              const earned = bonus.count > 0;

              const noDlc =
                bonus.type === "dlc" &&
                score.totalDlc === 0;

              const fullyEarned =
                bonus.type === "dlc"
                  ? score.totalDlc > 0 &&
                    score.completedDlc === score.totalDlc
                  : earned;

              const StatusIcon = noDlc
                ? Minus
                : fullyEarned
                  ? CheckCircle2
                  : Lock;

              return (
                <div
                  key={bonus.type}
                  className={
                    "game-score-bonus-row" +
                    (earned
                      ? " game-score-bonus-row--earned"
                      : "")
                  }
                  title={definition.description}
                >
                  <div
                    className="game-score-bonus-icon"
                    style={{
                      color: earned
                        ? definition.color
                        : "#7898b3",
                    }}
                  >
                    <Icon
                      size={20}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="game-score-bonus-info">
                    <strong>{bonus.name}</strong>

                    <span>
                      {getBonusStatus(
                        bonus.type,
                        bonus.count
                      )}
                    </span>

                    {bonus.type === "dlc" && !noDlc && (
                      <small>
                        {bonus.xpPerBonus} XP za każde DLC
                      </small>
                    )}
                  </div>

                  <div className="game-score-bonus-value">
                    <strong
                      className={
                        earned
                          ? "game-score-bonus-earned"
                          : ""
                      }
                    >
                      {earned ? "+" : ""}
                      {formatNumber(bonus.totalXP)} XP
                    </strong>

                    {!earned && !noDlc && (
                      <small>
                        {bonus.xpPerBonus} XP za ukończenie
                      </small>
                    )}
                  </div>

                  <StatusIcon
                    size={16}
                    aria-hidden="true"
                    className={
                      fullyEarned
                        ? "game-score-status-earned"
                        : "game-score-status-locked"
                    }
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <p className="game-score-details-note">
        Punktacja uwzględnia aktualny stan zapisanych
        osiągnięć, dodatków i roadmapy. Cofnięcie
        osiągnięcia lub zmiana jego rzadkości może
        zmienić liczbę zdobytych XP.
      </p>
    </section>
  );
}
