import { useState } from "react";

import {
  Medal,
  Trophy,
  Gem,
  Flame,
  Route,
  Puzzle,
  Gamepad2,
  Shield,
  Lock,
  Check,
} from "lucide-react";

import {
  BADGE_DEFINITIONS,
  BADGE_TIERS,
  TOTAL_BADGES,
} from "../../config/badgeConfig";

import type {
  BadgeCategory,
  BadgeDefinition,
} from "../../types/score";

import type {
  SocialStatistics,
} from "../../types/social";

const BADGE_ICONS = {
  achievement_collector: Medal,
  perfectionist: Trophy,
  legend_hunter: Gem,
  on_fire: Flame,
  roadmap_master: Route,
  dlc_conqueror: Puzzle,
  game_explorer: Gamepad2,
  veteran: Shield,
} satisfies Record<
  BadgeCategory,
  typeof Medal
>;

type BadgeFilter =
  | "all"
  | "unlocked"
  | "locked";

interface SocialBadgeGalleryProps {
  statistics: SocialStatistics;
  featuredBadgeIds?: string[];
  featuredOnly?: boolean;
}

function SocialBadgeCard({
  badge,
  unlocked,
}: {
  badge: BadgeDefinition;
  unlocked: boolean;
}) {
  const Icon = BADGE_ICONS[badge.category];

  const tier = BADGE_TIERS[badge.tier];

  return (
    <article
      className={[
        "social-badge-card",
        unlocked ? "unlocked" : "locked",
      ].join(" ")}
    >
      <div
        className="social-badge-icon"
        style={{
          color: unlocked
            ? badge.color
            : "var(--muted)",

          borderColor: unlocked
            ? badge.color
            : "var(--border)",
        }}
      >
        {unlocked
          ? <Icon size={29} />
          : <Lock size={25} />}
      </div>

      <strong>{badge.name}</strong>

      <span
        className="social-badge-tier"
        style={{
          color: unlocked
            ? badge.color
            : "var(--muted)",
        }}
      >
        {tier.name} · {tier.roman}
      </span>

      <p>{badge.description}</p>

      <div
        className={
          unlocked
            ? "social-badge-status unlocked"
            : "social-badge-status"
        }
      >
        {unlocked
          ? <Check size={14} />
          : <Lock size={13} />}

        {unlocked
          ? "Odblokowana"
          : "Zablokowana"}
      </div>
    </article>
  );
}

export default function SocialBadgeGallery({
  statistics,
  featuredBadgeIds = [],
  featuredOnly = false,
}: SocialBadgeGalleryProps) {
  const [filter, setFilter] =
    useState<BadgeFilter>("all");

  const unlockedIds = new Set(
    statistics.unlockedBadgeIds
  );

  const featuredBadges =
    featuredBadgeIds.flatMap(id => {
      const badge = BADGE_DEFINITIONS.find(
        item => item.id === id
      );

      return badge && unlockedIds.has(id)
        ? [badge]
        : [];
    });

  const visibleBadges =
    BADGE_DEFINITIONS.filter(badge => {
      if (filter === "unlocked") {
        return unlockedIds.has(badge.id);
      }

      if (filter === "locked") {
        return !unlockedIds.has(badge.id);
      }

      return true;
    });

  const percentage = Math.min(
    100,
    statistics.unlockedBadges /
      TOTAL_BADGES * 100
  );

  return (
    <div className="social-badge-gallery">
      {!featuredOnly && (
        <div className="social-badge-overview">
          <Medal size={30} />

          <div>
            <strong>
              {statistics.unlockedBadges}
              {" / "}
              {TOTAL_BADGES}
            </strong>

            <span>
              Odblokowane odznaki
            </span>
          </div>

          <strong>
            {Math.round(percentage)}%
          </strong>

          <div className="social-progress-track">
            <div
              className="social-progress-fill"
              style={{
                width: `${percentage}%`,
              }}
            />
          </div>
        </div>
      )}

      <h3>Wyróżnione odznaki</h3>

      {featuredBadges.length > 0 ? (
        <div className="social-badge-grid">
          {featuredBadges.map(badge => (
            <SocialBadgeCard
              key={badge.id}
              badge={badge}
              unlocked
            />
          ))}
        </div>
      ) : (
        <p className="friends-muted">
          Brak wyróżnionych odznak.
        </p>
      )}

      {!featuredOnly && (
        <>
          <h3>Wszystkie odznaki</h3>

          <div className="friends-tabs">
            {([
              ["all", "Wszystkie"],
              ["unlocked", "Odblokowane"],
              ["locked", "Zablokowane"],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={
                  filter === id ? "active" : ""
                }
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>

          {visibleBadges.length === 0 && (
            <p className="friends-muted">
              Brak odznak do wyświetlenia.
            </p>
          )}

          <div className="social-badge-grid">
            {visibleBadges.map(badge => (
              <SocialBadgeCard
                key={badge.id}
                badge={badge}
                unlocked={
                  unlockedIds.has(badge.id)
                }
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}