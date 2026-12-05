
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { createServer } from "vite";

const vite = await createServer({
  configFile: false,
  server: {
    middlewareMode: true,
    watch: null,
  },
  appType: "custom",
});

const NOW = new Date("2026-12-05T12:00:00Z");
const DATE = NOW.toISOString();

const SCENARIOS = [
  {
    name: "Small",
    games: 5,
    achievements: 100,
    iterations: 30,
    targetMs: 5,
  },
  {
    name: "Standard",
    games: 25,
    achievements: 1000,
    iterations: 30,
    targetMs: 15,
  },
  {
    name: "Large",
    games: 100,
    achievements: 10000,
    iterations: 20,
    targetMs: 50,
  },
  {
    name: "Extra Large",
    games: 500,
    achievements: 50000,
    iterations: 10,
    targetMs: 200,
  },
  {
    name: "Stress Test",
    games: 1000,
    achievements: 100000,
    iterations: 10,
    targetMs: 500,
  },
];

const RARITIES = [
  75,
  35,
  15,
  5,
  0.5,
  null,
];

const EXPECTED_XP = [
  10,
  25,
  50,
  100,
  250,
  10,
];

function createAchievement(gameIndex, index) {
  const rarityIndex = index % RARITIES.length;

  // Approximately 70% completed achievements.
  const completed = index % 10 < 7;

  return {
    id: `achievement-${gameIndex}-${index}`,
    name: `Achievement ${index + 1}`,
    description: "Synthetic benchmark achievement",
    category: "other",
    completed,

    ...(completed
      ? {
          completedAt: new Date(
            NOW.getTime() -
              (index % 30) * 86400000
          ).toISOString(),
        }
      : {}),

    steamGlobalPercent: RARITIES[rarityIndex],

    ...(index % 5 === 0
      ? {
          dlc: `DLC ${(index % 3) + 1}`,
        }
      : {}),
  };
}

function createGame(gameIndex, achievementCount) {
  return {
    id: `game-${gameIndex}`,
    title: `Benchmark Game ${gameIndex + 1}`,
    platform: "Steam",
    coverUrl: "",
    description: "Synthetic benchmark game",
    addedAt: DATE,
    updatedAt: DATE,

    achievements: Array.from(
      { length: achievementCount },
      (_, index) =>
        createAchievement(gameIndex, index)
    ),
  };
}

function createLibrary(gameCount, achievementCount) {
  const perGame = Math.floor(
    achievementCount / gameCount
  );

  const remainder =
    achievementCount % gameCount;

  return Array.from(
    { length: gameCount },
    (_, index) =>
      createGame(
        index,
        perGame + (index < remainder ? 1 : 0)
      )
  );
}

function getExpectedStatistics(games) {
  let totalAchievements = 0;
  let completedAchievements = 0;
  let achievementXP = 0;

  for (const game of games) {
    for (
      let index = 0;
      index < game.achievements.length;
      index++
    ) {
      const achievement = game.achievements[index];

      totalAchievements++;

      if (achievement.completed) {
        completedAchievements++;

        achievementXP +=
          EXPECTED_XP[index % EXPECTED_XP.length];
      }
    }
  }

  return {
    totalAchievements,
    completedAchievements,
    achievementXP,
  };
}

function calculateTimingStatistics(samples) {
  const sorted = [...samples].sort(
    (a, b) => a - b
  );

  const middle = Math.floor(
    sorted.length / 2
  );

  const median =
    sorted.length % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[middle];

  const average =
    sorted.reduce((sum, value) => sum + value, 0) /
    sorted.length;

  const p95Index = Math.max(
    0,
    Math.ceil(sorted.length * 0.95) - 1
  );

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    average,
    median,
    p95: sorted[p95Index],
  };
}

function getHeapMB() {
  return (
    process.memoryUsage().heapUsed /
    1024 /
    1024
  );
}

function collectGarbage() {
  if (typeof global.gc === "function") {
    global.gc();
  }
}

function formatNumber(value) {
  return Number(value.toFixed(2));
}

