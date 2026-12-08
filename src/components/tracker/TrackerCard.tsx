import { Link } from "react-router-dom";
import {
  Gamepad2,
  GripVertical,
  CheckCircle2,
  PauseCircle,
  Trophy,
} from "lucide-react";

import type {
  Game,
  TrackerStatus,
  GamePriority,
} from "../../types";

import {
  TRACKER_COLUMNS,
  GAME_PRIORITIES,
  getTrackerStatus,
  getGamePriority,
} from "../../utils/trackerUtils";

import { getGameProgress } from "../../utils/gameProgress";

interface Props {
  game: Game;
  busy: boolean;
  onStatusChange: (status: TrackerStatus) => void;
  onPriorityChange: (priority: GamePriority) => void;
  onDetails: () => void;
}

export default function TrackerCard({
  game,
  busy,
  onStatusChange,
  onPriorityChange,
  onDetails,
}: Props) {
  const status = getTrackerStatus(game);
  const priority = getGamePriority(game);
  const progress = getGameProgress(game);

  const priorityColor = GAME_PRIORITIES.find(
    item => item.id === priority
  )?.color;

  return (
    <article
      className="tracker-card"
      draggable={!busy}
      onDragStart={event => {
        event.dataTransfer.setData(
          "text/plain",
          game.id
        );
        event.dataTransfer.effectAllowed = "move";
      }}
    >
      <div className="tracker-card-top">
        <GripVertical size={17} />
        <span>{game.platform}</span>
      </div>

      <button
        type="button"
        className="tracker-cover"
        onClick={onDetails}
      >
        {game.coverUrl ? (
          <img
            src={game.coverUrl}
            alt={game.title}
            loading="lazy"
          />
        ) : (
          <Gamepad2 size={38} />
        )}
      </button>

      <div className="tracker-card-body">
        <button
          type="button"
          className="tracker-title"
          onClick={onDetails}
        >
          {game.title}
        </button>

        {status === "finished" && (
          <div className="tracker-completion-label finished">
            <CheckCircle2 size={15} />
            <span>Gra ukończona</span>
          </div>
        )}

        {status === "paused" && (
          <div className="tracker-completion-label paused">
            <PauseCircle size={15} />
            <span>Rozgrywka wstrzymana</span>
          </div>
        )}

        {status !== "wishlist" && progress.isCompleted && (
          <div className="tracker-completion-label perfect">
            <Trophy size={15} />
            <span>100% osiągnięć</span>
          </div>
        )}

        {status !== "wishlist" && (
          <div className="tracker-progress">
            <div className="tracker-progress-label">
              <span>
                {progress.completed}/{progress.total}
              </span>
              <strong>{progress.percentage}%</strong>
            </div>

            <div className="tracker-progress-track">
              <div
                style={{
                  width: `${progress.percentage}%`,
                  background: progress.isCompleted
                    ? "#91ba54"
                    : "var(--accent)",
                }}
              />
            </div>
          </div>
        )}

        <label className="tracker-field">
          <span>Priorytet</span>

          <select
            value={priority}
            disabled={busy}
            style={{ color: priorityColor }}
            onChange={event =>
              onPriorityChange(
                event.target.value as GamePriority
              )
            }
          >
            {GAME_PRIORITIES.map(item => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label className="tracker-field">
          <span>Status</span>

          <select
            value={status}
            disabled={busy}
            onChange={event =>
              onStatusChange(
                event.target.value as TrackerStatus
              )
            }
          >
            {TRACKER_COLUMNS.map(column => (
              <option
                key={column.id}
                value={column.id}
              >
                {column.label}
              </option>
            ))}
          </select>
        </label>

        {status !== "wishlist" && (
          <Link
            className="tracker-details-link"
            to={`/library/${game.id}`}
          >
            Otwórz grę
          </Link>
        )}
      </div>
    </article>
  );
}