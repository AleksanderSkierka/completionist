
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

const ITERATIONS = 10000;
const TARGET_MS = 1;

const EMPTY_STATISTICS = {
  totalGames: 0,
  gamesWithCompletedAchievements: 0,
  totalAchievements: 0,
  completedAchievements: 0,
  completedBaseGames: 0,
  completedGames: 0,
  completedDlc: 0,
  completedRoadmaps: 0,
  legendaryAchievements: 0,
  steamConfirmedAchievements: 0,
  steamUnconfirmedAchievements: 0,
  currentStreak: 0,
  longestStreak: 0,
  activeDays: 0,
};

const SCENARIOS = [
  {
    name: "New Player",
    level: 1,
    metrics: {},
    expectedBadges: 0,
  },
  {
    name: "Beginner",
    level: 5,
    metrics: {
      completedAchievements: 10,
      completedGames: 1,
      legendaryAchievements: 1,
      longestStreak: 3,
      completedRoadmaps: 1,
      completedDlc: 1,
      gamesWithCompletedAchievements: 5,
    },
    expectedBadges: 7,
  },
  {
    name: "Intermediate",
    level: 25,
    metrics: {
      completedAchievements: 100,
      completedGames: 10,
      legendaryAchievements: 10,
      longestStreak: 14,
      completedRoadmaps: 10,
      completedDlc: 10,
      gamesWithCompletedAchievements: 25,
    },
    expectedBadges: 23,
  },
  {
    name: "Advanced",
    level: 75,
    metrics: {
      completedAchievements: 500,
      completedGames: 25,
      legendaryAchievements: 25,
      longestStreak: 30,
      completedRoadmaps: 25,
      completedDlc: 25,
      gamesWithCompletedAchievements: 50,
    },
    expectedBadges: 32,
  },
  {
    name: "Maximum",
    level: 100,
    metrics: {
      completedAchievements: 1000,
      completedGames: 50,
      legendaryAchievements: 50,
      longestStreak: 100,
      completedRoadmaps: 50,
      completedDlc: 50,
      gamesWithCompletedAchievements: 100,
    },
    expectedBadges: 40,
  },
];

function getHeapMB() {
  return process.memoryUsage().heapUsed / 1024 / 1024;
}

function collectGarbage() {
  if (typeof global.gc === "function") {
    global.gc();
  }
}

function round(value, precision = 4) {
  return Number(value.toFixed(precision));
}

function timingStatistics(samples) {
  const sorted = [...samples].sort((a, b) => a - b);

  const middle = Math.floor(sorted.length / 2);

  const median =
    sorted.length % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[middle];

  return {
    min: sorted[0],
    average:
      sorted.reduce((sum, value) => sum + value, 0) /
      sorted.length,
    median,
    p95: sorted[Math.ceil(sorted.length * 0.95) - 1],
    max: sorted[sorted.length - 1],
  };
}

function validateSummary(summary, expectedBadges) {
  assert.equal(summary.total, 40);
  assert.equal(summary.badges.length, 40);

  assert.equal(
    summary.unlocked,
    expectedBadges,
    "Unexpected number of unlocked badges"
  );

  assert.equal(
    summary.locked,
    40 - expectedBadges
  );

  assert.equal(
    summary.unlockedBadges.length,
    expectedBadges
  );

  assert.equal(
    summary.lockedBadges.length,
    40 - expectedBadges
  );

  assert.equal(
    new Set(
      summary.badges.map((item) => item.badge.id)
    ).size,
    40
  );

  for (const item of summary.badges) {
    assert.ok(
      Number.isFinite(item.percentage)
    );

    assert.ok(
      item.percentage >= 0 &&
      item.percentage <= 100
    );

    assert.ok(item.remaining >= 0);
  }

  if (expectedBadges === 40) {
    assert.equal(summary.nextBadge, null);
  }
}