function validateScore(
  score,
  scenario,
  expected
) {
  assert.equal(
    score.statistics.totalGames,
    scenario.games,
    "Incorrect total game count"
  );

  assert.equal(
    score.statistics.totalAchievements,
    scenario.achievements,
    "Incorrect total achievement count"
  );

  assert.equal(
    score.statistics.totalAchievements,
    expected.totalAchievements,
    "Achievement count mismatch"
  );

  assert.equal(
    score.statistics.completedAchievements,
    expected.completedAchievements,
    "Incorrect completed achievement count"
  );

  assert.equal(
    score.breakdown.achievementXP,
    expected.achievementXP,
    "Incorrect achievement XP"
  );

  assert.equal(
    score.totalXP,
    score.breakdown.achievementXP +
      score.breakdown.bonusXP,
    "Incorrect total XP"
  );

  assert.equal(
    score.games.length,
    scenario.games,
    "Incorrect game score count"
  );

  assert.equal(
    score.badges.total,
    40,
    "Incorrect badge count"
  );

  assert.equal(
    score.badges.unlocked +
      score.badges.locked,
    40,
    "Incorrect badge summary"
  );

  assert.ok(
    Number.isFinite(score.totalXP),
    "XP must be finite"
  );

  assert.ok(
    Number.isFinite(score.level.level),
    "Level must be finite"
  );

  assert.ok(
    score.level.level >= 1,
    "Level must be at least 1"
  );

  assert.ok(
    score.level.percentage >= 0 &&
      score.level.percentage <= 100,
    "Invalid level progress"
  );
}

function benchmarkScenario(
  scenario,
  calculateCompletionistScore
) {
  console.log(
    "\n========================================"
  );

  console.log(`SCENARIO: ${scenario.name}`);
  console.log(`Games: ${scenario.games}`);
  console.log(
    `Achievements: ${scenario.achievements}`
  );
  console.log(
    `Iterations: ${scenario.iterations}`
  );

  collectGarbage();

  const heapBeforeLibrary = getHeapMB();

  const generationStart = performance.now();

  const games = createLibrary(
    scenario.games,
    scenario.achievements
  );

  const generationTime =
    performance.now() - generationStart;

  const expected =
    getExpectedStatistics(games);

  collectGarbage();

  const heapAfterLibrary = getHeapMB();

  console.log(
    `Library generation: ${generationTime.toFixed(2)} ms`
  );

  // Warm-up runs.
  for (let index = 0; index < 3; index++) {
    calculateCompletionistScore(
      games,
      {},
      NOW
    );
  }

  collectGarbage();

  const heapBeforeCalculation = getHeapMB();

  const samples = [];

  let referenceScore = null;
  let lastScore = null;

  for (
    let iteration = 0;
    iteration < scenario.iterations;
    iteration++
  ) {
    const start = performance.now();

    const score =
      calculateCompletionistScore(
        games,
        {},
        NOW
      );

    const duration =
      performance.now() - start;

    samples.push(duration);

    // Correctness checks are outside the timed section.
    validateScore(
      score,
      scenario,
      expected
    );

    const snapshot = {
      totalXP: score.totalXP,
      level: score.level.level,
      rank: score.level.rank.id,
      badges: score.badges.unlocked,
      achievementXP:
        score.breakdown.achievementXP,
      bonusXP: score.breakdown.bonusXP,
    };

    if (referenceScore === null) {
      referenceScore = snapshot;
    } else {
      assert.deepEqual(
        snapshot,
        referenceScore,
        "Score changed between identical calculations"
      );
    }

    lastScore = score;
  }

  const heapAfterCalculation = getHeapMB();

  collectGarbage();

  const heapAfterGC = getHeapMB();

  const timing =
    calculateTimingStatistics(samples);

  const targetPassed =
    timing.median <= scenario.targetMs;

  console.log("\nTiming:");

  console.table({
    minimum: {
      ms: formatNumber(timing.min),
    },
    average: {
      ms: formatNumber(timing.average),
    },
    median: {
      ms: formatNumber(timing.median),
    },
    p95: {
      ms: formatNumber(timing.p95),
    },
    maximum: {
      ms: formatNumber(timing.max),
    },
  });

  console.log("\nMemory:");

  console.table({
    beforeLibrary: {
      MB: formatNumber(heapBeforeLibrary),
    },
    afterLibrary: {
      MB: formatNumber(heapAfterLibrary),
    },
    beforeCalculation: {
      MB: formatNumber(heapBeforeCalculation),
    },
    afterCalculation: {
      MB: formatNumber(heapAfterCalculation),
    },
    afterGC: {
      MB: formatNumber(heapAfterGC),
    },
    libraryDelta: {
      MB: formatNumber(
        heapAfterLibrary - heapBeforeLibrary
      ),
    },
    calculationDeltaAfterGC: {
      MB: formatNumber(
        heapAfterGC - heapBeforeCalculation
      ),
    },
  });

  console.log("\nCalculated score:");

  console.table({
    totalXP: lastScore.totalXP,
    achievementXP:
      lastScore.breakdown.achievementXP,
    bonusXP:
      lastScore.breakdown.bonusXP,
    level: lastScore.level.level,
    rank: lastScore.level.rank.name,
    unlockedBadges:
      lastScore.badges.unlocked,
    completedAchievements:
      lastScore.statistics.completedAchievements,
  });

  console.log(
    "[PASS] Score correctness"
  );

  console.log(
    "[PASS] Deterministic calculations"
  );

  console.log(
    targetPassed
      ? `[PASS] Performance target: ${scenario.targetMs} ms`
      : `[WARN] Performance target exceeded: ${scenario.targetMs} ms`
  );

  return {
    scenario: scenario.name,
    games: scenario.games,
    achievements: scenario.achievements,
    iterations: scenario.iterations,
    minMs: formatNumber(timing.min),
    avgMs: formatNumber(timing.average),
    medianMs: formatNumber(timing.median),
    p95Ms: formatNumber(timing.p95),
    maxMs: formatNumber(timing.max),
    targetMs: scenario.targetMs,
    heapDeltaMB: formatNumber(
      heapAfterGC - heapBeforeCalculation
    ),
    correctness: "PASS",
    performance: targetPassed ? "PASS" : "WARN",
  };
}

