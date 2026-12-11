import type {
  CommunityNotification,
} from "../types/communityNotification";

function activityDestination(
  authorId: string,
  date: string,
  instanceId: string,
  commentId?: string
): string | null {
  if (
    !/^[A-Za-z0-9]{20}$/.test(instanceId) ||
    !authorId ||
    authorId.includes("/") ||
    authorId.length > 128 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    return null;
  }

  const params = new URLSearchParams({
    author: authorId,
    date,
    instance: instanceId,
  });

  if (commentId) {
    if (!/^[A-Za-z0-9]{20}$/.test(commentId)) {
      return null;
    }

    params.set("comment", commentId);
  }

  return `/community/activity?${params.toString()}`;
}

export function getNotificationDestination(
  notification: CommunityNotification,
  currentUserId?: string
): string | null {
  switch (notification.type) {
    case "friend_request":
      return "/community/friends?tab=incoming";

    case "friend_accepted":
      return `/friends/${encodeURIComponent(
        notification.actorId
      )}`;

    case "activity_reaction":
      return currentUserId
        ? activityDestination(
            currentUserId,
            notification.targetId,
            notification.parentId ?? ""
          )
        : null;

    case "activity_comment":
    case "activity_reply": {
      const context =
        notification.parentId?.split("/");

      if (!context || context.length !== 3) {
        return null;
      }

      return activityDestination(
        context[0],
        context[1],
        context[2],
        notification.targetId
      );
    }

    default:
      return null;
  }
}
