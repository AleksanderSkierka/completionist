import { createContext } from "react";

import type {
  UserProfile,
  ProfileImages,
  ProfilePatch,
  ProfileImagesInput,
} from "../types/profile";

export interface ProfileContextType {
  profile: UserProfile | null;
  images: ProfileImages | null;

  loading: boolean;
  saving: boolean;
  error: string | null;

  updateProfile: (
    patch: ProfilePatch
  ) => Promise<void>;

  updateImages: (
    images: ProfileImagesInput
  ) => Promise<void>;

  retry: () => void;
  clearError: () => void;
}

export const ProfileContext =
  createContext<ProfileContextType | null>(null);