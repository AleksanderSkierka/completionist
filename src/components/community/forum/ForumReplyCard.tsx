import {
  Reply,
  Pencil,
  Trash2,
  Clock,
} from "lucide-react";

import type {
  ForumReply,
} from "../../../types/forum";

import ForumAuthor from "./ForumAuthor";
import ForumVoteButtons from "./ForumVoteButtons";
import MessageAttachmentCard from "../messages/MessageAttachmentCard";

interface ForumReplyCardProps {
  topicId: string;
  reply: ForumReply;
  quotedReply?: ForumReply;
  own: boolean;
  busy: boolean;

  onReply: (reply: ForumReply) => void;
  onEdit: (reply: ForumReply) => void;
  onDelete: (reply: ForumReply) => void;
}

export default function ForumReplyCard({
  topicId,
  reply,
  quotedReply,
  own,
  busy,
  onReply,
  onEdit,
  onDelete,
}: ForumReplyCardProps) {
  const date = reply.createdAt
    ?.toDate()
    .toLocaleString("pl-PL");

  if (reply.deleted) {
    return (
      <article className="forum-reply-deleted">
        <Trash2 size={15} />
        Odpowiedź została usunięta.
      </article>
    );
  }

  return (
    <article
      className="forum-reply-card"
      id={`forum-reply-${reply.id}`}
    >
      <header className="forum-reply-header">
        <ForumAuthor userId={reply.authorId} />

        {reply.edited && (
          <span className="forum-edited-label">
            Edytowano
          </span>
        )}

        <span className="forum-topic-date">
          <Clock size={13} />
          {date ?? "Przed chwilą"}
        </span>
      </header>

      {reply.replyTo && (
        <div className="forum-reply-quote">
          {quotedReply && !quotedReply.deleted ? (
            <>
              <ForumAuthor
                userId={quotedReply.authorId}
              />

              <button
                type="button"
                className="forum-quote-link"
                onClick={() => {
                  document
                    .getElementById(
                      `forum-reply-${quotedReply.id}`
                    )
                    ?.scrollIntoView({
                      block: "center",
                    });
                }}
              >
                {quotedReply.content.slice(0, 250)}

                {quotedReply.content.length > 250
                  ? "…"
                  : ""}
              </button>
            </>
          ) : (
            <span>
              Cytowana odpowiedź jest niedostępna
              lub nie została jeszcze wczytana.
            </span>
          )}
        </div>
      )}

      <div className="forum-topic-content">
        {reply.content}
      </div>

      {reply.attachment && (
        <div className="forum-shared-attachment">
          <MessageAttachmentCard
            attachment={reply.attachment}
          />
        </div>
      )}

      <footer className="forum-reply-actions">
        <ForumVoteButtons
          key={reply.id}
          topicId={topicId}
          replyId={reply.id}
          authorId={reply.authorId}
          initialScore={reply.voteScore ?? 0}
          disabled={busy || reply.deleted}
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => onReply(reply)}
        >
          <Reply size={15} />
          Odpowiedz
        </button>

        {own && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => onEdit(reply)}
            >
              <Pencil size={14} />
              Edytuj
            </button>

            <button
              type="button"
              className="forum-reply-delete"
              disabled={busy}
              onClick={() => onDelete(reply)}
            >
              <Trash2 size={14} />
              Usuń
            </button>
          </>
        )}
      </footer>
    </article>
  );
}
