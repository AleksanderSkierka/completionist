import { Check, CheckCheck, Clock } from "lucide-react";

import type {
  ChatMessage,
} from "../../../types/messenger";

interface MessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  read: boolean;
}

export default function MessageBubble({
  message,
  own,
  read,
}: MessageBubbleProps) {
  const time = message.createdAt
    ?.toDate()
    .toLocaleTimeString("pl-PL", {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div
      className={
        `messenger-message-row ${
          own ? "messenger-message-own" : ""
        }`
      }
    >
      <div
        className={
          `messenger-message-bubble ${
            message.pending
              ? "messenger-message-pending"
              : ""
          }`
        }
      >
        <p>{message.text}</p>

        <div className="messenger-message-meta">
          <time
            dateTime={
              message.createdAt
                ?.toDate()
                .toISOString()
            }
          >
            {time ?? "Teraz"}
          </time>

          {own && (
            message.pending ? (
              <span title="Wysyłanie">
                <Clock size={12} />
              </span>
            ) : read ? (
              <span title="Przeczytano">
                <CheckCheck size={15} />
              </span>
            ) : (
              <span title="Zapisano na serwerze">
                <Check size={13} />
              </span>
            )
          )}
        </div>
      </div>
    </div>
  );
}