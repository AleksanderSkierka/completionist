import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useAuth } from "../context/AuthContext";

import {
  COMMENT_PAGE_SIZE,
  readActivityComments,
  readActivityComment,
  readActivityCommentCount,
  readCommentAuthor,
  createActivityComment,
  editActivityComment,
  deleteActivityComment,
} from "../services/activityCommentService";

import type {
  ActivityComment,
  CommentAuthor,
} from "../types/activityComment";

interface CommentsState {
  comments: ActivityComment[];
  authors: Record<string, CommentAuthor>;
  count: number;
  loaded: boolean;
}

export function useActivityComments(
  authorId: string,
  date: string,
  instanceId: string,
  expanded: boolean,
  focusCommentId?: string
) {
  const { user } = useAuth();

  const userId = user?.uid ?? "";

  const [state, setState] =
    useState<CommentsState>({
      comments: [],
      authors: {},
      count: 0,
      loaded: false,
    });

  const [pageSize, setPageSize] =
    useState(COMMENT_PAGE_SIZE);

  const [revision, setRevision] =
    useState(0);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const busy = useRef(false);

  const authorCache = useRef<
    Record<string, CommentAuthor>
  >({});

  const refresh = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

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
        const count =
          await readActivityCommentCount(
            authorId,
            date,
            instanceId
          );

        if (!active) {
          return;
        }

        if (!expanded) {
          setState(previous => ({
            ...previous,
            count,
            comments: [],
            loaded: false,
          }));

          setError(null);
          return;
        }

        const comments =
          await readActivityComments(
            authorId,
            date,
            instanceId,
            pageSize
          );

        if (
          focusCommentId &&
          !comments.some(
            comment => comment.id === focusCommentId
          )
        ) {
          const focusedComment =
            await readActivityComment(
              authorId,
              date,
              instanceId,
              focusCommentId
            );

          if (!active) return;

          if (focusedComment) {
            comments.push(focusedComment);

            comments.sort((a, b) =>
              (a.createdAt?.toMillis() ?? 0) -
              (b.createdAt?.toMillis() ?? 0)
            );
          }
        }

        const authorIds = [
          ...new Set(
            comments.map(
              comment => comment.userId
            )
          ),
        ];

        const missingIds = authorIds.filter(
          id => !authorCache.current[id]
        );

        for (
          let index = 0;
          index < missingIds.length;
          index += 5
        ) {
          if (!active) {
            return;
          }

          const results = await Promise.allSettled(
            missingIds
              .slice(index, index + 5)
              .map(readCommentAuthor)
          );

          for (const result of results) {
            if (result.status === "fulfilled") {
              authorCache.current[
                result.value.userId
              ] = result.value;
            }
          }
        }

        if (active) {
          setState({
            comments,
            authors: {
              ...authorCache.current,
            },
            count,
            loaded: true,
          });

          setError(null);
        }
      } catch (loadError) {
        console.error(
          "Activity comments read error:",
          loadError
        );

        if (active) {
          setState({
            comments: [],
            authors: {},
            count: 0,
            loaded: true,
          });

          setError(
            "Nie udało się pobrać komentarzy."
          );
        }
      } finally {
        running = false;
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
      expanded ? 30000 : 120000
    );

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [
    authorId,
    date,
    instanceId,
    expanded,
    pageSize,
    revision,
    userId, focusCommentId]);

  async function runAction(
    action: () => Promise<unknown>
  ): Promise<boolean> {
    if (!userId || busy.current) {
      return false;
    }

    busy.current = true;

    setSaving(true);
    setError(null);

    try {
      await action();
      refresh();

      return true;
    } catch (actionError) {
      console.error(
        "Activity comment action error:",
        actionError
      );

      setError(
        "Nie udało się zapisać zmiany."
      );

      return false;
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  function addComment(
    text: string,
    replyTo: string | null = null
  ) {
    return runAction(() =>
      createActivityComment(
        authorId,
        date,
        instanceId,
        userId,
        text,
        replyTo
      )
    );
  }

  function editComment(
    commentId: string,
    text: string
  ) {
    return runAction(() =>
      editActivityComment(
        authorId,
        date,
        instanceId,
        commentId,
        text
      )
    );
  }

  function removeComment(
    commentId: string
  ) {
    return runAction(() =>
      deleteActivityComment(
        authorId,
        date,
        instanceId,
        commentId
      )
    );
  }

  return {
    ...state,
    saving,
    error,
    refresh,
    addComment,
    editComment,
    removeComment,

    loading: expanded && !state.loaded,

    hasMore:
      state.comments.length < state.count &&
      pageSize < 300,

    loadMore: () =>
      setPageSize(previous =>
        Math.min(
          300,
          previous + COMMENT_PAGE_SIZE
        )
      ),
  };
}