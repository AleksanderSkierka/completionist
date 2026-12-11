import {
  useEffect,
  useState,
  useRef,
} from "react";

import { useAuth } from "../context/AuthContext";

import {
  createEmptyReactionSummary,
  readActivityReactions,
  toggleActivityReaction,
} from "../services/activityReactionService";

import type {
  ActivityReaction,
  ActivityReactionSummary,
} from "../types/activityFeed";

export function useActivityReactions(
  authorId: string,
  date: string,
  instanceId: string
) {
  const { user } = useAuth();

  const userId = user?.uid ?? "";

  const [summary, setSummary] =
    useState<ActivityReactionSummary>(
      createEmptyReactionSummary
    );

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [revision, setRevision] =
    useState(0);

  const busy = useRef(false);

  useEffect(() => {
    if (!userId) {
      return;
    }

    let active = true;
    let running = false;

    async function load() {
      if (running || busy.current) {
        return;
      }

      running = true;

      try {
        const result =
          await readActivityReactions(
            authorId,
            date,
            instanceId,
            userId
          );

        if (active && !busy.current) {
          setSummary(result);
          setError(null);
        }
      } catch (loadError) {
        console.error(
          "Activity reactions read error:",
          loadError
        );

        if (active && !busy.current) {
          setSummary(
            createEmptyReactionSummary()
          );

          setError(
            "Nie udało się pobrać reakcji."
          );
        }
      } finally {
        running = false;

        if (active) {
          setLoading(false);
        }
      }
    }

    void load();

    function refreshVisible() {
      if (
        document.visibilityState === "visible"
      ) {
        void load();
      }
    }

    const interval = window.setInterval(
      refreshVisible,
      120000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [
    authorId,
    date,
    instanceId,
    userId,
    revision,
  ]);

  async function react(
    reaction: ActivityReaction
  ) {
    if (
      !userId ||
      loading ||
      busy.current
    ) {
      return;
    }

    busy.current = true;

    setSaving(true);
    setError(null);

    const previous = summary;

    const nextCounts = {
      ...summary.counts,
    };

    const nextReaction =
      summary.ownReaction === reaction
        ? null
        : reaction;

    if (summary.ownReaction) {
      nextCounts[summary.ownReaction] =
        Math.max(
          0,
          nextCounts[summary.ownReaction] - 1
        );
    }

    if (nextReaction) {
      nextCounts[nextReaction]++;
    }

    // Natychmiastowa aktualizacja interfejsu.

    setSummary({
      counts: nextCounts,

      total: Object.values(nextCounts)
        .reduce(
          (sum, count) => sum + count,
          0
        ),

      ownReaction: nextReaction,
    });

    try {
      await toggleActivityReaction(
        authorId,
        date,
        instanceId,
        userId,
        reaction
      );
    } catch (reactionError) {
      console.error(
        "Activity reaction error:",
        reactionError
      );

      // Przywrócenie poprzedniego stanu.

      setSummary(previous);

      setError(
        "Nie udało się zapisać reakcji."
      );
    } finally {
      busy.current = false;

      setSaving(false);

      setRevision(value => value + 1);
    }
  }

  return {
    summary,
    loading,
    saving,
    error,
    react,

    refresh: () =>
      setRevision(value => value + 1),
  };
}