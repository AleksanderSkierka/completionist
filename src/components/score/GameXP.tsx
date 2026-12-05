
import { Zap, Trophy } from "lucide-react";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import "../../styles/card-score.css";

interface GameXPProps {
  gameId: string;
}

const formatter = new Intl.NumberFormat("pl-PL");

export default function GameXP({
  gameId,
}: GameXPProps) {
  const {
    getGameScore,
    isReady,
    loading,
    error,
  } = useCompletionistScore();

  if (loading) {
    return (
      <div className="game-card-xp game-card-xp--pending">
        Obliczanie XP...
      </div>
    );
  }

  if (error || !isReady) {
    return (
      <div className="game-card-xp game-card-xp--pending">
        Punktacja niedostępna
      </div>
    );
  }

  const score = getGameScore(gameId);

  if (!score) {
    return null;
  }

  return (
    <div className="game-card-xp">
      <div className="game-card-xp-main">
        <Zap size={22} aria-hidden="true" />

        <div>
          <span>Zdobyte doświadczenie</span>

          <strong>
            {formatter.format(score.totalXP)} XP
          </strong>
        </div>
      </div>

      <div className="game-card-xp-breakdown">
        <div>
          <span>Osiągnięcia</span>

          <strong>
            {formatter.format(score.achievementXP)} XP
          </strong>
        </div>

        <div>
          <span>
            <Trophy size={12} aria-hidden="true" />
            Bonusy
          </span>

          <strong className="game-card-xp-bonus">
            +{formatter.format(score.bonusXP)} XP
          </strong>
        </div>
      </div>
    </div>
  );
}
