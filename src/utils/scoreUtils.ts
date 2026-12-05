
import type {
  Achievement,
  Game,
} from "../types";

import type {
  Roadmap,
} from "../types/roadmap";

import type {
  ScoreRarity,
  ScoreBonusType,
  ScoreRarityBreakdown,
  ScoreBonusBreakdown,
  ScoreBreakdown,
  GameScore,
  ScoreStatistics,
} from "../types/score";

import {
  SCORE_RARITIES,
  SCORE_RARITY_ORDER,
  SCORE_BONUSES,
  SCORE_BONUS_ORDER,
} from "../config/scoreConfig";

import {
  getRarityCategory,
} from "./achievementFilters";

import {
  getGameProgress,
} from "./gameProgress";

import {
  getDlcProgress,
} from "./dlcProgressUtils";

import {
  getActivityEntries,
  getActivityRecords,
} from "./activityUtils";


// ============================================================
// RARITY AND ACHIEVEMENT XP
// ============================================================

export function getScoreRarity(
  achievement: Achievement
): ScoreRarity {
  const rarity = getRarityCategory(achievement);

  if (
    Object.prototype.hasOwnProperty.call(
      SCORE_RARITIES,
      rarity
    )
  ) {
    return rarity as ScoreRarity;
  }

  return "unknown";
}


export function getAchievementXPValue(
  achievement: Achievement
): number {
  const rarity = getScoreRarity(achievement);

  return SCORE_RARITIES[rarity].xp;
}


export function getAchievementXP(
  achievement: Achievement
): number {
  if (!achievement.completed) {
    return 0;
  }

  return getAchievementXPValue(achievement);
}


// ============================================================
// BREAKDOWN HELPERS
// ============================================================

function createRarityBreakdown():
  ScoreRarityBreakdown[] {
  return SCORE_RARITY_ORDER.map((rarity) => {
    const definition = SCORE_RARITIES[rarity];

    return {
      rarity,
      name: definition.name,
      color: definition.color,

      count: 0,
      xpPerAchievement: definition.xp,
      totalXP: 0,
    };
  });
}


function createBonusBreakdown():
  ScoreBonusBreakdown[] {
  return SCORE_BONUS_ORDER.map((type) => {
    const definition = SCORE_BONUSES[type];

    return {
      type,
      name: definition.name,
      color: definition.color,

      count: 0,
      xpPerBonus: definition.xp,
      totalXP: 0,
    };
  });
}


function addBonus(
  bonuses: ScoreBonusBreakdown[],
  type: ScoreBonusType,
  count = 1
): void {
  if (count <= 0) return;

  const bonus = bonuses.find(
    (item) => item.type === type
  );

  if (!bonus) return;

  bonus.count += count;

  bonus.totalXP =
    bonus.count * bonus.xpPerBonus;
}


// ============================================================
// ROADMAP COMPLETION
// ============================================================

export function isScoreRoadmapCompleted(
  game: Game,
  roadmap?: Roadmap
): boolean {
  if (
    !roadmap ||
    roadmap.stages.length === 0 ||
    game.achievements.length === 0
  ) {
    return false;
  }

  const completedIds = new Set(
    game.achievements
      .filter(
        (achievement) => achievement.completed
      )
      .map(
        (achievement) => achievement.id
      )
  );

  return roadmap.stages.every((stage) => {
    const achievementIds = [
      ...new Set(stage.achievementIds),
    ];

    if (achievementIds.length === 0) {
      return false;
    }

    return achievementIds.every(
      (id) => completedIds.has(id)
    );
  });
}


// ============================================================
// SINGLE GAME SCORE
// ============================================================

export function calculateGameScore(
  game: Game,
  roadmap?: Roadmap
): GameScore {
  const rarities = createRarityBreakdown();
  const bonuses = createBonusBreakdown();

  const rarityMap = new Map(
    rarities.map(
      (item) => [item.rarity, item]
    )
  );

  for (const achievement of game.achievements) {
    if (!achievement.completed) {
      continue;
    }

    const rarity = getScoreRarity(achievement);

    const item = rarityMap.get(rarity);

    if (!item) continue;

    item.count += 1;

    item.totalXP =
      item.count * item.xpPerAchievement;
  }

  const achievementXP = rarities.reduce(
    (sum, item) => sum + item.totalXP,
    0
  );

  const gameProgress = getGameProgress(game);

  // DLC groups are calculated separately
  // for every game.

  const dlcGroups = getDlcProgress([game]);

  const baseGame = dlcGroups.find(
    (group) => group.key === ""
  );

  const dlcItems = dlcGroups.filter(
    (group) => group.key !== ""
  );

  const baseGameCompleted = Boolean(
    baseGame &&
    baseGame.total > 0 &&
    baseGame.completed === baseGame.total
  );

  const completedDlc = dlcItems.filter(
    (group) =>
      group.total > 0 &&
      group.completed === group.total
  ).length;

  const fullGameCompleted =
    gameProgress.isCompleted;

  const roadmapCompleted =
    isScoreRoadmapCompleted(
      game,
      roadmap
    );

  if (baseGameCompleted) {
    addBonus(bonuses, "base_game");
  }

  if (completedDlc > 0) {
    addBonus(
      bonuses,
      "dlc",
      completedDlc
    );
  }

  if (fullGameCompleted) {
    addBonus(bonuses, "full_game");
  }

  if (roadmapCompleted) {
    addBonus(bonuses, "roadmap");
  }

  const bonusXP = bonuses.reduce(
    (sum, item) => sum + item.totalXP,
    0
  );

  return {
    gameId: game.id,
    gameTitle: game.title,

    totalAchievements:
      gameProgress.total,

    completedAchievements:
      gameProgress.completed,

    achievementXP,
    bonusXP,

    totalXP:
      achievementXP + bonusXP,

    baseGameCompleted,
    fullGameCompleted,
    roadmapCompleted,

    totalDlc: dlcItems.length,
    completedDlc,

    rarities,
    bonuses,
  };
}


