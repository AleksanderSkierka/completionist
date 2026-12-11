import {
  getFirestoreRetryDelay,
  getFirestoreCooldown,
} from "../../utils/firestoreRetry";

import {
  useEffect,
  useMemo,
  useRef,
} from "react";

import { useAuth } from "../../context/AuthContext";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import {
  buildSocialStatistics,
  syncSocialStatistics,
} from "../../services/socialService";

const SYNC_DELAY = 2000;

export default function SocialSyncController() {
  const { user } = useAuth();

  const {
    score,
    isReady,
  } = useCompletionistScore();

  const userId = user?.uid;

  const statistics = useMemo(
    () =>
      score && isReady
        ? buildSocialStatistics(score)
        : null,
    [score, isReady]
  );

  const fingerprint = statistics
    ? JSON.stringify(statistics)
    : null;

  const lastSynced = useRef<string | null>(null);

  const writeQueue = useRef<Promise<void>>(
    Promise.resolve()
  );

  useEffect(() => {
    if (!userId || !fingerprint) {
      return;
    }

    const syncKey =
      userId + ":" + fingerprint;

    if (lastSynced.current === syncKey) {
      return;
    }

    let active = true;
    let retryAttempt = 0;

    let timeout: ReturnType<
      typeof setTimeout
    >;

    const data = JSON.parse(fingerprint) as
      ReturnType<typeof buildSocialStatistics>;

    function synchronize() {
      if (!active || !userId) return;

      writeQueue.current =
        writeQueue.current.then(async () => {
          if (!active) return;

          if (lastSynced.current === syncKey) {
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
            await syncSocialStatistics(
              userId,
              data
            );

            lastSynced.current = syncKey;
          } catch (error) {
            if (!active) return;

            console.error(
              "Social statistics synchronization error:",
              error
            );

            retryAttempt++;

            const retryDelay =
              getFirestoreRetryDelay(
                error,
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
  }, [userId, fingerprint]);

  return null;
}
