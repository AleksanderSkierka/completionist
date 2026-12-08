import { useState } from "react";

import {
  UserCircle,
  Pencil,
  Copy,
  Check,
  CalendarDays,
  Gamepad2,
  Trophy,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { useGames } from "../../context/GameContext";

import { useProfile } from "../../hooks/useProfile";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import BadgeCard from "../score/BadgeCard";
import ProfileEditor from "./ProfileEditor";

import "../../styles/profile.css";

export default function ProfileHeader() {
  const { user } = useAuth();
  const { games } = useGames();

  const {
    profile,
    images,
    loading,
    error,
    retry,
  } = useProfile();

  const { score, isReady } =
    useCompletionistScore();

  const [editing, setEditing] =
    useState(false);

  const [copied, setCopied] =
    useState(false);

  const [copyError, setCopyError] =
    useState(false);

  if (loading) {
    return (
      <section
        className="profile-status-panel"
        role="status"
      >
        <div className="spinner" />
        <p>Wczytywanie profilu...</p>
      </section>
    );
  }

  if (error || !profile) {
    return (
      <section className="profile-status-panel">
        <AlertTriangle size={25} />

        <p>
          {error || "Profil jest niedostępny."}
        </p>

        <button
          className="profile-action-button"
          onClick={retry}
        >
          <RefreshCw size={16} />
          Spróbuj ponownie
        </button>
      </section>
    );
  }

  const favoriteGames = profile.favoriteGames
    .map(id => games.find(game => game.id === id))
    .filter(game => game !== undefined)
    .filter(game => game.trackerStatus !== "wishlist");

  const unlockedBadges =
    score?.badges.unlockedBadges ?? [];

  const featuredBadges = profile.featuredBadges
    .map(id =>
      unlockedBadges.find(
        progress => progress.badge.id === id
      )
    )
    .filter(progress => progress !== undefined);

  const joinedAt = user?.metadata.creationTime
    ? new Date(user.metadata.creationTime)
    : profile.createdAt?.toDate();

  const joinedLabel = joinedAt
    ? new Intl.DateTimeFormat("pl-PL", {
        month: "long",
        year: "numeric",
      }).format(joinedAt)
    : null;

  const friendCode = profile.friendCode;

  async function copyFriendCode() {
    try {
      await navigator.clipboard.writeText(friendCode);

      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }

  return (
    <>
      <section className="social-profile">
        <div className="social-profile-banner">
          {images?.banner && (
            <img
              src={images.banner}
              alt="Baner profilowy"
            />
          )}
        </div>

        <div className="social-profile-content">
          <div className="social-profile-identity">
            <div className="social-profile-avatar">
              {images?.avatar ? (
                <img
                  src={images.avatar}
                  alt="Awatar użytkownika"
                />
              ) : (
                <UserCircle size={65} />
              )}
            </div>

            <div className="social-profile-name">
              <h2>{profile.displayName}</h2>

              {score && isReady && (
                <span
                  className="social-profile-rank"
                  style={{
                    color: score.level.rank.color,
                  }}
                >
                  {score.level.rank.name}
                  {" · "}
                  Poziom {score.level.level}
                </span>
              )}

              <div className="social-profile-code">
                <span>ID:</span>

                <strong>{friendCode}</strong>

                <button
                  className="profile-icon-button"
                  aria-label="Kopiuj identyfikator"
                  title="Kopiuj identyfikator"
                  onClick={() => void copyFriendCode()}
                >
                  {copied ? (
                    <Check size={16} />
                  ) : (
                    <Copy size={16} />
                  )}
                </button>

                {copied && (
                  <small role="status">
                    Skopiowano
                  </small>
                )}
              </div>

              {copyError && (
                <small className="profile-copy-error">
                  Skopiuj identyfikator ręcznie.
                </small>
              )}
            </div>

            <button
              className="profile-action-button profile-edit-button"
              onClick={() => setEditing(true)}
              disabled={!isReady}
            >
              <Pencil size={16} />
              Edytuj profil
            </button>
          </div>

          <div className="social-profile-bio">
            {profile.bio || (
              <span className="profile-muted">
                Nie dodano jeszcze opisu.
              </span>
            )}
          </div>

          {joinedLabel && (
            <div className="social-profile-joined">
              <CalendarDays size={15} />
              Dołączono: {joinedLabel}
            </div>
          )}
        </div>
      </section>

      {editing && (
        <ProfileEditor
          profile={profile}
          images={images}
          games={games}
          badges={unlockedBadges}
          onClose={() => setEditing(false)}
        />
      )}

      <section className="profile-showcase">
        <div className="profile-section-heading">
          <h3>
            <Gamepad2 size={21} />
            Ulubione gry
          </h3>

          <span>{favoriteGames.length}/6</span>
        </div>

        {favoriteGames.length === 0 ? (
          <p className="profile-muted">
            Dodaj ulubione gry podczas edycji profilu.
          </p>
        ) : (
          <div className="profile-favorite-grid">
            {favoriteGames.map(game => (
              <Link
                key={game.id}
                to={`/library/${game.id}`}
                className="profile-favorite-game"
              >
                <div className="profile-favorite-cover">
                  {game.coverUrl ? (
                    <img
                      src={game.coverUrl}
                      alt=""
                      loading="lazy"
                    />
                  ) : (
                    <Gamepad2 size={32} />
                  )}
                </div>

                <div className="profile-favorite-info">
                  <strong>{game.title}</strong>
                  <span>{game.platform}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="profile-showcase">
        <div className="profile-section-heading">
          <h3>
            <Trophy size={21} />
            Wyróżnione odznaki
          </h3>

          <span>{featuredBadges.length}/6</span>
        </div>

        {featuredBadges.length === 0 ? (
          <p className="profile-muted">
            Wybierz zdobyte odznaki,
            które chcesz tutaj wyświetlić.
          </p>
        ) : (
          <div className="profile-featured-badges">
            {featuredBadges.map(progress => (
              <BadgeCard
                key={progress.badge.id}
                progress={progress}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}