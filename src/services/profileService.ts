import {
  doc,
  getDoc,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  setDoc,
} from "firebase/firestore";

import type { User } from "firebase/auth";

import { db } from "../lib/firebase";

import type {
  UserProfile,
  ProfileImages,
  ProfilePatch,
  ProfileImagesInput,
} from "../types/profile";

const MAX_CODE_ATTEMPTS = 30;

function getDatabase() {
  if (!db) {
    throw new Error("Firebase nie został zainicjalizowany.");
  }

  return db;
}

function profileRef(userId: string) {
  return doc(getDatabase(), "publicProfiles", userId);
}

function imagesRef(userId: string) {
  return doc(getDatabase(), "profileImages", userId);
}

function friendCodeRef(code: string) {
  return doc(getDatabase(), "friendCodes", code);
}

function generateFriendCode(): string {
  const values = new Uint32Array(1);

  crypto.getRandomValues(values);

  return String(100000 + (values[0] % 900000));
}

function getDefaultDisplayName(user: User): string {
  return (user.displayName?.trim() || "Gracz").slice(0, 40);
}

/* =========================================
   PROFILE INITIALIZATION
   ========================================= */

export async function ensureUserProfile(user: User): Promise<void> {
  const reference = profileRef(user.uid);

  const existing = await getDoc(reference);

  if (existing.exists()) return;

  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateFriendCode();
    const codeReference = friendCodeRef(code);

    const success = await runTransaction(getDatabase(), async (transaction) => {
      const profileSnapshot = await transaction.get(reference);

      // Profil mógł powstać w innej karcie
      // przeglądarki lub na innym urządzeniu.

      if (profileSnapshot.exists()) {
        return true;
      }

      const codeSnapshot = await transaction.get(codeReference);

      // Wylosowany numer jest już zajęty.

      if (codeSnapshot.exists()) {
        return false;
      }

      transaction.set(codeReference, {
        uid: user.uid,
        createdAt: serverTimestamp(),
      });

      transaction.set(reference, {
        friendCode: code,
        displayName: getDefaultDisplayName(user),
        bio: "",
        favoriteGames: [],
        featuredBadges: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      return true;
    });

    if (success) return;
  }

  throw new Error(
    "Nie udało się przydzielić identyfikatora. " + "Spróbuj ponownie.",
  );
}

/* =========================================
   PROFILE SUBSCRIPTION
   ========================================= */

export function subscribeToUserProfile(
  userId: string,
  onChange: (profile: UserProfile | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    profileRef(userId),
    (snapshot) => {
      onChange(snapshot.exists() ? (snapshot.data() as UserProfile) : null);
    },
    onError,
  );
}

/* =========================================
   PROFILE UPDATE
   ========================================= */

export async function updateUserProfile(
  userId: string,
  patch: ProfilePatch,
): Promise<void> {
  const validated: ProfilePatch = {};

  if (patch.displayName !== undefined) {
    const displayName = patch.displayName.trim();

    if (displayName.length < 1 || displayName.length > 40) {
      throw new Error("Nazwa musi zawierać od 1 do 40 znaków.");
    }

    validated.displayName = displayName;
  }

  if (patch.bio !== undefined) {
    const bio = patch.bio.trim();

    if (bio.length > 500) {
      throw new Error("Opis może zawierać maksymalnie 500 znaków.");
    }

    validated.bio = bio;
  }

  if (patch.favoriteGames !== undefined) {
    const games = [...new Set(patch.favoriteGames)];

    if (games.length > 6) {
      throw new Error("Możesz wybrać maksymalnie 6 ulubionych gier.");
    }

    validated.favoriteGames = games;
  }

  if (patch.featuredBadges !== undefined) {
    const badges = [...new Set(patch.featuredBadges)];

    if (badges.length > 6) {
      throw new Error("Możesz wyróżnić maksymalnie 6 odznak.");
    }

    validated.featuredBadges = badges;
  }

  if (Object.keys(validated).length === 0) {
    return;
  }

  await updateDoc(profileRef(userId), {
    ...validated,
    updatedAt: serverTimestamp(),
  });
}

/* =========================================
   PROFILE IMAGES
   ========================================= */

export function subscribeToProfileImages(
  userId: string,
  onChange: (images: ProfileImages | null) => void,
  onError: (error: Error) => void,
) {
  return onSnapshot(
    imagesRef(userId),
    (snapshot) => {
      onChange(snapshot.exists() ? (snapshot.data() as ProfileImages) : null);
    },
    onError,
  );
}

export async function saveProfileImages(
  userId: string,
  images: ProfileImagesInput
): Promise<void> {
  const validImage = (value: string) =>
    value === "" ||
    /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(
      value
    );

  if (!validImage(images.avatar)) {
    throw new Error(
      "Nieprawidłowy format awatara."
    );
  }

  if (!validImage(images.banner)) {
    throw new Error(
      "Nieprawidłowy format banera."
    );
  }

  if (images.avatar.length > 70000) {
    throw new Error("Awatar jest zbyt duży.");
  }

  if (images.banner.length > 210000) {
    throw new Error("Baner jest zbyt duży.");
  }

  await setDoc(imagesRef(userId), {
    avatar: images.avatar,
    banner: images.banner,
    updatedAt: serverTimestamp(),
  });
}