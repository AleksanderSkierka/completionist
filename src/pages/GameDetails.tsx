import { useState } from "react";

import {
  useParams,
  Link,
} from "react-router-dom";

import {
  ArrowLeft,
  Trophy,
  Target,
  Gamepad2,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Map,
  MapPinned,
} from "lucide-react";

import { useGames } from "../context/GameContext";

import {
  getGameProgress,
} from "../utils/gameProgress";

import AchievementList from
  "../components/AchievementList";

import AchievementPackManager from
  "../components/AchievementPackManager";

import SteamIntegration from
  "../components/SteamIntegration";

import GameRoadmap from
  "../components/GameRoadmap";

import GameProgressBar from
  "../components/GameProgressBar";

import GameMaps from
  "../components/GameMaps";

import "../styles/achievements.css";
import "../styles/roadmaps.css";

type GameDetailsTab =
  | "achievements"
  | "roadmap"
  | "maps";

export default function GameDetails() {
  const { gameId } = useParams();

  const {
    games,
    loading,
  } = useGames();

  const [failedCover, setFailedCover] =
    useState("");

  const [activeTab, setActiveTab] =
    useState<GameDetailsTab>(
      "achievements"
    );

  const game = games.find(
    (item) => item.id === gameId
  );

  if (loading && !game) {
    return (
      <div className="page">
        <div className="roadmap-loading">
          <div className="spinner" />
          Ładowanie gry...
        </div>
      </div>
    );
  }

  if (!game) {
    return (
      <div className="page">
        <div className="empty-state">
          <Gamepad2 size={48} />

          <h2>Nie znaleziono gry</h2>

          <p>
            Gra mogła zostać usunięta
            z biblioteki.
          </p>

          <Link
            to="/library"
            className="secondary-button"
          >
            Wróć do biblioteki
          </Link>
        </div>
      </div>
    );
  }

  const {
    total,
    completed,
    remaining,
    percentage,
    isCompleted,
  } = getGameProgress(game);

  const missable = game.achievements.filter(
    (achievement) =>
      achievement.missable &&
      !achievement.completed
  ).length;

  const online = game.achievements.filter(
    (achievement) =>
      achievement.online &&
      !achievement.completed
  ).length;

  const stats = [
    {
      label: "Wszystkie",
      value: total,
      icon: Trophy,
    },
    {
      label: "Zdobyte",
      value: completed,
      icon: CheckCircle2,
    },
    {
      label: "Pozostało",
      value: remaining,
      icon: Target,
    },
    {
      label: "Ukończenie",
      value: `${percentage}%`,
      icon: Gamepad2,
    },
  ];

  return (
    <div className="page game-details-page">
      <Link
        className="game-details-back"
        to="/library"
      >
        <ArrowLeft size={17} />
        Wróć do biblioteki
      </Link>

      <div className="game-details-hero">
        {game.coverUrl &&
          failedCover !== game.coverUrl && (
            <img
              className="game-details-background"
              src={game.coverUrl}
              alt=""
              onError={() =>
                setFailedCover(game.coverUrl)
              }
            />
          )}

        <div className="game-details-hero-content">
          <div className="game-details-platform">
            {game.platform === "Other"
              ? "Inna platforma"
              : game.platform}
            {" · PC"}
          </div>

          <h1>{game.title}</h1>

          {game.description && (
            <p>{game.description}</p>
          )}

          {isCompleted && (
            <div className="game-completed-label">
              <Trophy size={18} />
              Wszystkie zapisane osiągnięcia zdobyte!
            </div>
          )}
        </div>
      </div>

      <div className="game-details-stats">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              className="game-details-stat"
              key={stat.label}
            >
              <div>
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
              </div>

              <Icon size={25} />
            </div>
          );
        })}
      </div>

      <div className="game-details-progress">
        <div className="achievement-section-heading">
          <h3>Ogólny postęp</h3>

          <strong>
            {completed} / {total}
          </strong>
        </div>

        <GameProgressBar
          games={[game]}
          showLegend
          large
        />

        <div className="game-details-warnings">
          {missable > 0 && (
            <span>
              <AlertTriangle size={16} />
              {missable} do pominięcia
            </span>
          )}

          {online > 0 && (
            <span>
              <Globe size={16} />
              {online} online
            </span>
          )}
        </div>
      </div>

      <div
        className="game-content-tabs"
        aria-label="Widok szczegółów gry"
      >
        <button
          type="button"
          className={
            "game-content-tab" +
            (activeTab === "achievements"
              ? " active"
              : "")
          }
          aria-pressed={
            activeTab === "achievements"
          }
          onClick={() =>
            setActiveTab("achievements")
          }
        >
          <Trophy size={19} />
          Osiągnięcia

          <span>
            {game.achievements.length}
          </span>
        </button>

        <button
          type="button"
          className={
            "game-content-tab" +
            (activeTab === "roadmap"
              ? " active"
              : "")
          }
          aria-pressed={
            activeTab === "roadmap"
          }
          onClick={() =>
            setActiveTab("roadmap")
          }
        >
          <Map size={19} />
          Roadmapa
        </button>

        <button
          type="button"
          className={
            "game-content-tab" +
            (activeTab === "maps"
              ? " active"
              : "")
          }
          aria-pressed={
            activeTab === "maps"
          }
          onClick={() =>
            setActiveTab("maps")
          }
        >
          <MapPinned size={19} />
          Mapy
        </button>
      </div>

      {activeTab === "achievements" && (
        <>
          {game.platform === "Steam" && (
            <SteamIntegration
              key={`steam-${game.id}`}
              game={game}
            />
          )}

          <AchievementPackManager
            key={`packs-${game.id}`}
            game={game}
          />

          <AchievementList
            key={game.id}
            games={[game]}
            allowAdd
          />
        </>
      )}

      {activeTab === "roadmap" && (
        <GameRoadmap
          key={`roadmap-${game.id}`}
          game={game}
        />
      )}

      {activeTab === "maps" && (
        <GameMaps
          key={`maps-${game.id}`}
          game={game}
        />
      )}
    </div>
  );
}