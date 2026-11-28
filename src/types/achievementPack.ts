import type {
  AchievementInput,
} from "../services/achievementService";

export interface AchievementPack {
  format: "completionist";
  version: 1;

  metadata: {
    title: string;
    description: string;
    author: string;
    language: string;
    packVersion: string;
    createdAt: string;
    includesProgress: boolean;
  };

  game: {
    title: string;
    platform: string;
    steamAppId?: string;
  };

  achievements: AchievementInput[];
}

export type ImportMode = "skip" | "update";

export interface ImportOptions {
  mode: ImportMode;
  preserveProgress: boolean;
}

export interface ImportPreview {
  total: number;
  newAchievements: number;
  duplicates: number;
  toCreate: number;
  toUpdate: number;
  toSkip: number;
}

export interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
}

export interface BuiltInAchievementPack {
  id: string;
  coverUrl: string;
  pack: AchievementPack;
}