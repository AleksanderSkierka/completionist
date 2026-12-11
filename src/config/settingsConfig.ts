import type {
  UserSettings,
  AccentColor,
  AppTheme,
} from "../types/settings";

export const SETTINGS_SCHEMA_VERSION = 1;

export const DEFAULT_SETTINGS: UserSettings = {
  schemaVersion: SETTINGS_SCHEMA_VERSION,

  general: {
    startPage: "dashboard",
  },

  appearance: {
    theme: "steam",
    accentColor: "blue",
    compactMode: false,
    animations: true,
  },

  library: {
    view: "grid",
    sortBy: "name",
    sortDirection: "asc",
    showCompleted: true,
    showXP: true,
  },

  tracker: {
    view: "board",
    showCompleted: true,
    columns: {
      platform: true,
      status: true,
      priority: true,
      progress: true,
      xp: true,
    },
    savedFilters: [],
  },

  activity: {
    defaultPeriod: "rolling",
  },

  achievements: {
    spoilerProtection: false,
    showHidden: true,
    showCompleted: true,
    showRarity: true,
    showXP: true,
    confirmUncomplete: false,
  },

  notifications: {
    enabled: true,
    xp: true,
    level: true,
    rank: true,
    badges: true,
    duration: 5,
  },

  communityNotifications: {
    friend_request: true,
    friend_accepted: true,
    activity_reaction: true,
    activity_comment: true,
    activity_reply: true,
    forum_reply: true,
    forum_vote: true,
  },

  integrations: {
    steamLanguage: "polish",
    steamSyncProgress: true,
  },

  privacy: {
    profile: "friends",
    library: "friends",
    achievements: "friends",
    activity: "friends",
    wishlist: "private",
    allowFriendRequests: true,
  },
};

export const THEME_OPTIONS: {
  value: AppTheme;
  label: string;
}[] = [
  { value: "steam", label: "Steam Classic" },
  { value: "oled", label: "OLED Black" },
  { value: "light", label: "Light Mode" },
  { value: "midnight", label: "Midnight Purple" },
];

export const ACCENT_COLORS: Record<
  AccentColor,
  string
> = {
  blue: "#66c0f4",
  green: "#91ba54",
  purple: "#b49ae8",
  gold: "#e8bd68",
  red: "#e87878",
  teal: "#48c9b0",
};

export function createDefaultSettings(): UserSettings {
  return structuredClone(DEFAULT_SETTINGS);
}