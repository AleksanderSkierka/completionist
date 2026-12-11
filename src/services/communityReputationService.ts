import {
  doc,
  getDoc,
  collection,
  getDocsFromServer,
  query,
  orderBy,
  limit,
  onSnapshot,
} from "firebase/firestore";

import { db } from "../lib/firebase";

export function getCommunityReputationReference(
  userId: string
) {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  return doc(
    db,
    "communityReputation",
    userId
  );
}

export function normalizeCommunityReputation(
  value: unknown
): number {
  return typeof value === "number" &&
    Number.isSafeInteger(value)
    ? value
    : 0;
}

export async function readCommunityReputation(
  userId: string
): Promise<number> {
  const snapshot = await getDoc(
    getCommunityReputationReference(userId)
  );

  return normalizeCommunityReputation(
    snapshot.data()?.score
  );
}

export function subscribeToCommunityReputation(
  userId: string,
  onChange: (score: number) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    getCommunityReputationReference(userId),

    snapshot => {
      onChange(
        normalizeCommunityReputation(
          snapshot.data()?.score
        )
      );
    },

    onError
  );
}


export async function readCommunityReputationRanking() {
  if (!db) {
    throw new Error(
      "Firebase nie został zainicjalizowany."
    );
  }

  const reference = query(
    collection(db, "communityReputation"),
    orderBy("score", "desc"),
    limit(20)
  );

  const snapshot =
    await getDocsFromServer(reference);

  return snapshot.docs.map(item => ({
    userId: item.id,
    score: normalizeCommunityReputation(
      item.data().score
    ),
  }));
}