try {
  const {
    calculateCompletionistScore,
  } = await vite.ssrLoadModule(
    "/src/utils/completionistScoreUtils.ts"
  );

  console.log(
    "========================================"
  );

  console.log(
    "COMPLETIONIST PERFORMANCE BENCHMARK"
  );

  console.log(
    "========================================"
  );

  console.log(`Node.js: ${process.version}`);
  console.log(`Platform: ${process.platform}`);
  console.log(`Architecture: ${process.arch}`);

  console.log(
    `Manual GC: ${
      typeof global.gc === "function"
        ? "Enabled"
        : "Disabled"
    }`
  );

  const results = [];

  let failed = 0;

  for (const scenario of SCENARIOS) {
    try {
      const result = benchmarkScenario(
        scenario,
        calculateCompletionistScore
      );

      results.push(result);
    } catch (error) {
      failed++;

      console.error(
        `[FAIL] ${scenario.name}`
      );

      console.error(error);

      results.push({
        scenario: scenario.name,
        correctness: "FAIL",
        performance: "NOT VERIFIED",
      });
    }

    collectGarbage();
  }

  const performancePassed =
    results.filter(
      (result) =>
        result.performance === "PASS"
    ).length;

  const performanceWarnings =
    results.filter(
      (result) =>
        result.performance === "WARN"
    ).length;

  console.log(
    "\n========================================"
  );

  console.log("FINAL PERFORMANCE REPORT");

  console.log(
    "========================================"
  );

  console.table(results);

  console.log(
    `Scenarios: ${SCENARIOS.length}`
  );

  console.log(
    `Correctness passed: ${SCENARIOS.length - failed}/${SCENARIOS.length}`
  );

  console.log(
    `Performance passed: ${performancePassed}/${SCENARIOS.length}`
  );

  console.log(
    `Performance warnings: ${performanceWarnings}`
  );

  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    console.error(
      "SCORE PERFORMANCE TESTS FAILED"
    );

    process.exitCode = 1;
  } else if (performanceWarnings > 0) {
    console.warn(
      "BENCHMARK COMPLETED WITH PERFORMANCE WARNINGS"
    );
  } else {
    console.log(
      "ALL SCORE PERFORMANCE TESTS PASSED"
    );
  }

  console.log(
    "========================================"
  );
} finally {
  await vite.close();
}
