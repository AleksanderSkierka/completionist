import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  setDoc,
  runTransaction,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import {
  appendNotificationToBatch,
} from "./communityNotificationService";

import {
  isCommunityNotificationEnabled,
} from "./communityNotificationPreferencesService";


import type {
  Friendship,
  FriendIdentity,
  FriendshipDocument,
} from "../types/friends";

import type {
  UserProfile,
  ProfileImages,
} from "../types/profile";

/* =========================================
   FIREBASE REFERENCES
   ========================================= */

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

function identitiesCollection() {
  return collection(
    getDatabase(),
    "friendIdentities"
  );
}

function friendshipsCollection() {
  return collection(
    getDatabase(),
    "friendships"
  );
}

function identityRef(userId: string) {
  return doc(
    identitiesCollection(),
    userId
  );
}

function friendshipRef(friendshipId: string) {
  return doc(
    friendshipsCollection(),
    friendshipId
  );
}

/* =========================================
   FRIENDSHIP IDENTIFIER
   ========================================= */

export function getFriendshipId(
  firstUid: string,
  secondUid: string
): string {
  const validUid = (uid: string) =>
    /^[A-Za-z0-9_-]{1,128}$/.test(uid) &&
    !uid.includes("__");

  if (
    !validUid(firstUid) ||
    !validUid(secondUid)
  ) {
    throw new Error(
      "Nieprawidłowy identyfikator użytkownika."
    );
  }

  if (firstUid === secondUid) {
    throw new Error(
      "Nie możesz dodać samego siebie."
    );
  }

  return [firstUid, secondUid]
    .sort()
    .join("__");
}

/* =========================================
   FRIEND IDENTITY
   ========================================= */

export async function syncFriendIdentity(
  userId: string,
  profile: UserProfile,
  images: ProfileImages | null
): Promise<void> {
  const identity: FriendIdentity = {
    uid: userId,
    friendCode: profile.friendCode,
    displayName: profile.displayName,
    avatar: images?.avatar ?? "",
  };

  const reference = identityRef(userId);

  const snapshot = await getDoc(reference);

  if (snapshot.exists()) {
    const current =
      snapshot.data() as FriendIdentity;

    const unchanged =
      current.uid === identity.uid &&
      current.friendCode === identity.friendCode &&
      current.displayName === identity.displayName &&
      current.avatar === identity.avatar;

    if (unchanged) return;
  }

  await setDoc(reference, identity);
}

/* =========================================
   USER SEARCH
   ========================================= */

export async function findUserByFriendCode(
  code: string,
  currentUserId: string
): Promise<FriendIdentity | null> {
  const normalizedCode = code.trim();

  if (!/^[0-9]{6}$/.test(normalizedCode)) {
    throw new Error(
      "Wprowadź sześciocyfrowy identyfikator."
    );
  }

  const codeSnapshot = await getDoc(
    doc(
      getDatabase(),
      "friendCodes",
      normalizedCode
    )
  );

  if (!codeSnapshot.exists()) {
    return null;
  }

  const targetUid = codeSnapshot.data().uid;

  if (typeof targetUid !== "string") {
    throw new Error(
      "Nieprawidłowe dane użytkownika."
    );
  }

  if (targetUid === currentUserId) {
    throw new Error(
      "To Twój własny identyfikator."
    );
  }

  const identitySnapshot = await getDoc(
    identityRef(targetUid)
  );

  if (!identitySnapshot.exists()) {
    throw new Error(
      "Profil społecznościowy tego użytkownika " +
      "nie jest jeszcze dostępny."
    );
  }

  const identity =
    identitySnapshot.data() as FriendIdentity;

  if (
    identity.uid !== targetUid ||
    identity.friendCode !== normalizedCode
  ) {
    throw new Error(
      "Dane profilu są niespójne."
    );
  }

  return identity;
}

/* =========================================
   FRIEND IDENTITY SUBSCRIPTION
   ========================================= */

export function subscribeToFriendIdentity(
  userId: string,
  onChange: (
    identity: FriendIdentity | null
  ) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    identityRef(userId),

    snapshot => {
      onChange(
        snapshot.exists()
          ? snapshot.data() as FriendIdentity
          : null
      );
    },

    onError
  );
}

/* =========================================
   FRIENDSHIPS SUBSCRIPTION
   ========================================= */

export function subscribeToFriendships(
  userId: string,
  onChange: (
    friendships: Friendship[]
  ) => void,
  onError: (error: Error) => void
) {
  const friendshipsQuery = query(
    friendshipsCollection(),

    where(
      "participants",
      "array-contains",
      userId
    )
  );

  return onSnapshot(
    friendshipsQuery,

    snapshot => {
      const friendships = snapshot.docs.map(
        document => ({
          ...document.data() as FriendshipDocument,
          id: document.id,
        })
      );

      friendships.sort((first, second) => {
        const firstTime =
          first.updatedAt?.toMillis() ?? 0;

        const secondTime =
          second.updatedAt?.toMillis() ?? 0;

        return secondTime - firstTime;
      });

      onChange(friendships);
    },

    onError
  );
}

