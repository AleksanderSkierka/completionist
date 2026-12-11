import {
  MessageSquare,
  ChevronRight,
  Clock,
  Gamepad2,
  Trophy,
} from "lucide-react";

import {
  getForumCategory,
} from "../../../constants/forumCategories";

import type {
  ForumTopic,
} from "../../../types/forum";

import ForumAuthor from "./ForumAuthor";
import ForumVoteButtons from "./ForumVoteButtons";

interface ForumTopicCardProps {
  topic: ForumTopic;
  onOpen: (topicId: string) => void;
}

export default function ForumTopicCard({
  topic,
  onOpen,
}: ForumTopicCardProps) {
  const category = getForumCategory(
    topic.category
  );

  const date = topic.createdAt
    ?.toDate()
    .toLocaleString("pl-PL", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const preview = topic.content
    .replace(/\s+/g, " ")
    .trim();

  return (
    <article className="forum-topic-card">
      <button
        type="button"
        className="forum-topic-open"
        onClick={() => onOpen(topic.id)}
      >
        <span className="forum-topic-icon">
          <MessageSquare size={22} />
        </span>

        <span className="forum-topic-description">
          <strong>{topic.title}</strong>

          <span>
            {preview.length > 180
              ? `${preview.slice(0, 180)}…`
              : preview}
          </span>
        </span>

        <ChevronRight
          size={19}
          className="forum-topic-arrow"
        />
      </button>

      <div className="forum-topic-footer">
        <ForumVoteButtons
          key={topic.id}
          topicId={topic.id}
          authorId={topic.authorId}
          initialScore={topic.voteScore ?? 0}
          disabled={topic.deleted}
        />

        <ForumAuthor userId={topic.authorId} />

        <span className="forum-category-label">
          {category?.name ?? "Forum"}
        </span>

        {topic.attachment && (
          <span
            className="forum-attachment-indicator"
            title={topic.attachment.title}
          >
            {topic.attachment.type === "game" ? (
              <Gamepad2 size={14} />
            ) : (
              <Trophy size={14} />
            )}

            {topic.attachment.type === "game"
              ? "Gra"
              : "Osiągnięcie"}
          </span>
        )}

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
    </article>
  );
}
