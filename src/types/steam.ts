export type SteamLanguage =
  | "polish"
  | "english";

export interface SteamAchievement {
  apiName: string;
  name: string;
  englishName: string;
  description: string;

  hidden: boolean;

  iconUrl: string;
  lockedIconUrl: string;

  globalPercent: number | null;

  completed: boolean | null;
  unlockTime: number | null;
}

export interface SteamGameData {
  appId: string;
  gameName: string;
  language: SteamLanguage;

  progressIncluded: boolean;
  fetchedAt: string;

  warnings: string[];

  achievements: SteamAchievement[];
}

export interface SteamProfileSettings {
  steamId: string;
  language: SteamLanguage;
}

export interface SteamGameSettings {
  appId: string;
  lastSyncAt?: string;
}

export interface SteamAchievementFields {
  steamApiName?: string;
  steamAppId?: string;

  steamName?: string;
  steamEnglishName?: string;
  steamDescription?: string;

  steamIconUrl?: string;
  steamLockedIconUrl?: string;

  steamGlobalPercent?: number | null;

  steamCompleted?: boolean | null;
  steamUnlockTime?: number | null;

  steamLastSyncAt?: string;
}

export interface SteamSyncOptions {
  syncProgress: boolean;
}

export interface SteamSyncResult {
  created: number;
  updated: number;
  completed: number;
  total: number;
}

export interface SteamSyncPreview {
  total: number;
  newAchievements: number;
  existingAchievements: number;
  unlockedOnSteam: number;
  newlyUnlocked: number;
}
