import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";

import { useAuth } from "./AuthContext";
import { FriendsContext } from "./FriendsContext";

import { useProfile } from "../hooks/useProfile";

import {
  syncFriendIdentity,
  subscribeToFriendships,
  subscribeToFriendIdentity,
  findUserByFriendCode,
  sendFriendRequest,
  acceptFriendRequest,
  rejectFriendRequest,
  cancelFriendRequest,
  removeFriend,
  getOtherParticipantId,
  getAcceptedFriendships,
  getIncomingRequests,
  getOutgoingRequests,
  findExistingFriendship,
} from "../services/friendsService";

import type {
  Friendship,
  FriendIdentity,
} from "../types/friends";

interface FriendsProviderProps {
  children: ReactNode;
}

interface FriendsSessionProps {
  userId: string;
  children: ReactNode;
}

/* =========================================
   FRIENDS SESSION
   ========================================= */

function FriendsSession({
  userId,
  children,
}: FriendsSessionProps) {
  const {
    profile,
    images,
    loading: profileLoading,
    error: profileError,
  } = useProfile();

  const [friendships, setFriendships] =
    useState<Friendship[]>([]);

  const [identities, setIdentities] =
    useState<Record<string, FriendIdentity>>({});

  const [loading, setLoading] =
    useState(true);

  const [identityReady, setIdentityReady] =
    useState(false);

  const [pendingWrites, setPendingWrites] =
    useState(0);

  const [error, setError] =
    useState<string | null>(null);

  const [attempt, setAttempt] =
    useState(0);

  /* =========================================
     SYNCHRONIZE OWN IDENTITY
     ========================================= */

  useEffect(() => {
    if (
      profileLoading ||
      profileError ||
      !profile
    ) {
      return;
    }

    let active = true;

    async function synchronize() {
      if (!profile) return;

      try {
        await syncFriendIdentity(
          userId,
          profile,
          images
        );

        if (!active) return;

        setIdentityReady(true);
      } catch (syncError) {
        if (!active) return;

        console.error(
          "Friend identity synchronization error:",
          syncError
        );

        setIdentityReady(false);

        setError(
          "Nie udało się zsynchronizować wizytówki."
        );
      }
    }

    void synchronize();

    return () => {
      active = false;
    };
  }, [
    userId,
    profile,
    images,
    profileLoading,
    profileError,
    attempt,
  ]);

  /* =========================================
     FRIENDSHIPS SUBSCRIPTION
     ========================================= */

  useEffect(() => {
    let active = true;

    const unsubscribe =
      subscribeToFriendships(
        userId,

        nextFriendships => {
          if (!active) return;

          setFriendships(nextFriendships);
          setLoading(false);
        },

        subscriptionError => {
          if (!active) return;

          console.error(
            "Friendships subscription error:",
            subscriptionError
          );

          setError(
            "Nie udało się pobrać listy znajomych."
          );

          setLoading(false);
        }
      );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [userId, attempt]);

  /* =========================================
     RELATED USERS
     ========================================= */

  const relatedUserIds = useMemo(() => {
    return [
      ...new Set(
        friendships.map(friendship =>
          getOtherParticipantId(
            friendship,
            userId
          )
        )
      ),
    ].sort();
  }, [friendships, userId]);

  const relatedUsersKey =
    JSON.stringify(relatedUserIds);

  /* =========================================
     FRIEND IDENTITIES SUBSCRIPTIONS
     ========================================= */

  useEffect(() => {
    let active = true;

    const userIds =
      JSON.parse(relatedUsersKey) as string[];

    const unsubscribers = userIds.map(
      relatedUserId =>
        subscribeToFriendIdentity(
          relatedUserId,

          identity => {
            if (!active) return;

            setIdentities(previous => {
              const next = { ...previous };

              if (identity) {
                next[relatedUserId] = identity;
              } else {
                delete next[relatedUserId];
              }

              return next;
            });
          },

          subscriptionError => {
            if (!active) return;

            console.error(
              "Friend identity subscription error:",
              subscriptionError
            );

            setError(
              "Nie udało się pobrać danych znajomego."
            );
          }
        )
    );

    return () => {
      active = false;

      unsubscribers.forEach(
        unsubscribe => unsubscribe()
      );
    };
  }, [relatedUsersKey, attempt]);

  /* =========================================
     DERIVED DATA
     ========================================= */

  const friends = useMemo(
    () =>
      getAcceptedFriendships(friendships),
    [friendships]
  );

  const incomingRequests = useMemo(
    () =>
      getIncomingRequests(
        friendships,
        userId
      ),
    [friendships, userId]
  );

  const outgoingRequests = useMemo(
    () =>
      getOutgoingRequests(
        friendships,
        userId
      ),
    [friendships, userId]
  );

  const summary = useMemo(
    () => ({
      friendsCount: friends.length,
      incomingCount: incomingRequests.length,
      outgoingCount: outgoingRequests.length,
    }),
    [
      friends.length,
      incomingRequests.length,
      outgoingRequests.length,
    ]
  );

  /* =========================================
     COMMON ACTION HANDLER
     ========================================= */

  const runAction = useCallback(
    async (
      action: () => Promise<void>
    ) => {
      setPendingWrites(
        previous => previous + 1
      );

      setError(null);

      try {
        await action();
      } catch (actionError) {
        console.error(
          "Friends action error:",
          actionError
        );

        let message =
          actionError instanceof Error
            ? actionError.message
            : "Nie udało się wykonać operacji.";

        if (
          typeof actionError === "object" &&
          actionError !== null &&
          "code" in actionError &&
          actionError.code === "permission-denied"
        ) {
          message =
            "Operacja niedozwolona. " +
            "Sprawdź, czy zaproszenie jest nadal " +
            "aktualne i czy użytkownik przyjmuje zaproszenia.";
        }

        setError(message);

throw new Error(message, { cause: actionError });
      } finally {
        setPendingWrites(previous =>
          Math.max(0, previous - 1)
        );
      }
    },
    []
  );

  /* =========================================
     SEARCH USER
     ========================================= */

  const searchUser = useCallback(
    async (code: string) => {
      return findUserByFriendCode(
        code,
        userId
      );
    },
    [userId]
  );

  /* =========================================
     SEND REQUEST
     ========================================= */

  const sendRequest = useCallback(
    async (targetUserId: string) => {
      await runAction(async () => {
        if (!identityReady) {
          throw new Error(
            "Twój profil społecznościowy " +
            "nie jest jeszcze gotowy."
          );
        }

        if (targetUserId === userId) {
          throw new Error(
            "Nie możesz dodać samego siebie."
          );
        }

        const existing =
          findExistingFriendship(
            friendships,
            userId,
            targetUserId
          );

        if (existing?.status === "accepted") {
          throw new Error(
            "Ten użytkownik jest już Twoim znajomym."
          );
        }

        if (existing?.status === "pending") {
          throw new Error(
            "Zaproszenie już oczekuje na odpowiedź."
          );
        }

        await sendFriendRequest(
          userId,
          targetUserId
        );
      });
    },
    [
      userId,
      identityReady,
      friendships,
      runAction,
    ]
  );

  /* =========================================
     ACCEPT REQUEST
     ========================================= */

  const acceptRequest = useCallback(
    async (friendship: Friendship) => {
      await runAction(() =>
        acceptFriendRequest(
          friendship,
          userId
        )
      );
    },
    [userId, runAction]
  );

  /* =========================================
     REJECT REQUEST
     ========================================= */

  const rejectRequest = useCallback(
    async (friendship: Friendship) => {
      await runAction(() =>
        rejectFriendRequest(
          friendship,
          userId
        )
      );
    },
    [userId, runAction]
  );

  /* =========================================
     CANCEL REQUEST
     ========================================= */

  const cancelRequest = useCallback(
    async (friendship: Friendship) => {
      await runAction(() =>
        cancelFriendRequest(
          friendship,
          userId
        )
      );
    },
    [userId, runAction]
  );

  /* =========================================
     REMOVE FRIEND
     ========================================= */

  const removeFriendAction = useCallback(
    async (friendship: Friendship) => {
      await runAction(() =>
        removeFriend(
          friendship,
          userId
        )
      );
    },
    [userId, runAction]
  );

  /* =========================================
     GETTERS
     ========================================= */

  const getIdentity = useCallback(
    (targetUserId: string) => {
      if (
        !relatedUserIds.includes(targetUserId)
      ) {
        return undefined;
      }

      return identities[targetUserId];
    },
    [identities, relatedUserIds]
  );

  const getRelationship = useCallback(
    (targetUserId: string) => {
      if (targetUserId === userId) {
        return undefined;
      }

      return findExistingFriendship(
        friendships,
        userId,
        targetUserId
      );
    },
    [friendships, userId]
  );

  /* =========================================
     RETRY AND ERROR HANDLING
     ========================================= */

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setIdentityReady(false);
    setAttempt(previous => previous + 1);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /* =========================================
     CONTEXT VALUE
     ========================================= */

  const value = useMemo(
    () => ({
      friendships,
      friends,
      incomingRequests,
      outgoingRequests,
      identities,
      summary,

      loading,
      saving: pendingWrites > 0,
      identityReady:
        identityReady &&
        !profileLoading &&
        !profileError,

      error,

      searchUser,
      sendRequest,
      acceptRequest,
      rejectRequest,
      cancelRequest,

      removeFriend: removeFriendAction,

      getIdentity,
      getRelationship,

      retry,
      clearError,
    }),
    [
      friendships,
      friends,
      incomingRequests,
      outgoingRequests,
      identities,
      summary,
      loading,
      pendingWrites,
      identityReady,
      profileLoading,
      profileError,
      error,
      searchUser,
      sendRequest,
      acceptRequest,
      rejectRequest,
      cancelRequest,
      removeFriendAction,
      getIdentity,
      getRelationship,
      retry,
      clearError,
    ]
  );

  return (
    <FriendsContext.Provider value={value}>
      {children}
    </FriendsContext.Provider>
  );
}

/* =========================================
   FRIENDS PROVIDER
   ========================================= */

export function FriendsProvider({
  children,
}: FriendsProviderProps) {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <FriendsSession
      key={user.uid}
      userId={user.uid}
    >
      {children}
    </FriendsSession>
  );
}