import type { Timestamp } from "firebase/firestore";

export interface CommunityReputationDocument {
  score: number;
  lastTopicId: string;
  lastReplyId: string | null;
  updatedAt: Timestamp | null;
}

export interface CommunityReputation
  extends CommunityReputationDocument {
  userId: string;
}

export interface CommunityReputationRankingEntry {
  userId: string;
  score: number;
}
