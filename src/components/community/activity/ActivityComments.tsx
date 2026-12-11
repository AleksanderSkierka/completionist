import FocusedComment from "./FocusedComment";
import { useState } from "react";

import {
  Send,
  Reply,
  Pencil,
  Trash2,
  X,
  UserCircle,
  RefreshCw,
} from "lucide-react";

import { Link } from "react-router-dom";

import { useAuth } from "../../../context/AuthContext";

import type {
  ActivityComment,
  CommentAuthor,
} from "../../../types/activityComment";

import {
  COMMENT_MAX_LENGTH,
} from "../../../services/activityCommentService";

interface ActivityCommentsProps {
  authorId: string;
  comments: ActivityComment[];
  focusCommentId?: string;
  authors: Record<string, CommentAuthor>;
  count: number;
  loading: boolean;
  saving: boolean;
  hasMore: boolean;
  error: string | null;

  onRefresh: () => void;
  onLoadMore: () => void;

  onAdd: (
    text: string,
    replyTo: string | null
  ) => Promise<boolean>;

  onEdit: (
    commentId: string,
    text: string
  ) => Promise<boolean>;

  onDelete: (
    commentId: string
  ) => Promise<boolean>;
}

function CommentAvatar({
  avatar,
}: {
  avatar: string;
}) {
  const [failed, setFailed] =
    useState(false);

  const valid =
    /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/
      .test(avatar);

  return (
    <div className="feed-comment-avatar">
      {valid && !failed ? (
        <img
          src={avatar}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <UserCircle size={23} />
      )}
    </div>
  );
}

