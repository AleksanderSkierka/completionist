import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  ArrowLeft,
  Pencil,
  Trash2,
  Send,
  Save,
  X,
  Reply,
  AlertCircle,
  MessageSquare,
  ChevronUp,
  Clock,
} from "lucide-react";

import {
  useAuth,
} from "../../../context/AuthContext";

import {
  useForumDiscussion,
} from "../../../hooks/useForumDiscussion";

import {
  getForumCategory,
} from "../../../constants/forumCategories";

import {
  createForumReply,
  updateForumReply,
  deleteForumReply,
  FORUM_REPLY_MAX_LENGTH,
} from "../../../services/forumService";

import type {
  ForumTopic,
  ForumReply,
} from "../../../types/forum";

import ForumAuthor from "./ForumAuthor";
import ForumVoteButtons from "./ForumVoteButtons";
import ForumReplyCard from "./ForumReplyCard";
import ForumAttachmentPicker from "./ForumAttachmentPicker";
import MessageAttachmentCard from "../messages/MessageAttachmentCard";

import type {
  MessageAttachment,
} from "../../../types/messenger";

interface ForumDiscussionProps {
  topicId: string;
  focusReplyId?: string;
  deleting: boolean;
  actionError: string | null;

  onBack: () => void;
  onEdit: (topic: ForumTopic) => void;
  onDelete: (topic: ForumTopic) => void;
}

