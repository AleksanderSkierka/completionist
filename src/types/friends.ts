import type { Timestamp } from "firebase/firestore";

export type FriendshipStatus =
  | "pending"
  | "accepted";

export interface Friendship {
  id: string;
  senderId: string;
  receiverId: string;
  participants: [string, string];
  status: FriendshipStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type FriendshipDocument =
  Omit<Friendship, "id">;

export interface FriendIdentity {
  uid: string;
  friendCode: string;
  displayName: string;
  avatar: string;
}

export interface FriendListItem {
  friendship: Friendship;
  user: FriendIdentity;
}

export interface FriendRequestItem {
  friendship: Friendship;
  user: FriendIdentity;
}

export interface FriendsSummary {
  friendsCount: number;
  incomingCount: number;
  outgoingCount: number;
}
