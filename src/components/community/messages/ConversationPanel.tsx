import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  Send,
  UserRound,
  MessageCircle,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";

import {
  useConversation,
} from "../../../hooks/useConversation";

import {
  MESSAGE_MAX_LENGTH,
} from "../../../services/messengerService";

import type {
  ConversationContact,
  ChatMessage,
} from "../../../types/messenger";

import MessageAvatar from "./MessageAvatar";
import MessageBubble from "./MessageBubble";
import { useMessenger } from "../../../hooks/useMessenger";

interface ConversationPanelProps {
  contact: ConversationContact;
  onBack: () => void;
}

function getMessageDay(message: ChatMessage) {
  const date =
    message.createdAt?.toDate() ?? new Date();

  return date.toDateString();
}

function formatMessageDay(message: ChatMessage) {
  const date =
    message.createdAt?.toDate() ?? new Date();

  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(yesterday.getDate() - 1);

  if (
    date.toDateString() === today.toDateString()
  ) {
    return "Dzisiaj";
  }

  if (
    date.toDateString() === yesterday.toDateString()
  ) {
    return "Wczoraj";
  }

  return date.toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function ConversationPanel({
  contact,
  onBack,
}: ConversationPanelProps) {
  const { user } = useAuth();

  const {
    messages,
    canAccess,
    loading,
    sending,
    loadingHistory,
    hasMore,
    error,
    send,
    loadMore,
    retry,
  } = useConversation(contact.conversationId);

  const { conversations, markAsRead } = useMessenger();

  const otherLastReadAt =
    conversations[contact.conversationId]?.otherLastReadAt;

  const [draft, setDraft] = useState("");
  const [nearBottom, setNearBottom] =
    useState(true);

  const scrollRef =
    useRef<HTMLDivElement>(null);

  const inputRef =
    useRef<HTMLTextAreaElement>(null);

  const stickToBottom = useRef(true);

  const historyPosition = useRef<{
    height: number;
    top: number;
  } | null>(null);

  const firstMessageId =
    messages[0]?.id;

  const lastMessageId =
    messages[messages.length - 1]?.id;

  const latestIncoming = [...messages]
    .reverse()
    .find(message =>
      message.senderId !== user?.uid &&
      !message.pending &&
      message.createdAt
    );

  const latestIncomingAt = latestIncoming?.createdAt;

  useEffect(() => {
    if (
      !canAccess ||
      loading ||
      !nearBottom ||
      !latestIncomingAt
    ) {
      return;
    }

    const timestamp = latestIncomingAt;

    function markVisible() {
      if (
        document.visibilityState === "visible" &&
        document.hasFocus()
      ) {
        void markAsRead(
          contact.conversationId,
          timestamp
        );
      }
    }

    markVisible();

    document.addEventListener(
      "visibilitychange",
      markVisible
    );

    window.addEventListener(
      "focus",
      markVisible
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        markVisible
      );

      window.removeEventListener(
        "focus",
        markVisible
      );
    };
  }, [
    canAccess,
    loading,
    nearBottom,
    latestIncomingAt,
    contact.conversationId,
    markAsRead,
  ]);

  function scrollToBottom() {
    const element = scrollRef.current;

    if (!element) {
      return;
    }

    element.scrollTop = element.scrollHeight;
    stickToBottom.current = true;
    setNearBottom(true);
  }

  useLayoutEffect(() => {
    const element = scrollRef.current;

    if (!element) {
      return;
    }

    if (historyPosition.current) {
      const previous = historyPosition.current;

      element.scrollTop =
        previous.top +
        element.scrollHeight -
        previous.height;

      historyPosition.current = null;

      return;
    }

    if (stickToBottom.current) {
      element.scrollTop = element.scrollHeight;
    }
  }, [
    firstMessageId,
    lastMessageId,
    messages.length,
    loading,
  ]);

  function handleScroll() {
    const element = scrollRef.current;

    if (!element) {
      return;
    }

    const distance =
      element.scrollHeight -
      element.scrollTop -
      element.clientHeight;

    const bottom = distance < 100;

    stickToBottom.current = bottom;
    setNearBottom(bottom);
  }

  async function handleLoadMore() {
    const element = scrollRef.current;

    if (!element || loadingHistory) {
      return;
    }

    historyPosition.current = {
      height: element.scrollHeight,
      top: element.scrollTop,
    };

    try {
      await loadMore();
    } finally {
      // Zabezpieczenie, gdy nie pobrano
      // żadnych dodatkowych wiadomości.

      requestAnimationFrame(() => {
        historyPosition.current = null;
      });
    }
  }

  async function handleSend() {
    const value = draft.trim();

    if (
      !value ||
      sending ||
      loading ||
      !canAccess
    ) {
      return;
    }

    stickToBottom.current = true;

    const success = await send(value);

    if (success) {
      setDraft(previous =>
        previous.trim() === value
          ? ""
          : previous
      );

      scrollToBottom();

      requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    }
  }

  return (
    <section className="messenger-conversation">
      <header className="messenger-conversation-header">
        <button
          type="button"
          className="messenger-back-button"
          onClick={onBack}
          aria-label="Wróć do listy rozmów"
        >
          <ArrowLeft size={20} />
        </button>

        <MessageAvatar
          avatar={contact.avatar}
          name={contact.displayName}
        />

        <div className="messenger-conversation-info">
          <strong>{contact.displayName}</strong>
          <span>Rozmowa prywatna</span>
        </div>

        <Link
          to={`/friends/${contact.userId}`}
          className="messenger-profile-link"
          title="Zobacz profil znajomego"
          aria-label="Zobacz profil znajomego"
        >
          <UserRound size={19} />
        </Link>
      </header>

      {error && (
        <div className="messenger-error">
          <AlertCircle size={16} />

          <span>{error}</span>

          <button
            type="button"
            onClick={retry}
          >
            Ponów
          </button>
        </div>
      )}

      <div className="messenger-history-wrapper">
        <div
          className="messenger-history"
          ref={scrollRef}
          onScroll={handleScroll}
          role="log"
          aria-label="Historia rozmowy"
        >
          {!canAccess ? (
            <div className="messenger-empty">
              <AlertCircle size={34} />

              <p>
                Nie masz dostępu do tej rozmowy.
              </p>
            </div>
          ) : loading ? (
            <div className="messenger-empty">
              <RefreshCw
                size={28}
                className="messenger-spinner"
              />

              <p>Ładowanie wiadomości...</p>
            </div>
          ) : messages.length === 0 ? (
            <div className="messenger-empty">
              <MessageCircle size={38} />

              <h3>
                Rozpocznij rozmowę
              </h3>

              <p>
                Wyślij pierwszą wiadomość do
                użytkownika {contact.displayName}.
              </p>
            </div>
          ) : (
            <>
              {hasMore && (
                <button
                  type="button"
                  className="messenger-load-more"
                  onClick={() =>
                    void handleLoadMore()
                  }
                  disabled={loadingHistory}
                >
                  {loadingHistory ? (
                    <RefreshCw
                      size={14}
                      className="messenger-spinner"
                    />
                  ) : (
                    <ChevronUp size={15} />
                  )}

                  {loadingHistory
                    ? "Ładowanie..."
                    : "Wczytaj starsze wiadomości"}
                </button>
              )}

              {messages.map((message, index) => {
                const previous =
                  messages[index - 1];

                const showDay =
                  !previous ||
                  getMessageDay(previous) !==
                    getMessageDay(message);

                return (
                  <Fragment key={message.id}>
                    {showDay && (
                      <div className="messenger-day-divider">
                        <span>
                          {formatMessageDay(message)}
                        </span>
                      </div>
                    )}

                    <MessageBubble
                      message={message}
                      read={Boolean(
                        otherLastReadAt &&
                        message.createdAt &&
                        !message.pending &&
                        (
                          otherLastReadAt.seconds > message.createdAt.seconds ||
                          (
                            otherLastReadAt.seconds === message.createdAt.seconds &&
                            otherLastReadAt.nanoseconds >= message.createdAt.nanoseconds
                          )
                        )
                      )}
                      own={
                        message.senderId === user?.uid
                      }
                    />
                  </Fragment>
                );
              })}
            </>
          )}
        </div>

        {!nearBottom && messages.length > 0 && (
          <button
            type="button"
            className="messenger-scroll-bottom"
            onClick={scrollToBottom}
            title="Przejdź do najnowszych wiadomości"
            aria-label="Przejdź do najnowszych wiadomości"
          >
            <ChevronDown size={20} />
          </button>
        )}
      </div>

      <form
        className="messenger-composer"
        onSubmit={event => {
          event.preventDefault();
          void handleSend();
        }}
      >
        <div className="messenger-composer-row">
          <textarea
            ref={inputRef}
            value={draft}
            onChange={event =>
              setDraft(event.target.value)
            }
            placeholder="Napisz wiadomość..."
            aria-label="Treść wiadomości"
            maxLength={MESSAGE_MAX_LENGTH}
            rows={2}
            disabled={!canAccess || loading}
            onKeyDown={event => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void handleSend();
              }
            }}
          />

          <button
            type="submit"
            className="messenger-send"
            title="Wyślij wiadomość"
            aria-label="Wyślij wiadomość"
            disabled={
              sending ||
              loading ||
              !canAccess ||
              !draft.trim()
            }
          >
            {sending ? (
              <RefreshCw
                size={18}
                className="messenger-spinner"
              />
            ) : (
              <Send size={19} />
            )}
          </button>
        </div>

        <div className="messenger-composer-hint">
          <span>
            Enter – wyślij · Shift + Enter – nowa linia
          </span>

          {draft.length > 1600 && (
            <span>
              {draft.length}/{MESSAGE_MAX_LENGTH}
            </span>
          )}
        </div>
      </form>
    </section>
  );
}