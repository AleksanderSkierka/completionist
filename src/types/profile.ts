import type { Timestamp } from "firebase/firestore";

export interface UserProfile {
  friendCode: string;
  displayName: string;
  bio: string;
  favoriteGames: string[];
  featuredBadges: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ProfileImages {
  avatar: string;
  banner: string;
  updatedAt: Timestamp;
}

export interface ProfileInput {
  displayName: string;
  bio: string;
  favoriteGames: string[];
  featuredBadges: string[];
}

export type ProfilePatch = Partial<ProfileInput>;

export interface ProfileImagesInput {
  avatar: string;
  banner: string;
}