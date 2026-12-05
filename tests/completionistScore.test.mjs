
import assert from "node:assert/strict";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  server: {
    middlewareMode: true,
    watch: null,
  },
  appType: "custom",
});

let passed = 0;
let failed = 0;

function test(name, callback) {
  try {
    callback();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (error) {
    failed++;
    console.error(`[FAIL] ${name}`);
    console.error(error.message);
  }
}

function achievement(
  id,
  percent = 50,
  completed = true,
  extra = {}
) {
  return {
    id,
    name: `Achievement ${id}`,
    description: "",
    category: "other",
    completed,
    steamGlobalPercent: percent,
    ...extra,
  };
}

function game(id, achievements = []) {
  return {
    id,
    title: `Game ${id}`,
    platform: "Steam",
    coverUrl: "",
    description: "",
    addedAt: "2026-01-01T12:00:00Z",
    achievements,
  };
}

const now = new Date(
  2026, 0, 10, 12
);

try {
  const {
    calculateCompletionistScore,
  } = await vite.ssrLoadModule(
    "/src/utils/completionistScoreUtils.ts"
  );

  const {
    getNewlyUnlockedBadges,
    getLostBadges,
  } = await vite.ssrLoadModule(
    "/src/utils/badgeUtils.ts"
  );

  console.log("========================================");
  console.log("COMPLETIONIST SCORE - INTEGRATION TEST");
  console.log("========================================");

  // ========================================================
  // EMPTY LIBRARY
  // ========================================================

  test("Empty library has zero XP", () => {
    const score =
      calculateCompletionistScore([]);

    assert.equal(score.totalXP, 0);
  });

  test("Empty library starts at level 1", () => {
    const score =
      calculateCompletionistScore([]);

    assert.equal(score.level.level, 1);
  });

  test("Empty library has Rookie rank", () => {
    const score =
      calculateCompletionistScore([]);

    assert.equal(
      score.level.rank.id,
      "rookie"
    );
  });

  test("Empty library has 40 locked badges", () => {
    const score =
      calculateCompletionistScore([]);

    assert.equal(score.badges.locked, 40);
    assert.equal(score.badges.unlocked, 0);
  });

  // ========================================================
  // GAME COMPLETION
  // ========================================================

  test("Completed game produces XP, level and badge", () => {
    const score =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1"),
        ]),
      ]);

    assert.equal(score.totalXP, 510);
    assert.equal(score.level.level, 3);

    assert.equal(
      score.statistics.completedGames,
      1
    );

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "perfectionist_1"
      )
    );
  });

  test("Legendary achievement unlocks Legend Hunter", () => {
    const score =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 0.5),
        ]),
      ]);

    assert.equal(score.totalXP, 750);

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "legend_hunter_1"
      )
    );
  });

  test("Ten achievements unlock Collector badge", () => {
    const score =
      calculateCompletionistScore([
        game(
          "g1",
          Array.from(
            { length: 10 },
            (_, index) =>
              achievement(`a${index}`)
          )
        ),
      ]);

    assert.equal(score.totalXP, 600);
    assert.equal(score.level.level, 4);

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "achievement_collector_1"
      )
    );
  });

  // ========================================================
  // LEVEL AND RANK
  // ========================================================

  test("Level 10 unlocks Veteran and Collector rank", () => {
    const games = Array.from(
      { length: 6 },
      (_, index) =>
        game(`g${index}`, [
          achievement("a1", 0.5),
        ])
    );

    const score =
      calculateCompletionistScore(games);

    assert.equal(score.totalXP, 4500);
    assert.equal(score.level.level, 10);

    assert.equal(
      score.level.rank.id,
      "collector"
    );

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "veteran_1"
      )
    );
  });

  test("Five active games unlock Game Explorer", () => {
    const games = Array.from(
      { length: 5 },
      (_, index) =>
        game(`g${index}`, [
          achievement("a1"),
        ])
    );

    const score =
      calculateCompletionistScore(games);

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "game_explorer_1"
      )
    );
  });

  // ========================================================
  // DLC
  // ========================================================

  test("Completed DLC unlocks DLC Conqueror", () => {
    const score =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1"),
          achievement("a2", 10, true, {
            dlc: "Expansion",
          }),
        ]),
      ]);

    assert.equal(score.totalXP, 660);

    assert.equal(
      score.statistics.completedDlc,
      1
    );

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "dlc_conqueror_1"
      )
    );
  });

  // ========================================================
  // ROADMAP
  // ========================================================

  test("Completed roadmap unlocks Roadmap Master", () => {
    const games = [
      game("g1", [
        achievement("a1"),
        achievement("a2", 50, false),
      ]),
    ];

    const roadmaps = {
      g1: {
        updatedAt: now.toISOString(),

        stages: [
          {
            id: "stage1",
            title: "Stage 1",
            description: "",
            priority: "normal",
            achievementIds: ["a1"],
            createdAt: now.toISOString(),
            updatedAt: now.toISOString(),
          },
        ],
      },
    };

    const score =
      calculateCompletionistScore(
        games,
        roadmaps,
        now
      );

    assert.equal(score.totalXP, 110);

    assert.equal(
      score.statistics.completedRoadmaps,
      1
    );

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "roadmap_master_1"
      )
    );
  });

  // ========================================================
  // ACTIVITY
  // ========================================================

  test("Three consecutive days unlock On Fire", () => {
    const games = [
      game(
        "g1",
        [8, 9, 10].map(
          (day, index) =>
            achievement(
              `a${index}`,
              50,
              true,
              {
                completedAt: new Date(
                  2026, 0, day, 10
                ).toISOString(),
              }
            )
        )
      ),
    ];

    const score =
      calculateCompletionistScore(
        games,
        {},
        now
      );

    assert.equal(
      score.statistics.longestStreak,
      3
    );

    assert.ok(
      score.badges.unlockedBadges.some(
        (item) =>
          item.badge.id === "on_fire_1"
      )
    );
  });

  // ========================================================
  // DYNAMIC SCORE
  // ========================================================

  test("Undo removes XP, level and badge", () => {
    const previous =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1"),
        ]),
      ]);

    const current =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 50, false),
        ]),
      ]);

    assert.equal(previous.totalXP, 510);
    assert.equal(current.totalXP, 0);

    assert.equal(previous.level.level, 3);
    assert.equal(current.level.level, 1);

    assert.equal(
      getLostBadges(
        previous.badges,
        current.badges
      ).length,
      1
    );
  });

  test("Removing game removes all related score", () => {
    const previous =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 0.5),
        ]),
      ]);

    const current =
      calculateCompletionistScore([]);

    assert.equal(previous.totalXP, 750);
    assert.equal(current.totalXP, 0);
    assert.equal(current.badges.unlocked, 0);
  });

  test("Rarity changes recalculate XP and badges", () => {
    const previous =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 0.5),
        ]),
      ]);

    const current =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 50),
        ]),
      ]);

    assert.equal(previous.totalXP, 750);
    assert.equal(current.totalXP, 510);

    assert.ok(
      getLostBadges(
        previous.badges,
        current.badges
      ).some(
        (item) =>
          item.badge.id === "legend_hunter_1"
      )
    );
  });

  test("Repeated calculation is deterministic", () => {
    const games = [
      game("g1", [
        achievement("a1"),
      ]),
    ];

    const first =
      calculateCompletionistScore(
        games, {}, now
      );

    const second =
      calculateCompletionistScore(
        games, {}, now
      );

    assert.deepEqual(first, second);

    assert.equal(
      getNewlyUnlockedBadges(
        first.badges,
        second.badges
      ).length,
      0
    );
  });

  // ========================================================
  // DATA CONSISTENCY
  // ========================================================

  test("Total XP matches all score sections", () => {
    const score =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 0.5),
          achievement("a2", 10),
        ]),
      ]);

    assert.equal(
      score.totalXP,
      score.level.totalXP
    );

    assert.equal(
      score.totalXP,
      score.breakdown.totalXP
    );

    assert.equal(
      score.totalXP,
      score.games.reduce(
        (sum, item) => sum + item.totalXP,
        0
      )
    );
  });

  test("Badge totals remain consistent", () => {
    const score =
      calculateCompletionistScore([
        game("g1", [
          achievement("a1", 0.5),
        ]),
      ]);

    assert.equal(
      score.badges.unlocked +
        score.badges.locked,
      40
    );

    assert.equal(
      score.badges.badges.length,
      40
    );
  });

  test("Integration does not mutate input", () => {
    const games = [
      game("g1", [
        achievement("a1"),
      ]),
    ];

    const roadmaps = {};

    const before = JSON.stringify({
      games,
      roadmaps,
    });

    calculateCompletionistScore(
      games,
      roadmaps,
      now
    );

    assert.equal(
      JSON.stringify({
        games,
        roadmaps,
      }),
      before
    );
  });

  console.log("----------------------------------------");
  console.log(`RESULT: ${passed}/${passed + failed}`);
  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log("ALL INTEGRATION TESTS PASSED");
  } else {
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
