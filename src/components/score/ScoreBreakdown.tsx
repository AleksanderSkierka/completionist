
import {
  ChartNoAxesColumn,
  Gem,
  Trophy,
} from "lucide-react";

import type {
  ScoreBreakdown as ScoreBreakdownData,
} from "../../types/score";

import "../../styles/score.css";

interface ScoreBreakdownProps {
  breakdown: ScoreBreakdownData;
}

const numberFormatter =
  new Intl.NumberFormat("pl-PL");

const percentFormatter =
  new Intl.NumberFormat("pl-PL", {
    maximumFractionDigits: 1,
  });

function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export default function ScoreBreakdown({
  breakdown,
}: ScoreBreakdownProps) {
  const {
    totalXP,
    achievementXP,
    bonusXP,
    rarities,
    bonuses,
  } = breakdown;

  const achievementPercentage =
    totalXP > 0
      ? achievementXP / totalXP * 100
      : 0;

  const bonusPercentage =
    totalXP > 0
      ? bonusXP / totalXP * 100
      : 0;

  return (
    <section className="score-panel score-breakdown">
      <div className="score-panel-heading">
        <div>
          <h2>Struktura punktacji</h2>

          <p>
            Sprawdź, skąd pochodzą Twoje punkty XP.
          </p>
        </div>

        <ChartNoAxesColumn size={23} />
      </div>

      <div className="score-breakdown-total">
        <span>Łączna punktacja</span>

        <strong>
          {formatNumber(totalXP)} XP
        </strong>
      </div>

      <div
        className="score-breakdown-track"
        role="img"
        aria-label={
          `Osiągnięcia: ${formatNumber(achievementXP)} XP, ` +
          `premie: ${formatNumber(bonusXP)} XP`
        }
      >
        <div
          className="score-breakdown-achievements"
          style={{
            width: `${achievementPercentage}%`,
          }}
        />

        <div
          className="score-breakdown-bonuses"
          style={{
            width: `${bonusPercentage}%`,
          }}
        />
      </div>

      <div className="score-breakdown-legend">
        <div className="score-breakdown-legend-item">
          <span className="score-color-dot score-dot-blue" />

          <span>Osiągnięcia</span>

          <strong>
            {formatNumber(achievementXP)} XP
          </strong>

          <small>
            {percentFormatter.format(
              achievementPercentage
            )}%
          </small>
        </div>

        <div className="score-breakdown-legend-item">
          <span className="score-color-dot score-dot-gold" />

          <span>Premie</span>

          <strong>
            {formatNumber(bonusXP)} XP
          </strong>

          <small>
            {percentFormatter.format(
              bonusPercentage
            )}%
          </small>
        </div>
      </div>

      <div className="score-breakdown-section">
        <h3>
          <Gem size={18} />
          Osiągnięcia według rzadkości
        </h3>

        {rarities.map((item) => {
          const percentage =
            achievementXP > 0
              ? item.totalXP / achievementXP * 100
              : 0;

          return (
            <div
              className="score-breakdown-row"
              key={item.rarity}
            >
              <div className="score-breakdown-row-heading">
                <div>
                  <span
                    className="score-color-dot"
                    style={{
                      backgroundColor: item.color,
                    }}
                  />

                  <span>{item.name}</span>
                </div>

                <strong style={{ color: item.color }}>
                  {formatNumber(item.totalXP)} XP
                </strong>
              </div>

              <div
                className="score-progress-track score-progress-track--small"
                aria-hidden="true"
              >
                <div
                  className="score-progress-fill"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: item.color,
                  }}
                />
              </div>

              <div className="score-breakdown-row-footer">
                <span>
                  {formatNumber(item.count)}
                  {" × "}
                  {formatNumber(item.xpPerAchievement)}
                  {" XP"}
                </span>

                <span>
                  {percentFormatter.format(percentage)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="score-breakdown-section">
        <h3>
          <Trophy size={18} />
          Premie za ukończenie
        </h3>

        {bonuses.map((item) => (
          <div
            className="score-bonus-row"
            key={item.type}
          >
            <div className="score-bonus-row-info">
              <span
                className="score-color-dot"
                style={{
                  backgroundColor: item.color,
                }}
              />

              <div>
                <strong>{item.name}</strong>

                <small>
                  {formatNumber(item.count)}
                  {" × "}
                  {formatNumber(item.xpPerBonus)}
                  {" XP"}
                </small>
              </div>
            </div>

            <strong style={{ color: item.color }}>
              +{formatNumber(item.totalXP)} XP
            </strong>
          </div>
        ))}
      </div>
    </section>
  );
}
