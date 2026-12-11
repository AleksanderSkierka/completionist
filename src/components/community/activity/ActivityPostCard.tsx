import { useState } from "react";

import {
  Trophy,
  Gamepad2,
  Zap,
  UserCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useSettings } from "../../../hooks/useSettings";

import {
  getFeedDayKey,
} from "../../../utils/activityFeedUtils";

import type {
  DailyActivityPost,
  FeedGame,
} from "../../../types/activityFeed";

import FeedAchievementIcon from "./FeedAchievementIcon";

const INITIAL_ACHIEVEMENTS = 12;

interface ActivityPostCardProps {
  post: DailyActivityPost;
  authorName: string;
  authorAvatar: string;
  isOwnPost: boolean;
}

function formatDate(date: string) {
  if (date === getFeedDayKey()) {
    return "Dzisiejsza aktywność";
  }

  const yesterday = new Date();

  yesterday.setDate(
    yesterday.getDate() - 1
  );

  if (date === getFeedDayKey(yesterday)) {
    return "Wczorajsza aktywność";
  }

  return new Date(
    `${date}T12:00:00`
  ).toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function achievementLabel(count: number) {
  if (count === 1) {
    return "osiągnięcie";
  }

  if (
    count % 10 >= 2 &&
    count % 10 <= 4 &&
    !(count % 100 >= 12 &&
      count % 100 <= 14)
  ) {
    return "osiągnięcia";
  }

  return "osiągnięć";
}

function FeedGameSection({
  game,
  isOwnPost,
}: {
  game: FeedGame;
  isOwnPost: boolean;
}) {
  const { settings } = useSettings();

  const [expanded, setExpanded] = useState(false);
  const [coverError, setCoverError] = useState(false);

  const achievements = game.achievements.filter(
    achievement =>
      settings.achievements.showHidden ||
      !achievement.hidden
  );

  const visibleAchievements = expanded
    ? achievements
    : achievements.slice(
        0,
        INITIAL_ACHIEVEMENTS
      );

  const remaining = Math.max(
    0,
    achievements.length - INITIAL_ACHIEVEMENTS
  );

  return (
    <section className="feed-game">
      <div className="feed-game-header">
        <div className="feed-game-cover">
          {game.coverUrl?.startsWith("https://") &&
            !coverError ? (
              <img
                src={game.coverUrl}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setCoverError(true)}
              />
            ) : (
              <Gamepad2 size={26} />
            )}
        </div>

        <div className="feed-game-info">
          {isOwnPost ? (
            <Link
              to={`/library/${game.id}`}
              className="feed-game-title"
            >
              {game.title}
            </Link>
          ) : (
            <strong className="feed-game-title">
              {game.title}
            </strong>
          )}

          <span>{game.platform}</span>

          <span>
            {game.achievementCount}{" "}
            {achievementLabel(
              game.achievementCount
            )}
          </span>
        </div>

        {settings.achievements.showXP && (
          <span className="feed-xp">
            +{game.earnedXP.toLocaleString("pl-PL")} XP
          </span>
        )}
      </div>

      <div className="feed-achievement-grid">
        {visibleAchievements.map(achievement => (
          <FeedAchievementIcon
            key={achievement.id}
            achievement={achievement}
            spoilerProtection={
              settings.achievements.spoilerProtection
            }
            showRarity={
              settings.achievements.showRarity
            }
            showXP={
              settings.achievements.showXP
            }
          />
        ))}
      </div>

      {remaining > 0 && (
        <button
          type="button"
          className="feed-expand-button"
          onClick={() =>
            setExpanded(value => !value)
          }
        >
          {expanded ? (
            <>
              <ChevronUp size={16} />
              Pokaż mniej
            </>
          ) : (
            <>
              <ChevronDown size={16} />
              Pokaż pozostałe ({remaining})
            </>
          )}
        </button>
      )}
    </section>
  );
}

export default function ActivityPostCard({
  post,
  authorName,
  authorAvatar,
  isOwnPost,
}: ActivityPostCardProps) {
  const { settings } = useSettings();

  const [avatarError, setAvatarError] =
    useState(false);

  const profilePath = isOwnPost
    ? "/profile"
    : `/friends/${post.authorId}`;

  const safeAvatar =
    /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/
      .test(authorAvatar);

  return (
    <article className="feed-post">
      <header className="feed-post-header">
        <Link
          to={profilePath}
          className="feed-avatar"
          aria-label={`Profil ${authorName}`}
        >
          {safeAvatar && !avatarError ? (
            <img
              src={authorAvatar}
              alt=""
              onError={() => setAvatarError(true)}
            />
          ) : (
            <UserCircle size={32} />
          )}
        </Link>

        <div className="feed-author">
          <Link to={profilePath}>
            {authorName}
          </Link>

          <span>{formatDate(post.date)}</span>
        </div>

        <span className="feed-post-type">
          <Trophy size={15} />
          Podsumowanie
        </span>
      </header>

      <p className="feed-post-description">
        <strong>{authorName}</strong>
        {" — zdobyte "}
        <strong>
          {post.achievementCount}{" "}
          {achievementLabel(post.achievementCount)}
        </strong>
        {" w "}
        <strong>
          {post.games.length}{" "}
          {post.games.length === 1
            ? "grze"
            : "grach"}
        </strong>
        .
      </p>

      <div className="feed-post-stats">
        <div className="feed-stat">
          <Trophy size={19} />

          <strong>
            {post.achievementCount}
          </strong>

          <span>Osiągnięcia</span>
        </div>

        {settings.achievements.showXP && (
          <div className="feed-stat">
            <Zap size={19} />

            <strong className="feed-xp">
              +{post.earnedXP.toLocaleString("pl-PL")}
            </strong>

            <span>Zdobyte XP</span>
          </div>
        )}

        <div className="feed-stat">
          <Gamepad2 size={19} />

          <strong>{post.games.length}</strong>

          <span>Gry</span>
        </div>
      </div>

      <div className="feed-games">
        {post.games.map(game => (
          <FeedGameSection
            key={game.id}
            game={game}
            isOwnPost={isOwnPost}
          />
        ))}
      </div>
    </article>
  );
}