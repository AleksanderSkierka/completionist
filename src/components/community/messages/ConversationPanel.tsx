import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  ArrowLeft,
  Plus,
  Gamepad2,
  Trophy,
  Send,
  UserRound,
  Bell,
  BellOff,
  MessageCircle,
  RefreshCw,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  X,
  Reply,
  Pencil,
  Check,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";

import {
  useConversation,
} from "../../../hooks/useConversation";

import {
  MESSAGE_MAX_LENGTH,
  editMessage,
  deleteMessage,
  toggleMessageReaction,
} from "../../../services/messengerService";

import type {
  ConversationContact,
  ChatMessage,
  MessageReaction,
  MessageAttachment,
} from "../../../types/messenger";

import {
  readMessageDraft,
  saveMessageDraft,
} from "../../../services/messengerDraftService";

import MessageAvatar from "./MessageAvatar";
import MessageBubble from "./MessageBubble";
import SharePicker from "./SharePicker";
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

  const {
    conversations,
    markAsRead,
    isMuted,
    toggleMuted,
  } = useMessenger();

  const muted = isMuted(contact.conversationId);

  const [muteSaving, setMuteSaving] =
    useState(false);

  const otherLastReadAt =
    conversations[contact.conversationId]?.otherLastReadAt;

  const [draft, setDraft] = useState(() =>
    readMessageDraft(
      user?.uid ?? "",
      contact.conversationId
    )
  );

  const [sharePickerOpen, setSharePickerOpen] =
    useState(false);

  const [attachment, setAttachment] =
    useState<MessageAttachment | null>(null);

  const [replyId, setReplyId] =
    useState<string | null>(null);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [savedDraft, setSavedDraft] =
    useState("");

  const [actionBusy, setActionBusy] =
    useState(false);

  const [messageNotice, setMessageNotice] =
    useState<string | null>(null);

  const replyTarget = messages.find(
    message => message.id === replyId
  );

  const editingTarget = messages.find(
    message => message.id === editingId
  );

  useEffect(() => {
    saveMessageDraft(
      user?.uid ?? "",
      contact.conversationId,
      editingId ? savedDraft : draft
    );
  }, [
    user?.uid,
    contact.conversationId,
    editingId,
    savedDraft,
    draft,
  ]);

  const busy = sending || actionBusy;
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

  function focusComposer() {
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function cancelComposerAction() {
    if (editingId) {
      setDraft(savedDraft);
    }

    setEditingId(null);
    setReplyId(null);
    setSavedDraft("");
  }

  function handleReply(message: ChatMessage) {
    if (busy || message.deletedAt || message.pending) {
      return;
    }

    if (editingId) {
      setDraft(savedDraft);
    }

    setEditingId(null);
    setSavedDraft("");
    setReplyId(message.id);
    setMessageNotice(null);

    focusComposer();
  }

  function handleEdit(message: ChatMessage) {
    setSharePickerOpen(false);
    if (
      busy ||
      message.senderId !== user?.uid ||
      message.deletedAt ||
      message.pending
    ) {
      return;
    }

    if (!editingId) {
      setSavedDraft(draft);
    }

    setReplyId(null);
    setEditingId(message.id);
    setDraft(message.text);
    setMessageNotice(null);

    focusComposer();
  }

  async function handleDelete(message: ChatMessage) {
    if (
      busy ||
      !canAccess ||
      message.senderId !== user?.uid ||
      message.deletedAt ||
      message.pending
    ) {
      return;
    }

    if (!window.confirm(
      "Czy na pewno chcesz usunąć tę wiadomość?"
    )) {
      return;
    }

    setActionBusy(true);
    setMessageNotice(null);

    try {
      await deleteMessage(
        contact.conversationId,
        message.id
      );

      if (editingId === message.id) {
        cancelComposerAction();
      }

      if (replyId === message.id) {
        setReplyId(null);
      }

      retry();
    } catch (error) {
      console.error("Delete message error:", error);

      setMessageNotice(
        "Nie udało się usunąć wiadomości."
      );
    } finally {
      setActionBusy(false);
    }
  }

  async function handleToggleMuted() {
    if (muteSaving || !canAccess) {
      return;
    }

    setMuteSaving(true);

    try {
      await toggleMuted(
        contact.conversationId
      );
    } catch (error) {
      console.error(
        "Toggle conversation mute error:",
        error
      );

      setMessageNotice(
        "Nie udało się zmienić ustawień rozmowy."
      );
    } finally {
      setMuteSaving(false);
    }
  }

  async function handleReaction(
    message: ChatMessage,
    reaction: MessageReaction
  ) {
    if (
      !user?.uid ||
      !canAccess ||
      message.deletedAt ||
      message.pending
    ) {
      return;
    }

    setMessageNotice(null);

    try {
      await toggleMessageReaction(
        contact.conversationId,
        message.id,
        user.uid,
        reaction
      );
    } catch (error) {
      console.error(
        "Message reaction error:",
        error
      );

      setMessageNotice(
        "Nie udało się zmienić reakcji."
      );
    }
  }

  async function handleCopy(message: ChatMessage) {
    try {
      await navigator.clipboard.writeText(
        message.text ||
        message.attachment?.title ||
        ""
      );

      setMessageNotice(
        "Skopiowano wiadomość."
      );
    } catch (error) {
      console.error("Copy message error:", error);

      setMessageNotice(
        "Nie udało się skopiować wiadomości."
      );
    }
  }

  async function handleSend() {
    const value = draft.trim();

    if (
      (!value && (editingId || !attachment)) ||
      busy ||
      loading ||
      !canAccess
    ) {
      return;
    }

    setMessageNotice(null);

    if (editingId) {
      if (!editingTarget || editingTarget.deletedAt) {
        setMessageNotice(
          "Ta wiadomość nie jest już dostępna."
        );

        return;
      }

      setActionBusy(true);

      try {
        await editMessage(
          contact.conversationId,
          editingId,
          value
        );

        cancelComposerAction();
        retry();
        focusComposer();
      } catch (error) {
        console.error("Edit message error:", error);

        setMessageNotice(
          "Nie udało się edytować wiadomości."
        );
      } finally {
        setActionBusy(false);
      }

      return;
    }

    if (
      replyId &&
      (!replyTarget || replyTarget.deletedAt)
    ) {
      setMessageNotice(
        "Nie można odpowiedzieć na usuniętą lub niedostępną wiadomość."
      );

      return;
    }

    stickToBottom.current = true;

    const success = await send(
      value,
      replyId,
      attachment
    );

    if (success) {
      setAttachment(null);
      setSharePickerOpen(false);
      setReplyId(null);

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

        <button
          type="button"
          className={
            `messenger-mute-button ${
              muted ? "messenger-mute-active" : ""
            }`
          }
          onClick={handleToggleMuted}
          disabled={muteSaving || !canAccess}
          aria-pressed={muted}
          title={
            muted
              ? "Włącz powiadomienia"
              : "Wycisz rozmowę"
          }
          aria-label={
            muted
              ? "Włącz powiadomienia"
              : "Wycisz rozmowę"
          }
        >
          {muted ? (
            <BellOff size={19} />
          ) : (
            <Bell size={19} />
          )}
        </button>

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

                      quotedMessage={messages.find(
                        item => item.id === message.replyTo
                      )}

                      quotedAuthor={
                        messages.some(
                          item =>
                            item.id === message.replyTo &&
                            item.senderId === user?.uid
                        )
                          ? "Ty"
                          : contact.displayName
                      }

                      onReply={handleReply}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onCopy={handleCopy}
                      currentUserId={user?.uid ?? ""}
                      onReact={handleReaction}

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
        {messageNotice && (
          <div
            className="messenger-action-notice"
            role="status"
          >
            <span>{messageNotice}</span>

            <button
              type="button"
              aria-label="Zamknij komunikat"
              onClick={() => setMessageNotice(null)}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {(replyId || editingId) && (
          <div className="messenger-composer-preview">
            {editingId ? (
              <Pencil size={19} />
            ) : (
              <Reply size={19} />
            )}

            <div className="messenger-composer-preview-text">
              <strong>
                {editingId
                  ? "Edytujesz wiadomość"
                  : replyTarget?.senderId === user?.uid
                    ? "Odpowiadasz sobie"
                    : `Odpowiadasz: ${contact.displayName}`}
              </strong>

              <span>
                {editingId
                  ? editingTarget?.text ?? "Wiadomość niedostępna"
                  : replyTarget?.deletedAt
                    ? "Wiadomość została usunięta."
                    : replyTarget?.text ||
                      replyTarget?.attachment?.title ||
                      "Wiadomość niedostępna"}
              </span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={cancelComposerAction}
              aria-label="Anuluj"
              title="Anuluj"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {sharePickerOpen && !editingId && (
          <SharePicker
            onClose={() => setSharePickerOpen(false)}
            onSelect={item => {
              setAttachment(item);
              setSharePickerOpen(false);
              focusComposer();
            }}
          />
        )}

        {attachment && !editingId && (
          <div className="messenger-composer-preview">
            {attachment.type === "game" ? (
              <Gamepad2 size={20} />
            ) : (
              <Trophy size={20} />
            )}

            <div className="messenger-composer-preview-text">
              <strong>
                {attachment.type === "game"
                  ? "Udostępniasz grę"
                  : "Udostępniasz osiągnięcie"}
              </strong>

              <span>{attachment.title}</span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => setAttachment(null)}
              title="Usuń załącznik"
              aria-label="Usuń załącznik"
            >
              <X size={18} />
            </button>
          </div>
        )}

        <div className="messenger-composer-row">
          <button
            type="button"
            className={
              `messenger-share-trigger ${
                sharePickerOpen ? "active" : ""
              }`
            }
            disabled={
              busy ||
              loading ||
              !canAccess ||
              Boolean(editingId)
            }
            aria-label="Udostępnij z biblioteki"
            title="Udostępnij z biblioteki"
            aria-expanded={sharePickerOpen}
            onClick={() =>
              setSharePickerOpen(previous => !previous)
            }
          >
            <Plus size={22} />
          </button>

          <textarea
            ref={inputRef}
            value={draft}
            onChange={event =>
              setDraft(event.target.value)
            }
            placeholder={
              editingId
                ? "Edytuj wiadomość..."
                : "Napisz wiadomość..."
            }
            aria-label="Treść wiadomości"
            maxLength={MESSAGE_MAX_LENGTH}
            rows={2}
            disabled={!canAccess || loading || busy}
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
            title={
              editingId ? "Zapisz zmiany" : "Wyślij wiadomość"
            }
            aria-label={
              editingId ? "Zapisz zmiany" : "Wyślij wiadomość"
            }
            disabled={
              busy ||
              loading ||
              !canAccess ||
              (
                !draft.trim() &&
                (Boolean(editingId) || !attachment)
              )
            }
          >
            {busy ? (
              <RefreshCw
                size={18}
                className="messenger-spinner"
              />
            ) : editingId ? (
              <Check size={19} />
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