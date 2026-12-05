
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
  percent,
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

function game(
  id,
  achievements = [],
  extra = {}
) {
  return {
    id,
    title: `Game ${id}`,
    platform: "Steam",
    coverUrl: "",
    description: "",
    addedAt: "2026-01-01T12:00:00Z",
    achievements,
    ...extra,
  };
}

function roadmap(...stages) {
  return {
    updatedAt: "2026-01-01T12:00:00Z",

    stages: stages.map(
      (achievementIds, index) => ({
        id: `stage-${index}`,
        title: `Stage ${index}`,
        description: "",
        priority: "normal",
        achievementIds,
        createdAt: "2026-01-01T12:00:00Z",
        updatedAt: "2026-01-01T12:00:00Z",
      })
    ),
  };
}

try {
  const {
    getScoreRarity,
    getAchievementXPValue,
    getAchievementXP,
    isScoreRoadmapCompleted,
    calculateGameScore,
    calculateScoreData,
  } = await vite.ssrLoadModule(
    "/src/utils/scoreUtils.ts"
  );

  console.log("========================================");
  console.log("COMPLETIONIST SCORE - ENGINE TEST");
  console.log("========================================");

  // ========================================================
  // RARITY AND ACHIEVEMENT XP
  // ========================================================

  const rarityCases = [
    [100, "common", 10],
    [50, "common", 10],
    [49.99, "uncommon", 25],
    [25, "uncommon", 25],
    [24.99, "rare", 50],
    [10, "rare", 50],
    [9.99, "very_rare", 100],
    [1, "very_rare", 100],
    [0.99, "legendary", 250],
    [0, "legendary", 250],
    [null, "unknown", 10],
    [undefined, "unknown", 10],
    [-1, "unknown", 10],
    [101, "unknown", 10],
    [NaN, "unknown", 10],
    [Infinity, "unknown", 10],
    ["10", "unknown", 10],
  ];

  for (const [
    percent,
    expectedRarity,
    expectedXP,
  ] of rarityCases) {
    test(
      `Rarity ${String(percent)} = ${expectedRarity}, ${expectedXP} XP`,
      () => {
        const item = achievement("a", percent);

        assert.equal(
          getScoreRarity(item),
          expectedRarity
        );

        assert.equal(
          getAchievementXP(item),
          expectedXP
        );
      }
    );
  }

  test("Incomplete achievement = 0 XP", () => {
    assert.equal(
      getAchievementXP(
        achievement("a", 0.5, false)
      ),
      0
    );
  });

  test("Incomplete achievement retains XP value", () => {
    assert.equal(
      getAchievementXPValue(
        achievement("a", 0.5, false)
      ),
      250
    );
  });

  // ========================================================
  // GAME SCORE
  // ========================================================

  test("Empty game = 0 XP", () => {
    const score = calculateGameScore(game("g"));

    assert.equal(score.totalXP, 0);
    assert.equal(score.fullGameCompleted, false);
    assert.equal(score.baseGameCompleted, false);
  });

  test("Incomplete game receives no completion bonus", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50),
        achievement("b", 10, false),
      ])
    );

    assert.equal(score.achievementXP, 10);
    assert.equal(score.bonusXP, 0);
    assert.equal(score.totalXP, 10);
  });

  test("Completed base game = 500 bonus XP", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50),
      ])
    );

    assert.equal(score.achievementXP, 10);
    assert.equal(score.bonusXP, 500);
    assert.equal(score.totalXP, 510);
  });

  test("Base game completed, DLC incomplete", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50),
        achievement("b", 10, false, {
          dlc: "Expansion",
        }),
      ])
    );

    assert.equal(score.baseGameCompleted, true);
    assert.equal(score.fullGameCompleted, false);
    assert.equal(score.bonusXP, 250);
    assert.equal(score.totalXP, 260);
  });

  test("Completed DLC = 100 bonus XP", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50, false),
        achievement("b", 10, true, {
          dlc: "Expansion",
        }),
      ])
    );

    assert.equal(score.completedDlc, 1);
    assert.equal(score.bonusXP, 100);
    assert.equal(score.totalXP, 150);
  });

  test("Full game with DLC = 600 bonus XP", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50),
        achievement("b", 10, true, {
          dlc: "Expansion",
        }),
      ])
    );

    assert.equal(score.achievementXP, 60);
    assert.equal(score.bonusXP, 600);
    assert.equal(score.totalXP, 660);
  });

  test("Multiple completed DLC", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50),
        achievement("b", 10, true, {
          dlc: "Expansion A",
        }),
        achievement("c", 10, true, {
          dlc: "Expansion B",
        }),
      ])
    );

    assert.equal(score.completedDlc, 2);
    assert.equal(score.bonusXP, 700);
  });

  test("DLC names are normalized", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50, true, {
          dlc: "Expansion",
        }),
        achievement("b", 50, true, {
          dlc: " expansion ",
        }),
      ])
    );

    assert.equal(score.totalDlc, 1);
    assert.equal(score.completedDlc, 1);
    assert.equal(score.baseGameCompleted, false);
    assert.equal(score.bonusXP, 350);
  });

  test("DLC with remaining achievements is incomplete", () => {
    const score = calculateGameScore(
      game("g", [
        achievement("a", 50, true, {
          dlc: "Expansion",
        }),
        achievement("b", 50, false, {
          dlc: "Expansion",
        }),
      ])
    );

    assert.equal(score.completedDlc, 0);
    assert.equal(score.bonusXP, 0);
  });

  // ========================================================
  // ROADMAPS
  // ========================================================

  const roadmapGame = game("roadmap-game", [
    achievement("a", 50),
    achievement("b", 10),
    achievement("c", 1, false),
  ]);

  test("Missing roadmap is not completed", () => {
    assert.equal(
      isScoreRoadmapCompleted(roadmapGame),
      false
    );
  });

  test("Empty roadmap is not completed", () => {
    assert.equal(
      isScoreRoadmapCompleted(
        roadmapGame,
        roadmap()
      ),
      false
    );
  });

  test("Empty stage is not completed", () => {
    assert.equal(
      isScoreRoadmapCompleted(
        roadmapGame,
        roadmap(["a"], [])
      ),
      false
    );
  });

  test("Completed roadmap = 100 bonus XP", () => {
    const score = calculateGameScore(
      roadmapGame,
      roadmap(["a"], ["b"])
    );

    assert.equal(score.roadmapCompleted, true);
    assert.equal(score.bonusXP, 100);
    assert.equal(score.totalXP, 160);
  });

  test("Incomplete roadmap receives no bonus", () => {
    const score = calculateGameScore(
      roadmapGame,
      roadmap(["a", "c"])
    );

    assert.equal(score.roadmapCompleted, false);
    assert.equal(score.bonusXP, 0);
  });

  test("Missing achievement ID blocks roadmap bonus", () => {
    assert.equal(
      isScoreRoadmapCompleted(
        roadmapGame,
        roadmap(["a", "missing"])
      ),
      false
    );
  });

  test("Repeated achievement ID is handled correctly", () => {
    assert.equal(
      isScoreRoadmapCompleted(
        roadmapGame,
        roadmap(["a", "a"], ["a", "b"])
      ),
      true
    );
  });

  // ========================================================
  // LIBRARY SCORE
  // ========================================================

  test("Empty library = 0 XP", () => {
    const result = calculateScoreData([]);

    assert.equal(result.totalXP, 0);
    assert.equal(result.statistics.totalGames, 0);
    assert.equal(result.games.length, 0);
  });

  test("Same DLC name in different games", () => {
    const games = [
      game("g1", [
        achievement("a", 50, true, {
          dlc: "Expansion",
        }),
      ]),
      game("g2", [
        achievement("a", 50, true, {
          dlc: "Expansion",
        }),
      ]),
    ];

    const result = calculateScoreData(games);

    assert.equal(
      result.statistics.completedDlc,
      2
    );

    assert.equal(result.totalXP, 720);
  });

  test("Library score equals sum of game scores", () => {
    const result = calculateScoreData([
      game("g1", [
        achievement("a", 50),
      ]),
      game("g2", [
        achievement("a", 0.5),
      ]),
    ]);

    const sum = result.games.reduce(
      (total, item) => total + item.totalXP,
      0
    );

    assert.equal(result.totalXP, sum);
    assert.equal(result.totalXP, 1260);
  });

  test("Repeated calculation does not accumulate XP", () => {
    const games = [
      game("g", [
        achievement("a", 50),
      ]),
    ];

    const first = calculateScoreData(games);
    const second = calculateScoreData(games);

    assert.equal(first.totalXP, second.totalXP);
    assert.equal(second.totalXP, 510);
  });

  test("Unchecking achievement removes XP", () => {
    const games = [
      game("g", [
        achievement("a", 50),
      ]),
    ];

    const first = calculateScoreData(games);

    const updated = [
      game("g", [
        achievement("a", 50, false),
      ]),
    ];

    const second = calculateScoreData(updated);

    assert.equal(first.totalXP, 510);
    assert.equal(second.totalXP, 0);
  });

  test("Removing game removes its XP", () => {
    const first = calculateScoreData([
      game("g", [
        achievement("a", 50),
      ]),
    ]);

    const second = calculateScoreData([]);

    assert.equal(first.totalXP, 510);
    assert.equal(second.totalXP, 0);
  });

  test("Engine does not modify input data", () => {
    const games = [
      game("g", [
        achievement("a", 50),
      ]),
    ];

    const before = JSON.stringify(games);

    calculateScoreData(games);

    assert.equal(
      JSON.stringify(games),
      before
    );
  });

  test("Roadmap map is included in library score", () => {
    const result = calculateScoreData(
      [roadmapGame],
      {
        [roadmapGame.id]: roadmap(["a"], ["b"]),
      }
    );

    assert.equal(result.totalXP, 160);

    assert.equal(
      result.statistics.completedRoadmaps,
      1
    );
  });

  // ========================================================
  // STATISTICS
  // ========================================================

  test("Steam confirmed and unconfirmed achievements are separated", () => {
    const result = calculateScoreData([
      game("g", [
        achievement("a", 50, true, {
          steamCompleted: true,
        }),
        achievement("b", null),
        achievement("c", 10, false, {
          steamCompleted: true,
        }),
      ]),
    ]);

    assert.equal(
      result.statistics.steamConfirmedAchievements,
      1
    );

    assert.equal(
      result.statistics.steamUnconfirmedAchievements,
      1
    );

    assert.equal(
      result.statistics.completedAchievements,
      2
    );
  });

  test("Legendary achievements count", () => {
    const result = calculateScoreData([
      game("g", [
        achievement("a", 0.5),
        achievement("b", 0),
        achievement("c", 0.5, false),
      ]),
    ]);

    assert.equal(
      result.statistics.legendaryAchievements,
      2
    );
  });

  test("Games with completed achievements", () => {
    const result = calculateScoreData([
      game("g1", [
        achievement("a", 50),
      ]),
      game("g2", [
        achievement("a", 50, false),
      ]),
      game("g3"),
    ]);

    assert.equal(
      result.statistics.gamesWithCompletedAchievements,
      1
    );
  });

  test("Three consecutive active days", () => {
    const result = calculateScoreData(
      [
        game("g", [
          achievement("a", 50, true, {
            completedAt: new Date(
              2026, 0, 1, 12
            ).toISOString(),
          }),
          achievement("b", 50, true, {
            completedAt: new Date(
              2026, 0, 2, 12
            ).toISOString(),
          }),
          achievement("c", 50, true, {
            completedAt: new Date(
              2026, 0, 3, 12
            ).toISOString(),
          }),
        ]),
      ],
      {},
      new Date(2026, 0, 3, 18)
    );

    assert.equal(result.statistics.currentStreak, 3);
    assert.equal(result.statistics.longestStreak, 3);
    assert.equal(result.statistics.activeDays, 3);
  });

  test("Missing completion date does not block XP", () => {
    const result = calculateScoreData([
      game("g", [
        achievement("a", 50),
      ]),
    ]);

    assert.equal(result.totalXP, 510);
    assert.equal(result.statistics.activeDays, 0);
  });

  test("Future dates do not increase activity streak", () => {
    const result = calculateScoreData(
      [
        game("g", [
          achievement("a", 50, true, {
            completedAt: new Date(
              2026, 0, 5, 12
            ).toISOString(),
          }),
        ]),
      ],
      {},
      new Date(2026, 0, 3, 18)
    );

    assert.equal(result.statistics.activeDays, 0);
    assert.equal(result.statistics.longestStreak, 0);
  });


  // ========================================================
  // ACTIVITY AND STEAM REGRESSION TESTS
  // ========================================================

  test("Future time on the same day is excluded", () => {
    const result = calculateScoreData(
      [
        game("g", [
          achievement("a", 50, true, {
            completedAt: new Date(
              2026, 0, 3, 18
            ).toISOString(),
          }),
        ]),
      ],
      {},
      new Date(2026, 0, 3, 12)
    );

    assert.equal(result.statistics.activeDays, 0);
    assert.equal(result.statistics.currentStreak, 0);
    assert.equal(result.totalXP, 510);
  });

  test("Exact reference timestamp is included", () => {
    const now = new Date(2026, 0, 3, 12);

    const result = calculateScoreData(
      [
        game("g", [
          achievement("a", 50, true, {
            completedAt: now.toISOString(),
          }),
        ]),
      ],
      {},
      now
    );

    assert.equal(result.statistics.activeDays, 1);
    assert.equal(result.statistics.currentStreak, 1);
  });

  test("Future reference date is respected", () => {
    const result = calculateScoreData(
      [
        game("g", [
          achievement("a", 50, true, {
            completedAt: new Date(
              2099, 0, 1, 12
            ).toISOString(),
          }),
        ]),
      ],
      {},
      new Date(2099, 0, 1, 18)
    );

    assert.equal(result.statistics.activeDays, 1);
    assert.equal(result.statistics.currentStreak, 1);
  });

  const streakGames = [
    game("streak", [
      achievement("a", 50, true, {
        completedAt: new Date(
          2026, 0, 1, 12
        ).toISOString(),
      }),
      achievement("b", 50, true, {
        completedAt: new Date(
          2026, 0, 2, 12
        ).toISOString(),
      }),
      achievement("c", 50, true, {
        completedAt: new Date(
          2026, 0, 3, 12
        ).toISOString(),
      }),
    ]),
  ];

  test("Current streak survives the following day", () => {
    const result = calculateScoreData(
      streakGames,
      {},
      new Date(2026, 0, 4, 12)
    );

    assert.equal(result.statistics.currentStreak, 3);
  });

  test("Current streak expires after a missed day", () => {
    const result = calculateScoreData(
      streakGames,
      {},
      new Date(2026, 0, 5, 12)
    );

    assert.equal(result.statistics.currentStreak, 0);
  });

  test("Longest streak survives current streak expiration", () => {
    const result = calculateScoreData(
      streakGames,
      {},
      new Date(2026, 0, 5, 12)
    );

    assert.equal(result.statistics.longestStreak, 3);
    assert.equal(result.statistics.activeDays, 3);
  });

  const confirmationGames = [
    game("steam", [
      achievement("a", 50, true, {
        steamCompleted: true,
      }),
      achievement("b", 50, true, {
        steamCompleted: false,
      }),
      achievement("c", 50, true, {
        steamCompleted: null,
      }),
      achievement("d", 50, true),
      achievement("e", 50, false, {
        steamCompleted: true,
      }),
    ]),
    game("gog", [
      achievement("a", 50, true, {
        steamCompleted: true,
      }),
    ], {
      platform: "GOG",
    }),
  ];

  test("Steam confirmation classification is correct", () => {
    const result = calculateScoreData(
      confirmationGames
    );

    assert.equal(
      result.statistics.steamConfirmedAchievements,
      1
    );

    assert.equal(
      result.statistics.steamUnconfirmedAchievements,
      4
    );
  });

  test("Confirmation statistics match completed achievements", () => {
    const { statistics } = calculateScoreData(
      confirmationGames
    );

    assert.equal(
      statistics.steamConfirmedAchievements +
      statistics.steamUnconfirmedAchievements,
      statistics.completedAchievements
    );
  });

  console.log("----------------------------------------");
  console.log(`RESULT: ${passed}/${passed + failed}`);
  console.log(`FAILED: ${failed}`);

  if (failed === 0) {
    console.log("ALL SCORE ENGINE TESTS PASSED");
  } else {
    process.exitCode = 1;
  }
} finally {
  await vite.close();
}