/* =========================================
   SEND FRIEND REQUEST
   ========================================= */

export async function sendFriendRequest(
  senderId: string,
  receiverId: string
): Promise<void> {
  const id = getFriendshipId(
    senderId,
    receiverId
  );

  const database = getDatabase();

  await runTransaction(
    database,
    async transaction => {
      const notificationEnabled =
        await isCommunityNotificationEnabled(
          transaction,
          database,
          receiverId,
          "friend_request"
        );

      transaction.set(friendshipRef(id), {
        senderId,
        receiverId,

        participants: [
          senderId,
          receiverId,
        ],

        status: "pending",

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (notificationEnabled) {
        appendNotificationToBatch(
          transaction,
          {
            type: "friend_request",
            recipientId: receiverId,
            actorId: senderId,
            targetId: id,
          },
          `friend_request_${id}`
        );
      }
    }
  );
}

/* =========================================
   ACCEPT FRIEND REQUEST
   ========================================= */

export async function acceptFriendRequest(
  friendship: Friendship,
  currentUserId: string
): Promise<void> {
  if (
    friendship.status !== "pending" ||
    friendship.receiverId !== currentUserId
  ) {
    throw new Error(
      "Nie możesz zaakceptować tego zaproszenia."
    );
  }

  const database = getDatabase();

  await runTransaction(
    database,
    async transaction => {
      const notificationEnabled =
        await isCommunityNotificationEnabled(
          transaction,
          database,
          friendship.senderId,
          "friend_accepted"
        );

      transaction.update(
        friendshipRef(friendship.id),
        {
          status: "accepted",
          updatedAt: serverTimestamp(),
        }
      );

      if (notificationEnabled) {
        appendNotificationToBatch(
          transaction,
          {
            type: "friend_accepted",
            recipientId: friendship.senderId,
            actorId: currentUserId,
            targetId: friendship.id,
          },
          `friend_accepted_${friendship.id}`
        );
      }
    }
  );
}

/* =========================================
   REJECT FRIEND REQUEST
   ========================================= */

export async function rejectFriendRequest(
  friendship: Friendship,
  currentUserId: string
): Promise<void> {
  if (
    friendship.status !== "pending" ||
    friendship.receiverId !== currentUserId
  ) {
    throw new Error(
      "Nie możesz odrzucić tego zaproszenia."
    );
  }

  await deleteDoc(
    friendshipRef(friendship.id)
  );
}

/* =========================================
   CANCEL FRIEND REQUEST
   ========================================= */

export async function cancelFriendRequest(
  friendship: Friendship,
  currentUserId: string
): Promise<void> {
  if (
    friendship.status !== "pending" ||
    friendship.senderId !== currentUserId
  ) {
    throw new Error(
      "Nie możesz anulować tego zaproszenia."
    );
  }

  await deleteDoc(
    friendshipRef(friendship.id)
  );
}

/* =========================================
   REMOVE FRIEND
   ========================================= */

export async function removeFriend(
  friendship: Friendship,
  currentUserId: string
): Promise<void> {
  if (
    friendship.status !== "accepted" ||
    !friendship.participants.includes(
      currentUserId
    )
  ) {
    throw new Error(
      "Nie możesz usunąć tej znajomości."
    );
  }

  await deleteDoc(
    friendshipRef(friendship.id)
  );
}

/* =========================================
   FRIENDSHIP HELPERS
   ========================================= */

export function getOtherParticipantId(
  friendship: Friendship,
  currentUserId: string
): string {
  if (
    friendship.senderId === currentUserId
  ) {
    return friendship.receiverId;
  }

  if (
    friendship.receiverId === currentUserId
  ) {
    return friendship.senderId;
  }

  throw new Error(
    "Użytkownik nie należy do tej relacji."
  );
}

export function getAcceptedFriendships(
  friendships: Friendship[]
): Friendship[] {
  return friendships.filter(
    friendship =>
      friendship.status === "accepted"
  );
}

export function getIncomingRequests(
  friendships: Friendship[],
  currentUserId: string
): Friendship[] {
  return friendships.filter(
    friendship =>
      friendship.status === "pending" &&
      friendship.receiverId === currentUserId
  );
}

export function getOutgoingRequests(
  friendships: Friendship[],
  currentUserId: string
): Friendship[] {
  return friendships.filter(
    friendship =>
      friendship.status === "pending" &&
      friendship.senderId === currentUserId
  );
}

export function findExistingFriendship(
  friendships: Friendship[],
  currentUserId: string,
  targetUserId: string
): Friendship | undefined {
  const id = getFriendshipId(
    currentUserId,
    targetUserId
  );

  return friendships.find(
    friendship => friendship.id === id
  );
}