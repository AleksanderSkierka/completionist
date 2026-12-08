import { useSettings } from "../hooks/useSettings";

import { memo, useState } from "react";
import { Link } from "react-router-dom";

import {
  Trophy,
  ArrowUpRight,
  Pencil,
  Trash2,
  Gamepad2,
} from "lucide-react";

import type { Game } from "../types";

import {
  getGameProgress,
} from "../utils/gameProgress";

import GameProgressBar from "./GameProgressBar";
import GameXP from "./score/GameXP";

interface GameCardProps {
  game: Game;
  onEdit?: (game: Game) => void;
  onDelete?: (game: Game) => void;
}

function GameCard({
  game,
  onEdit,
  onDelete,
}: GameCardProps) {
  const { settings } = useSettings();

  const [failedImageUrl, setFailedImageUrl] =
    useState("");

  const {
    completed,
    total,
    percentage,
    isCompleted,
    remaining,
  } = getGameProgress(game);

  const hasImage =
    game.coverUrl &&
    failedImageUrl !== game.coverUrl;

  return (
    <article className="game-card">
      <Link
        to={`/library/${game.id}`}
        className="game-card-link"
      >
        <div className="game-cover">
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
            <div className="game-cover-placeholder">
              <Gamepad2 size={42} />
              <span>{game.title}</span>
            </div>
          )}

          <span className="platform-badge">
            {game.platform === "Other"
              ? "Inna"
              : game.platform}
          </span>

          {isCompleted && (
            <span className="completed-badge">
              <Trophy size={14} />
              100%
            </span>
          )}
        </div>

        <div className="game-card-content">
          <div className="game-card-heading">
            <h3>{game.title}</h3>
            <ArrowUpRight size={17} />
          </div>

          <div className="progress-info">
            <span>
              {completed} / {total} osiągnięć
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

          <GameProgressBar
            games={[game]}
            showLegend
          />

          <div className="game-card-footer">
            <span>
              {total === 0
                ? "Brak osiągnięć"
                : isCompleted
                ? "Ukończona"
                : completed > 0
                ? "W trakcie"
                : "Nierozpoczęta"}
            </span>

            {total > 0 && (
              <span>
                {remaining} pozostało
              </span>
            )}
          </div>

          {settings.library.showXP && (
            <GameXP gameId={game.id} />
          )}
        </div>
      </Link>

      {(onEdit || onDelete) && (
        <div className="game-card-actions">
          {onEdit && (
            <button
              className="card-action"
              onClick={() => onEdit(game)}
            >
              <Pencil size={15} />
              Edytuj
            </button>
          )}

          {onDelete && (
            <button
              className="card-action card-action-danger"
              onClick={() => onDelete(game)}
            >
              <Trash2 size={15} />
              Usuń
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export default memo(GameCard);
