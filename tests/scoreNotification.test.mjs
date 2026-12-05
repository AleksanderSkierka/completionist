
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

function section(name) {
  console.log(`\n=== ${name} ===`);
}

try {
  const {
    detectScoreNotifications,
    enqueueScoreNotifications,
    removeScoreNotification,
    getVisibleScoreNotifications,
    getNotificationDuration,
  } = await vite.ssrLoadModule(
    "/src/utils/scoreNotificationUtils.ts"
  );

  const {
    SCORE_NOTIFICATION_CONFIG,
  } = await vite.ssrLoadModule(
    "/src/config/notificationConfig.ts"
  );

  const {
    calculateCompletionistScore,
  } = await vite.ssrLoadModule(
    "/src/utils/completionistScoreUtils.ts"
  );

  const {
    calculatePlayerLevel,
    getXPForLevel,
  } = await vite.ssrLoadModule(
    "/src/utils/levelUtils.ts"
  );

  const {
    calculateBadgeSummary,
  } = await vite.ssrLoadModule(
    "/src/utils/badgeUtils.ts"
  );

  const NOW = new Date(
    "2026-12-05T12:00:00.000Z"
  );

  const emptyScore =
    calculateCompletionistScore(
      [],
      {},
      NOW
    );

  // ==========================================
  // TEST FIXTURES
  // ==========================================

  function makeScore(xp = 0, metrics = {}) {
    const level = calculatePlayerLevel(xp);

    const statistics = {
      ...emptyScore.statistics,
      ...metrics,
    };

    return {
      ...emptyScore,

      totalXP: xp,

      level,

      statistics,

      breakdown: {
        ...emptyScore.breakdown,
        achievementXP: xp,
        bonusXP: 0,
        totalXP: xp,
      },

      badges: calculateBadgeSummary(
        statistics,
        level
      ),
    };
  }

  function detect(previous, current) {
    return detectScoreNotifications(
      previous,
      current,
      "test-batch",
      NOW
    );
  }

  function byType(notifications, type) {
    return notifications.filter(
      (notification) =>
        notification.type === type
    );
  }

  function makeNotification(
    id,
    type = "xp_gained"
  ) {
    return {
      id,
      type,
      title: `Notification ${id}`,
      description: "Test notification",
      createdAt: NOW.toISOString(),
    };
  }

  function makeQueue(count, prefix = "item") {
    return Array.from(
      { length: count },
      (_, index) =>
        makeNotification(
          `${prefix}-${index + 1}`
        )
    );
  }

  // ==========================================
  // A. INITIAL STATE
  // ==========================================

  section("A. Initial state");

  test("Initial empty score produces no notifications", () => {
    assert.deepEqual(
      detect(null, makeScore(0)),
      []
    );
  });

  test("Initial existing score produces no historical notifications", () => {
    assert.deepEqual(
      detect(null, makeScore(55510)),
      []
    );
  });

  test("Initial unlocked badges produce no notifications", () => {
    assert.deepEqual(
      detect(
        null,
        makeScore(10000, {
          completedAchievements: 1000,
          completedGames: 50,
        })
      ),
      []
    );
  });

  test("Identical score produces no notifications", () => {
    const score = makeScore(500);

    assert.deepEqual(
      detect(score, score),
      []
    );
  });

  test("Equivalent score objects produce no notifications", () => {
    assert.deepEqual(
      detect(
        makeScore(500),
        makeScore(500)
      ),
      []
    );
  });

  // ==========================================
  // B. XP NOTIFICATIONS
  // ==========================================

  section("B. XP notifications");

  for (const xp of [10, 25, 50, 100, 250]) {
    test(`Correct XP notification: +${xp}`, () => {
      const notifications = detect(
        makeScore(0),
        makeScore(xp)
      );

      const result = byType(
        notifications,
        "xp_gained"
      );

      assert.equal(result.length, 1);
      assert.equal(result[0].xp, xp);
    });
  }

  test("XP notification uses delta, not total XP", () => {
    const result = byType(
      detect(
        makeScore(1000),
        makeScore(1250)
      ),
      "xp_gained"
    );

    assert.equal(result[0].xp, 250);
  });

  test("XP decrease produces no notifications", () => {
    assert.deepEqual(
      detect(
        makeScore(1000),
        makeScore(750)
      ),
      []
    );
  });

  test("Removing all XP produces no notifications", () => {
    assert.deepEqual(
      detect(
        makeScore(10000),
        makeScore(0)
      ),
      []
    );
  });

  test("Unchanged XP produces no XP notification", () => {
    const result = byType(
      detect(
        makeScore(250),
        makeScore(250)
      ),
      "xp_gained"
    );

    assert.equal(result.length, 0);
  });

  test("Large XP increase produces one XP notification", () => {
    const result = byType(
      detect(
        makeScore(1000),
        makeScore(100000)
      ),
      "xp_gained"
    );

    assert.equal(result.length, 1);
    assert.equal(result[0].xp, 99000);
  });

  test("XP notification contains correct ID", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(10)
      ),
      "xp_gained"
    );

    assert.equal(
      result[0].id,
      "test-batch-xp"
    );
  });

  test("XP notification contains correct timestamp", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(10)
      ),
      "xp_gained"
    );

    assert.equal(
      result[0].createdAt,
      NOW.toISOString()
    );
  });

  test("XP notification contains correct title", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(250)
      ),
      "xp_gained"
    );

    assert.equal(
      result[0].title,
      "+250 XP"
    );
  });

  // ==========================================
  // C. LEVEL NOTIFICATIONS
  // ==========================================

  section("C. Level notifications");

  test("Reaching level 2 generates level notification", () => {
    const result = byType(
      detect(
        makeScore(99),
        makeScore(100)
      ),
      "level_up"
    );

    assert.equal(result.length, 1);
    assert.equal(result[0].level, 2);
  });

  test("XP increase within same level does not generate level notification", () => {
    const result = byType(
      detect(
        makeScore(10),
        makeScore(90)
      ),
      "level_up"
    );

    assert.equal(result.length, 0);
  });

  test("Level decrease does not generate level notification", () => {
    const result = byType(
      detect(
        makeScore(100),
        makeScore(99)
      ),
      "level_up"
    );

    assert.equal(result.length, 0);
  });

  test("Multiple level increases produce one notification", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(getXPForLevel(20))
      ),
      "level_up"
    );

    assert.equal(result.length, 1);
    assert.equal(result[0].level, 20);
  });

  test("Level notification contains correct ID", () => {
    const result = byType(
      detect(
        makeScore(99),
        makeScore(100)
      ),
      "level_up"
    );

    assert.equal(
      result[0].id,
      "test-batch-level"
    );
  });

  test("Level notification contains current rank", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(getXPForLevel(5))
      ),
      "level_up"
    );

    assert.equal(
      result[0].rank.id,
      "explorer"
    );
  });

  for (const level of [5, 10, 20, 35, 50, 75, 100]) {
    test(`Level threshold ${level} generates notification`, () => {
      const threshold =
        getXPForLevel(level);

      const result = byType(
        detect(
          makeScore(threshold - 1),
          makeScore(threshold)
        ),
        "level_up"
      );

      assert.equal(result.length, 1);
      assert.equal(result[0].level, level);
    });
  }

  // ==========================================
  // D. RANK NOTIFICATIONS
  // ==========================================

  section("D. Rank notifications");

  const rankThresholds = [
    [5, "explorer"],
    [10, "collector"],
    [20, "achievement_hunter"],
    [35, "elite_hunter"],
    [50, "completion_master"],
    [75, "grandmaster"],
    [100, "completionist_legend"],
  ];

  for (const [level, rankId] of rankThresholds) {
    test(`Unlocking rank: ${rankId}`, () => {
      const threshold =
        getXPForLevel(level);

      const result = byType(
        detect(
          makeScore(threshold - 1),
          makeScore(threshold)
        ),
        "rank_up"
      );

      assert.equal(result.length, 1);
      assert.equal(
        result[0].rank.id,
        rankId
      );
    });
  }

  test("Level increase within same rank does not generate rank notification", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(100)
      ),
      "rank_up"
    );

    assert.equal(result.length, 0);
  });

  test("Rank decrease does not generate notification", () => {
    const result = byType(
      detect(
        makeScore(getXPForLevel(5)),
        makeScore(0)
      ),
      "rank_up"
    );

    assert.equal(result.length, 0);
  });

  test("Skipping multiple ranks produces one final rank notification", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(getXPForLevel(100))
      ),
      "rank_up"
    );

    assert.equal(result.length, 1);

    assert.equal(
      result[0].rank.id,
      "completionist_legend"
    );
  });

  // ==========================================
  // E. BADGE NOTIFICATIONS
  // ==========================================

  section("E. Badge notifications");

  const badgeCases = [
    [
      "completedAchievements",
      10,
      "achievement_collector_1",
    ],
    [
      "completedGames",
      1,
      "perfectionist_1",
    ],
    [
      "legendaryAchievements",
      1,
      "legend_hunter_1",
    ],
    [
      "longestStreak",
      3,
      "on_fire_1",
    ],
    [
      "completedRoadmaps",
      1,
      "roadmap_master_1",
    ],
    [
      "completedDlc",
      1,
      "dlc_conqueror_1",
    ],
    [
      "gamesWithCompletedAchievements",
      5,
      "game_explorer_1",
    ],
  ];

  for (const [metric, value, badgeId] of badgeCases) {
    test(`Unlocking badge: ${badgeId}`, () => {
      const result = byType(
        detect(
          makeScore(0),
          makeScore(0, {
            [metric]: value,
          })
        ),
        "badge_unlocked"
      );

      assert.equal(result.length, 1);

      assert.equal(
        result[0].badge.id,
        badgeId
      );
    });
  }

  test("Unlocking Veteran I at level 10", () => {
    const threshold =
      getXPForLevel(10);

    const result = byType(
      detect(
        makeScore(threshold - 1),
        makeScore(threshold)
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 1);

    assert.equal(
      result[0].badge.id,
      "veteran_1"
    );
  });

  test("Existing badge is not notified again", () => {
    const result = byType(
      detect(
        makeScore(0, {
          completedAchievements: 10,
        }),
        makeScore(0, {
          completedAchievements: 11,
        })
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 0);
  });

  test("Losing a badge produces no notification", () => {
    const result = byType(
      detect(
        makeScore(0, {
          completedAchievements: 10,
        }),
        makeScore(0, {
          completedAchievements: 9,
        })
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 0);
  });

  test("Re-unlocking a lost badge produces notification", () => {
    const result = byType(
      detect(
        makeScore(0, {
          completedAchievements: 9,
        }),
        makeScore(0, {
          completedAchievements: 10,
        })
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 1);
  });

  test("Multiple badges produce one grouped notification", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(0, {
          completedAchievements: 100,
        })
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 1);

    assert.equal(
      result[0].title,
      "Nowe odznaki: 3"
    );
  });

  test("Grouped notification lists unlocked badges", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(0, {
          completedAchievements: 100,
        })
      ),
      "badge_unlocked"
    );

    assert.ok(
      result[0].description.includes(
        "Achievement Collector I"
      )
    );

    assert.ok(
      result[0].description.includes(
        "Achievement Collector II"
      )
    );

    assert.ok(
      result[0].description.includes(
        "Achievement Collector III"
      )
    );
  });

  test("Single badge notification includes badge definition", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(0, {
          completedGames: 1,
        })
      ),
      "badge_unlocked"
    );

    assert.ok(result[0].badge);
    assert.ok(result[0].badge.color);
    assert.ok(result[0].badge.description);
  });

  test("All 40 badges generate one grouped notification", () => {
    const result = byType(
      detect(
        makeScore(0),
        makeScore(
          getXPForLevel(100),
          {
            completedAchievements: 1000,
            completedGames: 50,
            legendaryAchievements: 50,
            longestStreak: 100,
            completedRoadmaps: 50,
            completedDlc: 50,
            gamesWithCompletedAchievements: 100,
          }
        )
      ),
      "badge_unlocked"
    );

    assert.equal(result.length, 1);

    assert.equal(
      result[0].title,
      "Nowe odznaki: 40"
    );
  });

  // ==========================================
  // F. COMBINED EVENTS
  // ==========================================

  section("F. Combined events");

  test("XP, level, rank and badge can be detected together", () => {
    const threshold =
      getXPForLevel(5);

    const result = detect(
      makeScore(threshold - 10, {
        completedAchievements: 9,
      }),
      makeScore(threshold, {
        completedAchievements: 10,
      })
    );

    assert.equal(result.length, 4);

    assert.deepEqual(
      result.map((item) => item.type),
      [
        "xp_gained",
        "level_up",
        "rank_up",
        "badge_unlocked",
      ]
    );
  });

  test("Combined events have unique IDs", () => {
    const result = detect(
      makeScore(0),
      makeScore(getXPForLevel(100), {
        completedAchievements: 1000,
      })
    );

    assert.equal(
      new Set(
        result.map((item) => item.id)
      ).size,
      result.length
    );
  });

  test("Different batches have different IDs", () => {
    const previous = makeScore(0);
    const current = makeScore(250);

    const first =
      detectScoreNotifications(
        previous,
        current,
        "batch-1",
        NOW
      );

    const second =
      detectScoreNotifications(
        previous,
        current,
        "batch-2",
        NOW
      );

    const ids = [
      ...first,
      ...second,
    ].map((item) => item.id);

    assert.equal(
      new Set(ids).size,
      ids.length
    );
  });

  test("Detection does not mutate score objects", () => {
    const previous = makeScore(100);
    const current = makeScore(1000);

    const beforePrevious =
      JSON.stringify(previous);

    const beforeCurrent =
      JSON.stringify(current);

    detect(previous, current);

    assert.equal(
      JSON.stringify(previous),
      beforePrevious
    );

    assert.equal(
      JSON.stringify(current),
      beforeCurrent
    );
  });

  test("Detection is deterministic for same input", () => {
    const previous = makeScore(0);
    const current = makeScore(1000);

    assert.deepEqual(
      detect(previous, current),
      detect(previous, current)
    );
  });

  // ==========================================
  // G. NOTIFICATION QUEUE
  // ==========================================

  section("G. Notification queue");

  test("Empty queue accepts first notification", () => {
    const item = makeNotification("1");

    assert.deepEqual(
      enqueueScoreNotifications([], [item]),
      [item]
    );
  });

  test("Queue preserves insertion order", () => {
    const first = makeNotification("1");
    const second = makeNotification("2");
    const third = makeNotification("3");

    const result =
      enqueueScoreNotifications(
        [first],
        [second, third]
      );

    assert.deepEqual(
      result.map((item) => item.id),
      ["1", "2", "3"]
    );
  });

  test("Queue rejects existing notification ID", () => {
    const item = makeNotification("1");

    const result =
      enqueueScoreNotifications(
        [item],
        [item]
      );

    assert.equal(result.length, 1);
  });

  test("Queue rejects duplicate incoming IDs", () => {
    const item = makeNotification("1");

    const result =
      enqueueScoreNotifications(
        [],
        [item, item, item]
      );

    assert.equal(result.length, 1);
  });

  test("Empty incoming array preserves queue content", () => {
    const queue = makeQueue(3);

    assert.deepEqual(
      enqueueScoreNotifications(queue, []),
      queue
    );
  });

  test("Queue does not mutate original array", () => {
    const queue = makeQueue(3);

    const original =
      JSON.stringify(queue);

    enqueueScoreNotifications(
      queue,
      makeQueue(5, "new")
    );

    assert.equal(
      JSON.stringify(queue),
      original
    );
  });

  test("Queue accepts exactly 15 notifications", () => {
    const result =
      enqueueScoreNotifications(
        [],
        makeQueue(15)
      );

    assert.equal(result.length, 15);
  });

  test("Queue never exceeds configured limit", () => {
    const result =
      enqueueScoreNotifications(
        [],
        makeQueue(100)
      );

    const limit =
      SCORE_NOTIFICATION_CONFIG.maxVisible +
      SCORE_NOTIFICATION_CONFIG.maxQueued;

    assert.equal(result.length, limit);
  });

  test("Queue overflow preserves visible notifications", () => {
    const queue = makeQueue(3);

    const result =
      enqueueScoreNotifications(
        queue,
        makeQueue(30, "new")
      );

    assert.deepEqual(
      result.slice(0, 3),
      queue
    );
  });

  test("Queue overflow preserves newest pending notifications", () => {
    const incoming =
      makeQueue(30, "new");

    const result =
      enqueueScoreNotifications(
        makeQueue(3),
        incoming
      );

    assert.deepEqual(
      result.slice(3),
      incoming.slice(-12)
    );
  });

  test("Queue remains unique after overflow", () => {
    const result =
      enqueueScoreNotifications(
        makeQueue(10),
        [
          ...makeQueue(10),
          ...makeQueue(30, "new"),
        ]
      );

    assert.equal(
      new Set(
        result.map((item) => item.id)
      ).size,
      result.length
    );
  });

  // ==========================================
  // H. VISIBLE NOTIFICATIONS
  // ==========================================

  section("H. Visible notifications");

  test("Empty queue has no visible notifications", () => {
    assert.deepEqual(
      getVisibleScoreNotifications([]),
      []
    );
  });

  test("One queued notification is visible", () => {
    assert.equal(
      getVisibleScoreNotifications(
        makeQueue(1)
      ).length,
      1
    );
  });

  test("Two queued notifications are visible", () => {
    assert.equal(
      getVisibleScoreNotifications(
        makeQueue(2)
      ).length,
      2
    );
  });

  test("Maximum three notifications are visible", () => {
    assert.equal(
      getVisibleScoreNotifications(
        makeQueue(15)
      ).length,
      3
    );
  });

  test("Visible notifications preserve queue order", () => {
    const queue = makeQueue(10);

    assert.deepEqual(
      getVisibleScoreNotifications(queue),
      queue.slice(0, 3)
    );
  });

  test("Reading visible notifications does not mutate queue", () => {
    const queue = makeQueue(10);

    getVisibleScoreNotifications(queue);

    assert.equal(queue.length, 10);
  });

  // ==========================================
  // I. DISMISS NOTIFICATIONS
  // ==========================================

  section("I. Dismiss notifications");

  test("Dismiss removes selected notification", () => {
    const result =
      removeScoreNotification(
        makeQueue(3),
        "item-2"
      );

    assert.deepEqual(
      result.map((item) => item.id),
      ["item-1", "item-3"]
    );
  });

  test("Dismiss unknown ID preserves queue", () => {
    const queue = makeQueue(3);

    assert.deepEqual(
      removeScoreNotification(
        queue,
        "unknown"
      ),
      queue
    );
  });

  test("Dismiss on empty queue returns empty array", () => {
    assert.deepEqual(
      removeScoreNotification(
        [],
        "unknown"
      ),
      []
    );
  });

  test("Dismiss does not mutate original queue", () => {
    const queue = makeQueue(3);

    removeScoreNotification(
      queue,
      "item-1"
    );

    assert.equal(queue.length, 3);
  });

  test("Dismiss promotes next pending notification", () => {
    const queue =
      removeScoreNotification(
        makeQueue(5),
        "item-1"
      );

    const visible =
      getVisibleScoreNotifications(queue);

    assert.deepEqual(
      visible.map((item) => item.id),
      ["item-2", "item-3", "item-4"]
    );
  });

  test("Dismissing all notifications empties queue", () => {
    let queue = makeQueue(5);

    for (const item of [...queue]) {
      queue = removeScoreNotification(
        queue,
        item.id
      );
    }

    assert.deepEqual(queue, []);
  });

  // ==========================================
  // J. CONFIGURATION
  // ==========================================

  section("J. Configuration");

  const durations = [
    ["xp_gained", 3000],
    ["level_up", 5000],
    ["rank_up", 6000],
    ["badge_unlocked", 6000],
  ];

  for (const [type, duration] of durations) {
    test(`Correct duration for ${type}`, () => {
      assert.equal(
        getNotificationDuration(type),
        duration
      );
    });
  }

  test("Debounce window equals 800 ms", () => {
    assert.equal(
      SCORE_NOTIFICATION_CONFIG.debounceMs,
      800
    );
  });

  test("Maximum visible notifications equals 3", () => {
    assert.equal(
      SCORE_NOTIFICATION_CONFIG.maxVisible,
      3
    );
  });

  test("Maximum pending notifications equals 12", () => {
    assert.equal(
      SCORE_NOTIFICATION_CONFIG.maxQueued,
      12
    );
  });

  for (const [type] of durations) {
    test(`Valid notification color: ${type}`, () => {
      assert.match(
        SCORE_NOTIFICATION_CONFIG.colors[type],
        /^#[0-9a-f]{6}$/i
      );
    });
  }

  // ==========================================
  // FINAL RESULT
  // ==========================================

  console.log(
    "\n========================================"
  );

  console.log(
    `RESULT: ${passed}/${passed + failed}`
  );

  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log(
      "ALL SCORE NOTIFICATION TESTS PASSED"
    );
  } else {
    console.error(
      "SCORE NOTIFICATION TESTS FAILED"
    );

    process.exitCode = 1;
  }

  console.log(
    "========================================"
  );
} finally {
  await vite.close();
}
