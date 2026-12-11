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
import { useGames } from "../../context/GameContext";

import {
  useCompletionistScore,
} from "../../hooks/useCompletionistScore";

import {
  buildSocialDocuments,
} from "../../utils/socialUtils";

import {
  loadSocialDocumentCache,
  syncSocialDocuments,
} from "../../services/socialLibraryService";

import type {
  SocialDocumentCache,
} from "../../services/socialLibraryService";

const SYNC_DELAY = 5000;

export default function SocialLibrarySyncController() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <SocialLibrarySyncSession
      key={user.uid}
      userId={user.uid}
    />
  );
}

interface SocialLibrarySyncSessionProps {
  userId: string;
}

function SocialLibrarySyncSession({
  userId,
}: SocialLibrarySyncSessionProps) {
  const { games } = useGames();

  const {
    score,
    isReady,
  } = useCompletionistScore();

  const documents = useMemo(
    () =>
      score && isReady
        ? buildSocialDocuments(
            userId,
            games,
            score
          )
        : null,
    [userId, games, score, isReady]
  );

  const fingerprint = documents
    ? JSON.stringify(documents)
    : null;

  const cache = useRef<
    SocialDocumentCache | null
  >(null);

  const lastSynced = useRef<
    string | null
  >(null);

  const queue = useRef<Promise<void>>(
    Promise.resolve()
  );

  useEffect(() => {
    if (fingerprint === null) {
      return;
    }

    if (lastSynced.current === fingerprint) {
      return;
    }

    const nextDocuments = JSON.parse(
      fingerprint
    ) as ReturnType<typeof buildSocialDocuments>;

    let active = true;
    let retryAttempt = 0;

    let timeout: ReturnType<
      typeof setTimeout
    >;

    function synchronize() {
      if (!active) return;

      queue.current = queue.current.then(
        async () => {
          if (!active) return;

          if (
            lastSynced.current === fingerprint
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
            if (!cache.current) {
              cache.current =
                await loadSocialDocumentCache(
                  userId
                );
            }

            if (!active) return;

            await syncSocialDocuments(
              userId,
              cache.current,
              nextDocuments,
              () => active
            );

            if (active) {
              lastSynced.current = fingerprint;
            }
          } catch (error) {
            if (!active) return;

            console.error(
              "Social library synchronization error:",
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
        }
      );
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