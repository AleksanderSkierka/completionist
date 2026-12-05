
import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

export default function ScoreDebug() {
  const {
    score,
    loading,
    error,
    isReady,
    gameScores,
  } = useCompletionistScore();

  return (
    <div
      style={{
        position: "fixed",
        bottom: 16,
        right: 16,
        zIndex: 9999,
        padding: 16,
        minWidth: 260,
        maxWidth: "calc(100vw - 32px)",
        background: "#192b3c",
        border: "1px solid #66c0f4",
        borderRadius: 8,
        color: "#ffffff",
        fontSize: 13,
        lineHeight: 1.8,
        boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
      }}
    >
      <strong style={{ color: "#66c0f4" }}>
        COMPLETIONIST SCORE DEBUG
      </strong>

      <hr />

      <div>
        Loading: {String(loading)}
      </div>

      <div>
        Ready: {String(isReady)}
      </div>

      <div>
        Error: {error ?? "Brak"}
      </div>

      {score && (
        <>
          <hr />

          <div>
            Total XP: {score.totalXP}
          </div>

          <div>
            Achievement XP:{" "}
            {score.breakdown.achievementXP}
          </div>

          <div>
            Bonus XP:{" "}
            {score.breakdown.bonusXP}
          </div>

          <div>
            Level: {score.level.level}
          </div>

          <div>
            Rank: {score.level.rank.name}
          </div>

          <div>
            Badges: {score.badges.unlocked}
            /{score.badges.total}
          </div>

          <div>
            Games: {score.statistics.totalGames}
          </div>

          <div>
            Game scores: {gameScores.size}
          </div>

          <div>
            Completed achievements:{" "}
            {score.statistics.completedAchievements}
          </div>

          <div>
            Completed games:{" "}
            {score.statistics.completedGames}
          </div>

          <div>
            Completed DLC:{" "}
            {score.statistics.completedDlc}
          </div>

          <div>
            Completed roadmaps:{" "}
            {score.statistics.completedRoadmaps}
          </div>

          <div>
            Current streak:{" "}
            {score.statistics.currentStreak}
          </div>

          <div>
            Longest streak:{" "}
            {score.statistics.longestStreak}
          </div>
        </>
      )}
    </div>
  );
}
