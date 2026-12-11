import type { Timestamp } from "firebase/firestore";

export type ForumVoteValue = -1 | 1;

export type ForumVoteState = -1 | 0 | 1;

export interface ForumVoteDocument {
  value: ForumVoteValue;
  updatedAt: Timestamp | null;
}

export type ForumVoteTarget =
  | {
      type: "topic";
      topicId: string;
    }
  | {
      type: "reply";
      topicId: string;
      replyId: string;
    };

export interface ForumVoteResult {
  value: ForumVoteState;
  score: number;
}
