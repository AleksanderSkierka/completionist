import type { Timestamp } from "firebase/firestore";

export type CommunityNotificationType =
  | "friend_request"
  | "friend_accepted"
  | "activity_reaction"
  | "activity_comment"
  | "activity_reply"
  | "forum_reply"
  | "forum_vote";

export interface CommunityNotificationDocument {
  type: CommunityNotificationType;
  actorId: string;
  targetId: string;
  parentId: string | null;
  createdAt: Timestamp | null;
  readAt: Timestamp | null;
}

export interface CommunityNotification
  extends CommunityNotificationDocument {
  id: string;
}

export interface CommunityNotificationInput {
  type: CommunityNotificationType;
  recipientId: string;
  actorId: string;
  targetId: string;
  parentId?: string | null;
}

export const COMMUNITY_NOTIFICATION_LABELS:
  Record<CommunityNotificationType, string> = {
    friend_request:
      "Wysłano Ci zaproszenie do znajomych.",
    friend_accepted:
      "Zaakceptowano Twoje zaproszenie.",
    activity_reaction:
      "Dodano reakcję na Twoją aktywność.",
    activity_comment:
      "Skomentowano Twoją aktywność.",
    activity_reply:
      "Dodano odpowiedź na Twój komentarz.",
    forum_reply:
      "Dodano odpowiedź na forum.",
    forum_vote:
      "Oddano pozytywny głos na Twój wpis.",
  };
