import {
  getFirestoreRetryDelay,
  getFirestoreCooldown,
} from "../../../utils/firestoreRetry";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useAuth,
} from "../../../context/AuthContext";

import {
  useGames,
} from "../../../context/GameContext";

import {
  buildDailyActivity,
  getFeedDayKey,
} from "../../../utils/activityFeedUtils";

import {
  syncDailyActivity,
} from "../../../services/activityFeedService";

import type {
  DailyActivityInput,
} from "../../../types/activityFeed";

const SYNC_DELAY = 1500;

export default function ActivityFeedSyncController() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <ActivityFeedSyncSession
      key={user.uid}
      userId={user.uid}
    />
  );
}

function ActivityFeedSyncSession({
  userId,
}: {
  userId: string;
}) {
  const {
    games,
    loading,
    error,
  } = useGames();

  const [day, setDay] = useState(
    () => getFeedDayKey()
  );

  const lastSynced = useRef<
    string | null
  >(null);

  const queue = useRef<Promise<void>>(
    Promise.resolve()
  );

  /* =======================================
     DATE TRACKING
     ======================================= */

  useEffect(() => {
    function refreshDay() {
      setDay(getFeedDayKey());
    }

    const interval = setInterval(
      refreshDay,
      30000
    );

    window.addEventListener(
      "focus",
      refreshDay
    );

    document.addEventListener(
      "visibilitychange",
      refreshDay
    );

    return () => {
      clearInterval(interval);

      window.removeEventListener(
        "focus",
        refreshDay
      );

      document.removeEventListener(
        "visibilitychange",
        refreshDay
      );
    };
  }, []);

  /* =======================================
     BUILD DAILY SUMMARY
     ======================================= */

  const fingerprint = useMemo(() => {
    if (loading || error) {
      return null;
    }

    return JSON.stringify({
      date: day,

      activity: buildDailyActivity(
        userId,
        games,
        day
      ),
    });
  }, [
    userId,
    games,
    day,
    loading,
    error,
  ]);

  /* =======================================
     SYNCHRONIZATION
     ======================================= */

  useEffect(() => {
    if (fingerprint === null) {
      return;
    }

    if (
      lastSynced.current === fingerprint
    ) {
      return;
    }

    const payload = JSON.parse(
      fingerprint
    ) as {
      date: string;
      activity: DailyActivityInput | null;
    };

    let active = true;
    let retryAttempt = 0;

    let timeout: ReturnType<
      typeof setTimeout
    >;

    function synchronize() {
      if (!active) {
        return;
      }

      queue.current = queue.current
        .catch(() => undefined)
        .then(async () => {
          if (!active) {
            return;
          }

          if (
            lastSynced.current ===
            fingerprint
          ) {
            return;
          }

          const cooldown = getFirestoreCooldown();

          if (cooldown > 0) {
            timeout = setTimeout(
              synchronize,
              cooldown
            );
            return;
          }

          try {
            await syncDailyActivity(
              userId,
              payload.date,
              payload.activity
            );

            lastSynced.current =
              fingerprint;
          } catch (syncError) {
            if (!active) {
              return;
            }

            console.error(
              "Activity feed sync error:",
              syncError
            );

            retryAttempt++;

            const retryDelay =
              getFirestoreRetryDelay(
                syncError,
                retryAttempt
              );

            if (retryDelay !== null) {
              timeout = setTimeout(
                synchronize,
                retryDelay
              );
            }
          }
        });
    }

    timeout = setTimeout(
      synchronize,
      SYNC_DELAY
    );

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [
    userId,
    fingerprint,
  ]);

  return null;
}