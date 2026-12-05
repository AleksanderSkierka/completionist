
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

function statistics(extra = {}) {
  return {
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

    ...extra,
  };
}

try {
  const {
    calculateBadgeProgress,
    calculateBadgeSummary,
    getBadgeMetricValue,
    getBadgesByCategory,
    getUnlockedBadges,
    getLockedBadges,
    getNextBadge,
    getNextBadgeInCategory,
    getHighestUnlockedBadge,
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

  const {
    BADGE_DEFINITIONS,
    BADGE_CATEGORIES,
  } = await vite.ssrLoadModule(
    "/src/config/badgeConfig.ts"
  );

  const initialLevel =
    calculatePlayerLevel(0);

  function summary(extra = {}, level = 1) {
    return calculateBadgeSummary(
      statistics(extra),
      calculatePlayerLevel(
        getXPForLevel(level)
      )
    );
  }

  console.log("========================================");
  console.log("COMPLETIONIST SCORE - BADGE TEST");
  console.log("========================================");

  // ========================================================
  // INITIAL STATE
  // ========================================================

  test("Total number of badges = 40", () => {
    assert.equal(summary().total, 40);
  });

  test("Initial unlocked badges = 0", () => {
    assert.equal(summary().unlocked, 0);
  });

  test("Initial locked badges = 40", () => {
    assert.equal(summary().locked, 40);
  });

  test("Initial collection progress = 0%", () => {
    assert.equal(summary().percentage, 0);
  });

  test("Initial next badge exists", () => {
    assert.ok(summary().nextBadge);
  });

  test("Every badge has a unique ID", () => {
    const ids = BADGE_DEFINITIONS.map(
      (badge) => badge.id
    );

    assert.equal(
      new Set(ids).size,
      40
    );
  });

  // ========================================================
  // ALL 40 BADGE THRESHOLDS
  // ========================================================

  function progressAt(badge, value) {
    const stats =
      badge.metric === "level"
        ? statistics()
        : statistics({
            [badge.metric]: value,
          });

    const level =
      badge.metric === "level"
        ? calculatePlayerLevel(
            getXPForLevel(value)
          )
        : initialLevel;

    return calculateBadgeProgress(
      badge,
      stats,
      level
    );
  }

  for (const badge of BADGE_DEFINITIONS) {
    test(
      `${badge.id}: locked below threshold`,
      () => {
        const progress = progressAt(
          badge,
          badge.target - 1
        );

        assert.equal(
          progress.unlocked,
          false
        );

        assert.equal(
          progress.remaining,
          1
        );

        assert.ok(
          progress.percentage < 100
        );
      }
    );

    test(
      `${badge.id}: unlocked at threshold`,
      () => {
        const progress = progressAt(
          badge,
          badge.target
        );

        assert.equal(
          progress.unlocked,
          true
        );

        assert.equal(
          progress.percentage,
          100
        );

        assert.equal(
          progress.remaining,
          0
        );
      }
    );

    test(
      `${badge.id}: progress capped at 100%`,
      () => {
        const progress = progressAt(
          badge,
          badge.target + 100
        );

        assert.equal(
          progress.unlocked,
          true
        );

        assert.equal(
          progress.percentage,
          100
        );

        assert.equal(
          progress.remaining,
          0
        );

        assert.equal(
          progress.current,
          badge.target + 100
        );
      }
    );
  }

  // ========================================================
  // CATEGORY FILTERING
  // ========================================================

  for (const category of BADGE_CATEGORIES) {
    test(
      `${category.id}: exactly five ordered tiers`,
      () => {
        const badges =
          getBadgesByCategory(
            summary().badges,
            category.id
          );

        assert.equal(
          badges.length,
          5
        );

        assert.deepEqual(
          badges.map(
            (item) => item.badge.tier
          ),
          [1, 2, 3, 4, 5]
        );
      }
    );
  }

  // ========================================================
  // COLLECTION PROGRESS
  // ========================================================

  test("10 achievements unlock first Collector badge", () => {
    const result = summary({
      completedAchievements: 10,
    });

    assert.equal(result.unlocked, 1);
    assert.equal(result.percentage, 2.5);
  });

  test("135 achievements unlock three Collector badges", () => {
    const result = summary({
      completedAchievements: 135,
    });

    assert.equal(result.unlocked, 3);

    const next = getNextBadgeInCategory(
      result.badges,
      "achievement_collector"
    );

    assert.equal(next.badge.tier, 4);
    assert.equal(next.target, 500);
    assert.equal(next.remaining, 365);
    assert.equal(next.percentage, 27);
  });

  test("1000 achievements unlock all Collector tiers", () => {
    const result = summary({
      completedAchievements: 1000,
    });

    assert.equal(result.unlocked, 5);
  });

  test("Highest unlocked badge is tier III", () => {
    const result = summary({
      completedAchievements: 135,
    });

    const highest =
      getHighestUnlockedBadge(
        result.badges,
        "achievement_collector"
      );

    assert.equal(
      highest.badge.tier,
      3
    );
  });

  test("No highest badge for locked category", () => {
    assert.equal(
      getHighestUnlockedBadge(
        summary().badges,
        "achievement_collector"
      ),
      null
    );
  });

  test("Completed category has no next badge", () => {
    const result = summary({
      completedAchievements: 1000,
    });

    assert.equal(
      getNextBadgeInCategory(
        result.badges,
        "achievement_collector"
      ),
      null
    );
  });

  test("Unlocked and locked totals are consistent", () => {
    const result = summary({
      completedAchievements: 135,
      completedGames: 5,
    });

    assert.equal(
      result.unlocked + result.locked,
      result.total
    );

    assert.equal(
      getUnlockedBadges(result.badges).length,
      result.unlocked
    );

    assert.equal(
      getLockedBadges(result.badges).length,
      result.locked
    );
  });

  // ========================================================
  // NEXT BADGE
  // ========================================================

  test("Next badge has highest locked progress", () => {
    const result = summary({
      completedAchievements: 9,
      longestStreak: 2,
    });

    assert.equal(
      result.nextBadge.badge.id,
      "achievement_collector_1"
    );

    assert.equal(
      result.nextBadge.percentage,
      90
    );
  });

  test("Next badge calculation does not mutate list", () => {
    const result = summary({
      completedAchievements: 135,
    });

    const before = JSON.stringify(
      result.badges
    );

    getNextBadge(result.badges);

    assert.equal(
      JSON.stringify(result.badges),
      before
    );
  });

  test("Next badge selection is deterministic", () => {
    const first = summary();
    const second = summary();

    assert.equal(
      first.nextBadge.badge.id,
      second.nextBadge.badge.id
    );
  });

  // ========================================================
  // INVALID METRICS
  // ========================================================

  for (const value of [
    -10,
    NaN,
    Infinity,
    -Infinity,
  ]) {
    test(
      `Invalid metric ${String(value)} becomes zero`,
      () => {
        const result =
          getBadgeMetricValue(
            "completedAchievements",
            statistics({
              completedAchievements: value,
            }),
            initialLevel
          );

        assert.equal(result, 0);
      }
    );
  }

  test("Fractional metric is rounded down", () => {
    assert.equal(
      getBadgeMetricValue(
        "completedAchievements",
        statistics({
          completedAchievements: 9.9,
        }),
        initialLevel
      ),
      9
    );
  });

  // ========================================================
  // BADGE CHANGES
  // ========================================================

  test("Detect newly unlocked badge", () => {
    const previous = summary({
      completedAchievements: 9,
    });

    const current = summary({
      completedAchievements: 10,
    });

    const unlocked =
      getNewlyUnlockedBadges(
        previous,
        current
      );

    assert.equal(unlocked.length, 1);

    assert.equal(
      unlocked[0].badge.id,
      "achievement_collector_1"
    );
  });

  test("Detect multiple newly unlocked badges", () => {
    const previous = summary();

    const current = summary({
      completedAchievements: 100,
    });

    assert.equal(
      getNewlyUnlockedBadges(
        previous,
        current
      ).length,
      3
    );
  });

  test("Repeated calculation creates no new badges", () => {
    const first = summary({
      completedAchievements: 100,
    });

    const second = summary({
      completedAchievements: 100,
    });

    assert.equal(
      getNewlyUnlockedBadges(
        first,
        second
      ).length,
      0
    );
  });

  test("Lost achievement can revoke badge", () => {
    const previous = summary({
      completedAchievements: 10,
    });

    const current = summary({
      completedAchievements: 9,
    });

    const lost = getLostBadges(
      previous,
      current
    );

    assert.equal(lost.length, 1);

    assert.equal(
      lost[0].badge.id,
      "achievement_collector_1"
    );
  });

  test("Lost level can revoke Veteran badge", () => {
    const previous = summary({}, 10);
    const current = summary({}, 9);

    const lost = getLostBadges(
      previous,
      current
    );

    assert.equal(lost.length, 1);

    assert.equal(
      lost[0].badge.id,
      "veteran_1"
    );
  });

  test("Unchanged state loses no badges", () => {
    const result = summary({
      completedAchievements: 100,
    });

    assert.equal(
      getLostBadges(
        result,
        result
      ).length,
      0
    );
  });

  // ========================================================
  // STREAK BADGES
  // ========================================================

  test("On Fire uses longest streak", () => {
    const result = summary({
      currentStreak: 0,
      longestStreak: 14,
    });

    const badges =
      getBadgesByCategory(
        result.unlockedBadges,
        "on_fire"
      );

    assert.equal(badges.length, 3);
  });

  test("Ending current streak does not revoke On Fire", () => {
    const previous = summary({
      currentStreak: 7,
      longestStreak: 7,
    });

    const current = summary({
      currentStreak: 0,
      longestStreak: 7,
    });

    assert.equal(
      getLostBadges(
        previous,
        current
      ).length,
      0
    );
  });

  // ========================================================
  // COMPLETE COLLECTION
  // ========================================================

  const complete = summary(
    {
      completedAchievements: 1000,
      completedGames: 50,
      legendaryAchievements: 50,
      longestStreak: 100,
      completedRoadmaps: 50,
      completedDlc: 50,
      gamesWithCompletedAchievements: 100,
    },
    100
  );

  test("All 40 badges can be unlocked", () => {
    assert.equal(complete.unlocked, 40);
  });

  test("Complete collection has no locked badges", () => {
    assert.equal(complete.locked, 0);
  });

  test("Complete collection progress = 100%", () => {
    assert.equal(complete.percentage, 100);
  });

  test("Complete collection has no next badge", () => {
    assert.equal(complete.nextBadge, null);
  });

  test("All unlocked badges have 100% progress", () => {
    assert.ok(
      complete.badges.every(
        (item) =>
          item.unlocked &&
          item.percentage === 100
      )
    );
  });

  console.log("----------------------------------------");
  console.log(`RESULT: ${passed}/${passed + failed}`);
  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log("ALL BADGE TESTS PASSED");
  } else {
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
