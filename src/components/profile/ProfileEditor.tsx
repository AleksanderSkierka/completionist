import { useState } from "react";

import type {
  ChangeEvent,
  FormEvent,
} from "react";

import {
  Camera,
  ImagePlus,
  Trash2,
  Save,
  X,
  UserCircle,
  Trophy,
  Gamepad2,
} from "lucide-react";

import { useProfile } from "../../hooks/useProfile";

import {
  compressAvatar,
  compressBanner,
  getImageSizeKB,
} from "../../utils/profileImageUtils";

import type { Game } from "../../types";

import type {
  BadgeProgress,
} from "../../types/score";

import type {
  UserProfile,
  ProfileImages,
} from "../../types/profile";

interface ProfileEditorProps {
  profile: UserProfile;
  images: ProfileImages | null;
  games: Game[];
  badges: BadgeProgress[];
  onClose: () => void;
}

export default function ProfileEditor({
  profile,
  images,
  games,
  badges,
  onClose,
}: ProfileEditorProps) {
  const {
    updateProfile,
    updateImages,
  } = useProfile();

  const [displayName, setDisplayName] =
    useState(profile.displayName);

  const [bio, setBio] =
    useState(profile.bio);

  const [avatar, setAvatar] =
    useState(images?.avatar ?? "");

  const [banner, setBanner] =
    useState(images?.banner ?? "");

  const [favoriteGames, setFavoriteGames] =
    useState<string[]>(profile.favoriteGames);

  const [featuredBadges, setFeaturedBadges] =
    useState<string[]>(profile.featuredBadges);

  const [saving, setSaving] =
    useState(false);

  const [processing, setProcessing] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [gameSearch, setGameSearch] =
    useState("");

  const availableGames = games.filter(
    game => game.trackerStatus !== "wishlist"
  );

  const filteredGames = availableGames.filter(
    game =>
      game.title.toLowerCase().includes(
        gameSearch.toLowerCase().trim()
      )
  );

  const unlockedBadges = badges.filter(
    progress => progress.unlocked
  );

  const busy = saving || processing;

  async function handleImage(
    event: ChangeEvent<HTMLInputElement>,
    type: "avatar" | "banner"
  ) {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    setProcessing(true);
    setError(null);

    try {
      if (type === "avatar") {
        setAvatar(await compressAvatar(file));
      } else {
        setBanner(await compressBanner(file));
      }
    } catch (imageError) {
      setError(
        imageError instanceof Error
          ? imageError.message
          : "Nie udało się przygotować obrazu."
      );
    } finally {
      setProcessing(false);
    }
  }

  function toggleGame(gameId: string) {
    setError(null);

    if (favoriteGames.includes(gameId)) {
      setFavoriteGames(
        previous =>
          previous.filter(id => id !== gameId)
      );

      return;
    }

    if (favoriteGames.length >= 6) {
      setError(
        "Możesz wybrać maksymalnie 6 gier."
      );

      return;
    }

    setFavoriteGames(
      previous => [...previous, gameId]
    );
  }

  function toggleBadge(badgeId: string) {
    setError(null);

    if (featuredBadges.includes(badgeId)) {
      setFeaturedBadges(
        previous =>
          previous.filter(id => id !== badgeId)
      );

      return;
    }

    if (featuredBadges.length >= 6) {
      setError(
        "Możesz wyróżnić maksymalnie 6 odznak."
      );

      return;
    }

    setFeaturedBadges(
      previous => [...previous, badgeId]
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (busy) return;

    if (!displayName.trim()) {
      setError("Podaj nazwę wyświetlaną.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),

        favoriteGames: favoriteGames.filter(
          id =>
            availableGames.some(
              game => game.id === id
            )
        ),

        featuredBadges: featuredBadges.filter(
          id =>
            unlockedBadges.some(
              progress => progress.badge.id === id
            )
        ),
      });

      const imagesChanged =
        avatar !== (images?.avatar ?? "") ||
        banner !== (images?.banner ?? "");

      if (imagesChanged) {
        await updateImages({
          avatar,
          banner,
        });
      }

      onClose();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Nie udało się zapisać profilu."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      className="profile-editor"
      onSubmit={handleSubmit}
    >
      <div className="profile-editor-heading">
        <div>
          <h2>Edytuj profil</h2>

          <p>
            Dostosuj wygląd swojego profilu
            Completionist.
          </p>
        </div>

<div className="profile-editor-heading-actions">
  <button
    type="submit"
    className="profile-primary-button"
    disabled={busy}
  >
    <Save size={17} />

    {saving
      ? "Zapisywanie..."
      : "Zapisz profil"}
  </button>

  <button
    type="button"
    className="profile-icon-button"
    aria-label="Zamknij edytor"
    onClick={onClose}
    disabled={busy}
  >
    <X size={20} />
  </button>
</div>
      </div>

      <fieldset disabled={busy}>
        <section className="profile-editor-section">
          <h3>Zdjęcia profilowe</h3>

          <div className="profile-editor-banner">
            {banner ? (
              <img src={banner} alt="Podgląd banera" />
            ) : (
              <ImagePlus size={32} />
            )}
          </div>

          <div className="profile-image-actions">
            <label className="profile-action-button">
              <ImagePlus size={16} />

              Zmień baner

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={event =>
                  void handleImage(event, "banner")
                }
                hidden
              />
            </label>

            {banner && (
              <button
                type="button"
                className="profile-action-button profile-danger"
                onClick={() => setBanner("")}
              >
                <Trash2 size={16} />
                Usuń
              </button>
            )}

            <span className="profile-image-info">
              1200 × 300 px

              {banner &&
                ` · ${getImageSizeKB(banner)} KB`}
            </span>
          </div>

          <div className="profile-editor-avatar-row">
            <div className="profile-editor-avatar">
              {avatar ? (
                <img src={avatar} alt="Podgląd awatara" />
              ) : (
                <UserCircle size={54} />
              )}
            </div>

            <div className="profile-image-actions">
              <label className="profile-action-button">
                <Camera size={16} />

                Zmień awatar

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={event =>
                    void handleImage(event, "avatar")
                  }
                  hidden
                />
              </label>

              {avatar && (
                <button
                  type="button"
                  className="profile-action-button profile-danger"
                  onClick={() => setAvatar("")}
                >
                  <Trash2 size={16} />
                  Usuń
                </button>
              )}

              <span className="profile-image-info">
                256 × 256 px

                {avatar &&
                  ` · ${getImageSizeKB(avatar)} KB`}
              </span>
            </div>
          </div>

          {processing && (
            <p role="status">
              Przygotowywanie obrazu...
            </p>
          )}
        </section>

        <section className="profile-editor-section">
          <h3>Informacje o użytkowniku</h3>

          <label className="profile-field">
            <span>Nazwa wyświetlana</span>

            <input
              type="text"
              value={displayName}
              maxLength={40}
              required
              onChange={event =>
                setDisplayName(event.target.value)
              }
            />

            <small>
              {displayName.length}/40
            </small>
          </label>

          <label className="profile-field">
            <span>O mnie</span>

            <textarea
              value={bio}
              maxLength={500}
              rows={4}
              placeholder="Napisz kilka słów o sobie..."
              onChange={event =>
                setBio(event.target.value)
              }
            />

            <small>{bio.length}/500</small>
          </label>

          <label className="profile-field">
            <span>Identyfikator użytkownika</span>

            <input
              value={profile.friendCode}
              readOnly
            />

            <small>
              Identyfikator jest stały i nie można
              go zmienić.
            </small>
          </label>
        </section>

        <section className="profile-editor-section">
          <div className="profile-section-heading">
            <h3>
              <Gamepad2 size={19} />
              Ulubione gry
            </h3>

            <span>{favoriteGames.length}/6</span>
          </div>

          <p>
            Wybierz gry, które chcesz
            wyróżnić na swoim profilu.
          </p>

          <input
            className="profile-search"
            type="search"
            placeholder="Szukaj gry..."
            value={gameSearch}
            onChange={event =>
              setGameSearch(event.target.value)
            }
          />

          <div className="profile-selection-list">
            {filteredGames.length === 0 && (
              <p>Nie znaleziono gier.</p>
            )}

            {filteredGames.map(game => (
              <label
                key={game.id}
                className={
                  "profile-selection-item" +
                  (favoriteGames.includes(game.id)
                    ? " selected"
                    : "")
                }
              >
                {game.coverUrl ? (
                  <img
                    src={game.coverUrl}
                    alt=""
                    loading="lazy"
                  />
                ) : (
                  <Gamepad2 size={24} />
                )}

                <span>
                  <strong>{game.title}</strong>
                  <small>{game.platform}</small>
                </span>

                <input
                  type="checkbox"
                  checked={favoriteGames.includes(game.id)}
                  onChange={() => toggleGame(game.id)}
                />
              </label>
            ))}
          </div>
        </section>

        <section className="profile-editor-section">
          <div className="profile-section-heading">
            <h3>
              <Trophy size={19} />
              Wyróżnione odznaki
            </h3>

            <span>{featuredBadges.length}/6</span>
          </div>

          <p>
            Możesz wybrać wyłącznie zdobyte odznaki.
          </p>

          <div className="profile-selection-list">
            {unlockedBadges.length === 0 && (
              <p>Nie masz jeszcze zdobytych odznak.</p>
            )}

            {unlockedBadges.map(progress => (
              <label
                key={progress.badge.id}
                className={
                  "profile-selection-item" +
                  (featuredBadges.includes(
                    progress.badge.id
                  )
                    ? " selected"
                    : "")
                }
              >
                <Trophy
                  size={25}
                  style={{
                    color: progress.badge.color,
                  }}
                />

                <span>
                  <strong>
                    {progress.badge.name}
                  </strong>

                  <small>
                    {progress.badge.description}
                  </small>
                </span>

                <input
                  type="checkbox"
                  checked={featuredBadges.includes(
                    progress.badge.id
                  )}
                  onChange={() =>
                    toggleBadge(progress.badge.id)
                  }
                />
              </label>
            ))}
          </div>
        </section>
      </fieldset>

      {error && (
        <div
          className="profile-error"
          role="alert"
        >
          {error}
        </div>
      )}

      <div className="profile-editor-footer">
        <button
          type="button"
          className="profile-action-button"
          onClick={onClose}
          disabled={busy}
        >
          Anuluj
        </button>

        <button
          type="submit"
          className="profile-primary-button"
          disabled={busy}
        >
          <Save size={17} />

          {saving
            ? "Zapisywanie..."
            : "Zapisz profil"}
        </button>
      </div>
    </form>
  );
}