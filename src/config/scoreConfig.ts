
import type {
  ScoreRarity,
  ScoreRarityDefinition,
  ScoreBonusType,
  ScoreBonusDefinition,
  ScoreRank,
} from "../types/score";

export const SCORE_CONFIG_VERSION = 1;

export const SCORE_LEVEL_CONFIG = {
  startingLevel: 1,
  xpMultiplier: 100,
} as const;

export const SCORE_RARITY_ORDER: readonly ScoreRarity[] = [
  "common",
  "uncommon",
  "rare",
  "very_rare",
  "legendary",
  "unknown",
];

export const SCORE_RARITIES: Record<
  ScoreRarity,
  ScoreRarityDefinition
> = {
  common: {
    id: "common",
    name: "Powszechne",
    range: "50–100%",
    xp: 10,
    color: "#91ba54",
  },

  uncommon: {
    id: "uncommon",
    name: "Niepowszechne",
    range: "25–<50%",
    xp: 25,
    color: "#56c9c1",
  },

  rare: {
    id: "rare",
    name: "Rzadkie",
    range: "10–<25%",
    xp: 50,
    color: "#66c0f4",
  },

  very_rare: {
    id: "very_rare",
    name: "Bardzo rzadkie",
    range: "1–<10%",
    xp: 100,
    color: "#b49ae8",
  },

  legendary: {
    id: "legendary",
    name: "Legendarne",
    range: "<1%",
    xp: 250,
    color: "#e8bd68",
  },

  unknown: {
    id: "unknown",
    name: "Brak danych",
    range: "—",
    xp: 10,
    color: "#63768a",
  },
};

export const SCORE_BONUS_ORDER: readonly ScoreBonusType[] = [
  "base_game",
  "dlc",
  "full_game",
  "roadmap",
];

export const SCORE_BONUSES: Record<
  ScoreBonusType,
  ScoreBonusDefinition
> = {
  base_game: {
    id: "base_game",
    name: "Gra podstawowa",
    description:
      "Ukończenie wszystkich osiągnięć gry podstawowej.",
    xp: 250,
    color: "#91ba54",
  },

  dlc: {
    id: "dlc",
    name: "Ukończone DLC",
    description:
      "Ukończenie wszystkich osiągnięć pojedynczego dodatku.",
    xp: 100,
    color: "#66c0f4",
  },

  full_game: {
    id: "full_game",
    name: "Gra ukończona w 100%",
    description:
      "Ukończenie wszystkich osiągnięć gry wraz z dodatkami.",
    xp: 250,
    color: "#e8bd68",
  },

  roadmap: {
    id: "roadmap",
    name: "Ukończona roadmapa",
    description:
      "Ukończenie wszystkich etapów roadmapy gry.",
    xp: 100,
    color: "#b49ae8",
  },
};

export const SCORE_RANKS: readonly ScoreRank[] = [
  {
    id: "rookie",
    name: "Rookie",
    minLevel: 1,
    color: "#9ab3c9",
    icon: "shield",
  },
  {
    id: "explorer",
    name: "Explorer",
    minLevel: 5,
    color: "#b87942",
    icon: "compass",
  },
  {
    id: "collector",
    name: "Collector",
    minLevel: 10,
    color: "#91ba54",
    icon: "layers",
  },
  {
    id: "achievement_hunter",
    name: "Achievement Hunter",
    minLevel: 20,
    color: "#66c0f4",
    icon: "target",
  },
  {
    id: "elite_hunter",
    name: "Elite Hunter",
    minLevel: 35,
    color: "#b49ae8",
    icon: "swords",
  },
  {
    id: "completion_master",
    name: "Completion Master",
    minLevel: 50,
    color: "#e8bd68",
    icon: "trophy",
  },
  {
    id: "grandmaster",
    name: "Grandmaster",
    minLevel: 75,
    color: "#e88d55",
    icon: "crown",
  },
  {
    id: "completionist_legend",
    name: "Completionist Legend",
    minLevel: 100,
    color: "#e5c7ff",
    icon: "gem",
  },
];

export const SCORE_COLORS = {
  xp: "#66c0f4",
  level: "#66c0f4",
  completed: "#91ba54",
  bonus: "#e8bd68",
  badge: "#b49ae8",
  locked: "#63768a",
  streak: "#f39c62",
} as const;
