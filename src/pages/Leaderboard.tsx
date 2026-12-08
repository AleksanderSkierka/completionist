import {
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";

import {
  Trophy,
  Gamepad2,
  Award,
  Medal,
  RefreshCw,
  Users,
  Lock,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { useFriends } from "../hooks/useFriends";
import { useSocialAccessRefresh } from "../hooks/useSocialAccessRefresh";
import { useProfile } from "../hooks/useProfile";

import {
  useCompletionistScore,
} from "../hooks/useCompletionistScore";

import {
  buildSocialStatistics,
} from "../services/socialService";

import {
  readSocialStatistics,
} from "../services/socialProfileService";

import {
  getOtherParticipantId,
} from "../services/friendsService";

import {
  getLevelProgress,
} from "../utils/levelUtils";

import type {
  RankingEntry,
  RankingMetric,
} from "../types/social";

import type {
  SocialReadResult,
} from "../services/socialProfileService";

import type {
  SocialStatistics,
} from "../types/social";

import FriendAvatar from
  "../components/friends/FriendAvatar";

import "../styles/friends.css";
import "../styles/leaderboard.css";

const METRICS = [
  {
    id: "totalXP",
    label: "Łączne XP",
    unit: "XP",
    icon: Trophy,
  },
  {
    id: "completedGames",
    label: "Gry ukończone",
    unit: "gier 100%",
    icon: Gamepad2,
  },
  {
    id: "completedAchievements",
    label: "Osiągnięcia",
    unit: "osiągnięć",
    icon: Award,
  },
  {
    id: "unlockedBadges",
    label: "Odznaki",
    unit: "odznak",
    icon: Medal,
  },
] as const;

const PODIUM_COLORS = [
  "#e8bd68",
  "#aebdca",
  "#c18b60",
];

type FriendStatistics = Record<
  string,
  SocialReadResult<SocialStatistics>
>;

interface RankingState {
  key: string;
  results: FriendStatistics;
}

interface RankedEntry extends RankingEntry {
  position: number;
}

function formatNumber(value: number) {
  return value.toLocaleString("pl-PL");
}

/* =========================================
   RANKING DATA
   ========================================= */

function useFriendRanking(userId: string) {
  const {
    friends,
    identities,
    loading: friendsLoading,
    error: friendsError,
  } = useFriends();

  const { profile, images } = useProfile();

  const {
    score,
    isReady,
  } = useCompletionistScore();

  const {
    revision: attempt,
    refresh,
  } = useSocialAccessRefresh();

  const friendIds = [
    ...new Set(
      friends.map(friend =>
        getOtherParticipantId(friend, userId)
      )
    ),
  ].sort();

  const idsKey = JSON.stringify(friendIds);

  const requestKey =
    `${userId}:${attempt}:${idsKey}`;

  const [state, setState] =
    useState<RankingState | null>(null);

  useEffect(() => {
    if (friendsLoading) return;

    let active = true;

    const ids = JSON.parse(idsKey) as string[];

    async function load() {
      const results: FriendStatistics = {};

      const GROUP_SIZE = 8;

      for (
        let index = 0;
        index < ids.length;
        index += GROUP_SIZE
      ) {
        if (!active) return;

        const group = ids.slice(
          index,
          index + GROUP_SIZE
        );

        const responses = await Promise.all(
          group.map(async id => ({
            id,
            result: await readSocialStatistics(id),
          }))
        );

        for (const response of responses) {
          results[response.id] =
            response.result;
        }
      }

      if (active) {
        setState({
          key: requestKey,
          results,
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [
    idsKey,
    requestKey,
    friendsLoading,
  ]);

  const current =
    state?.key === requestKey
      ? state
      : null;

  const entries: RankingEntry[] = [];

  let privateCount = 0;
  let missingCount = 0;
  let errorCount = 0;

  // Własne statystyki pochodzą bezpośrednio
  // z aktualnego systemu gamifikacji.

  if (score && isReady && profile) {
    entries.push({
      identity: {
        uid: userId,
        friendCode: profile.friendCode,
        displayName: profile.displayName,
        avatar: images?.avatar ?? "",
      },

      statistics: {
        ...buildSocialStatistics(score),
        updatedAt: null,
      },

      isCurrentUser: true,
    });
  }

  for (const id of friendIds) {
    const result = current?.results[id];

    if (!result) continue;

    if (result.status === "private") {
      privateCount++;
      continue;
    }

    if (result.status === "missing") {
      missingCount++;
      continue;
    }

    if (result.status === "error") {
      errorCount++;
      continue;
    }

    const identity = identities[id];

    if (!identity) {
      missingCount++;
      continue;
    }

    entries.push({
      identity,
      statistics: result.data,
      isCurrentUser: false,
    });
  }

  return {
    entries,
    privateCount,
    missingCount,
    errorCount,
    friendsError,

    loading:
      friendsLoading ||
      current === null ||
      !isReady,

    refresh,
  };
}

/* =========================================
   SORTING AND POSITIONS
   ========================================= */

function rankEntries(
  entries: RankingEntry[],
  metric: RankingMetric
): RankedEntry[] {
  const sorted = [...entries].sort(
    (a, b) =>
      b.statistics[metric] -
      a.statistics[metric] ||

      a.identity.displayName.localeCompare(
        b.identity.displayName,
        "pl"
      ) ||

      a.identity.uid.localeCompare(
        b.identity.uid
      )
  );

  let position = 1;

  return sorted.map((entry, index) => {
    if (
      index > 0 &&
      entry.statistics[metric] !==
        sorted[index - 1].statistics[metric]
    ) {
      position = index + 1;
    }

    return {
      ...entry,
      position,
    };
  });
}

function getProfileLink(entry: RankingEntry) {
  return entry.isCurrentUser
    ? "/profile"
    : `/friends/${entry.identity.uid}`;
}

/* =========================================
   PODIUM
   ========================================= */

function PodiumCard({
  entry,
  metric,
  unit,
}: {
  entry: RankedEntry;
  metric: RankingMetric;
  unit: string;
}) {
  const color =
    PODIUM_COLORS[entry.position - 1] ??
    "var(--accent)";

  return (
    <Link
      to={getProfileLink(entry)}
      className={[
        "leaderboard-podium-card",
        entry.position === 1
          ? "first-place"
          : "",
        entry.isCurrentUser
          ? "current-user"
          : "",
      ].filter(Boolean).join(" ")}
      style={{
        borderTopColor: color,
      }}
    >
      <Trophy
        size={entry.position === 1 ? 34 : 26}
        style={{ color }}
      />

      <FriendAvatar
        avatar={entry.identity.avatar}
        name={entry.identity.displayName}
        large
      />

      <strong className="leaderboard-podium-name">
        {entry.identity.displayName}
      </strong>

      {entry.isCurrentUser && (
        <span className="leaderboard-you">
          Twoje konto
        </span>
      )}

      <strong
        className="leaderboard-podium-value"
        style={{ color }}
      >
        {formatNumber(
          entry.statistics[metric]
        )}
      </strong>

      <span>{unit}</span>

      <span
        className="leaderboard-podium-position"
        style={{ color }}
      >
        {entry.position}. miejsce
      </span>
    </Link>
  );
}

/* =========================================
   TABLE ROW
   ========================================= */

function RankingRow({
  entry,
  metric,
}: {
  entry: RankedEntry;
  metric: RankingMetric;
}) {
  const level = getLevelProgress(
    entry.statistics.totalXP
  );

  const positionColor =
    PODIUM_COLORS[entry.position - 1] ??
    "var(--muted)";

  return (
    <tr
      className={
        entry.isCurrentUser
          ? "leaderboard-current-row"
          : ""
      }
    >
      <td>
        <strong
          className="leaderboard-position"
          style={{ color: positionColor }}
        >
          {entry.position}
        </strong>
      </td>

      <td>
        <Link
          to={getProfileLink(entry)}
          className="leaderboard-player"
        >
          <FriendAvatar
            avatar={entry.identity.avatar}
            name={entry.identity.displayName}
          />

          <div className="leaderboard-player-info">
            <strong>
              {entry.identity.displayName}
            </strong>

            {entry.isCurrentUser && (
              <span className="leaderboard-you">
                Twoje konto
              </span>
            )}

            <span className="leaderboard-player-code">
              ID: {entry.identity.friendCode}
            </span>
          </div>
        </Link>
      </td>

      <td>
        <div
          className="leaderboard-level"
          style={{
            borderColor: level.rank.color,
            color: level.rank.color,
          }}
        >
          {level.level}
        </div>
      </td>

      <td className="leaderboard-rank-column">
        <span
          style={{
            color: level.rank.color,
          }}
        >
          {level.rank.name}
        </span>
      </td>

      <td className="leaderboard-value-cell">
        {formatNumber(
          entry.statistics[metric]
        )}
      </td>
    </tr>
  );
}

/* =========================================
   LEADERBOARD
   ========================================= */

function LeaderboardContent({
  userId,
}: {
  userId: string;
}) {
  const [metric, setMetric] =
    useState<RankingMetric>("totalXP");

  const {
    entries,
    privateCount,
    missingCount,
    errorCount,
    friendsError,
    loading,
    refresh,
  } = useFriendRanking(userId);

  const ranked = rankEntries(
    entries,
    metric
  );

  const selectedMetric =
    METRICS.find(item => item.id === metric) ??
    METRICS[0];

  const ownEntry = ranked.find(
    entry => entry.isCurrentUser
  );

  const leader = ranked[0];

  const gap = ownEntry && leader
    ? leader.statistics[metric] -
      ownEntry.statistics[metric]
    : null;

  const podium = ranked.length >= 3
    ? [ranked[1], ranked[0], ranked[2]]
    : ranked.slice(0, 3);

  return (
    <div className="page leaderboard-page">
      <div className="leaderboard-header">
        <div className="leaderboard-heading">
          <Trophy size={34} />

          <div>
            <h1>Ranking znajomych</h1>

            <p>
              Porównaj swoje wyniki
              ze znajomymi.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="friends-button"
          disabled={loading}
          onClick={refresh}
        >
          <RefreshCw size={17} />
          Odśwież
        </button>
      </div>

      <div className="leaderboard-metrics">
        {METRICS.map(item => {
          const Icon = item.icon;

          return (
            <button
              type="button"
              key={item.id}
              className={[
                "leaderboard-metric",
                metric === item.id
                  ? "active"
                  : "",
              ].filter(Boolean).join(" ")}
              aria-pressed={
                metric === item.id
              }
              onClick={() =>
                setMetric(item.id)
              }
            >
              <Icon size={22} />
              {item.label}
            </button>
          );
        })}
      </div>

      {friendsError && (
        <div className="leaderboard-notice">
          Nie udało się pobrać części danych
          systemu znajomych.
        </div>
      )}

      {loading ? (
        <div className="friends-panel">
          <div className="friends-empty">
            <div className="spinner" />
            <p>Ładowanie rankingu...</p>
          </div>
        </div>
      ) : (
        <>
          {ranked.length > 0 && (
            <div className="leaderboard-podium">
              {podium.map(entry => (
                <PodiumCard
                  key={entry.identity.uid}
                  entry={entry}
                  metric={metric}
                  unit={selectedMetric.unit}
                />
              ))}
            </div>
          )}

          <section className="friends-panel">
            <div className="leaderboard-table-header">
              <h2>Klasyfikacja</h2>

              <span>
                <Users size={16} />
                {ranked.length} graczy
              </span>
            </div>

            {ranked.length > 0 ? (
              <div className="leaderboard-table-scroll">
                <table className="leaderboard-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Gracz</th>
                      <th>Poziom</th>

                      <th className="leaderboard-rank-column">
                        Ranga
                      </th>

                      <th>
                        {selectedMetric.label}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {ranked.map(entry => (
                      <RankingRow
                        key={entry.identity.uid}
                        entry={entry}
                        metric={metric}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="friends-empty">
                <Trophy size={36} />

                <p>
                  Brak dostępnych statystyk.
                </p>
              </div>
            )}
          </section>

          {ownEntry && (
            <div className="leaderboard-summary">
              <div className="leaderboard-summary-card">
                <span>Twoja pozycja</span>

                <strong>
                  #{ownEntry.position}
                  {" / "}
                  {ranked.length}
                </strong>
              </div>

              <div className="leaderboard-summary-card">
                <span>Twój wynik</span>

                <strong>
                  {formatNumber(
                    ownEntry.statistics[metric]
                  )}
                </strong>

                <span>
                  {selectedMetric.unit}
                </span>
              </div>

              <div className="leaderboard-summary-card">
                <span>
                  {gap === 0
                    ? "Aktualna pozycja"
                    : "Strata do lidera"}
                </span>

                <strong>
                  {gap === 0
                    ? "Lider!"
                    : gap !== null
                      ? formatNumber(gap)
                      : "—"}
                </strong>

                {gap !== null && gap > 0 && (
                  <span>
                    {selectedMetric.unit}
                  </span>
                )}
              </div>
            </div>
          )}

          {privateCount > 0 && (
            <div className="leaderboard-notice">
              <Lock size={17} />

              Liczba znajomych z prywatnymi
              statystykami: {privateCount}.
              Nie są uwzględniani w rankingu.
            </div>
          )}

          {missingCount > 0 && (
            <div className="leaderboard-notice">
              Liczba znajomych bez dostępnych
              danych: {missingCount}.
            </div>
          )}

          {errorCount > 0 && (
            <div className="leaderboard-notice">
              Nie udało się pobrać statystyk
              {` (${errorCount})`}.
              Spróbuj odświeżyć ranking.
            </div>
          )}

          {ranked.length <= 1 && (
            <section className="friends-panel">
              <div className="friends-empty">
                <Users size={35} />

                <p>
                  Dodaj znajomych i porównuj
                  z nimi swoje wyniki.
                </p>

                <Link
                  to="/friends"
                  className="friends-button"
                >
                  Przejdź do znajomych
                </Link>
              </div>
            </section>
          )}
        </>
      )}

      <p className="leaderboard-disclaimer">
        Ranking uwzględnia Twoje konto oraz
        zaakceptowanych znajomych udostępniających
        swoje statystyki. Wyniki opierają się
        na danych zapisanych w Completionist.
      </p>
    </div>
  );
}

export default function Leaderboard() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <LeaderboardContent
      key={user.uid}
      userId={user.uid}
    />
  );
}