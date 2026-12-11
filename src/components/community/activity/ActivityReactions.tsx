import {
  AlertCircle,
} from "lucide-react";

import {
  useActivityReactions,
} from "../../../hooks/useActivityReactions";

import type {
  ActivityReaction,
} from "../../../types/activityFeed";

const REACTIONS: {
  type: ActivityReaction;
  emoji: string;
  label: string;
}[] = [
  {
    type: "like",
    emoji: "👍",
    label: "Lubię to",
  },
  {
    type: "fire",
    emoji: "🔥",
    label: "Ogień",
  },
  {
    type: "trophy",
    emoji: "🏆",
    label: "Gratulacje",
  },
  {
    type: "heart",
    emoji: "❤️",
    label: "Super",
  },
];

interface ActivityReactionsProps {
  authorId: string;
  date: string;
  instanceId: string;
}

export default function ActivityReactions({
  authorId,
  date,
  instanceId,
}: ActivityReactionsProps) {
  const {
    summary,
    loading,
    saving,
    error,
    react,
    refresh,
  } = useActivityReactions(
    authorId,
    date,
    instanceId
  );

  return (
    <div className="feed-reactions">
      <div className="feed-reaction-bar">
        {REACTIONS.map(reaction => {
          const selected =
            summary.ownReaction ===
            reaction.type;

          const count =
            summary.counts[reaction.type];

          return (
            <button
              key={reaction.type}
              type="button"

              className={
                `feed-reaction-button ${
                  selected
                    ? "feed-reaction-selected"
                    : ""
                }`
              }

              disabled={loading || saving}

              aria-pressed={selected}

              aria-label={
                `${reaction.label}: ${count}`
              }

              title={
                selected
                  ? `Usuń reakcję: ${reaction.label}`
                  : reaction.label
              }

              onClick={() =>
                void react(reaction.type)
              }
            >
              <span
                className="feed-reaction-emoji"
                aria-hidden="true"
              >
                {reaction.emoji}
              </span>

              {count > 0 && (
                <span className="feed-reaction-count">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          className="feed-reaction-error"
          role="alert"
        >
          <AlertCircle size={14} />

          <span>{error}</span>

          <button
            type="button"
            onClick={refresh}
          >
            Ponów
          </button>
        </div>
      )}
    </div>
  );
}