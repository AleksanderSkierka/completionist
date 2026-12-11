import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  readForumTopics,
} from "../services/forumService";

import type {
  ForumCursor,
} from "../services/forumService";

import type {
  ForumTopic,
  ForumSort,
} from "../types/forum";

interface ForumTopicsState {
  topics: ForumTopic[];
  cursor: ForumCursor | null;
  hasMore: boolean;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
}

function createInitialState(): ForumTopicsState {
  return {
    topics: [],
    cursor: null,
    hasMore: false,
    loading: true,
    loadingMore: false,
    error: null,
  };
}

export function useForumTopics(
  sort: ForumSort
) {
  const [state, setState] =
    useState<ForumTopicsState>(
      createInitialState
    );

  const [revision, setRevision] =
    useState(0);

  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);

  const invalidateRequests = useCallback(() => {
    requestId.current++;
  }, []);

  useEffect(() => {
    const currentRequest = ++requestId.current;

    loadingMoreRef.current = false;

    async function load() {
      try {
        const page = await readForumTopics(sort);

        if (requestId.current !== currentRequest) {
          return;
        }

        setState({
          topics: page.items,
          cursor: page.cursor,
          hasMore: page.hasMore,
          loading: false,
          loadingMore: false,
          error: null,
        });
      } catch (error) {
        console.error("Forum topics error:", error);

        if (requestId.current !== currentRequest) {
          return;
        }

        setState({
          ...createInitialState(),
          loading: false,
          error: "Nie udało się pobrać tematów.",
        });
      }
    }

    void load();

    return invalidateRequests;
  }, [sort, revision, invalidateRequests]);

  const refresh = useCallback(() => {
    invalidateRequests();
    setState(createInitialState());
    setRevision(previous => previous + 1);
  }, [invalidateRequests]);

  const loadMore = useCallback(async () => {
    if (
      !state.cursor ||
      !state.hasMore ||
      state.loading ||
      loadingMoreRef.current
    ) {
      return;
    }

    const currentRequest = requestId.current;

    loadingMoreRef.current = true;

    setState(previous => ({
      ...previous,
      loadingMore: true,
      error: null,
    }));

    try {
      const page = await readForumTopics(
        sort,
        state.cursor
      );

      if (requestId.current !== currentRequest) {
        return;
      }

      setState(previous => {
        const topics = new Map(
          previous.topics.map(topic => [
            topic.id,
            topic,
          ])
        );

        page.items.forEach(topic => {
          topics.set(topic.id, topic);
        });

        return {
          ...previous,
          topics: Array.from(topics.values()),
          cursor: page.cursor,
          hasMore: page.hasMore,
          loadingMore: false,
        };
      });
    } catch (error) {
      console.error("Forum pagination error:", error);

      if (requestId.current === currentRequest) {
        setState(previous => ({
          ...previous,
          loadingMore: false,
          error: "Nie udało się pobrać kolejnych tematów.",
        }));
      }
    } finally {
      if (requestId.current === currentRequest) {
        loadingMoreRef.current = false;
      }
    }
  }, [
    sort,
    state.cursor,
    state.hasMore,
    state.loading,
  ]);

  return {
    ...state,
    refresh,
    loadMore,
  };
}
