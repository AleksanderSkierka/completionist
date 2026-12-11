import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  subscribeToForumTopic,
  subscribeToForumReplies,
  readOlderForumReplies,
  readForumReplyById,
} from "../services/forumService";

import type {
  ForumCursor,
} from "../services/forumService";

import type {
  ForumTopic,
  ForumReply,
} from "../types/forum";

export function useForumDiscussion(
  topicId: string,
  focusReplyId?: string
) {
  const [topic, setTopic] =
    useState<ForumTopic | null>(null);

  const [latest, setLatest] =
    useState<ForumReply[]>([]);

  const [older, setOlder] =
    useState<ForumReply[]>([]);

  const [cursor, setCursor] =
    useState<ForumCursor | null>(null);

  const [hasMore, setHasMore] =
    useState(false);

  const [loadingTopic, setLoadingTopic] =
    useState(true);

  const [loadingReplies, setLoadingReplies] =
    useState(true);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [focusResult, setFocusResult] =
    useState<{
      topicId: string;
      replyId: string;
      reply: ForumReply | null;
      status: "ready" | "missing" | "error";
    } | null>(null);

  const loadingMoreRef = useRef(false);
  const activeRef = useRef(false);

  useEffect(() => {
    let active = true;
    activeRef.current = true;

    const unsubscribe = subscribeToForumTopic(
      topicId,

      value => {
        if (!active) return;

        setTopic(value);
        setLoadingTopic(false);
      },

      error => {
        if (!active) return;

        console.error("Forum topic error:", error);

        setError(
          "Nie udało się pobrać tematu."
        );

        setLoadingTopic(false);
      }
    );

    return () => {
      active = false;
      activeRef.current = false;
      unsubscribe();
    };
  }, [topicId]);

  const topicActive =
    Boolean(topic && !topic.deleted);

  useEffect(() => {
    if (!topicActive) return;

    let active = true;
    let initialized = false;
    let previousLatest: ForumReply[] = [];

    const unsubscribe = subscribeToForumReplies(
      topicId,

      page => {
        if (!active) return;

        if (!initialized) {
          initialized = true;

          setCursor(page.cursor);
          setHasMore(page.hasMore);
        } else {
          const currentIds = new Set(
            page.items.map(reply => reply.id)
          );

          const displaced = previousLatest.filter(
            reply => !currentIds.has(reply.id)
          );

          if (displaced.length > 0) {
            setOlder(previous => {
              const items = new Map(
                previous.map(reply => [
                  reply.id,
                  reply,
                ])
              );

              displaced.forEach(reply => {
                items.set(reply.id, reply);
              });

              return Array.from(items.values());
            });
          }
        }

        previousLatest = page.items;

        setLatest(page.items);
        setLoadingReplies(false);
      },

      error => {
        if (!active) return;

        console.error("Forum replies error:", error);

        setError(
          "Nie udało się pobrać odpowiedzi."
        );

        setLoadingReplies(false);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [topicId, topicActive]);

  const focusAlreadyLoaded = Boolean(
    focusReplyId &&
    [...latest, ...older].some(
      reply => reply.id === focusReplyId
    )
  );

  useEffect(() => {
    if (
      !topicActive ||
      loadingReplies ||
      !focusReplyId ||
      focusAlreadyLoaded
    ) {
      return;
    }

    let active = true;

    void readForumReplyById(
      topicId,
      focusReplyId
    ).then(reply => {
      if (!active) return;

      setFocusResult({
        topicId,
        replyId: focusReplyId,
        reply,
        status:
          reply && !reply.deleted
            ? "ready"
            : "missing",
      });
    }).catch(error => {
      if (!active) return;

      console.error(
        "Forum focused reply error:",
        error
      );

      setFocusResult({
        topicId,
        replyId: focusReplyId,
        reply: null,
        status: "error",
      });
    });

    return () => {
      active = false;
    };
  }, [
    topicId,
    topicActive,
    loadingReplies,
    focusReplyId,
    focusAlreadyLoaded,
  ]);

  const currentFocusResult =
    focusResult?.topicId === topicId &&
    focusResult.replyId === focusReplyId
      ? focusResult
      : null;

  const focusedReply =
    currentFocusResult?.reply ?? null;

  const loadedFocusReply =
    focusReplyId
      ? latest.find(reply => reply.id === focusReplyId) ??
        older.find(reply => reply.id === focusReplyId)
      : undefined;

  const focusStatus:
    "idle" | "loading" | "ready" | "missing" | "error" =
      !focusReplyId || !topicActive
        ? "idle"
        : loadedFocusReply
          ? loadedFocusReply.deleted
            ? "missing"
            : "ready"
          : loadingReplies
            ? "loading"
            : currentFocusResult?.status ?? "loading";

  const replies = useMemo(() => {
    const items = new Map<string, ForumReply>();

    if (focusedReply) {
      items.set(focusedReply.id, focusedReply);
    }

    older.forEach(reply => {
      items.set(reply.id, reply);
    });

    latest.forEach(reply => {
      items.set(reply.id, reply);
    });

    return Array.from(items.values()).sort(
      (first, second) =>
        (first.createdAt?.toMillis() ?? 0) -
        (second.createdAt?.toMillis() ?? 0) ||
        first.id.localeCompare(second.id)
    );
  }, [older, latest, focusedReply]);

  async function loadMore() {
    if (
      !cursor ||
      !hasMore ||
      loadingMoreRef.current ||
      !topicActive
    ) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);

    try {
      const page = await readOlderForumReplies(
        topicId,
        cursor
      );

      if (!activeRef.current) return;

      setOlder(previous => {
        const items = new Map(
          previous.map(reply => [
            reply.id,
            reply,
          ])
        );

        page.items.forEach(reply => {
          items.set(reply.id, reply);
        });

        return Array.from(items.values());
      });

      setCursor(page.cursor);
      setHasMore(page.hasMore);
    } catch (error) {
      console.error("Forum history error:", error);

      if (activeRef.current) {
        setError(
          "Nie udało się pobrać starszych odpowiedzi."
        );
      }
    } finally {
      loadingMoreRef.current = false;

      if (activeRef.current) {
        setLoadingMore(false);
      }
    }
  }

  return {
    topic,
    replies,
    loadingTopic,
    loadingReplies,
    loadingMore,
    hasMore,
    error,
    loadMore,
    focusStatus,
  };
}
