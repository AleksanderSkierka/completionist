import { createContext } from "react";

import type {
  Friendship,
  FriendIdentity,
  FriendsSummary,
} from "../types/friends";

export interface FriendsContextType {
  friendships: Friendship[];

  friends: Friendship[];
  incomingRequests: Friendship[];
  outgoingRequests: Friendship[];

  identities: Record<string, FriendIdentity>;

  summary: FriendsSummary;

  loading: boolean;
  saving: boolean;
  identityReady: boolean;
  error: string | null;

  searchUser: (
    code: string
  ) => Promise<FriendIdentity | null>;

  sendRequest: (
    targetUserId: string
  ) => Promise<void>;

  acceptRequest: (
    friendship: Friendship
  ) => Promise<void>;

  rejectRequest: (
    friendship: Friendship
  ) => Promise<void>;

  cancelRequest: (
    friendship: Friendship
  ) => Promise<void>;

  removeFriend: (
    friendship: Friendship
  ) => Promise<void>;

  getIdentity: (
    userId: string
  ) => FriendIdentity | undefined;

  getRelationship: (
    userId: string
  ) => Friendship | undefined;

  retry: () => void;
  clearError: () => void;
}

export const FriendsContext =
  createContext<FriendsContextType | null>(null);