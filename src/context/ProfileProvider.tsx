import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { ReactNode } from "react";
import type { User } from "firebase/auth";

import { useAuth } from "./AuthContext";
import { ProfileContext } from "./ProfileContext";

import {
  ensureUserProfile,
  subscribeToUserProfile,
  subscribeToProfileImages,
  updateUserProfile,
  saveProfileImages,
} from "../services/profileService";

import type {
  UserProfile,
  ProfileImages,
  ProfilePatch,
  ProfileImagesInput,
} from "../types/profile";

interface ProfileProviderProps {
  children: ReactNode;
}

interface ProfileSessionProps {
  user: User;
  children: ReactNode;
}

/* =========================================
   PROFILE SESSION
   ========================================= */

function ProfileSession({
  user,
  children,
}: ProfileSessionProps) {
  const uid = user.uid;

  const [profile, setProfile] =
    useState<UserProfile | null>(null);

  const [images, setImages] =
    useState<ProfileImages | null>(null);

  const [profileLoading, setProfileLoading] =
    useState(true);

  const [imagesLoading, setImagesLoading] =
    useState(true);

  const [pendingWrites, setPendingWrites] =
    useState(0);

  const [error, setError] =
    useState<string | null>(null);

  const [attempt, setAttempt] =
    useState(0);

  /* =========================================
     INITIALIZATION & SUBSCRIPTIONS
     ========================================= */

  useEffect(() => {
    let active = true;

    let unsubscribeProfile:
      (() => void) | undefined;

    let unsubscribeImages:
      (() => void) | undefined;

    async function initialize() {
      try {
        await ensureUserProfile(user);

        if (!active) return;

        unsubscribeProfile =
          subscribeToUserProfile(
            uid,

            nextProfile => {
              if (!active) return;

              setProfile(nextProfile);
              setProfileLoading(false);

              if (!nextProfile) {
                setError(
                  "Nie znaleziono profilu użytkownika."
                );
              }
            },

            subscriptionError => {
              if (!active) return;

              console.error(
                "Profile subscription error:",
                subscriptionError
              );

              setError(
                "Nie udało się pobrać profilu."
              );

              setProfileLoading(false);
            }
          );

        unsubscribeImages =
          subscribeToProfileImages(
            uid,

            nextImages => {
              if (!active) return;

              setImages(nextImages);
              setImagesLoading(false);
            },

            subscriptionError => {
              if (!active) return;

              console.error(
                "Profile images subscription error:",
                subscriptionError
              );

              setError(
                "Nie udało się pobrać zdjęć profilu."
              );

              setImagesLoading(false);
            }
          );
      } catch (initializationError) {
        if (!active) return;

        console.error(
          "Profile initialization error:",
          initializationError
        );

        setError(
          "Nie udało się zainicjalizować profilu."
        );

        setProfileLoading(false);
        setImagesLoading(false);
      }
    }

    void initialize();

    return () => {
      active = false;

      unsubscribeProfile?.();
      unsubscribeImages?.();
    };
  }, [user, uid, attempt]);

  /* =========================================
     PROFILE UPDATE
     ========================================= */

  const updateProfile = useCallback(
    async (patch: ProfilePatch) => {
      setPendingWrites(previous => previous + 1);
      setError(null);

      try {
        await updateUserProfile(uid, patch);
      } catch (saveError) {
        console.error(
          "Profile update error:",
          saveError
        );

        setError(
          saveError instanceof Error
            ? saveError.message
            : "Nie udało się zapisać profilu."
        );

        throw saveError;
      } finally {
        setPendingWrites(previous =>
          Math.max(0, previous - 1)
        );
      }
    },
    [uid]
  );

  /* =========================================
     PROFILE IMAGES UPDATE
     ========================================= */

  const updateImages = useCallback(
    async (nextImages: ProfileImagesInput) => {
      setPendingWrites(previous => previous + 1);
      setError(null);

      try {
        await saveProfileImages(
          uid,
          nextImages
        );
      } catch (saveError) {
        console.error(
          "Profile images update error:",
          saveError
        );

        setError(
          saveError instanceof Error
            ? saveError.message
            : "Nie udało się zapisać zdjęć."
        );

        throw saveError;
      } finally {
        setPendingWrites(previous =>
          Math.max(0, previous - 1)
        );
      }
    },
    [uid]
  );

  /* =========================================
     ERROR HANDLING
     ========================================= */

  const retry = useCallback(() => {
    setError(null);
    setProfileLoading(true);
    setImagesLoading(true);
    setAttempt(previous => previous + 1);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /* =========================================
     CONTEXT VALUE
     ========================================= */

  const value = useMemo(
    () => ({
      profile,
      images,

      loading:
        profileLoading || imagesLoading,

      saving: pendingWrites > 0,

      error,
      updateProfile,
      updateImages,
      retry,
      clearError,
    }),
    [
      profile,
      images,
      profileLoading,
      imagesLoading,
      pendingWrites,
      error,
      updateProfile,
      updateImages,
      retry,
      clearError,
    ]
  );

  return (
    <ProfileContext.Provider value={value}>
      {children}
    </ProfileContext.Provider>
  );
}

/* =========================================
   PROFILE PROVIDER
   ========================================= */

export function ProfileProvider({
  children,
}: ProfileProviderProps) {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <ProfileSession
      key={user.uid}
      user={user}
    >
      {children}
    </ProfileSession>
  );
}