function formatDate(
  comment: ActivityComment
) {
  if (!comment.createdAt) {
    return "Przed chwilą";
  }

  return comment.createdAt
    .toDate()
    .toLocaleString("pl-PL", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
}

export default function ActivityComments({
  authorId,
  comments,
  focusCommentId,
  authors,
  count,
  loading,
  saving,
  hasMore,
  error,
  onRefresh,
  onLoadMore,
  onAdd,
  onEdit,
  onDelete,
}: ActivityCommentsProps) {
  const { user } = useAuth();

  const [draft, setDraft] = useState("");

  const [replyTo, setReplyTo] =
    useState<ActivityComment | null>(null);

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [editText, setEditText] =
    useState("");

  async function submitComment() {
    if (!draft.trim() || saving) {
      return;
    }

    const success = await onAdd(
      draft,
      replyTo?.id ?? null
    );

    if (success) {
      setDraft("");
      setReplyTo(null);
    }
  }

  async function saveEdit() {
    if (
      !editingId ||
      !editText.trim() ||
      saving
    ) {
      return;
    }

    const success = await onEdit(
      editingId,
      editText
    );

    if (success) {
      setEditingId(null);
      setEditText("");
    }
  }

  async function removeComment(
    commentId: string
  ) {
    const confirmed = window.confirm(
      "Czy na pewno chcesz usunąć ten komentarz?"
    );

    if (!confirmed) {
      return;
    }

    const success = await onDelete(
      commentId
    );

    if (success) {
      if (replyTo?.id === commentId) {
        setReplyTo(null);
      }

      if (editingId === commentId) {
        setEditingId(null);
        setEditText("");
      }
    }
  }

  return (
    <section className="feed-comments">
      <div className="feed-comments-heading">
        <strong>Komentarze ({count})</strong>

        <button
          type="button"
          className="feed-comment-action"
          onClick={onRefresh}
          disabled={loading || saving}
          title="Odśwież komentarze"
          aria-label="Odśwież komentarze"
        >
          <RefreshCw
            size={14}
            className={
              loading ? "feed-spinning" : ""
            }
          />
        </button>
      </div>

      {error && (
        <div
          className="feed-comment-error"
          role="alert"
        >
          {error}
        </div>
      )}

      {!loading &&
        !error &&
        focusCommentId &&
        !comments.some(
          comment => comment.id === focusCommentId
        ) && (
          <p className="feed-comments-empty">
            Komentarz z powiadomienia jest już niedostępny.
          </p>
        )}

      {loading ? (
        <p className="feed-comments-empty">
          Ładowanie komentarzy...
        </p>
      ) : comments.length === 0 ? (
        <p className="feed-comments-empty">
          Brak komentarzy. Bądź pierwszy!
        </p>
      ) : (
        <>
          {hasMore && (
            <button
              type="button"
              className="feed-comments-more"
              onClick={onLoadMore}
              disabled={saving}
            >
              Pokaż starsze komentarze
            </button>
          )}

          <div className="feed-comments-list">
            {comments.map(comment => {
              const author =
                authors[comment.userId];

              const own =
                comment.userId === user?.uid;

              const canDelete =
                own || authorId === user?.uid;

              const editing =
                editingId === comment.id;

              const parent = comments.find(
                item =>
                  item.id === comment.replyTo
              );

              return (
                <article
                  className="feed-comment"
                  key={comment.id}
                >
                  {comment.id === focusCommentId && (
                    <FocusedComment />
                  )}

                  <CommentAvatar
                    avatar={author?.avatar ?? ""}
                  />

                  <div className="feed-comment-content">
                    <div className="feed-comment-header">
                      <Link
                        to={
                          own
                            ? "/profile"
                            : `/friends/${comment.userId}`
                        }
                      >
                        {author?.displayName ||
                          "Gracz"}
                      </Link>

                      <time>
                        {formatDate(comment)}
                      </time>

                      {comment.edited && (
                        <span className="feed-comment-edited">
                          Edytowano
                        </span>
                      )}
                    </div>

                    {comment.replyTo && (
                      <div className="feed-comment-reply">
                        <Reply size={12} />

                        <span>
                          {parent
                            ? `Odpowiedź do ${
                                authors[parent.userId]
                                  ?.displayName ||
                                "Gracz"
                              }`
                            : "Odpowiedź na wcześniejszy komentarz"}
                        </span>
                      </div>
                    )}

                    {editing ? (
                      <form
                        className="feed-comment-edit"
                        onSubmit={event => {
                          event.preventDefault();
                          void saveEdit();
                        }}
                      >
                        <textarea
                          value={editText}
                          onChange={event =>
                            setEditText(
                              event.target.value
                            )
                          }
                          maxLength={
                            COMMENT_MAX_LENGTH
                          }
                          disabled={saving}
                          rows={3}
                          aria-label="Edytuj komentarz"
                        />

                        <div className="feed-comment-edit-actions">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingId(null)
                            }
                            disabled={saving}
                          >
                            Anuluj
                          </button>

                          <button
                            type="submit"
                            className="feed-comment-primary"
                            disabled={
                              saving ||
                              !editText.trim()
                            }
                          >
                            Zapisz
                          </button>
                        </div>
                      </form>
                    ) : (
                      <p className="feed-comment-text">
                        {comment.text}
                      </p>
                    )}

                    {!editing && (
                      <div className="feed-comment-actions">
                        <button
                          type="button"
                          className="feed-comment-action"
                          disabled={saving}
                          onClick={() =>
                            setReplyTo(comment)
                          }
                        >
                          <Reply size={13} />
                          Odpowiedz
                        </button>

                        {own && (
                          <button
                            type="button"
                            className="feed-comment-action"
                            title="Edytuj"
                            aria-label="Edytuj komentarz"
                            disabled={saving}
                            onClick={() => {
                              setEditingId(
                                comment.id
                              );

                              setEditText(
                                comment.text
                              );
                            }}
                          >
                            <Pencil size={13} />
                          </button>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            className="feed-comment-action feed-comment-delete"
                            title="Usuń"
                            aria-label="Usuń komentarz"
                            disabled={saving}
                            onClick={() =>
                              void removeComment(
                                comment.id
                              )
                            }
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      <form
        className="feed-comment-form"
        onSubmit={event => {
          event.preventDefault();
          void submitComment();
        }}
      >
        {replyTo && (
          <div className="feed-comment-reply-target">
            <Reply size={14} />

            <span>
              Odpowiadasz użytkownikowi{" "}
              <strong>
                {authors[replyTo.userId]
                  ?.displayName || "Gracz"}
              </strong>
            </span>

            <button
              type="button"
              className="feed-comment-action"
              aria-label="Anuluj odpowiedź"
              onClick={() => setReplyTo(null)}
              disabled={saving}
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="feed-comment-input-row">
          <textarea
            value={draft}
            onChange={event =>
              setDraft(event.target.value)
            }
            placeholder="Napisz komentarz..."
            aria-label="Treść komentarza"
            maxLength={COMMENT_MAX_LENGTH}
            rows={2}
            disabled={saving}
          />

          <button
            type="submit"
            className="feed-comment-send"
            title="Wyślij komentarz"
            aria-label="Wyślij komentarz"
            disabled={
              saving ||
              loading ||
              !draft.trim()
            }
          >
            <Send size={17} />
          </button>
        </div>

        {draft.length > 800 && (
          <small className="feed-comment-length">
            {draft.length}/{COMMENT_MAX_LENGTH}
          </small>
        )}
      </form>
    </section>
  );
}