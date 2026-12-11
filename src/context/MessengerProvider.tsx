import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";

import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  where,
} from "firebase/firestore";

import type { Timestamp } from "firebase/firestore";

import { db } from "../lib/firebase";
import { useAuth } from "./AuthContext";
import { useFriends } from "../hooks/useFriends";

import {
  subscribeToMutedConversations,
  setConversationMuted,
} from "../services/messengerPreferencesService";

import { MessengerContext } from "./MessengerContext";

import type {
  ConversationSummary,
} from "./MessengerContext";

/* =========================================
   DEFAULT CONVERSATION SUMMARY
   ========================================= */

const DEFAULT_CONVERSATION_SUMMARY: ConversationSummary = {
  unreadCount: 0,
  lastMessage: "",
  lastMessageAt: 0,
  lastSenderId: "",
  otherLastReadAt: null,
};

/* =========================================
   MESSENGER PROVIDER
   ========================================= */

export function MessengerProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();

  return (
    <MessengerSession key={user?.uid ?? ""}>
      {children}
    </MessengerSession>
  );
}

/* =========================================
   MESSENGER SESSION
   ========================================= */

function MessengerSession({
  children,
}: {
  children: ReactNode;
}) {
  const { user } = useAuth();
  const { friends } = useFriends();

  const userId = user?.uid ?? "";

  const [conversations, setConversations] =
    useState<Record<string, ConversationSummary>>({});

  const [mutedConversationIds, setMutedConversationIds] =
    useState<string[]>([]);

  useEffect(() => {
    if (!db || !userId) {
      return;
    }

    return subscribeToMutedConversations(
      userId,
      setMutedConversationIds,
      error => {
        console.error(
          "Messenger preferences error:",
          error
        );
      }
    );
  }, [userId]);

  const isMuted = useCallback(
    (conversationId: string) =>
      mutedConversationIds.includes(conversationId),
    [mutedConversationIds]
  );

  const toggleMuted = useCallback(
    async (conversationId: string) => {
      if (!userId) {
        return;
      }

      await setConversationMuted(
        userId,
        conversationId,
        !mutedConversationIds.includes(conversationId)
      );
    },
    [userId, mutedConversationIds]
  );

  const friendIds = useMemo(
    () => friends.map(friend => friend.id).sort(),
    [friends]
  );

  const subscriptionKey = JSON.stringify(friendIds);

  /* =======================================
     CONVERSATION SUBSCRIPTIONS
     ======================================= */

  useEffect(() => {
    if (!db || !userId) {
      return;
    }

    const database = db;

    const ids = JSON.parse(
      subscriptionKey
    ) as string[];

    let active = true;

    const cleanups: (() => void)[] = [];

    for (const conversationId of ids) {
      let unreadCleanup:
        (() => void) | undefined;

      let unreadRevision = 0;

      let currentReadKey: string | null = null;

      function updateSummary(
        patch: Partial<ConversationSummary>
      ) {
        if (!active) {
          return;
        }

        setConversations(previous => ({
          ...previous,

          [conversationId]: {
            ...(
              previous[conversationId] ??
              DEFAULT_CONVERSATION_SUMMARY
            ),
            ...patch,
          },
        }));
      }

      const messages = collection(
        database,
        "conversations",
        conversationId,
        "messages"
      );

      const readStates = collection(
        database,
        "conversations",
        conversationId,
        "readStates"
      );

      /* ===================================
         LATEST MESSAGE
         =================================== */

      const latestQuery = query(
        messages,
        orderBy("createdAt", "desc"),
        limit(1)
      );

      const unsubscribeLatest = onSnapshot(
        latestQuery,

        snapshot => {
          const message = snapshot.docs[0]?.data({
            serverTimestamps: "estimate",
          });

          updateSummary({
            lastMessage:
              message?.deletedAt
                ? "Wiadomość została usunięta."
                : message?.attachment?.type === "game"
                  ? `Udostępniono grę: ${message.attachment.title}`
                  : message?.attachment?.type === "achievement"
                    ? `Udostępniono osiągnięcie: ${message.attachment.title}`
                    : message?.text ?? "",

            lastMessageAt:
              message?.createdAt?.toMillis() ?? 0,

            lastSenderId:
              message?.senderId ?? "",
          });
        },

        error => {
          console.error(
            "Latest message error:",
            error
          );

          updateSummary({
            lastMessage: "",
            lastMessageAt: 0,
            lastSenderId: "",
          });
        }
      );

      /* ===================================
         READ STATES
         =================================== */

      const unsubscribeReadStates = onSnapshot(
        readStates,

        snapshot => {
          if (!active) {
            return;
          }

          const ownState = snapshot.docs.find(
            item => item.id === userId
          );

          const otherState = snapshot.docs.find(
            item => item.id !== userId
          );

          const lastReadAt =
            ownState?.data().lastReadAt as
              Timestamp | undefined;

          const otherLastReadAt =
            otherState?.data().lastReadAt as
              Timestamp | undefined;

          updateSummary({
            otherLastReadAt:
              otherLastReadAt ?? null,
          });

          const readKey = lastReadAt
            ? `${lastReadAt.seconds}:${lastReadAt.nanoseconds}`
            : "never";

          // Nie uruchamiamy ponownie listenera,
          // jeśli własny stan odczytania
          // nie uległ zmianie.

          if (currentReadKey === readKey) {
            return;
          }

          currentReadKey = readKey;

          unreadCleanup?.();

          const revision = ++unreadRevision;

          /* ===============================
             UNREAD MESSAGES
             =============================== */

          const unreadQuery = lastReadAt
            ? query(
                messages,
                where(
                  "createdAt",
                  ">",
                  lastReadAt
                ),
                orderBy("createdAt", "desc")
              )
            : query(
                messages,
                orderBy("createdAt", "desc")
              );

          unreadCleanup = onSnapshot(
            unreadQuery,

            unreadSnapshot => {
              if (
                !active ||
                revision !== unreadRevision
              ) {
                return;
              }

              const unreadCount =
                unreadSnapshot.docs.filter(
                  item =>
                    item.data().senderId !== userId &&
                    !item.data().deletedAt
                ).length;

              updateSummary({
                unreadCount,
              });
            },

            error => {
              console.error(
                "Unread messages error:",
                error
              );

              if (
                active &&
                revision === unreadRevision
              ) {
                currentReadKey = null;

                updateSummary({
                  unreadCount: 0,
                });
              }
            }
          );
        },

        error => {
          console.error(
            "Read states error:",
            error
          );

          unreadRevision++;
          currentReadKey = null;

          unreadCleanup?.();

          updateSummary({
            unreadCount: 0,
            otherLastReadAt: null,
          });
        }
      );

      /* ===================================
         SUBSCRIPTION CLEANUP
         =================================== */

      cleanups.push(() => {
        unsubscribeLatest();
        unsubscribeReadStates();
        unreadCleanup?.();
      });
    }

    return () => {
      active = false;

      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [
    userId,
    subscriptionKey,
  ]);

  /* =======================================
     ACTIVE CONVERSATIONS
     ======================================= */

  const activeConversations = useMemo(() => {
    const result: Record<
      string,
      ConversationSummary
    > = {};

    for (const id of friendIds) {
      if (conversations[id]) {
        result[id] = conversations[id];
      }
    }

    return result;
  }, [
    friendIds,
    conversations,
  ]);

  /* =======================================
     GLOBAL UNREAD COUNT
     ======================================= */

  const unreadCount = useMemo(
    () =>
      Object.entries(activeConversations)
        .filter(([conversationId]) =>
          !mutedConversationIds.includes(conversationId)
        )
        .map(([, summary]) => summary)
        .reduce(
          (sum, item) =>
            sum + item.unreadCount,
          0
        ),

    [activeConversations, mutedConversationIds]
  );

  /* =======================================
     MARK CONVERSATION AS READ
     ======================================= */

  const markAsRead = useCallback(
    async (
      conversationId: string,
      timestamp: Timestamp
    ) => {
      if (
        !db ||
        !userId ||
        !friendIds.includes(conversationId)
      ) {
        return;
      }

      const database = db;

      const reference = doc(
        database,
        "conversations",
        conversationId,
        "readStates",
        userId
      );

      try {
        await runTransaction(
          database,

          async transaction => {
            const snapshot =
              await transaction.get(reference);

            const previous =
              snapshot.data()?.lastReadAt as
                Timestamp | undefined;

            if (
              previous &&
              (
                previous.seconds > timestamp.seconds ||
                (
                  previous.seconds === timestamp.seconds &&
                  previous.nanoseconds >= timestamp.nanoseconds
                )
              )
            ) {
              return;
            }

            transaction.set(reference, {
              lastReadAt: timestamp,
            });
          }
        );
      } catch (error) {
        console.error(
          "Mark conversation as read error:",
          error
        );
      }
    },

    [userId, friendIds]
  );

  /* =======================================
     CONTEXT VALUE
     ======================================= */

  const value = useMemo(
    () => ({
      unreadCount,
      conversations: activeConversations,
      mutedConversationIds,
      isMuted,
      toggleMuted,
      markAsRead,
    }),

    [
      unreadCount,
      activeConversations,
      mutedConversationIds,
      isMuted,
      toggleMuted,
      markAsRead,
    ]
  );

  return (
    <MessengerContext.Provider value={value}>
      {children}
    </MessengerContext.Provider>
  );
}