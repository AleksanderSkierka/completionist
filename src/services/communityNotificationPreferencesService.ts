import {
  doc,
  type Firestore,
  type Transaction,
} from "firebase/firestore";

import type {
  CommunityNotificationType,
} from "../types/communityNotification";

export function getCommunityNotificationPreferencesRef(
  database: Firestore,
  userId: string
) {
  return doc(
    database,
    "communityNotificationPreferences",
    userId
  );
}

export async function isCommunityNotificationEnabled(
  transaction: Transaction,
  database: Firestore,
  recipientId: string,
  type: CommunityNotificationType
): Promise<boolean> {
  const snapshot = await transaction.get(
    getCommunityNotificationPreferencesRef(
      database,
      recipientId
    )
  );

  if (!snapshot.exists()) {
    return true;
  }

  return snapshot.data()[type] !== false;
}
