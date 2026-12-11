import {
  collection,
  doc,
  onSnapshot,
  setDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../lib/firebase";

function getDatabase() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return db;
}

export function subscribeToMutedConversations(
  userId: string,
  onChange: (conversationIds: string[]) => void,
  onError: (error: Error) => void
) {
  const reference = collection(
    getDatabase(),
    "users",
    userId,
    "messengerPreferences"
  );

  return onSnapshot(
    reference,

    snapshot => {
      const muted = snapshot.docs
        .filter(item => item.data().muted === true)
        .map(item => item.id);

      onChange(muted);
    },

    onError
  );
}

export async function setConversationMuted(
  userId: string,
  conversationId: string,
  muted: boolean
): Promise<void> {
  const reference = doc(
    getDatabase(),
    "users",
    userId,
    "messengerPreferences",
    conversationId
  );

  await setDoc(
    reference,
    {
      muted,
      updatedAt: serverTimestamp(),
    },
    {
      merge: true,
    }
  );
}