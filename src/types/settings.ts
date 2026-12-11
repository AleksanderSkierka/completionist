import type { CommunityNotificationType } from "./communityNotification";

export type AppTheme =
  | "steam"
  | "oled"
  | "light"
  | "midnight";

export type AccentColor =
  | "blue"
  | "green"
  | "purple"
  | "gold"
  | "red"
  | "teal";

export type LibraryView = "grid" | "list";

export type TrackerView = "table" | "board";

export type ActivityPeriod = "rolling" | "year";

export type PrivacyVisibility =
  | "everyone"
  | "friends"
  | "private";

export interface GeneralSettings {
  startPage: "dashboard" | "library" | "tracker";
}

export interface AppearanceSettings {
  theme: AppTheme;
  accentColor: AccentColor;
  compactMode: boolean;
  animations: boolean;
}

export interface LibrarySettings {
  view: LibraryView;
  sortBy: "name" | "progress" | "xp" | "addedAt";
  sortDirection: "asc" | "desc";
  showCompleted: boolean;
  showXP: boolean;
}

export type TrackerTableColumn =
  | "platform"
  | "status"
  | "priority"
  | "progress"
  | "xp";

export interface TrackerSavedFilter {
  id: string;
  name: string;
  search: string;
  status: string;
  priority: string;
}

export interface TrackerSettings {
  view: TrackerView;
  showCompleted: boolean;
  columns: Record<TrackerTableColumn, boolean>;
  savedFilters: TrackerSavedFilter[];
}

export interface ActivitySettings {
  defaultPeriod: ActivityPeriod;
}

export interface AchievementSettings {
  spoilerProtection: boolean;
  showHidden: boolean;
  showCompleted: boolean;
  showRarity: boolean;
  showXP: boolean;
  confirmUncomplete: boolean;
}

export interface NotificationSettings {
  enabled: boolean;
  xp: boolean;
  level: boolean;
  rank: boolean;
  badges: boolean;
  duration: number;
}

export type CommunityNotificationSettings =
  Record<CommunityNotificationType, boolean>;

export interface IntegrationSettings {
  steamLanguage: "polish" | "english";
  steamSyncProgress: boolean;
}

export interface PrivacySettings {
  profile: PrivacyVisibility;
  library: PrivacyVisibility;
  achievements: PrivacyVisibility;
  activity: PrivacyVisibility;
  wishlist: PrivacyVisibility;
  allowFriendRequests: boolean;
}

export interface UserSettings {
  schemaVersion: number;
  general: GeneralSettings;
  appearance: AppearanceSettings;
  library: LibrarySettings;
  tracker: TrackerSettings;
  activity: ActivitySettings;
  achievements: AchievementSettings;
  notifications: NotificationSettings;
  communityNotifications: CommunityNotificationSettings;
  integrations: IntegrationSettings;
  privacy: PrivacySettings;
}

export type SettingsCategory = Exclude<
  keyof UserSettings,
  "schemaVersion"
>;

export type SettingsPatch = {
  [K in SettingsCategory]?: Partial<UserSettings[K]>;
};