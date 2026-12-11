import {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  ArrowUp,
  ArrowDown,
  AlertCircle,
} from "lucide-react";

import {
  useAuth,
} from "../../../context/AuthContext";

import {
  subscribeToForumVote,
  subscribeToForumVoteScore,
  toggleForumVote,
} from "../../../services/forumVoteService";

import type {
  ForumVoteTarget,
  ForumVoteState,
  ForumVoteValue,
} from "../../../types/forumVote";

interface ForumVoteButtonsProps {
  topicId: string;
  replyId?: string;
  authorId: string;
  initialScore?: number;
  liveParentScore?: boolean;
  disabled?: boolean;
}

export default function ForumVoteButtons({
  topicId,
  replyId,
  authorId,
  initialScore = 0,
  liveParentScore = false,
  disabled = false,
}: ForumVoteButtonsProps) {
  const { user } = useAuth();

  const userId = user?.uid;
  const own = userId === authorId;

  const [vote, setVote] =
    useState<ForumVoteState>(0);

  const [score, setScore] =
    useState(initialScore);

  const [ready, setReady] =
    useState(false);

  const [scoreReady, setScoreReady] =
    useState(false);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const savingRef = useRef(false);

  useEffect(() => {
    if (!userId) return;

    const target: ForumVoteTarget = replyId
      ? {
          type: "reply",
          topicId,
          replyId,
        }
      : {
          type: "topic",
          topicId,
        };

    let active = true;

    const unsubscribeScore = liveParentScore
      ? () => {}
      : subscribeToForumVoteScore(
        target,
        value => {
          if (!active) return;

          setScore(value);
          setScoreReady(true);
        },
        error => {
          if (!active) return;

          console.error("Forum score:", error);
          setScoreReady(false);
          setError(
            "Nie udało się pobrać wyniku."
          );
        }
      );

    const unsubscribeVote = own
      ? () => {}
      : subscribeToForumVote(
          target,
          userId,
          value => {
            if (!active) return;

            setVote(value);
            setReady(true);
          },
          error => {
            if (!active) return;

            console.error("Forum vote:", error);
            setReady(false);
            setError(
              "Nie udało się pobrać głosu."
            );
          }
        );

    return () => {
      active = false;
      unsubscribeScore();
      unsubscribeVote();
    };
  }, [
    topicId,
    replyId,
    userId,
    own,
    liveParentScore,
  ]);

  const blocked =
    disabled ||
    !userId ||
    own ||
    !ready ||
    (!liveParentScore && !scoreReady) ||
    saving;

  async function handleVote(
    value: ForumVoteValue
  ) {
    if (
      blocked ||
      !userId ||
      savingRef.current
    ) {
      return;
    }

    const target: ForumVoteTarget = replyId
      ? {
          type: "reply",
          topicId,
          replyId,
        }
      : {
          type: "topic",
          topicId,
        };

    savingRef.current = true;
    setSaving(true);
    setError(null);

    try {
      await toggleForumVote(
        target,
        userId,
        value
      );
    } catch (error) {
      console.error("Forum voting:", error);

      setError(
        "Nie udało się zapisać głosu."
      );
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  const displayedScore = liveParentScore
    ? initialScore
    : scoreReady
      ? score
      : initialScore;

  return (
    <div
      className="forum-vote-container"
      onClick={event => event.stopPropagation()}
    >
      <div
        className="forum-vote-buttons"
        aria-label="Głosowanie"
        aria-busy={saving}
      >
        <button
          type="button"
          className={
            "forum-vote-button forum-vote-up" +
            (vote === 1 ? " active" : "")
          }
          disabled={blocked}
          aria-pressed={vote === 1}
          aria-label="Głos pozytywny"
          title={
            own
              ? "Nie możesz głosować na własny wpis"
              : vote === 1
                ? "Cofnij głos pozytywny"
                : "Oddaj głos pozytywny"
          }
          onClick={() => void handleVote(1)}
        >
          <ArrowUp size={18} />
        </button>

        <span
          className={
            "forum-vote-score" +
            (displayedScore > 0
              ? " positive"
              : displayedScore < 0
                ? " negative"
                : "")
          }
          aria-live="polite"
        >
          {displayedScore.toLocaleString("pl-PL")}
        </span>

        <button
          type="button"
          className={
            "forum-vote-button forum-vote-down" +
            (vote === -1 ? " active" : "")
          }
          disabled={blocked}
          aria-pressed={vote === -1}
          aria-label="Głos negatywny"
          title={
            own
              ? "Nie możesz głosować na własny wpis"
              : vote === -1
                ? "Cofnij głos negatywny"
                : "Oddaj głos negatywny"
          }
          onClick={() => void handleVote(-1)}
        >
          <ArrowDown size={18} />
        </button>
      </div>

      {error && (
        <span
          className="forum-vote-error"
          role="alert"
          title={error}
        >
          <AlertCircle size={15} />
          <span>{error}</span>
        </span>
      )}
    </div>
  );
}
