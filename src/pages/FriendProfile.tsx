import CommunityReputationCard from "../components/profile/CommunityReputationCard";

import { useState } from "react";

import type { ReactNode } from "react";

import {
  Link,
  useParams,
} from "react-router-dom";

import {
  ArrowLeft,
  RefreshCw,
  Lock,
  Users,
  Gamepad2,
  Trophy,
  Award,
  Medal,
  ChevronDown,
  ChevronUp,
  Search,
  Check,
  AlertTriangle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFriends } from "../hooks/useFriends";
import { useSocialAccessRefresh } from "../hooks/useSocialAccessRefresh";
import { useSettings } from "../hooks/useSettings";
import { useSocialProfile } from "../hooks/useSocialProfile";

import {
  readSocialAchievements,
} from "../services/socialProfileService";

import type {
  SocialReadResult,
} from "../services/socialProfileService";

import type {
  SocialGame,
  SocialGameProgress,
  SocialAchievement,
} from "../types/social";

import {
  getLevelProgress,
} from "../utils/levelUtils";

import FriendAvatar from
  "../components/friends/FriendAvatar";

import "../styles/friends.css";
import SocialActivityCalendar from
  "../components/social/SocialActivityCalendar";

import SocialBadgeGallery from
  "../components/social/SocialBadgeGallery";

import "../styles/social-profile.css";

type ProfileTab =
  | "overview"
  | "library"
  | "badges"
  | "activity"
  | "wishlist";

const TABS: {
  id: ProfileTab;
  label: string;
}[] = [
  { id: "overview", label: "Przegląd" },
  { id: "library", label: "Biblioteka" },
  { id: "badges", label: "Odznaki" },
  { id: "activity", label: "Aktywność" },
  { id: "wishlist", label: "Lista życzeń" },
];

function available<T>(
  result: SocialReadResult<T>
): T | null {
  return result.status === "available"
    ? result.data
    : null;
}

function formatNumber(value: number) {
  return value.toLocaleString("pl-PL");
}

function SectionMessage({
  children,
  privateSection = false,
}: {
  children: ReactNode;
  privateSection?: boolean;
}) {
  return (
    <div className="social-section-message">
      {privateSection
        ? <Lock size={30} />
        : <AlertTriangle size={30} />}

      <p>{children}</p>
    </div>
  );
}

function SectionContent<T>({
  result,
  children,
}: {
  result: SocialReadResult<T>;
  children: (data: T) => ReactNode;
}) {
  switch (result.status) {
    case "available":
      return <>{children(result.data)}</>;

    case "private":
      return (
        <SectionMessage privateSection>
          Użytkownik nie udostępnia Ci tej sekcji.
        </SectionMessage>
      );

    case "missing":
      return (
        <SectionMessage>
          Dane nie zostały jeszcze zsynchronizowane.
        </SectionMessage>
      );

    case "error":
      return (
        <SectionMessage>
          {result.message}
        </SectionMessage>
      );
  }
}

