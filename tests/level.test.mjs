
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

try {
  const {
    getXPForLevel,
    getLevelFromXP,
    getXPToNextLevel,
    getRankForLevel,
    getNextRank,
    getRankFromXP,
    getXPToNextRank,
    getLevelProgress,
    calculatePlayerLevel,
  } = await vite.ssrLoadModule(
    "/src/utils/levelUtils.ts"
  );

  console.log("========================================");
  console.log("COMPLETIONIST SCORE - LEVEL TEST");
  console.log("========================================");

  // ========================================================
  // LEVEL XP THRESHOLDS
  // ========================================================

  const levelThresholds = [
    [1, 0],
    [2, 100],
    [3, 300],
    [4, 600],
    [5, 1000],
    [10, 4500],
    [16, 12000],
    [20, 19000],
    [35, 59500],
    [50, 122500],
    [75, 277500],
    [100, 495000],
    [101, 505000],
    [1000, 49950000],
  ];

  for (const [level, xp] of levelThresholds) {
    test(
      `Level ${level} requires ${xp} XP`,
      () => {
        assert.equal(
          getXPForLevel(level),
          xp
        );
      }
    );
  }

  // ========================================================
  // LEVEL FROM XP
  // ========================================================

  const xpCases = [
    [0, 1],
    [1, 1],
    [99, 1],
    [100, 2],
    [299, 2],
    [300, 3],
    [599, 3],
    [600, 4],
    [999, 4],
    [1000, 5],
    [4499, 9],
    [4500, 10],
    [12450, 16],
    [18999, 19],
    [19000, 20],
    [494999, 99],
    [495000, 100],
    [505000, 101],
  ];

  for (const [xp, level] of xpCases) {
    test(
      `${xp} XP = level ${level}`,
      () => {
        assert.equal(
          getLevelFromXP(xp),
          level
        );
      }
    );
  }

  // ========================================================
  // INVALID INPUT
  // ========================================================

  const invalidXP = [
    -100,
    NaN,
    Infinity,
    -Infinity,
  ];

  for (const xp of invalidXP) {
    test(
      `Invalid XP ${String(xp)} = level 1`,
      () => {
        assert.equal(
          getLevelFromXP(xp),
          1
        );

        assert.equal(
          getLevelProgress(xp).totalXP,
          0
        );
      }
    );
  }

  test("Fractional XP is rounded down", () => {
    assert.equal(
      getLevelProgress(99.9).totalXP,
      99
    );

    assert.equal(
      getLevelFromXP(99.9),
      1
    );
  });

  test("Invalid level is normalized", () => {
    assert.equal(
      getXPForLevel(0),
      0
    );

    assert.equal(
      getXPForLevel(-5),
      0
    );

    assert.equal(
      getXPForLevel(NaN),
      0
    );

    assert.equal(
      getXPForLevel(Infinity),
      0
    );
  });

  test("Fractional level is rounded down", () => {
    assert.equal(
      getXPForLevel(2.9),
      100
    );
  });

  // ========================================================
  // PLAYER RANKS
  // ========================================================

  const rankCases = [
    [1, "rookie"],
    [4, "rookie"],
    [5, "explorer"],
    [9, "explorer"],
    [10, "collector"],
    [19, "collector"],
    [20, "achievement_hunter"],
    [34, "achievement_hunter"],
    [35, "elite_hunter"],
    [49, "elite_hunter"],
    [50, "completion_master"],
    [74, "completion_master"],
    [75, "grandmaster"],
    [99, "grandmaster"],
    [100, "completionist_legend"],
    [1000, "completionist_legend"],
  ];

  for (const [level, rank] of rankCases) {
    test(
      `Level ${level} = rank ${rank}`,
      () => {
        assert.equal(
          getRankForLevel(level).id,
          rank
        );
      }
    );
  }

  // ========================================================
  // NEXT RANK
  // ========================================================

  const nextRankCases = [
    [1, "explorer"],
    [4, "explorer"],
    [5, "collector"],
    [10, "achievement_hunter"],
    [20, "elite_hunter"],
    [35, "completion_master"],
    [50, "grandmaster"],
    [75, "completionist_legend"],
    [99, "completionist_legend"],
    [100, null],
    [150, null],
  ];

  for (const [level, rank] of nextRankCases) {
    test(
      `Next rank at level ${level} = ${rank}`,
      () => {
        assert.equal(
          getNextRank(level)?.id ?? null,
          rank
        );
      }
    );
  }

  // ========================================================
  // XP TO NEXT LEVEL
  // ========================================================

  const remainingXPCases = [
    [0, 100],
    [50, 50],
    [99, 1],
    [100, 200],
    [299, 1],
    [300, 300],
    [4500, 1000],
    [12450, 1150],
    [495000, 10000],
  ];

  for (const [xp, remaining] of remainingXPCases) {
    test(
      `${xp} XP requires ${remaining} XP to level up`,
      () => {
        assert.equal(
          getXPToNextLevel(xp),
          remaining
        );
      }
    );
  }

  // ========================================================
  // RANK FROM XP
  // ========================================================

  test("Rank from XP = Rookie", () => {
    assert.equal(
      getRankFromXP(0).id,
      "rookie"
    );
  });

  test("Rank from XP = Collector", () => {
    assert.equal(
      getRankFromXP(4500).id,
      "collector"
    );
  });

  test("Rank from XP = Completionist Legend", () => {
    assert.equal(
      getRankFromXP(495000).id,
      "completionist_legend"
    );
  });

  test("XP to first rank promotion", () => {
    assert.equal(
      getXPToNextRank(0),
      1000
    );
  });

  test("XP to next rank from Collector", () => {
    assert.equal(
      getXPToNextRank(12450),
      6550
    );
  });

  test("No next rank after Completionist Legend", () => {
    assert.equal(
      getXPToNextRank(495000),
      null
    );
  });

  // ========================================================
  // LEVEL PROGRESS
  // ========================================================

  test("Initial level progress", () => {
    const progress =
      getLevelProgress(0);

    assert.equal(progress.level, 1);
    assert.equal(progress.nextLevel, 2);
    assert.equal(progress.totalXP, 0);
    assert.equal(progress.currentLevelXP, 0);
    assert.equal(progress.nextLevelXP, 100);
    assert.equal(progress.earnedXP, 0);
    assert.equal(progress.requiredXP, 100);
    assert.equal(progress.remainingXP, 100);
    assert.equal(progress.percentage, 0);
  });

  test("50 XP = 50 percent progress", () => {
    const progress =
      getLevelProgress(50);

    assert.equal(
      progress.percentage,
      50
    );
  });

  test("Exact threshold resets level progress", () => {
    const progress =
      getLevelProgress(100);

    assert.equal(progress.level, 2);
    assert.equal(progress.earnedXP, 0);
    assert.equal(progress.percentage, 0);
    assert.equal(progress.requiredXP, 200);
  });

  test("12450 XP produces correct progress", () => {
    const progress =
      getLevelProgress(12450);

    assert.equal(progress.level, 16);
    assert.equal(progress.nextLevel, 17);

    assert.equal(
      progress.currentLevelXP,
      12000
    );

    assert.equal(
      progress.nextLevelXP,
      13600
    );

    assert.equal(progress.earnedXP, 450);
    assert.equal(progress.requiredXP, 1600);
    assert.equal(progress.remainingXP, 1150);
    assert.equal(progress.percentage, 28.125);
    assert.equal(progress.rank.id, "collector");

    assert.equal(
      progress.nextRank?.id,
      "achievement_hunter"
    );
  });

  test("Progress stays below 100 percent before promotion", () => {
    const progress =
      getLevelProgress(99);

    assert.equal(progress.percentage, 99);

    assert.ok(
      progress.percentage < 100
    );
  });

  test("Earned and remaining XP equal required XP", () => {
    const progress =
      getLevelProgress(12450);

    assert.equal(
      progress.earnedXP +
        progress.remainingXP,
      progress.requiredXP
    );
  });

  test("Current threshold plus earned XP equals total XP", () => {
    const progress =
      getLevelProgress(12450);

    assert.equal(
      progress.currentLevelXP +
        progress.earnedXP,
      progress.totalXP
    );
  });

  test("Complete player level matches level progress", () => {
    assert.deepEqual(
      calculatePlayerLevel(12450),
      getLevelProgress(12450)
    );
  });

  // ========================================================
  // LEVEL BOUNDARIES AND REGRESSION
  // ========================================================

  test("All level thresholds from 1 to 1000", () => {
    for (
      let level = 1;
      level <= 1000;
      level++
    ) {
      const threshold =
        getXPForLevel(level);

      assert.equal(
        getLevelFromXP(threshold),
        level
      );

      if (level > 1) {
        assert.equal(
          getLevelFromXP(threshold - 1),
          level - 1
        );
      }
    }
  });

  test("XP requirements increase by 100", () => {
    for (
      let level = 1;
      level <= 1000;
      level++
    ) {
      assert.equal(
        getXPForLevel(level + 1) -
          getXPForLevel(level),
        level * 100
      );
    }
  });

  test("Level can decrease when XP is removed", () => {
    const before =
      calculatePlayerLevel(4500);

    const after =
      calculatePlayerLevel(4499);

    assert.equal(before.level, 10);
    assert.equal(after.level, 9);
  });

  test("Rank can decrease when XP is removed", () => {
    assert.equal(
      getRankFromXP(4500).id,
      "collector"
    );

    assert.equal(
      getRankFromXP(4499).id,
      "explorer"
    );
  });

  test("Level 100 is not a maximum level", () => {
    const progress =
      calculatePlayerLevel(505000);

    assert.equal(progress.level, 101);
    assert.equal(progress.nextLevel, 102);

    assert.equal(
      progress.rank.id,
      "completionist_legend"
    );

    assert.equal(progress.nextRank, null);
  });

  test("Large XP values remain valid", () => {
    const progress =
      getLevelProgress(
        Number.MAX_SAFE_INTEGER
      );

    assert.ok(
      Number.isFinite(progress.level)
    );

    assert.ok(
      progress.currentLevelXP <=
        progress.totalXP
    );

    assert.ok(
      progress.nextLevelXP >
        progress.totalXP
    );

    assert.ok(
      progress.percentage >= 0 &&
      progress.percentage < 100
    );
  });

  test("Repeated calculations produce identical results", () => {
    assert.deepEqual(
      calculatePlayerLevel(12450),
      calculatePlayerLevel(12450)
    );
  });

  console.log("----------------------------------------");
  console.log(`RESULT: ${passed}/${passed + failed}`);
  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log("ALL LEVEL TESTS PASSED");
  } else {
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
