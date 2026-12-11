import {
  useEffect,
  useState,
} from "react";

import {
  Trophy,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import ForumAuthor from "./ForumAuthor";

import {
  readCommunityReputationRanking,
} from "../../../services/communityReputationService";

import type {
  CommunityReputationRankingEntry,
} from "../../../types/communityReputation";

import "../../../styles/community-ranking.css";

function RankingContent() {
  const [entries, setEntries] = useState<
    CommunityReputationRankingEntry[]
  >([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;

    readCommunityReputationRanking()
      .then(items => {
        if (!active) return;

        setEntries(items);
        setError(false);
      })
      .catch(error => {
        if (!active) return;

        console.error(
          "Community reputation ranking:",
          error
        );

        setError(true);
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [revision]);

  return (
    <div className="community-ranking-content">
      <div className="community-ranking-toolbar">
        <span>
          Najbardziej doceniani członkowie społeczności
        </span>

        <button
          type="button"
          className="forum-secondary-button"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            setRevision(value => value + 1);
          }}
        >
          <RefreshCw size={15} />
          Odśwież
        </button>
      </div>

      {loading ? (
        <p>Ładowanie rankingu...</p>
      ) : error ? (
        <p>Nie udało się pobrać rankingu.</p>
      ) : entries.length === 0 ? (
        <p>Ranking nie zawiera jeszcze użytkowników.</p>
      ) : (
        <div className="community-ranking-list">
          {entries.map((entry, index) => {
            const position =
              entries.findIndex(
                item => item.score === entry.score
              ) + 1;

            return (
              <div
                key={entry.userId}
                className="community-ranking-row"
              >
                <span
                  className={
                    "community-ranking-position position-" +
                    position
                  }
                >
                  {position}
                </span>

                <div className="community-ranking-user">
                  <ForumAuthor userId={entry.userId} />
                </div>

                <strong
                  className={
                    "community-ranking-score" +
                    (entry.score > 0
                      ? " positive"
                      : entry.score < 0
                        ? " negative"
                        : "")
                  }
                  aria-label={
                    `Reputacja: ${entry.score}, ` +
                    `wiersz ${index + 1}`
                  }
                >
                  {entry.score > 0 ? "+" : ""}
                  {entry.score.toLocaleString("pl-PL")}
                </strong>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function CommunityReputationRanking() {
  const [open, setOpen] = useState(false);

  return (
    <section className="community-ranking">
      <button
        type="button"
        className="community-ranking-header"
        aria-expanded={open}
        onClick={() => setOpen(value => !value)}
      >
        <Trophy size={22} />

        <span>Ranking reputacji</span>

        {open
          ? <ChevronUp size={19} />
          : <ChevronDown size={19} />}
      </button>

      {open && <RankingContent />}
    </section>
  );
}
