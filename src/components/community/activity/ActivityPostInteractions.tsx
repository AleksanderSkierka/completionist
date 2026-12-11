import { useState } from "react";

import {
  MessageCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import {
  useActivityComments,
} from "../../../hooks/useActivityComments";

import ActivityReactions from "./ActivityReactions";
import ActivityComments from "./ActivityComments";

import "../../../styles/activity-comments.css";

interface ActivityPostInteractionsProps {
  authorId: string;
  date: string;
  instanceId: string;
  focusCommentId?: string;
}

export default function ActivityPostInteractions({
  authorId,
  date,
  instanceId,
  focusCommentId,
}: ActivityPostInteractionsProps) {
  const [expanded, setExpanded] =
    useState(Boolean(focusCommentId));

  const comments = useActivityComments(
    authorId,
    date,
  instanceId,
    expanded,
    focusCommentId
  );

  return (
    <div className="feed-interactions-container">
      <div className="feed-post-interactions">
        <ActivityReactions
          authorId={authorId}
          date={date}
          instanceId={instanceId}
        />

        <button
          type="button"
          className={
            `feed-comments-toggle ${
              expanded
                ? "feed-comments-toggle-active"
                : ""
            }`
          }
          onClick={() =>
            setExpanded(value => !value)
          }
          aria-expanded={expanded}
        >
          <MessageCircle size={16} />

          <span>
            Komentarze
            {comments.count > 0
              ? ` (${comments.count})`
              : ""}
          </span>

          {expanded ? (
            <ChevronUp size={13} />
          ) : (
            <ChevronDown size={13} />
          )}
        </button>
      </div>

      {expanded && (
        <ActivityComments
          authorId={authorId}
          comments={comments.comments}
          focusCommentId={focusCommentId}
          authors={comments.authors}
          count={comments.count}
          loading={comments.loading}
          saving={comments.saving}
          hasMore={comments.hasMore}
          error={comments.error}
          onRefresh={comments.refresh}
          onLoadMore={comments.loadMore}
          onAdd={comments.addComment}
          onEdit={comments.editComment}
          onDelete={comments.removeComment}
        />
      )}
    </div>
  );
}