export default function ForumDiscussion({
  topicId,
  focusReplyId,
  deleting,
  actionError,
  onBack,
  onEdit,
  onDelete,
}: ForumDiscussionProps) {
  const { user } = useAuth();

  const {
    topic,
    replies,
    loadingTopic,
    loadingReplies,
    loadingMore,
    hasMore,
    error,
    loadMore,
    focusStatus,
  } = useForumDiscussion(
    topicId,
    focusReplyId
  );

  const [draft, setDraft] = useState("");

  const [attachment, setAttachment] =
    useState<MessageAttachment | null>(null);

  const [savedAttachment, setSavedAttachment] =
    useState<MessageAttachment | null>(null);

  const [replyTarget, setReplyTarget] =
    useState<ForumReply | null>(null);

  const [editingReply, setEditingReply] =
    useState<ForumReply | null>(null);

  const [savedDraft, setSavedDraft] =
    useState("");

  const [busy, setBusy] =
    useState(false);

  const [notice, setNotice] =
    useState<string | null>(null);

  const inputRef =
    useRef<HTMLTextAreaElement>(null);

  const repliesById = useMemo(
    () => new Map(
      replies.map(reply => [
        reply.id,
        reply,
      ])
    ),
    [replies]
  );

  const focusedReply = focusReplyId
    ? repliesById.get(focusReplyId)
    : undefined;

  const focusAvailable = Boolean(
    focusedReply && !focusedReply.deleted
  );

  useEffect(() => {
    if (
      !focusReplyId ||
      !focusAvailable ||
      loadingReplies
    ) {
      return;
    }

    const element = document.getElementById(
      `forum-reply-${focusReplyId}`
    );

    if (!element) return;

    element.classList.add(
      "forum-reply-focused"
    );

    const frame = requestAnimationFrame(() => {
      element.scrollIntoView({
        behavior: window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches
          ? "auto"
          : "smooth",
        block: "center",
      });
    });

    const timeout = window.setTimeout(() => {
      element.classList.remove(
        "forum-reply-focused"
      );
    }, 5000);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);

      element.classList.remove(
        "forum-reply-focused"
      );
    };
  }, [
    focusReplyId,
    focusAvailable,
    loadingReplies,
  ]);

  function focusComposer() {
    inputRef.current?.focus();

    inputRef.current?.scrollIntoView({
      block: "nearest",
    });
  }

  function cancelEdit() {
    setEditingReply(null);
    setDraft(savedDraft);
    setSavedDraft("");

    setAttachment(savedAttachment);
    setSavedAttachment(null);
  }

  function handleReply(reply: ForumReply) {
    if (busy || reply.deleted) return;

    if (editingReply) {
      cancelEdit();
    }

    setReplyTarget(reply);
    setNotice(null);
    focusComposer();
  }

  function handleEdit(reply: ForumReply) {
    if (
      busy ||
      reply.deleted ||
      reply.authorId !== user?.uid
    ) {
      return;
    }

    if (!editingReply) {
      setSavedDraft(draft);
      setSavedAttachment(attachment);
    }

    setReplyTarget(null);
    setEditingReply(reply);
    setDraft(reply.content);
    setAttachment(reply.attachment ?? null);
    setNotice(null);

    focusComposer();
  }

  async function handleDelete(reply: ForumReply) {
    if (
      busy ||
      reply.authorId !== user?.uid
    ) {
      return;
    }

    if (
      !window.confirm(
        "Czy na pewno chcesz usunąć tę odpowiedź?"
      )
    ) {
      return;
    }

    setBusy(true);
    setNotice(null);

    try {
      await deleteForumReply(
        topicId,
        reply.id
      );

      if (editingReply?.id === reply.id) {
        cancelEdit();
      }

      if (replyTarget?.id === reply.id) {
        setReplyTarget(null);
      }
    } catch (error) {
      console.error("Forum reply delete:", error);

      setNotice(
        "Nie udało się usunąć odpowiedzi."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (
      !user ||
      !topic ||
      topic.deleted ||
      busy ||
      !draft.trim()
    ) {
      return;
    }

    setBusy(true);
    setNotice(null);

    try {
      if (editingReply) {
        await updateForumReply(
          topicId,
          editingReply.id,
          draft,
          attachment
        );

        cancelEdit();
      } else {
        await createForumReply(
          topicId,
          user.uid,
          draft,
          replyTarget?.id ?? null,
          attachment
        );

        setDraft("");
        setReplyTarget(null);
        setAttachment(null);
      }
    } catch (error) {
      console.error("Forum reply save:", error);

      setNotice(
        "Nie udało się zapisać odpowiedzi. " +
        "Sprawdź, czy temat i cytowany wpis nadal istnieją."
      );
    } finally {
      setBusy(false);
    }
  }

  const category = topic
    ? getForumCategory(topic.category)
    : null;

  const date = topic?.createdAt
    ?.toDate()
    .toLocaleString("pl-PL");

  return (
    <section className="forum-page">
      <div>
        <button
          type="button"
          className="forum-secondary-button"
          onClick={onBack}
          disabled={deleting || busy}
        >
          <ArrowLeft size={17} />
          Wróć do forum
        </button>
      </div>

      {(error || actionError || notice) && (
        <div
          className="forum-error"
          role="alert"
        >
          <AlertCircle size={18} />
          {actionError || notice || error}
        </div>
      )}

      {loadingTopic ? (
        <div className="forum-empty">
          <div className="spinner" />
          <p>Ładowanie dyskusji...</p>
        </div>
      ) : !topic || topic.deleted ? (
        <div className="forum-empty">
          <MessageSquare size={36} />

          <h3>Temat jest niedostępny</h3>

          <p>
            Temat został usunięty lub nie można
            go obecnie wyświetlić.
          </p>
        </div>
      ) : (
        <>
          <article className="forum-topic-preview">
            <div>
              <span className="forum-category-label">
                {category?.name ?? "Forum"}
              </span>
            </div>

            <div className="forum-topic-heading">
              <h2>{topic.title}</h2>

              {topic.authorId === user?.uid && (
                <div className="forum-topic-actions">
                  <button
                    type="button"
                    className="forum-secondary-button"
                    disabled={deleting || busy}
                    onClick={() => onEdit(topic)}
                  >
                    <Pencil size={15} />
                    Edytuj
                  </button>

                  <button
                    type="button"
                    className="forum-danger-button"
                    disabled={deleting || busy}
                    onClick={() => onDelete(topic)}
                  >
                    <Trash2 size={15} />

                    {deleting
                      ? "Usuwanie..."
                      : "Usuń"}
                  </button>
                </div>
              )}
            </div>

            <div className="forum-discussion-meta">
              <ForumVoteButtons
                key={topic.id}
                topicId={topic.id}
                authorId={topic.authorId}
                initialScore={topic.voteScore ?? 0}
                liveParentScore
                disabled={busy || deleting}
              />

              <ForumAuthor userId={topic.authorId} />

              {topic.edited && (
                <span className="forum-edited-label">
                  Edytowano
                </span>
              )}

              <span className="forum-topic-date">
                <Clock size={13} />
                {date ?? "Przed chwilą"}
              </span>
            </div>

            <div className="forum-topic-content">
              {topic.content}
            </div>

            {topic.attachment && (
              <div className="forum-shared-attachment">
                <MessageAttachmentCard
                  attachment={topic.attachment}
                />
              </div>
            )}
          </article>

          <header className="forum-discussions-header">
            <div>
              <h3>Odpowiedzi</h3>

              <span className="forum-result-count">
                {
                  replies.filter(
                    reply => !reply.deleted
                  ).length
                } wczytanych odpowiedzi
              </span>
            </div>
          </header>

          {hasMore && (
            <button
              type="button"
              className="forum-load-more"
              disabled={loadingMore}
              onClick={() => void loadMore()}
            >
              <ChevronUp size={17} />

              {loadingMore
                ? "Ładowanie..."
                : "Wczytaj starsze odpowiedzi"}
            </button>
          )}

          {focusReplyId &&
            !loadingReplies &&
            !focusAvailable && (
              <>
                {focusStatus === "loading" && (
                  <p className="forum-focus-notice">
                    Wyszukiwanie odpowiedzi...
                  </p>
                )}

                {(focusStatus === "missing" ||
                  focusedReply?.deleted) && (
                  <div
                    className="forum-error"
                    role="status"
                  >
                    <AlertCircle size={18} />
                    Odpowiedź z powiadomienia
                    została usunięta lub jest
                    niedostępna.
                  </div>
                )}

                {focusStatus === "error" && (
                  <div
                    className="forum-error"
                    role="alert"
                  >
                    <AlertCircle size={18} />
                    Nie udało się pobrać odpowiedzi
                    z powiadomienia.
                  </div>
                )}
              </>
            )}

          {loadingReplies ? (
            <div className="forum-empty">
              <div className="spinner" />
              <p>Ładowanie odpowiedzi...</p>
            </div>
          ) : replies.length === 0 ? (
            <div className="forum-empty forum-replies-empty">
              <MessageSquare size={30} />

              <h3>Brak odpowiedzi</h3>

              <p>
                Bądź pierwszą osobą, która
                dołączy do dyskusji.
              </p>
            </div>
          ) : (
            <div className="forum-replies-list">
              {replies.map(reply => (
                <ForumReplyCard
                  key={reply.id}
                  topicId={topicId}
                  reply={reply}
                  quotedReply={
                    reply.replyTo
                      ? repliesById.get(reply.replyTo)
                      : undefined
                  }
                  own={reply.authorId === user?.uid}
                  busy={busy || deleting}
                  onReply={handleReply}
                  onEdit={handleEdit}
                  onDelete={value =>
                    void handleDelete(value)
                  }
                />
              ))}
            </div>
          )}

          <form
            className="forum-reply-composer"
            onSubmit={handleSubmit}
          >
            <h3>
              {editingReply
                ? "Edytuj odpowiedź"
                : "Dodaj odpowiedź"}
            </h3>

            {editingReply && (
              <div className="forum-composer-context">
                <Pencil size={16} />

                <span>Edytujesz swoją odpowiedź</span>

                <button
                  type="button"
                  disabled={busy}
                  onClick={cancelEdit}
                  aria-label="Anuluj edycję"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            {replyTarget && (
              <div className="forum-composer-context">
                <Reply size={17} />

                <div className="forum-composer-target">
                  <ForumAuthor
                    userId={replyTarget.authorId}
                  />

                  <span>
                    {replyTarget.content.slice(0, 150)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setReplyTarget(null)}
                  aria-label="Anuluj cytowanie"
                >
                  <X size={17} />
                </button>
              </div>
            )}

            <label className="forum-form-field">
              <textarea
                ref={inputRef}
                value={draft}
                rows={4}
                required
                maxLength={FORUM_REPLY_MAX_LENGTH}
                disabled={busy || deleting || !user}
                placeholder="Napisz odpowiedź..."
                aria-label="Treść odpowiedzi"
                onChange={event =>
                  setDraft(event.target.value)
                }
              />

              <small className="forum-character-count">
                {draft.length} / {FORUM_REPLY_MAX_LENGTH}
              </small>
            </label>

            <ForumAttachmentPicker
              attachment={attachment}
              disabled={busy || deleting || !user}
              onChange={setAttachment}
            />

            <div className="forum-composer-actions">
              {editingReply && (
                <button
                  type="button"
                  className="forum-secondary-button"
                  disabled={busy}
                  onClick={cancelEdit}
                >
                  Anuluj
                </button>
              )}

              <button
                type="submit"
                className="forum-primary-button"
                disabled={
                  busy ||
                  deleting ||
                  !user ||
                  !draft.trim()
                }
              >
                {editingReply
                  ? <Save size={17} />
                  : <Send size={17} />}

                {busy
                  ? "Zapisywanie..."
                  : editingReply
                    ? "Zapisz zmiany"
                    : "Dodaj odpowiedź"}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
