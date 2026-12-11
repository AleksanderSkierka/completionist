import {
  useEffect,
  useState,
  useRef,
} from "react";

import {
  subscribeToNotifications,
  readOlderNotifications,
  markNotificationAsRead,
  markNotificationsAsRead,
  deleteNotification,
} from "../services/communityNotificationService";

import type {
  NotificationPage,
} from "../services/communityNotificationService";

import type {
  CommunityNotification,
} from "../types/communityNotification";

interface NotificationState {
  userId: string;
  page: NotificationPage | null;
  error: string | null;
}

export function useCommunityNotifications(
  userId: string | null
) {
  const [state, setState] =
    useState<NotificationState | null>(null);

  const [revision, setRevision] =
    useState(0);

  const [older, setOlder] =
    useState<NotificationPage | null>(null);

  const [loadingMore, setLoadingMore] =
    useState(false);

  const [busy, setBusy] =
    useState(false);

  const [actionError, setActionError] =
    useState<string | null>(null);

  const operationLock = useRef(false);
  const generation = useRef(0);

  const [previousSubscription, setPreviousSubscription] =
    useState({
      userId,
      revision,
    });

  if (
    previousSubscription.userId !== userId ||
    previousSubscription.revision !== revision
  ) {
    setPreviousSubscription({
      userId,
      revision,
    });

    setState(null);
    setOlder(null);
    setActionError(null);
    setLoadingMore(false);
    setBusy(false);
  }

  useEffect(() => {
    generation.current += 1;

    operationLock.current = false;

    if (!userId) return;

    let active = true;

    const unsubscribe =
      subscribeToNotifications(
        userId,

        page => {
          if (!active) return;

          setState({
            userId,
            page,
            error: null,
          });
        },

        error => {
          if (!active) return;

          console.error(
            "Community notifications:",
            error
          );

          setState({
            userId,
            page: null,
            error:
              "Nie udało się pobrać powiadomień.",
          });
        }
      );

    return () => {
      active = false;
      generation.current += 1;
      unsubscribe();
    };
  }, [userId, revision]);

  const current =
    userId && state?.userId === userId
      ? state
      : null;

  const latest =
    current?.page?.items ?? [];

  const notificationMap =
    new Map<string, CommunityNotification>();

  if (current?.page) {
    for (const item of older?.items ?? []) {
      notificationMap.set(item.id, item);
    }

    for (const item of latest) {
      notificationMap.set(item.id, item);
    }
  }

  const notifications =
    Array.from(notificationMap.values()).sort(
      (a, b) =>
        (b.createdAt?.toMillis() ?? 0) -
        (a.createdAt?.toMillis() ?? 0)
    );

  const unreadCount =
    latest.filter(
      item => item.readAt === null
    ).length;

  const cursor =
    older?.cursor ??
    current?.page?.cursor ??
    null;

  const hasMore =
    older?.hasMore ??
    current?.page?.hasMore ??
    false;

  async function loadMore() {
    if (
      !userId ||
      !cursor ||
      !hasMore ||
      operationLock.current
    ) return;

    operationLock.current = true;

    const requestGeneration =
      generation.current;

    setLoadingMore(true);
    setActionError(null);

    try {
      const page =
        await readOlderNotifications(
          userId,
          cursor
        );

      if (
        generation.current !== requestGeneration
      ) return;

      setOlder(previous => ({
        items: [
          ...(previous?.items ?? []),
          ...page.items,
        ],
        cursor: page.cursor,
        hasMore: page.hasMore,
      }));
    } catch (error) {
      console.error(error);

      if (
        generation.current === requestGeneration
      ) {
        setActionError(
          "Nie udało się pobrać starszych powiadomień."
        );
      }
    } finally {
      if (
        generation.current === requestGeneration
      ) {
        setLoadingMore(false);
        operationLock.current = false;
      }
    }
  }

  async function runAction(
    action: () => Promise<void>,
    onSuccess?: () => void
  ) {
    if (
      !userId ||
      operationLock.current
    ) return;

    operationLock.current = true;

    const requestGeneration =
      generation.current;

    setBusy(true);
    setActionError(null);

    try {
      await action();

      if (
        generation.current === requestGeneration
      ) {
        onSuccess?.();
      }
    } catch (error) {
      console.error(error);

      if (
        generation.current === requestGeneration
      ) {
        setActionError(
          "Nie udało się wykonać operacji."
        );
      }
    } finally {
      if (
        generation.current === requestGeneration
      ) {
        setBusy(false);
        operationLock.current = false;
      }
    }
  }

  function markAsRead(id: string) {
    if (!userId) return;

    return runAction(
      () => markNotificationAsRead(userId, id),
      () => {
        setOlder(null);
      }
    );
  }

  function markAllAsRead() {
    if (!userId) return;

    return runAction(
      () =>
        markNotificationsAsRead(
          userId,
          notifications
        ),
      () => {
        setOlder(null);
      }
    );
  }

  function removeNotification(id: string) {
    if (!userId) return;

    return runAction(
      () => deleteNotification(userId, id),
      () => {
        setOlder(null);
      }
    );
  }

  return {
    notifications,
    unreadCount,
    cursor,
    hasMore,
    loadingMore,
    busy,
    actionError,
    loadMore,
    markAsRead,
    markAllAsRead,
    removeNotification,

    loading:
      Boolean(userId) && current === null,

    error:
      current?.error ?? null,

    retry: () => {
      setState(null);
      setRevision(value => value + 1);
    },
  };
}
