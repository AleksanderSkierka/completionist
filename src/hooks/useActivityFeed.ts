import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { useAuth } from "../context/AuthContext";
import { useFriends } from "./useFriends";

import {
  readUserActivityPosts,
} from "../services/activityFeedService";

import type {
  DailyActivityPost,
} from "../types/activityFeed";

export type FeedView = "friends" | "mine";

interface FeedState {
  key: string;
  posts: DailyActivityPost[];
  loading: boolean;
  error: string | null;
}

function isPermissionDenied(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "permission-denied"
  );
}

export function useActivityFeed(view: FeedView) {
  const { user } = useAuth();

  const {
    friends,
    loading: friendsLoading,
  } = useFriends();

  const userId = user?.uid ?? "";

  const authorKey = useMemo(() => {
    if (!userId) {
      return "[]";
    }

    if (view === "mine") {
      return JSON.stringify([userId]);
    }

    return JSON.stringify(
      [...new Set(
        friends.map(friendship =>
          friendship.senderId === userId
            ? friendship.receiverId
            : friendship.senderId
        )
      )].sort()
    );
  }, [userId, view, friends]);

  const [revision, setRevision] = useState(0);

  const key = JSON.stringify([
    userId,
    view,
    authorKey,
    revision,
  ]);

  const [state, setState] = useState<FeedState>({
    key: "",
    posts: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!userId) {
      return;
    }

    if (view === "friends" && friendsLoading) {
      return;
    }

    let active = true;
    let running = false;

    const authorIds = JSON.parse(
      authorKey
    ) as string[];

    async function load() {
      if (running) {
        return;
      }

      running = true;

      try {
        const posts: DailyActivityPost[] = [];
        let failures = 0;

        // Pobieramy maksymalnie 5 użytkowników
        // jednocześnie.

        for (
          let index = 0;
          index < authorIds.length;
          index += 5
        ) {
          if (!active) {
            return;
          }

          const group = authorIds.slice(
            index,
            index + 5
          );

          const results = await Promise.allSettled(
            group.map(id =>
              readUserActivityPosts(id, 7)
            )
          );

          for (const result of results) {
            if (result.status === "fulfilled") {
              posts.push(...result.value);
            } else if (
              !isPermissionDenied(result.reason)
            ) {
              failures++;

              console.error(
                "Activity feed read error:",
                result.reason
              );
            }
          }
        }

        posts.sort((first, second) =>
          second.date.localeCompare(first.date) ||
          (
            (second.updatedAt?.toMillis() ?? 0) -
            (first.updatedAt?.toMillis() ?? 0)
          )
        );

        if (active) {
          setState({
            key,
            posts: posts.slice(0, 50),
            loading: false,
            error: failures > 0
              ? "Nie udało się pobrać części aktywności."
              : null,
          });
        }
      } catch (error) {
        console.error(
          "Activity feed error:",
          error
        );

        if (active) {
          setState({
            key,
            posts: [],
            loading: false,
            error: "Nie udało się pobrać aktywności.",
          });
        }
      } finally {
        running = false;
      }
    }

    void load();

    function refreshVisible() {
      if (document.visibilityState === "visible") {
        void load();
      }
    }

    // Ponowna weryfikacja dostępu i odświeżanie
    // tylko podczas korzystania z tablicy.

    const interval = window.setInterval(
      refreshVisible,
      120000
    );

    window.addEventListener(
      "focus",
      refreshVisible
    );

    document.addEventListener(
      "visibilitychange",
      refreshVisible
    );

    return () => {
      active = false;

      window.clearInterval(interval);

      window.removeEventListener(
        "focus",
        refreshVisible
      );

      document.removeEventListener(
        "visibilitychange",
        refreshVisible
      );
    };
  }, [
    userId,
    view,
    authorKey,
    friendsLoading,
    key,
  ]);

  const current = state.key === key;

  return {
    posts: current ? state.posts : [],
    loading:
      !current ||
      state.loading ||
      (view === "friends" && friendsLoading),
    error: current ? state.error : null,

    refresh: () =>
      setRevision(value => value + 1),
  };
}