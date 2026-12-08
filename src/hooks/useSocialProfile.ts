import {
  useEffect,
  useState,
} from "react";

import {
  readFriendIdentity,
  readSocialProfile,
  readSocialImages,
  readSocialStatistics,
  readSocialLibrary,
  readSocialProgress,
  readSocialWishlist,
} from "../services/socialProfileService";

async function loadProfile(userId: string) {
  const [
    identity,
    profile,
    images,
    statistics,
    library,
    progress,
    wishlist,
  ] = await Promise.all([
    readFriendIdentity(userId),
    readSocialProfile(userId),
    readSocialImages(userId),
    readSocialStatistics(userId),
    readSocialLibrary(userId),
    readSocialProgress(userId),
    readSocialWishlist(userId),
  ]);

  return {
    identity,
    profile,
    images,
    statistics,
    library,
    progress,
    wishlist,
  };
}

export type SocialProfileData =
  Awaited<ReturnType<typeof loadProfile>>;

interface ProfileState {
  key: string;
  data: SocialProfileData | null;
  error: string | null;
}

export function useSocialProfile(userId: string) {
  const [attempt, setAttempt] = useState(0);

  const key = `${userId}:${attempt}`;

  const [state, setState] =
    useState<ProfileState | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await loadProfile(userId);

        if (!active) return;

        setState({
          key,
          data,
          error: null,
        });
      } catch (error) {
        if (!active) return;

        console.error(
          "Friend profile loading error:",
          error
        );

        setState({
          key,
          data: null,
          error: "Nie udało się załadować profilu.",
        });
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [userId, key]);

  const current =
    state?.key === key ? state : null;

  return {
    data: current?.data ?? null,
    error: current?.error ?? null,
    loading: current === null,
    refresh: () => setAttempt(value => value + 1),
  };
}