// ============================================================
// LIBRARY SCORE
// ============================================================

export function calculateGameScores(
  games: readonly Game[],
  roadmaps: Readonly<Record<string, Roadmap>> = {}
): GameScore[] {
  return games.map((game) =>
    calculateGameScore(
      game,
      roadmaps[game.id]
    )
  );
}


export function calculateScoreBreakdown(
  gameScores: readonly GameScore[]
): ScoreBreakdown {
  const rarities = createRarityBreakdown();
  const bonuses = createBonusBreakdown();

  const rarityMap = new Map(
    rarities.map(
      (item) => [item.rarity, item]
    )
  );

  const bonusMap = new Map(
    bonuses.map(
      (item) => [item.type, item]
    )
  );

  for (const gameScore of gameScores) {
    for (const rarity of gameScore.rarities) {
      const target = rarityMap.get(
        rarity.rarity
      );

      if (!target) continue;

      target.count += rarity.count;
      target.totalXP += rarity.totalXP;
    }

    for (const bonus of gameScore.bonuses) {
      const target = bonusMap.get(
        bonus.type
      );

      if (!target) continue;

      target.count += bonus.count;
      target.totalXP += bonus.totalXP;
    }
  }

  const achievementXP = rarities.reduce(
    (sum, item) => sum + item.totalXP,
    0
  );

  const bonusXP = bonuses.reduce(
    (sum, item) => sum + item.totalXP,
    0
  );

  return {
    achievementXP,
    bonusXP,

    totalXP:
      achievementXP + bonusXP,

    rarities,
    bonuses,
  };
}


// ============================================================
// SCORE STATISTICS
// ============================================================

export function calculateScoreStatistics(
  games: Game[],
  gameScores: readonly GameScore[],
  now = new Date()
): ScoreStatistics {
  let totalAchievements = 0;
  let completedAchievements = 0;

  let legendaryAchievements = 0;

  let steamConfirmedAchievements = 0;
  let steamUnconfirmedAchievements = 0;

  let gamesWithCompletedAchievements = 0;

  for (const game of games) {
    let hasCompletedAchievement = false;

    for (const achievement of game.achievements) {
      totalAchievements += 1;

      if (!achievement.completed) {
        continue;
      }

      completedAchievements += 1;

      hasCompletedAchievement = true;

      if (
        getScoreRarity(achievement) ===
        "legendary"
      ) {
        legendaryAchievements += 1;
      }

      if (
        game.platform === "Steam" &&
        achievement.steamCompleted === true
      ) {
        steamConfirmedAchievements += 1;
      } else {
        steamUnconfirmedAchievements += 1;
      }
    }

    if (hasCompletedAchievement) {
      gamesWithCompletedAchievements += 1;
    }
  }

  const completedBaseGames =
    gameScores.filter(
      (game) => game.baseGameCompleted
    ).length;

  const completedGames =
    gameScores.filter(
      (game) => game.fullGameCompleted
    ).length;

  const completedDlc =
    gameScores.reduce(
      (sum, game) =>
        sum + game.completedDlc,
      0
    );

  const completedRoadmaps =
    gameScores.filter(
      (game) => game.roadmapCompleted
    ).length;

  const activityEntries = getActivityEntries(games, now);

  const activityRecords =
    getActivityRecords(
      activityEntries,
      now
    );

  return {
    totalGames: games.length,
    gamesWithCompletedAchievements,

    totalAchievements,
    completedAchievements,

    completedBaseGames,
    completedGames,
    completedDlc,
    completedRoadmaps,

    legendaryAchievements,

    steamConfirmedAchievements,
    steamUnconfirmedAchievements,

    currentStreak:
      activityRecords.currentStreak,

    longestStreak:
      activityRecords.longestStreak,

    activeDays:
      activityRecords.activeDays,
  };
}


// ============================================================
// COMPLETE XP ENGINE
// ============================================================

export function calculateScoreData(
  games: Game[],
  roadmaps: Readonly<Record<string, Roadmap>> = {},
  now = new Date()
) {
  const gameScores =
    calculateGameScores(
      games,
      roadmaps
    );

  const breakdown =
    calculateScoreBreakdown(
      gameScores
    );

  const statistics =
    calculateScoreStatistics(
      games,
      gameScores,
      now
    );

  return {
    totalXP: breakdown.totalXP,

    breakdown,
    statistics,

    games: gameScores,
  };
}
