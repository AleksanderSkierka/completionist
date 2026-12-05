
import { Zap } from "lucide-react";
import type { CSSProperties } from "react";

import type { Achievement } from "../../types";

import {
  getAchievementXPValue,
  getScoreRarity,
} from "../../utils/scoreUtils";

import {
  SCORE_RARITIES,
} from "../../config/scoreConfig";

import "../../styles/card-score.css";

interface AchievementXPProps {
  achievement: Achievement;
}

const formatter = new Intl.NumberFormat("pl-PL");

export default function AchievementXP({
  achievement,
}: AchievementXPProps) {
  const rarity = getScoreRarity(achievement);
  const definition = SCORE_RARITIES[rarity];
  const xp = getAchievementXPValue(achievement);
  const completed = achievement.completed;

  const style = {
    "--achievement-xp-color": definition.color,
  } as CSSProperties;

  return (
    <span
      className={`achievement-xp ${
        completed
          ? "achievement-xp--earned"
          : "achievement-xp--available"
      }`}
      style={style}
      title={`${definition.name} – ${xp} XP`}
    >
      <Zap size={13} aria-hidden="true" />

      <strong>
        {completed ? "+" : ""}
        {formatter.format(xp)} XP
      </strong>

      <span className="achievement-xp-status">
        {completed ? "Zdobyte" : "Do zdobycia"}
      </span>
    </span>
  );
}
