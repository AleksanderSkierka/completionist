import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useAuth,
} from "../context/AuthContext";

import {
  useFriends,
} from "./useFriends";

import {
  subscribeToMessages,
  sendMessage,
  readOlderMessages,
} from "../services/messengerService";

import type {
  MessageCursor,
  MessagePage,
} from "../services/messengerService";

import type {
  ChatMessage,
  MessageAttachment,
} from "../types/messenger";

interface ConversationState {
  key: string;

  latest: ChatMessage[];
  older: ChatMessage[];

  cursor: MessageCursor | null;

  hasMore: boolean;
  loading: boolean;
  error: string | null;
}

function createInitialState(
  key = ""
): ConversationState {
  return {
    key,

    latest: [],
    older: [],

    cursor: null,

    hasMore: false,
    loading: true,
    error: null,
  };
}

function mergeMessages(
  older: ChatMessage[],
  latest: ChatMessage[]
) {
  const messages = new Map<
    string,
    ChatMessage
  >();

  for (const message of older) {
    messages.set(message.id, message);
  }

  for (const message of latest) {
    messages.set(message.id, message);
  }

  return [...messages.values()].sort(
    (first, second) =>
      (
        (first.createdAt?.toMillis() ?? 0) -
        (second.createdAt?.toMillis() ?? 0)
      ) ||
      first.id.localeCompare(second.id)
  );
}

export function useConversation(
  conversationId: string | null
) {
  const { user } = useAuth();

  const { friends } = useFriends();

  const userId = user?.uid ?? "";

  const canAccess = Boolean(
    userId &&
    conversationId &&
    friends.some(
      friendship =>
        friendship.id === conversationId
    )
  );

  const [revision, setRevision] =
    useState(0);

  const key = JSON.stringify([
    userId,
    conversationId,
    canAccess,
    revision,
  ]);

  const [state, setState] =
    useState<ConversationState>(
      createInitialState
    );

  const [sendingKey, setSendingKey] =
    useState<string | null>(null);

  const [historyKey, setHistoryKey] =
    useState<string | null>(null);

  const [actionError, setActionError] =
    useState<{
      key: string;
      message: string;
    } | null>(null);

  const sendingRef = useRef<
    string | null
  >(null);

  const historyRef = useRef<
    string | null
  >(null);

  /* =======================================
     REAL-TIME SUBSCRIPTION
     ======================================= */

  useEffect(() => {
    if (
      !conversationId ||
      !canAccess
    ) {
      return;
    }

    let active = true;

    const unsubscribe = subscribeToMessages(
      conversationId,

      page => {
        if (!active) {
          return;
        }

        setState(previous => {
          const current =
            previous.key === key
              ? previous
              : createInitialState(key);

          const latestIds = new Set(
            page.messages.map(
              message => message.id
            )
          );

          // Zachowujemy wiadomości, które
          // wypadły z limitu najnowszych 50.

          const displaced =
            current.latest.filter(
              message =>
                !latestIds.has(message.id) &&
                !message.pending
            );

          const older = mergeMessages(
            current.older,
            displaced
          );

          return {
            key,

            latest: page.messages,
            older,

            cursor:
              current.cursor ??
              page.cursor,

            hasMore:
              current.cursor
                ? current.hasMore
                : page.hasMore,

            loading: false,
            error: null,
          };
        });
      },

      error => {
        console.error(
          "Conversation subscription error:",
          error
        );

        if (active) {
          setState({
            ...createInitialState(key),

            loading: false,

            error:
              "Nie udało się pobrać rozmowy.",
          });
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [
    conversationId,
    canAccess,
    key,
  ]);

  /* =======================================
     CURRENT MESSAGES
     ======================================= */

  const current =
    state.key === key;

  const messages = useMemo(() => {
    if (!current || !canAccess) {
      return [];
    }

    return mergeMessages(
      state.older,
      state.latest
    );
  }, [
    current,
    canAccess,
    state.older,
    state.latest,
  ]);

  /* =======================================
     SEND
     ======================================= */

  async function send(
    text: string,
    replyTo: string | null = null,
    attachment: MessageAttachment | null = null
  ): Promise<boolean> {
    if (
      !conversationId ||
      !userId ||
      !canAccess ||
      sendingRef.current === key
    ) {
      return false;
    }

    sendingRef.current = key;

    setSendingKey(key);
    setActionError(null);

    try {
      await sendMessage(
        conversationId,
        userId,
        text,
        replyTo,
        attachment
      );

      return true;
    } catch (error) {
      console.error(
        "Send message error:",
        error
      );

      setActionError({
        key,

        message:
          "Nie udało się wysłać wiadomości.",
      });

      return false;
    } finally {
      if (sendingRef.current === key) {
        sendingRef.current = null;
      }

      setSendingKey(previous =>
        previous === key
          ? null
          : previous
      );
    }
  }

  /* =======================================
     LOAD OLDER MESSAGES
     ======================================= */

  async function loadMore() {
    if (
      !conversationId ||
      !canAccess ||
      !current ||
      !state.cursor ||
      !state.hasMore ||
      historyRef.current === key
    ) {
      return;
    }

    historyRef.current = key;

    setHistoryKey(key);
    setActionError(null);

    try {
      const page: MessagePage =
        await readOlderMessages(
          conversationId,
          state.cursor
        );

      setState(previous => {
        if (previous.key !== key) {
          return previous;
        }

        return {
          ...previous,

          older: mergeMessages(
            previous.older,
            page.messages
          ),

          cursor:
            page.cursor ??
            previous.cursor,

          hasMore: page.hasMore,
        };
      });
    } catch (error) {
      console.error(
        "Message history error:",
        error
      );

      setActionError({
        key,

        message:
          "Nie udało się pobrać starszych wiadomości.",
      });
    } finally {
      if (historyRef.current === key) {
        historyRef.current = null;
      }

      setHistoryKey(previous =>
        previous === key
          ? null
          : previous
      );
    }
  }

  return {
    messages,

    canAccess,

    loading:
      canAccess &&
      (!current || state.loading),

    sending:
      sendingKey === key,

    loadingHistory:
      historyKey === key,

    hasMore:
      current &&
      canAccess &&
      state.hasMore,

    error:
      actionError?.key === key
        ? actionError.message
        : current
          ? state.error
          : null,

    send,
    loadMore,

    retry: () => {
      setActionError(null);

      setRevision(
        previous => previous + 1
      );
    },
  };
}