try {
  const {
    calculateBadgeSummary,
    getNewlyUnlockedBadges,
    getLostBadges,
  } = await vite.ssrLoadModule(
    "/src/utils/badgeUtils.ts"
  );

  const {
    calculatePlayerLevel,
    getXPForLevel,
  } = await vite.ssrLoadModule(
    "/src/utils/levelUtils.ts"
  );

  console.log(
    "========================================"
  );

  console.log(
    "COMPLETIONIST BADGE PERFORMANCE BENCHMARK"
  );

  console.log(
    "========================================"
  );

  console.log(`Node.js: ${process.version}`);
  console.log(`Platform: ${process.platform}`);
  console.log(`Architecture: ${process.arch}`);

  console.log(
    `Iterations per scenario: ${ITERATIONS}`
  );

  const results = [];
  const summaries = new Map();

  let failed = 0;

  for (const scenario of SCENARIOS) {
    console.log(`\nSCENARIO: ${scenario.name}`);

    try {
      const statistics = {
        ...EMPTY_STATISTICS,
        ...scenario.metrics,
      };

      const level = calculatePlayerLevel(
        getXPForLevel(scenario.level)
      );

      const originalStatistics =
        JSON.stringify(statistics);

      const originalLevel =
        JSON.stringify(level);

      // Warm-up.
      for (let index = 0; index < 100; index++) {
        calculateBadgeSummary(
          statistics,
          level
        );
      }

      collectGarbage();

      const heapBefore = getHeapMB();

      const samples = [];

      let lastSummary = null;

      for (
        let index = 0;
        index < ITERATIONS;
        index++
      ) {
        const start = performance.now();

        const summary =
          calculateBadgeSummary(
            statistics,
            level
          );

        samples.push(
          performance.now() - start
        );

        validateSummary(
          summary,
          scenario.expectedBadges
        );

        lastSummary = summary;
      }

      collectGarbage();

      const heapAfter = getHeapMB();

      assert.equal(
        JSON.stringify(statistics),
        originalStatistics,
        "Statistics object was mutated"
      );

      assert.equal(
        JSON.stringify(level),
        originalLevel,
        "Level object was mutated"
      );

      summaries.set(
        scenario.name,
        lastSummary
      );

      const timing =
        timingStatistics(samples);

      const performancePassed =
        timing.median <= TARGET_MS;

      results.push({
        scenario: scenario.name,
        level: scenario.level,
        badges: `${lastSummary.unlocked}/40`,
        iterations: ITERATIONS,
        minMs: round(timing.min),
        avgMs: round(timing.average),
        medianMs: round(timing.median),
        p95Ms: round(timing.p95),
        maxMs: round(timing.max),
        heapDeltaMB: round(
          heapAfter - heapBefore,
          2
        ),
        correctness: "PASS",
        performance:
          performancePassed ? "PASS" : "WARN",
      });

      console.log(
        `[PASS] Badges: ${lastSummary.unlocked}/40`
      );

      console.log(
        "[PASS] Input data was not mutated"
      );

      console.log(
        `[${performancePassed ? "PASS" : "WARN"}] ` +
        `Median: ${round(timing.median)} ms`
      );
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
  }

  // ==========================================
  // BADGE CHANGE DETECTION
  // ==========================================

  console.log(
    "\n=== BADGE CHANGE DETECTION ==="
  );

  if (
    summaries.has("New Player") &&
    summaries.has("Maximum")
  ) {
    const empty = summaries.get("New Player");
    const maximum = summaries.get("Maximum");

    const detectionTests = [
      {
        name: "Unlocking all 40 badges",
        callback: () =>
          getNewlyUnlockedBadges(empty, maximum),
        expected: 40,
      },
      {
        name: "Losing all 40 badges",
        callback: () =>
          getLostBadges(maximum, empty),
        expected: 40,
      },
      {
        name: "Identical unlocked badges",
        callback: () =>
          getNewlyUnlockedBadges(maximum, maximum),
        expected: 0,
      },
      {
        name: "Identical lost badges",
        callback: () =>
          getLostBadges(maximum, maximum),
        expected: 0,
      },
      {
        name: "Empty badge summary",
        callback: () =>
          getNewlyUnlockedBadges(empty, empty),
        expected: 0,
      },
    ];

    const detectionResults = [];

    for (const test of detectionTests) {
      try {
        const samples = [];

        for (
          let index = 0;
          index < ITERATIONS;
          index++
        ) {
          const start = performance.now();

          const result = test.callback();

          samples.push(
            performance.now() - start
          );

          assert.equal(
            result.length,
            test.expected
          );
        }

        const timing =
          timingStatistics(samples);

        detectionResults.push({
          test: test.name,
          expected: test.expected,
          iterations: ITERATIONS,
          medianMs: round(timing.median),
          p95Ms: round(timing.p95),
          maxMs: round(timing.max),
          correctness: "PASS",
          performance:
            timing.median <= TARGET_MS
              ? "PASS"
              : "WARN",
        });

        console.log(`[PASS] ${test.name}`);
      } catch (error) {
        failed++;

        console.error(`[FAIL] ${test.name}`);
        console.error(error);

        detectionResults.push({
          test: test.name,
          correctness: "FAIL",
          performance: "NOT VERIFIED",
        });
      }
    }

    console.table(detectionResults);

    results.push(...detectionResults);
  } else {
    failed++;

    console.error(
      "[FAIL] Badge change detection prerequisites"
    );
  }

  // ==========================================
  // FINAL REPORT
  // ==========================================

  console.log(
    "\n========================================"
  );

  console.log(
    "FINAL BADGE PERFORMANCE REPORT"
  );

  console.log(
    "========================================"
  );

  console.table(
    results.filter(
      (result) => result.scenario
    )
  );

  const warnings = results.filter(
    (result) => result.performance === "WARN"
  ).length;

  const passed = results.filter(
    (result) => result.correctness === "PASS"
  ).length;

  console.log(
    `Correctness passed: ${passed}/10`
  );

  console.log(
    `Performance warnings: ${warnings}`
  );

  console.log(`Failed: ${failed}`);

  if (failed > 0) {
    console.error(
      "BADGE PERFORMANCE TESTS FAILED"
    );

    process.exitCode = 1;
  } else if (warnings > 0) {
    console.warn(
      "BADGE BENCHMARK COMPLETED WITH WARNINGS"
    );
  } else {
    console.log(
      "ALL BADGE PERFORMANCE TESTS PASSED"
    );
  }

  console.log(
    "========================================"
  );
} finally {
  await vite.close();
}
