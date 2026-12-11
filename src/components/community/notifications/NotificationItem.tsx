import { useState } from "react";

import {
  UserPlus,
  UserCheck,
  ThumbsUp,
  MessageCircle,
  MessagesSquare,
  MessageSquare,
  Check,
  Trash2,
  UserCircle,
} from "lucide-react";

import type {
  CommunityNotification,
  CommunityNotificationType,
} from "../../../types/communityNotification";

import {
  COMMUNITY_NOTIFICATION_LABELS,
} from "../../../types/communityNotification";

import type {
  NotificationActorCache,
} from "../../../services/notificationActorService";

import {
  useNotificationActor,
} from "../../../hooks/useNotificationActor";

import {
  formatNotificationTime,
} from "../../../utils/notificationTime";

const notificationIcons = {
  friend_request: UserPlus,
  friend_accepted: UserCheck,
  activity_reaction: ThumbsUp,
  activity_comment: MessageCircle,
  activity_reply: MessagesSquare,
  forum_reply: MessageSquare,
  forum_vote: ThumbsUp,
} satisfies Record<
  CommunityNotificationType,
  typeof UserPlus
>;

interface NotificationItemProps {
  notification: CommunityNotification;
  actorCache: NotificationActorCache;
  busy: boolean;
  onOpen?: () => void;
  onRead: () => void;
  onDelete: () => void;
}

export default function NotificationItem({
  notification,
  actorCache,
  busy,
  onOpen,
  onRead,
  onDelete,
}: NotificationItemProps) {
  const Icon =
    notificationIcons[notification.type];

  const unread =
    notification.readAt === null;

  const { actor } = useNotificationActor(
    notification.actorId,
    actorCache
  );

  const [failedAvatar, setFailedAvatar] =
    useState<string | null>(null);

  const avatar = actor?.avatar ?? "";

  const showAvatar =
    avatar.length > 0 &&
    failedAvatar !== avatar;

  return (
    <article
      className={
        "community-notification-item" +
        (unread ? " unread" : "")
      }
    >
      <div className="notification-actor">
        <div className="notification-actor-avatar">
          {showAvatar ? (
            <img
              src={avatar}
              alt=""
              loading="lazy"
              decoding="async"
              onError={() =>
                setFailedAvatar(avatar)
              }
            />
          ) : (
            <UserCircle size={30} />
          )}
        </div>

        <div
          className="notification-actor-badge"
          aria-hidden="true"
        >
          <Icon size={12} />
        </div>
      </div>

      <div className="notification-item-content">
        {onOpen && (
          <button
            type="button"
            className="notification-open-button"
            onClick={onOpen}
            disabled={busy}
            aria-label="Otwórz powiadomienie"
            title="Otwórz powiadomienie"
          />
        )}
        {actor && (
          <strong className="notification-actor-name">
            {actor.displayName}
          </strong>
        )}

        <p>
          {
            COMMUNITY_NOTIFICATION_LABELS[
              notification.type
            ]
          }
        </p>

        <span className="notification-item-time">
          {
            formatNotificationTime(
              notification.createdAt
            )
          }
        </span>
      </div>

      <div className="notification-item-actions">
        {unread && (
          <button
            type="button"
            disabled={busy}
            onClick={onRead}
            title="Oznacz jako przeczytane"
            aria-label="Oznacz jako przeczytane"
          >
            <Check size={16} />
          </button>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={onDelete}
          title="Usuń powiadomienie"
          aria-label="Usuń powiadomienie"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </article>
  );
}
