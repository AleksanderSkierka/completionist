import { useState } from "react";

import {
  Trophy,
  EyeOff,
} from "lucide-react";

import type {
  FeedAchievement,
} from "../../../types/activityFeed";

function getRarity(rarity: number | null) {
  if (rarity === null) {
    return {
      label: "Nieznana",
      color: "#9aafc3",
    };
  }

  if (rarity < 1) {
    return {
      label: "Legendarne",
      color: "#e8bd68",
    };
  }

  if (rarity < 10) {
    return {
      label: "Bardzo rzadkie",
      color: "#b49ae8",
    };
  }

  if (rarity < 25) {
    return {
      label: "Rzadkie",
      color: "#66c0f4",
    };
  }

  if (rarity < 50) {
    return {
      label: "Niepospolite",
      color: "#91ba54",
    };
  }

  return {
    label: "Pospolite",
    color: "#9aafc3",
  };
}

export default function FeedAchievementIcon({
  achievement,
  spoilerProtection,
  showRarity,
  showXP,
}: {
  achievement: FeedAchievement;
  spoilerProtection: boolean;
  showRarity: boolean;
  showXP: boolean;
}) {
  const [revealed, setRevealed] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [opened, setOpened] = useState(false);

  const rarity = getRarity(achievement.rarity);

  const concealed =
    achievement.hidden &&
    spoilerProtection &&
    !revealed;

  const safeImage =
    typeof achievement.iconUrl === "string" &&
    achievement.iconUrl.startsWith("https://");

  return (
    <div
      className="feed-achievement"
      onMouseLeave={() => setOpened(false)}
      onBlur={() => setOpened(false)}
    >
      <button
        type="button"
        className="feed-achievement-icon"
        style={{
          borderColor:
            showRarity && !concealed
              ? rarity.color
              : "var(--border)",
        }}
        aria-label={
          concealed
            ? "Odkryj ukryte osiągnięcie"
            : achievement.name
        }
        onClick={() => {
          if (concealed) {
            setRevealed(true);
            setOpened(true);
          } else {
            setOpened(value => !value);
          }
        }}
        onKeyDown={event => {
          if (event.key === "Escape") {
            setOpened(false);
          }
        }}
      >
        {concealed ? (
          <EyeOff size={23} />
        ) : safeImage && !imageError ? (
          <img
            src={achievement.iconUrl}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <Trophy
            size={24}
            color={
              showRarity
                ? rarity.color
                : undefined
            }
          />
        )}
      </button>

      <div
        className={
          `feed-achievement-tooltip ${
            opened ? "feed-tooltip-open" : ""
          }`
        }
      >
        {concealed ? (
          <>
            <strong>Ukryte osiągnięcie</strong>

            <p>
              Kliknij ikonę, aby wyświetlić
              szczegóły.
            </p>
          </>
        ) : (
          <>
            <strong>{achievement.name}</strong>

            {achievement.description && (
              <p>{achievement.description}</p>
            )}

            {showRarity && (
              <div className="feed-tooltip-row">
                <span>Rzadkość</span>

                <strong style={{
                  color: rarity.color,
                }}>
                  {rarity.label}
                </strong>
              </div>
            )}

            {showRarity &&
              achievement.rarity !== null && (
                <div className="feed-tooltip-row">
                  <span>Globalnie</span>

                  <strong>
                    {achievement.rarity.toLocaleString(
                      "pl-PL",
                      {
                        maximumFractionDigits: 2,
                      }
                    )}%
                  </strong>
                </div>
              )}

            {showXP && (
              <div className="feed-tooltip-row">
                <span>Wartość</span>

                <strong className="feed-xp">
                  +{achievement.xp} XP
                </strong>
              </div>
            )}

            <small>
              Zdobyte:{" "}
              {new Date(
                achievement.completedAt
              ).toLocaleString("pl-PL")}
            </small>
          </>
        )}
      </div>
    </div>
  );
}