import type { SteamAchievementFields } from "./steam";
import type { Roadmap} from "./roadmap";

export type Platform =
  | "Steam"
  | "GOG"
  | "Epic Games"
  | "EA App"
  | "Ubisoft Connect"
  | "Xbox PC"
  | "Other";

export const PLATFORMS: Platform[] = [
  "Steam",
  "GOG",
  "Epic Games",
  "EA App",
  "Ubisoft Connect",
  "Xbox PC",
  "Other",
];

export type GameStatus =
  | "not_started"
  | "in_progress"
  | "completed";

export type AchievementCategory =
  | "story"
  | "collectible"
  | "combat"
  | "exploration"
  | "challenge"
  | "multiplayer"
  | "other";

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Achievement extends SteamAchievementFields {
  id: string;
  name: string;
  description: string;
  guide?: string;
  iconUrl?: string;
  category: AchievementCategory;
  completed: boolean;
  completedAt?: string;
  hidden?: boolean;
  missable?: boolean;
  online?: boolean;
  dlc?: string;
  difficulty?: number;
  progress?: {
    current: number;
    target: number;
  };
  subtasks?: Subtask[];
  notes?: string;
  links?: string[];
}

export type TrackerStatus =
  | "wishlist"
  | "backlog"
  | "playing"
  | "paused"
  | "finished";

export type GamePriority =
  | "low"
  | "medium"
  | "high";

export interface GameInput {
  trackerStatus?: TrackerStatus;
  priority?: GamePriority;
  title: string;
  platform: Platform;
  coverUrl: string;
  description: string;
  steamAppId?: number;
}

export interface Game extends GameInput {
  id: string;
  achievements: Achievement[];
  addedAt: string;
  updatedAt?: string;
  roadmap?: Roadmap;
}

export type GameDocument = Omit<
  Game,
  "id" | "achievements"
>;