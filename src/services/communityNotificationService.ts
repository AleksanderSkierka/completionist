import {
  collection,
  doc,
  query,
  orderBy,
  limit,
  startAfter,
  onSnapshot,
  getDocsFromServer,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from "firebase/firestore";

import type {
  DocumentData,
  QueryDocumentSnapshot,
  QuerySnapshot,
  DocumentReference,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type {
  CommunityNotification,
  CommunityNotificationDocument,
  CommunityNotificationInput,
} from "../types/communityNotification";

export const NOTIFICATION_PAGE_SIZE = 30;

export type NotificationCursor =
  QueryDocumentSnapshot<DocumentData>;

export interface NotificationPage {
  items: CommunityNotification[];
  cursor: NotificationCursor | null;
  hasMore: boolean;
}

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

function notificationsCollection(
  userId: string
) {
  return collection(
    getDatabase(),
    "communityNotifications",
    userId,
    "items"
  );
}

function notificationReference(
  userId: string,
  notificationId: string
) {
  return doc(
    notificationsCollection(userId),
    notificationId
  );
}

function mapNotification(
  snapshot: QueryDocumentSnapshot<DocumentData>
): CommunityNotification {
  const data = snapshot.data({
    serverTimestamps: "estimate",
  }) as CommunityNotificationDocument;

  return {
    ...data,
    id: snapshot.id,
  };
}

function mapPage(
  snapshot: QuerySnapshot<DocumentData>
): NotificationPage {
  return {
    items: snapshot.docs.map(mapNotification),

    cursor:
      snapshot.docs[
        snapshot.docs.length - 1
      ] ?? null,

    hasMore:
      snapshot.size === NOTIFICATION_PAGE_SIZE,
  };
}

/* =========================================
   SUBSCRIPTION
   ========================================= */

export function subscribeToNotifications(
  userId: string,
  onChange: (page: NotificationPage) => void,
  onError: (error: Error) => void
) {
  const reference = query(
    notificationsCollection(userId),
    orderBy("createdAt", "desc"),
    limit(NOTIFICATION_PAGE_SIZE)
  );

  return onSnapshot(
    reference,

    snapshot => {
      onChange(mapPage(snapshot));
    },

    onError
  );
}

/* =========================================
   PAGINATION
   ========================================= */

export async function readOlderNotifications(
  userId: string,
  cursor: NotificationCursor
): Promise<NotificationPage> {
  const reference = query(
    notificationsCollection(userId),
    orderBy("createdAt", "desc"),
    startAfter(cursor),
    limit(NOTIFICATION_PAGE_SIZE)
  );

  const snapshot =
    await getDocsFromServer(reference);

  return mapPage(snapshot);
}

/* =========================================
   READ STATUS
   ========================================= */

export async function markNotificationAsRead(
  userId: string,
  notificationId: string
): Promise<void> {
  await updateDoc(
    notificationReference(
      userId,
      notificationId
    ),
    {
      readAt: serverTimestamp(),
    }
  );
}

export async function markNotificationsAsRead(
  userId: string,
  notifications: CommunityNotification[]
): Promise<void> {
  const unread = notifications.filter(
    item => item.readAt === null
  );

  if (unread.length === 0) {
    return;
  }

  const batchSize = 400;

  for (
    let index = 0;
    index < unread.length;
    index += batchSize
  ) {
    const batch = writeBatch(getDatabase());

    const group = unread.slice(
      index,
      index + batchSize
    );

    for (const notification of group) {
      batch.update(
        notificationReference(
          userId,
          notification.id
        ),
        {
          readAt: serverTimestamp(),
        }
      );
    }

    await batch.commit();
  }
}

/* =========================================
   DELETE
   ========================================= */

export async function deleteNotification(
  userId: string,
  notificationId: string
): Promise<void> {
  await deleteDoc(
    notificationReference(
      userId,
      notificationId
    )
  );
}


/* =========================================
   NOTIFICATION CREATION
   ========================================= */

interface NotificationWriter {
  set(
    reference: DocumentReference<DocumentData>,
    data: DocumentData
  ): unknown;
}

export function appendNotificationToBatch(
  batch: NotificationWriter,
  input: CommunityNotificationInput,
  notificationId?: string
): string | null {
  const {
    type,
    recipientId,
    actorId,
    targetId,
    parentId = null,
  } = input;

  if (recipientId === actorId) {
    return null;
  }

  if (
    !recipientId ||
    !actorId ||
    !targetId ||
    recipientId.includes("/") ||
    actorId.includes("/") ||
    targetId.includes("/")
  ) {
    throw new Error(
      "Nieprawidłowe dane powiadomienia."
    );
  }

  const reference = notificationId
    ? doc(
        notificationsCollection(recipientId),
        notificationId
      )
    : doc(
        notificationsCollection(recipientId)
      );

  batch.set(reference, {
    type,
    actorId,
    targetId,
    parentId,
    createdAt: serverTimestamp(),
    readAt: null,
  });

  return reference.id;
}
