import type { Game } from "../types";

import type {
  Roadmap,
  RoadmapPriority,
} from "../types/roadmap";

import {
  ROADMAP_PRIORITIES,
} from "../types/roadmap";

import {
  getStageProgress,
  getTotalRoadmapProgress,
} from "../services/roadmapService";

import {
  calculatePercentage,
  STATISTICS_COLORS,
} from "./statisticsUtils";

export const ROADMAP_PRIORITY_COLORS: Record<
  RoadmapPriority,
  string
> = {
  low: STATISTICS_COLORS.green,
  normal: STATISTICS_COLORS.blue,
  high: STATISTICS_COLORS.gold,
  critical: STATISTICS_COLORS.red,
};

export function getRoadmapStatistics(
  games: Game[],
  roadmaps: Record<string, Roadmap>
) {
  const items = games.flatMap((game) => {
    const roadmap = roadmaps[game.id];

    if (!roadmap || roadmap.stages.length === 0) {
      return [];
    }

    const stages = roadmap.stages.map((stage) => ({
      stage,
      progress: getStageProgress(
        stage,
        game.achievements
      ),
    }));

    const progress = getTotalRoadmapProgress(
      roadmap.stages,
      game.achievements
    );

    const completedStages = stages.filter(
      (item) => item.progress.isCompleted
    ).length;

    return [
      {
        game,
        roadmap,
        stages,
        progress,
        totalStages: stages.length,
        completedStages,
        remainingStages:
          stages.length - completedStages,
        isCompleted:
          stages.length > 0 &&
          completedStages === stages.length,
      },
    ];
  });

  const allStages = items.flatMap((item) =>
    item.stages.map((stageItem) => ({
      game: item.game,
      ...stageItem,
    }))
  );

  const totalRoadmaps = items.length;

  const completedRoadmaps = items.filter(
    (item) => item.isCompleted
  ).length;

  const totalStages = allStages.length;

  const completedStages = allStages.filter(
    (item) => item.progress.isCompleted
  ).length;

  const totalAchievements = items.reduce(
    (sum, item) => sum + item.progress.total,
    0
  );

  const completedAchievements = items.reduce(
    (sum, item) => sum + item.progress.completed,
    0
  );

  const measurableRoadmaps = items.filter(
    (item) => item.progress.total > 0
  );

  const averageProgress =
    measurableRoadmaps.length > 0
      ? Math.round(
          (
            measurableRoadmaps.reduce(
              (sum, item) =>
                sum +
                (item.progress.completed /
                  item.progress.total) *
                  100,
              0
            ) / measurableRoadmaps.length
          ) * 10
        ) / 10
      : 0;

  const criticalStages = allStages.filter(
    (item) =>
      item.stage.priority === "critical" &&
      !item.progress.isCompleted
  );

  const priorities = ROADMAP_PRIORITIES.map(
    (priority) => {
      const matching = allStages.filter(
        (item) =>
          item.stage.priority === priority.value
      );

      const completed = matching.filter(
        (item) => item.progress.isCompleted
      ).length;

      return {
        value: priority.value,
        name: priority.label,
        total: matching.length,
        completed,
        remaining: matching.length - completed,
        percentage: calculatePercentage(
          completed,
          matching.length
        ),
        color:
          ROADMAP_PRIORITY_COLORS[priority.value],
      };
    }
  ).reverse();

  const priorityOrder: Record<
    RoadmapPriority,
    number
  > = {
    critical: 0,
    high: 1,
    normal: 2,
    low: 3,
  };

  const upcomingStages = allStages
    .filter((item) => !item.progress.isCompleted)
    .sort(
      (a, b) =>
        priorityOrder[a.stage.priority] -
          priorityOrder[b.stage.priority] ||
        b.progress.percentage -
          a.progress.percentage ||
        a.game.title.localeCompare(
          b.game.title,
          "pl"
        ) ||
        a.stage.title.localeCompare(
          b.stage.title,
          "pl"
        )
    );

  const sortedRoadmaps = [...items].sort(
    (a, b) =>
      b.progress.percentage -
        a.progress.percentage ||
      a.game.title.localeCompare(
        b.game.title,
        "pl"
      )
  );

  return {
    items: sortedRoadmaps,
    priorities,
    upcomingStages,

    summary: {
      totalRoadmaps,
      completedRoadmaps,

      remainingRoadmaps:
        totalRoadmaps - completedRoadmaps,

      totalStages,
      completedStages,

      remainingStages:
        totalStages - completedStages,

      totalAchievements,
      completedAchievements,

      remainingAchievements:
        totalAchievements -
        completedAchievements,

      overallProgress: calculatePercentage(
        completedAchievements,
        totalAchievements
      ),

      stageProgress: calculatePercentage(
        completedStages,
        totalStages
      ),

      averageProgress,

      criticalStages: criticalStages.length,

      emptyStages: allStages.filter(
        (item) => item.progress.total === 0
      ).length,

      gamesWithoutRoadmaps: games.filter(
        (game) =>
          roadmaps[game.id] &&
          roadmaps[game.id].stages.length === 0
      ).length,
    },
  };
}