function GameCover({
  game,
}: {
  game: SocialGame;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="social-game-cover">
      {game.coverUrl && !failed ? (
        <img
          src={game.coverUrl}
          alt={game.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <Gamepad2 size={26} />
      )}
    </div>
  );
}

function SocialGameRow({
  userId,
  game,
  progress,
  expandable = true,
}: {
  userId: string;
  game: SocialGame;
  progress?: SocialGameProgress;
  expandable?: boolean;
}) {
  const { settings } = useSettings();

  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);

  const [achievements, setAchievements] =
    useState<SocialReadResult<SocialAchievement[]> | null>(
      null
    );

  const total = progress?.totalAchievements ?? 0;
  const completed = progress?.completedAchievements ?? 0;

  const percentage = total > 0
    ? Math.round(completed / total * 100)
    : 0;

  const finished =
    total > 0 && completed === total;

  async function toggleAchievements() {
    if (expanded) {
      setExpanded(false);
      return;
    }

    setExpanded(true);
    setLoading(true);
    setAchievements(null);

    try {
      const result = await readSocialAchievements(
        userId,
        game.id
      );

      setAchievements(result);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="social-game">
      <div className="social-game-main">
        <GameCover
          key={game.coverUrl}
          game={game}
        />

        <div className="social-game-info">
          <strong>{game.title}</strong>

          <span>{game.platform}</span>

          {progress && (
            <>
              <div className="social-game-progress-label">
                <span>
                  {completed} / {total} osiągnięć
                </span>

                <span>
                  {formatNumber(progress.totalXP)} XP
                </span>
              </div>

              <div className="social-progress-track">
                <div
                  className={
                    finished
                      ? "social-progress-fill completed"
                      : "social-progress-fill"
                  }
                  style={{
                    width: `${percentage}%`,
                  }}
                />
              </div>
            </>
          )}
        </div>

        {progress && (
          <strong
            className={
              finished
                ? "social-game-percentage completed"
                : "social-game-percentage"
            }
          >
            {percentage}%
          </strong>
        )}

        {expandable && (
          <button
            type="button"
            className="friends-button"
            aria-expanded={expanded}
            aria-label={
              expanded
                ? "Zwiń osiągnięcia"
                : "Rozwiń osiągnięcia"
            }
            disabled={loading}
            onClick={() =>
              void toggleAchievements()
            }
          >
            {expanded
              ? <ChevronUp size={18} />
              : <ChevronDown size={18} />}
          </button>
        )}
      </div>

      {expanded && (
        <div className="social-achievement-list">
          {loading && (
            <p className="friends-muted">
              Ładowanie osiągnięć...
            </p>
          )}

          {achievements && (
            <SectionContent result={achievements}>
              {items => {
                const visibleItems = items.filter(
                  item =>
                    settings.achievements.showHidden ||
                    !item.hidden ||
                    item.completed
                );

                if (visibleItems.length === 0) {
                  return (
                    <p className="friends-muted">
                      Brak osiągnięć do wyświetlenia.
                    </p>
                  );
                }

                return [...visibleItems]
                  .sort(
                    (a, b) =>
                      Number(b.completed) -
                      Number(a.completed) ||
                      a.name.localeCompare(b.name)
                  )
                  .map(item => {
                    const concealed =
                      item.hidden &&
                      !item.completed &&
                      settings.achievements.spoilerProtection;

                    return (
                      <div
                        key={item.id}
                        className="social-achievement"
                      >
                        <div className="social-achievement-icon">
                          {item.iconUrl && !concealed ? (
                            <img
                              src={item.iconUrl}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <Trophy size={20} />
                          )}
                        </div>

                        <div className="social-achievement-info">
                          <strong>
                            {concealed
                              ? "Ukryte osiągnięcie"
                              : item.name}
                          </strong>

                          {!concealed && (
                            <p>{item.description}</p>
                          )}

                          {item.completedAt && (
                            <span>
                              Zdobyte:{" "}
                              {new Date(
                                item.completedAt
                              ).toLocaleDateString("pl-PL")}
                            </span>
                          )}
                        </div>

                        {item.completed
                          ? <Check
                              size={21}
                              className="social-success"
                            />
                          : <Lock
                              size={17}
                              className="social-muted"
                            />}
                      </div>
                    );
                  });
              }}
            </SectionContent>
          )}
        </div>
      )}
    </div>
  );
}

function FriendProfileContent({
  userId,
}: {
  userId: string;
}) {
  const {
    data,
    loading,
    error,
    refresh,
  } = useSocialProfile(userId);

  const { getRelationship } = useFriends();

  const [tab, setTab] =
    useState<ProfileTab>("overview");

  const [search, setSearch] = useState("");

  if (loading) {
    return (
      <div className="friends-panel">
        <div className="friends-empty">
          <div className="spinner" />
          <p>Ładowanie profilu gracza...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="friends-panel">
        <SectionMessage>
          {error ?? "Profil jest niedostępny."}
        </SectionMessage>

        <button
          type="button"
          className="friends-button"
          onClick={refresh}
        >
          <RefreshCw size={17} />
          Spróbuj ponownie
        </button>
      </div>
    );
  }

  const identity = available(data.identity);
  const profile = available(data.profile);
  const images = available(data.images);
  const statistics = available(data.statistics);

  const library = available(data.library) ?? [];

  const progressMap = new Map(
    (available(data.progress) ?? []).map(
      progress => [progress.gameId, progress]
    )
  );

  const relationship = getRelationship(userId);

  const isFriend =
    relationship?.status === "accepted";

  const name =
    profile?.displayName ??
    identity?.displayName ??
    "Gracz";

  const level = statistics
    ? getLevelProgress(statistics.totalXP)
    : null;

  const favoriteGames = (
    profile?.favoriteGames ?? []
  ).flatMap(id => {
    const game = library.find(
      item => item.id === id
    );

    return game ? [game] : [];
  });

  if (
    data.identity.status === "missing" &&
    data.profile.status === "missing"
  ) {
    return (
      <SectionMessage>
        Nie znaleziono użytkownika.
      </SectionMessage>
    );
  }

  const stats = statistics
    ? [
        {
          label: "Gry w bibliotece",
          value: statistics.totalGames,
          icon: Gamepad2,
        },
        {
          label: "Gry ukończone w 100%",
          value: statistics.completedGames,
          icon: Trophy,
        },
        {
          label: "Zdobyte osiągnięcia",
          value: statistics.completedAchievements,
          icon: Award,
        },
        {
          label: "Odblokowane odznaki",
          value: statistics.unlockedBadges,
          icon: Medal,
        },
      ]
    : [];

  return (
    <>
      <CommunityReputationCard userId={userId} />

      <div className="social-profile-header">
        <div className="social-profile-banner">
          {images?.banner && (
            <img src={images.banner} alt="" />
          )}
        </div>

        <div className="social-profile-body">
          <div className="social-profile-identity">
            <div className="social-profile-avatar">
              <FriendAvatar
                avatar={
                  images?.avatar ||
                  identity?.avatar
                }
                name={name}
                large
              />
            </div>

            <div className="social-profile-name">
              <h1>{name}</h1>

              {level && (
                <strong
                  style={{
                    color: level.rank.color,
                  }}
                >
                  {level.rank.name}
                </strong>
              )}

              <span>
                ID: {
                  profile?.friendCode ??
                  identity?.friendCode ??
                  "—"
                }
              </span>

              {isFriend && (
                <span className="social-friend-label">
                  <Users size={15} />
                  Znajomy
                </span>
              )}
            </div>

            {level && (
              <div
                className="social-level-circle"
                style={{
                  borderColor: level.rank.color,
                  color: level.rank.color,
                }}
              >
                {level.level}
              </div>
            )}
          </div>

          {profile?.bio && (
            <p className="social-profile-bio">
              {profile.bio}
            </p>
          )}

          {profile?.createdAt && (
            <span className="social-joined-date">
              W Completionist od{" "}
              {profile.createdAt
                .toDate()
                .toLocaleDateString("pl-PL", {
                  month: "long",
                  year: "numeric",
                })}
            </span>
          )}

          {data.profile.status === "private" && (
            <div className="social-private-notice">
              <Lock size={16} />
              Szczegóły profilu są prywatne.
            </div>
          )}

          {level && statistics && (
            <div className="social-level-progress">
              <div className="social-level-label">
                <span>
                  Poziom {level.level}
                </span>

                <strong>
                  {formatNumber(statistics.totalXP)} XP
                </strong>
              </div>

              <div className="social-progress-track">
                <div
                  className="social-progress-fill"
                  style={{
                    width: `${level.percentage}%`,
                    background: level.rank.color,
                  }}
                />
              </div>

              <span className="social-muted">
                {formatNumber(level.remainingXP)} XP
                do następnego poziomu
              </span>
            </div>
          )}
        </div>
      </div>

      {statistics ? (
        <div className="social-statistics">
          {stats.map(stat => {
            const Icon = stat.icon;

            return (
              <div
                className="social-statistic"
                key={stat.label}
              >
                <Icon size={23} />

                <strong>
                  {formatNumber(stat.value)}
                </strong>

                <span>{stat.label}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="friends-panel">
          <SectionContent result={data.statistics}>
            {() => null}
          </SectionContent>
        </div>
      )}

      <div className="friends-tabs">
        {TABS.map(item => (
          <button
            key={item.id}
            type="button"
            className={
              tab === item.id ? "active" : ""
            }
            aria-pressed={tab === item.id}
            onClick={() => {
              setTab(item.id);
              setSearch("");
            }}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <section className="friends-panel">
          <h2>Ulubione gry</h2>

          <SectionContent result={data.profile}>
            {() => (
              <SectionContent result={data.library}>
                {() =>
                  favoriteGames.length > 0 ? (
                    <div className="social-favorite-games">
                      {favoriteGames.map(game => (
                        <div
                          key={game.id}
                          className="social-favorite-game"
                        >
                          <GameCover game={game} />
                          <strong>{game.title}</strong>
                          <span>{game.platform}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="friends-muted">
                      Brak wyróżnionych gier.
                    </p>
                  )
                }
              </SectionContent>
            )}
          </SectionContent>

          <button
            type="button"
            className="friends-button"
            onClick={() => setTab("library")}
          >
            <Gamepad2 size={17} />
            Zobacz bibliotekę
          </button>
        </section>
      )}

      {(tab === "library" ||
        tab === "wishlist") && (
        <section className="friends-panel">
          <h2>
            {tab === "library"
              ? "Biblioteka gier"
              : "Lista życzeń"}
          </h2>

          <SectionContent
            result={
              tab === "library"
                ? data.library
                : data.wishlist
            }
          >
            {games => {
              const filteredGames = games
                .filter(game =>
                  game.title
                    .toLowerCase()
                    .includes(
                      search.trim().toLowerCase()
                    )
                )
                .sort((a, b) =>
                  a.title.localeCompare(b.title)
                );

              return (
                <>
                  <div className="friends-list-search">
                    <Search size={18} />

                    <input
                      type="search"
                      placeholder="Szukaj gry..."
                      aria-label="Szukaj gry"
                      value={search}
                      onChange={event =>
                        setSearch(event.target.value)
                      }
                    />
                  </div>

                  {filteredGames.length === 0 && (
                    <p className="friends-muted">
                      Brak gier do wyświetlenia.
                    </p>
                  )}

                  {filteredGames.map(game => (
                    <SocialGameRow
                      key={`${tab}:${game.id}`}
                      userId={userId}
                      game={game}
                      progress={
                        tab === "library"
                          ? progressMap.get(game.id)
                          : undefined
                      }
                      expandable={
                        tab === "library" &&
                        data.progress.status === "available"
                      }
                    />
                  ))}
                </>
              );
            }}
          </SectionContent>
        </section>
      )}

      {tab === "overview" && statistics && (
        <section className="friends-panel">
          <SocialBadgeGallery
            statistics={statistics}
            featuredBadgeIds={
              profile?.featuredBadges ?? []
            }
            featuredOnly
          />
        </section>
      )}

      {tab === "badges" && (
        <section className="friends-panel">
          <h2>Odznaki</h2>

          <SectionContent result={data.statistics}>
            {stats => (
              <SocialBadgeGallery
                statistics={stats}
                featuredBadgeIds={
                  profile?.featuredBadges ?? []
                }
              />
            )}
          </SectionContent>
        </section>
      )}

      {tab === "activity" && (
        <section className="friends-panel">
          <SocialActivityCalendar
            userId={userId}
          />
        </section>
      )}
    </>
  );
}

export default function FriendProfile() {
  const { userId } = useParams<{
    userId: string;
  }>();

  const { user } = useAuth();

  const {
    revision,
    refresh,
  } = useSocialAccessRefresh();

  const { getRelationship } = useFriends();

  const relationshipStatus = userId
    ? getRelationship(userId)?.status ?? "none"
    : "none";

  return (
    <div className="page social-profile-page">
      <div className="social-profile-toolbar">
        <Link
          to="/friends"
          className="friends-button"
        >
          <ArrowLeft size={18} />
          Powrót do znajomych
        </Link>

        <button
          type="button"
          className="friends-button"
          onClick={refresh}
        >
          <RefreshCw size={17} />
          Odśwież
        </button>
      </div>

      {!userId ? (
        <SectionMessage>
          Nieprawidłowy identyfikator użytkownika.
        </SectionMessage>
      ) : userId === user?.uid ? (
        <Link
          to="/profile"
          className="friends-button"
        >
          Przejdź do mojego profilu
        </Link>
      ) : (
        <FriendProfileContent
          key={`${userId}:${revision}:${relationshipStatus}`}
          userId={userId}
        />
      )}
    </div>
  );
}