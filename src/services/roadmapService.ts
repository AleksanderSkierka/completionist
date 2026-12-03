import {
  doc,
  onSnapshot,
  runTransaction,
} from "firebase/firestore";

import { db } from "../lib/firebase";

import type { Achievement } from "../types";

import type {
  Roadmap,
  RoadmapStage,
  RoadmapStageInput,
  RoadmapProgress,
} from "../types/roadmap";

import {
  ROADMAP_PRIORITIES,
} from "../types/roadmap";

const MAX_STAGES = 100;
const MAX_ACHIEVEMENTS_PER_STAGE = 500;

function requireDb() {
  if (!db) {
    throw new Error(
      "Firestore nie jest skonfigurowany."
    );
  }

  return db;
}

function getGameRef(
  userId: string,
  gameId: string
) {
  return doc(
    requireDb(),
    "users",
    userId,
    "games",
    gameId
  );
}

function emptyRoadmap(): Roadmap {
  return {
    stages: [],
    updatedAt: "",
  };
}

export function readRoadmap(
  value: unknown
): Roadmap {
  if (
    !value ||
    typeof value !== "object"
  ) {
    return emptyRoadmap();
  }

  const roadmap = value as Partial<Roadmap>;

  return {
    stages: Array.isArray(roadmap.stages)
      ? roadmap.stages
      : [],
    updatedAt:
      typeof roadmap.updatedAt === "string"
        ? roadmap.updatedAt
        : "",
  };
}

function normalizeStage(
  input: RoadmapStageInput
): RoadmapStageInput {
  const title = input.title.trim();
  const description =
    input.description.trim();

  if (!title || title.length > 100) {
    throw new Error(
      "Nazwa etapu musi mieć od 1 do 100 znaków."
    );
  }

  if (description.length > 5000) {
    throw new Error(
      "Opis może mieć maksymalnie 5000 znaków."
    );
  }

  if (
    !ROADMAP_PRIORITIES.some(
      (priority) =>
        priority.value === input.priority
    )
  ) {
    throw new Error(
      "Nieprawidłowy priorytet."
    );
  }

  const achievementIds = [
    ...new Set(
      input.achievementIds.filter(
        (id) =>
          typeof id === "string" &&
          id.length > 0
      )
    ),
  ];

  if (
    achievementIds.length >
    MAX_ACHIEVEMENTS_PER_STAGE
  ) {
    throw new Error(
      "Etap może zawierać maksymalnie 500 osiągnięć."
    );
  }

  return {
    title,
    description,
    priority: input.priority,
    achievementIds,
  };
}

/* NASŁUCHIWANIE ROADMAPY */

export function subscribeRoadmap(
  userId: string,
  gameId: string,
  onData: (roadmap: Roadmap) => void,
  onError: (error: Error) => void
) {
  return onSnapshot(
    getGameRef(userId, gameId),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(emptyRoadmap());
        return;
      }

      onData(
        readRoadmap(
          snapshot.data().roadmap
        )
      );
    },
    onError
  );
}

/* TRANSAKCJA ROADMAPY */

async function mutateRoadmap(
  userId: string,
  gameId: string,
  mutation: (
    stages: RoadmapStage[]
  ) => RoadmapStage[]
) {
  const database = requireDb();

  const reference = getGameRef(
    userId,
    gameId
  );

  await runTransaction(
    database,
    async (transaction) => {
      const snapshot =
        await transaction.get(reference);

      if (!snapshot.exists()) {
        throw new Error(
          "Nie znaleziono gry."
        );
      }

      const roadmap = readRoadmap(
        snapshot.data().roadmap
      );

      const stages = mutation(
        roadmap.stages
      );

      if (stages.length > MAX_STAGES) {
        throw new Error(
          "Roadmapa może mieć maksymalnie 100 etapów."
        );
      }

      transaction.update(reference, {
        roadmap: {
          stages,
          updatedAt:
            new Date().toISOString(),
        },
      });
    }
  );
}

/* DODAWANIE ETAPU */

export async function createRoadmapStage(
  userId: string,
  gameId: string,
  input: RoadmapStageInput
): Promise<string> {
  const data = normalizeStage(input);

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  await mutateRoadmap(
    userId,
    gameId,
    (stages) => [
      ...stages,
      {
        ...data,
        id,
        createdAt: now,
        updatedAt: now,
      },
    ]
  );

  return id;
}

/* EDYCJA ETAPU */

export async function updateRoadmapStage(
  userId: string,
  gameId: string,
  stageId: string,
  input: RoadmapStageInput
): Promise<void> {
  const data = normalizeStage(input);

  await mutateRoadmap(
    userId,
    gameId,
    (stages) => {
      if (
        !stages.some(
          (stage) => stage.id === stageId
        )
      ) {
        throw new Error(
          "Nie znaleziono etapu."
        );
      }

      return stages.map((stage) =>
        stage.id === stageId
          ? {
              ...stage,
              ...data,
              updatedAt:
                new Date().toISOString(),
            }
          : stage
      );
    }
  );
}

/* USUWANIE ETAPU */

export async function deleteRoadmapStage(
  userId: string,
  gameId: string,
  stageId: string
): Promise<void> {
  await mutateRoadmap(
    userId,
    gameId,
    (stages) =>
      stages.filter(
        (stage) => stage.id !== stageId
      )
  );
}

/* ZMIANA KOLEJNOŚCI */

export async function moveRoadmapStage(
  userId: string,
  gameId: string,
  stageId: string,
  direction: -1 | 1
): Promise<void> {
  await mutateRoadmap(
    userId,
    gameId,
    (stages) => {
      const index = stages.findIndex(
        (stage) => stage.id === stageId
      );

      const nextIndex =
        index + direction;

      if (
        index < 0 ||
        nextIndex < 0 ||
        nextIndex >= stages.length
      ) {
        return stages;
      }

      const result = [...stages];

      [
        result[index],
        result[nextIndex],
      ] = [
        result[nextIndex],
        result[index],
      ];

      return result;
    }
  );
}

/* OBLICZANIE POSTĘPU */

export function getRoadmapProgress(
  achievementIds: string[],
  achievements: Achievement[]
): RoadmapProgress {
  const ids = new Set(achievementIds);

  const assigned = achievements.filter(
    (achievement) =>
      ids.has(achievement.id)
  );

  const total = assigned.length;

  const completed = assigned.filter(
    (achievement) =>
      achievement.completed
  ).length;

  return {
    total,
    completed,
    remaining: total - completed,
    percentage:
      total > 0
        ? Math.round(
            (completed / total) * 100
          )
        : 0,
    isCompleted:
      total > 0 && completed === total,
  };
}

export function getStageProgress(
  stage: RoadmapStage,
  achievements: Achievement[]
): RoadmapProgress {
  return getRoadmapProgress(
    stage.achievementIds,
    achievements
  );
}

export function getTotalRoadmapProgress(
  stages: RoadmapStage[],
  achievements: Achievement[]
): RoadmapProgress {
  return getRoadmapProgress(
    stages.flatMap(
      (stage) => stage.achievementIds
    ),
    achievements
  );
}