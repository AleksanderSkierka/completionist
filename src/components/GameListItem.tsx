import { useSettings } from "../hooks/useSettings";
import { memo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Gamepad2,
  Pencil,
  Trash2,
  Trophy,
  Zap,
  ChevronRight,
} from "lucide-react";

import type { Game } from "../types";

import {
  getGameProgress,
} from "../utils/gameProgress";

import {
  useCompletionistScore,
} from "../hooks/useCompletionistScore";

interface GameListItemProps {
  game: Game;
  onEdit?: (game: Game) => void;
  onDelete?: (game: Game) => void;
}

const formatter = new Intl.NumberFormat("pl-PL");

function GameListItem({
  game,
  onEdit,
  onDelete,
}: GameListItemProps) {
  const { settings } = useSettings();

  const [failedImageUrl, setFailedImageUrl] =
    useState("");

  const {
    getGameScore,
    isReady,
  } = useCompletionistScore();

  const {
    completed,
    total,
    percentage,
    isCompleted,
    remaining,
  } = getGameProgress(game);

  const score = isReady
    ? getGameScore(game.id)
    : undefined;

  const hasImage =
    game.coverUrl &&
    failedImageUrl !== game.coverUrl;

  const statusLabel =
    total === 0
      ? "Brak osiągnięć"
      : isCompleted
      ? "Ukończona"
      : completed > 0
      ? "W trakcie"
      : "Nierozpoczęta";

  const statusClass =
    isCompleted
      ? "completed"
      : completed > 0
      ? "in-progress"
      : "not-started";

  return (
    <article
      className={
        `game-list-item ${
          isCompleted
            ? "game-list-item-completed"
            : ""
        }`
      }
    >
      <Link
        to={`/library/${game.id}`}
        className="game-list-link"
      >
        <div className="game-list-cover">
          {hasImage ? (
            <img
              src={game.coverUrl}
              alt={game.title}
              loading="lazy"
              onError={() =>
                setFailedImageUrl(game.coverUrl)
              }
            />
          ) : (
            <div className="game-list-placeholder">
              <Gamepad2 size={30} />
            </div>
          )}
        </div>

        <div className="game-list-title">
          <h3 title={game.title}>
            {game.title}
          </h3>

          <span className="game-list-platform">
            {game.platform === "Other"
              ? "Inna"
              : game.platform}
          </span>
        </div>

        <div className="game-list-status">
          <span
            className={
              `game-list-status-badge ${statusClass}`
            }
          >
            {isCompleted && (
              <Trophy size={13} />
            )}

            {statusLabel}
          </span>
        </div>

        <div className="game-list-progress">
          <div className="game-list-progress-heading">
            <span>
              {completed} / {total}
            </span>

            <strong
              className={
                isCompleted
                  ? "text-success"
                  : ""
              }
            >
              {percentage}%
            </strong>
          </div>

          <div
            className="game-list-progress-track"
            role="progressbar"
            aria-label={`Postęp: ${game.title}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percentage}
          >
            <div
              className={
                `game-list-progress-fill ${
                  isCompleted
                    ? "completed"
                    : ""
                }`
              }
              style={{
                width: `${percentage}%`,
              }}
            />
          </div>

          <span className="game-list-remaining">
            {total === 0
              ? "Brak osiągnięć"
              : `${remaining} pozostało`}
          </span>
        </div>

        <div className="game-list-xp">
          {settings.library.showXP && (
            <>
              <Zap size={17} />

              <strong>
                {score
                  ? `${formatter.format(score.totalXP)} XP`
                  : "— XP"}
              </strong>
            </>
          )}
        </div>

        <ChevronRight
          size={18}
          className="game-list-arrow"
        />
      </Link>

      {(onEdit || onDelete) && (
        <div className="game-list-actions">
          {onEdit && (
            <button
              type="button"
              className="game-list-action"
              title="Edytuj grę"
              aria-label={`Edytuj ${game.title}`}
              onClick={() => onEdit(game)}
            >
              <Pencil size={16} />
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              className="game-list-action danger"
              title="Usuń grę"
              aria-label={`Usuń ${game.title}`}
              onClick={() => onDelete(game)}
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default memo(GameListItem);