import type {
  Achievement,
  AchievementCategory,
  Game,
} from "../types";

import type {
  AchievementInput,
} from "../services/achievementService";

import type {
  AchievementPack,
  ImportOptions,
  ImportPreview,
} from "../types/achievementPack";

import {
  ACHIEVEMENT_CATEGORIES,
  getSafeUrl,
} from "./achievementUtils";

export const MAX_PACK_ACHIEVEMENTS = 400;
export const MAX_PACK_SIZE = 2 * 1024 * 1024;

type JsonObject = Record<string, unknown>;

function isObject(
  value: unknown
): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function requireObject(
  value: unknown,
  field: string
): JsonObject {
  if (!isObject(value)) {
    throw new Error(
      `Pole "${field}" musi być obiektem.`
    );
  }

  return value;
}

function readString(
  value: unknown,
  field: string,
  maxLength: number,
  fallback = ""
): string {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "string") {
    throw new Error(
      `Pole "${field}" musi być tekstem.`
    );
  }

  const result = value.trim();

  if (result.length > maxLength) {
    throw new Error(
      `Pole "${field}" jest zbyt długie.`
    );
  }

  return result;
}

function readBoolean(
  value: unknown,
  field: string,
  fallback = false
): boolean {
  if (value === undefined) {
    return fallback;
  }

  if (typeof value !== "boolean") {
    throw new Error(
      `Pole "${field}" musi mieć wartość true lub false.`
    );
  }

  return value;
}

function readInteger(
  value: unknown,
  field: string,
  min: number,
  max: number
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < min ||
    value > max
  ) {
    throw new Error(
      `Pole "${field}" musi być liczbą całkowitą od ${min} do ${max}.`
    );
  }

  return value;
}

export function normalizeAchievementName(
  name: string
): string {
  return name
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/* WALIDACJA POJEDYNCZEGO OSIĄGNIĘCIA */

function parseAchievement(
  value: unknown,
  index: number
): AchievementInput {
  const prefix = `Osiągnięcie ${index + 1}`;

  const item = requireObject(
    value,
    prefix
  );

  const name = readString(
    item.name,
    `${prefix}: name`,
    150
  );

  if (!name) {
    throw new Error(
      `${prefix}: brak nazwy.`
    );
  }

  const category = readString(
    item.category,
    `${prefix}: category`,
    50,
    "other"
  );

  if (
    !ACHIEVEMENT_CATEGORIES.some(
      (entry) => entry.value === category
    )
  ) {
    throw new Error(
      `${prefix}: nieprawidłowa kategoria.`
    );
  }

  const iconUrl = readString(
    item.iconUrl,
    `${prefix}: iconUrl`,
    2048
  );

  if (iconUrl && !getSafeUrl(iconUrl)) {
    throw new Error(
      `${prefix}: nieprawidłowy adres ikony.`
    );
  }

  const achievement: AchievementInput = {
    name,

    description: readString(
      item.description,
      `${prefix}: description`,
      2000
    ),

    guide: readString(
      item.guide,
      `${prefix}: guide`,
      20000
    ),

    notes: readString(
      item.notes,
      `${prefix}: notes`,
      10000
    ),

    dlc: readString(
      item.dlc,
      `${prefix}: dlc`,
      150
    ),

    category: category as AchievementCategory,

    iconUrl,

    completed: readBoolean(
      item.completed,
      `${prefix}: completed`
    ),

    hidden: readBoolean(
      item.hidden,
      `${prefix}: hidden`
    ),

    missable: readBoolean(
      item.missable,
      `${prefix}: missable`
    ),

    online: readBoolean(
      item.online,
      `${prefix}: online`
    ),

    subtasks: [],
    links: [],
  };

  /* POZIOM TRUDNOŚCI */

  if (item.difficulty !== undefined) {
    achievement.difficulty = readInteger(
      item.difficulty,
      `${prefix}: difficulty`,
      1,
      5
    ) as NonNullable<
      AchievementInput["difficulty"]
    >;
  }

  /* LICZNIK */

  if (item.progress !== undefined) {
    const progress = requireObject(
      item.progress,
      `${prefix}: progress`
    );

    const target = readInteger(
      progress.target,
      `${prefix}: progress.target`,
      1,
      Number.MAX_SAFE_INTEGER
    );

    const current = readInteger(
      progress.current ?? 0,
      `${prefix}: progress.current`,
      0,
      target
    );

    achievement.progress = {
      current,
      target,
    };
  }

  /* LINKI */

  if (item.links !== undefined) {
    if (
      !Array.isArray(item.links) ||
      item.links.length > 50
    ) {
      throw new Error(
        `${prefix}: nieprawidłowa lista linków.`
      );
    }

    achievement.links = item.links.map(
      (link, linkIndex) => {
        const url = readString(
          link,
          `${prefix}: link ${linkIndex + 1}`,
          2048
        );

        if (!getSafeUrl(url)) {
          throw new Error(
            `${prefix}: nieprawidłowy link.`
          );
        }

        return url;
      }
    );
  }

  /* PODZADANIA */

  if (item.subtasks !== undefined) {
    if (
      !Array.isArray(item.subtasks) ||
      item.subtasks.length > 500
    ) {
      throw new Error(
        `${prefix}: nieprawidłowa lista podzadań.`
      );
    }

    const ids = new Set<string>();

    achievement.subtasks = item.subtasks.map(
      (value, taskIndex) => {
        const task = requireObject(
          value,
          `${prefix}: podzadanie ${taskIndex + 1}`
        );

        const id =
          readString(
            task.id,
            "subtask.id",
            150
          ) || crypto.randomUUID();

        const title = readString(
          task.title,
          "subtask.title",
          300
        );

        if (!title) {
          throw new Error(
            `${prefix}: pusta nazwa podzadania.`
          );
        }

        if (ids.has(id)) {
          throw new Error(
            `${prefix}: powtarzający się identyfikator podzadania.`
          );
        }

        ids.add(id);

        return {
          id,
          title,

          completed: readBoolean(
            task.completed,
            "subtask.completed"
          ),
        };
      }
    );
  }

  return achievement;
}

/* PARSOWANIE CAŁEGO PAKIETU */

export function parseAchievementPack(
  text: string
): AchievementPack {
  if (
    new Blob([text]).size > MAX_PACK_SIZE
  ) {
    throw new Error(
      "Pakiet przekracza maksymalny rozmiar 2 MB."
    );
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(
      text.replace(/^\uFEFF/, "")
    );
  } catch {
    throw new Error(
      "Plik nie zawiera poprawnego kodu JSON."
    );
  }

  const root = requireObject(
    parsed,
    "Pakiet"
  );

  if (root.format !== "completionist") {
    throw new Error(
      "Nieobsługiwany format pakietu."
    );
  }

  if (root.version !== 1) {
    throw new Error(
      "Nieobsługiwana wersja pakietu."
    );
  }

  const metadata = requireObject(
    root.metadata,
    "metadata"
  );

  const game = requireObject(
    root.game,
    "game"
  );

  if (
    !Array.isArray(root.achievements) ||
    root.achievements.length === 0
  ) {
    throw new Error(
      "Pakiet nie zawiera osiągnięć."
    );
  }

  if (
    root.achievements.length >
    MAX_PACK_ACHIEVEMENTS
  ) {
    throw new Error(
      `Pakiet może zawierać maksymalnie ${MAX_PACK_ACHIEVEMENTS} osiągnięć.`
    );
  }

  const achievements =
    root.achievements.map(parseAchievement);

  const names = new Set<string>();

  for (const achievement of achievements) {
    const name = normalizeAchievementName(
      achievement.name
    );

    if (names.has(name)) {
      throw new Error(
        `Pakiet zawiera duplikat: ${achievement.name}.`
      );
    }

    names.add(name);
  }

  const gameTitle = readString(
    game.title,
    "game.title",
    150
  );

  if (!gameTitle) {
    throw new Error(
      "Pakiet nie zawiera nazwy gry."
    );
  }

  const steamAppId = readString(
    game.steamAppId,
    "game.steamAppId",
    30
  );

  if (
    steamAppId &&
    !/^\d+$/.test(steamAppId)
  ) {
    throw new Error(
      "Nieprawidłowy Steam App ID."
    );
  }

  const includesProgress = readBoolean(
    metadata.includesProgress,
    "metadata.includesProgress"
  );

  return {
    format: "completionist",
    version: 1,

    metadata: {
      title: readString(
        metadata.title,
        "metadata.title",
        150,
        gameTitle
      ),

      description: readString(
        metadata.description,
        "metadata.description",
        2000
      ),

      author: readString(
        metadata.author,
        "metadata.author",
        150,
        "Nieznany"
      ),

      language: readString(
        metadata.language,
        "metadata.language",
        20,
        "pl"
      ),

      packVersion: readString(
        metadata.packVersion,
        "metadata.packVersion",
        30,
        "1.0.0"
      ),

      createdAt: readString(
        metadata.createdAt,
        "metadata.createdAt",
        50
      ),

      includesProgress,
    },

    game: {
      title: gameTitle,

      platform: readString(
        game.platform,
        "game.platform",
        50,
        "PC"
      ),

      ...(steamAppId
        ? { steamAppId }
        : {}),
    },

    achievements: includesProgress
      ? achievements
      : achievements.map(resetProgress),
  };
}

/* PODGLĄD IMPORTU */

export function getImportPreview(
  pack: AchievementPack,
  existing: Achievement[],
  options: ImportOptions
): ImportPreview {
  const names = new Set(
    existing.map((achievement) =>
      normalizeAchievementName(
        achievement.name
      )
    )
  );

  const duplicates =
    pack.achievements.filter(
      (achievement) =>
        names.has(
          normalizeAchievementName(
            achievement.name
          )
        )
    ).length;

  const newAchievements =
    pack.achievements.length - duplicates;

  return {
    total: pack.achievements.length,
    newAchievements,
    duplicates,

    toCreate: newAchievements,

    toUpdate:
      options.mode === "update"
        ? duplicates
        : 0,

    toSkip:
      options.mode === "skip"
        ? duplicates
        : 0,
  };
}

/* RESETOWANIE POSTĘPU */

export function resetProgress(
  achievement: AchievementInput
): AchievementInput {
  return {
    ...achievement,

    completed: false,
    notes: "",

    subtasks:
      achievement.subtasks?.map(
        (task) => ({
          ...task,
          completed: false,
        })
      ) ?? [],

    ...(achievement.progress
      ? {
          progress: {
            current: 0,
            target:
              achievement.progress.target,
          },
        }
      : {}),
  };
}

/* ŁĄCZENIE DANYCH */

export function mergeAchievement(
  incoming: AchievementInput,
  existing: Achievement,
  preserveProgress: boolean
): AchievementInput {
  if (!preserveProgress) {
    return incoming;
  }

  const existingTasks =
    existing.subtasks ?? [];

  const usedTaskIds = new Set<string>();

  const mergedTasks =
    (incoming.subtasks ?? []).map(
      (task) => {
        const previous =
          existingTasks.find(
            (item) =>
              !usedTaskIds.has(item.id) &&
              item.id === task.id
          ) ??
          existingTasks.find(
            (item) =>
              !usedTaskIds.has(item.id) &&
              normalizeAchievementName(
                item.title
              ) ===
                normalizeAchievementName(
                  task.title
                )
          );

        if (previous) {
          usedTaskIds.add(previous.id);
        }

        return {
          ...task,
          id: previous?.id ?? task.id,
          completed:
            previous?.completed ??
            task.completed,
        };
      }
    );

  const customTasks = existingTasks.filter(
    (task) =>
      !usedTaskIds.has(task.id) &&
      !mergedTasks.some(
        (item) => item.id === task.id
      )
  );

  const progress = incoming.progress
    ? {
        target: incoming.progress.target,

        current: Math.min(
          incoming.progress.target,
          existing.progress?.current ??
            incoming.progress.current
        ),
      }
    : existing.progress;

  return {
    ...incoming,

    completed: existing.completed,

    notes: existing.notes ?? "",

    subtasks: [
      ...mergedTasks,
      ...customTasks,
    ],

    ...(progress
      ? { progress }
      : {}),
  };
}

/* EKSPORT OSIĄGNIĘCIA */

function toAchievementInput(
  achievement: Achievement
): AchievementInput {
  const input: AchievementInput = {
    name: achievement.name,
    description: achievement.description ?? "",
    category: achievement.category ?? "other",
    completed: achievement.completed,
    guide: achievement.guide ?? "",
    notes: achievement.notes ?? "",
    iconUrl: achievement.iconUrl ?? "",
    dlc: achievement.dlc ?? "",
    hidden: achievement.hidden ?? false,
    online: achievement.online ?? false,
    missable: achievement.missable ?? false,
    subtasks: achievement.subtasks ?? [],
    links: achievement.links ?? [],
  };

  if (achievement.difficulty !== undefined) {
    input.difficulty =
      achievement.difficulty;
  }

  if (achievement.progress) {
    input.progress = {
      ...achievement.progress,
    };
  }

  return input;
}

/* TWORZENIE PAKIETU Z GRY */

export function createAchievementPack(
  game: Game,
  includeProgress: boolean
): AchievementPack {
  return {
    format: "completionist",
    version: 1,

    metadata: {
      title: `${game.title} – osiągnięcia`,
      description:
        "Pakiet wyeksportowany z Completionist.",
      author: "Completionist",
      language: "pl",
      packVersion: "1.0.0",
      createdAt: new Date().toISOString(),
      includesProgress: includeProgress,
    },

    game: {
      title: game.title,
      platform: game.platform,
    },

    achievements: game.achievements.map(
      (achievement) => {
        const input =
          toAchievementInput(achievement);

        return includeProgress
          ? input
          : resetProgress(input);
      }
    ),
  };
}

/* POBIERANIE PLIKU */

export function downloadJson(
  value: unknown,
  filename: string
) {
  const content = JSON.stringify(
    value,
    null,
    2
  );

  const blob = new Blob(
    [content],
    {
      type: "application/json;charset=utf-8",
    }
  );

  const url = URL.createObjectURL(blob);

  const anchor =
    document.createElement("a");

  anchor.href = url;
  anchor.download = filename;

  document.body.appendChild(anchor);

  anchor.click();
  anchor.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000
  );
}

export function getPackFilename(
  title: string
): string {
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return `${slug || "game"}-achievements.json`;
}

/* PRZYKŁADOWY SZABLON */

export function createPackTemplate(
  game: Game
): AchievementPack {
  return {
    format: "completionist",
    version: 1,

    metadata: {
      title: `${game.title} – pakiet`,
      description:
        "Własny pakiet osiągnięć.",
      author: "",
      language: "pl",
      packVersion: "1.0.0",
      createdAt: new Date().toISOString(),
      includesProgress: false,
    },

    game: {
      title: game.title,
      platform: game.platform,
    },

    achievements: [
      {
        name: "Nazwa osiągnięcia",
        description:
          "Oficjalny opis osiągnięcia.",
        guide:
          "Szczegółowa instrukcja zdobycia.",
        category: "other",
        difficulty: 3,
        completed: false,
        hidden: false,
        missable: false,
        online: false,
        dlc: "",
        iconUrl: "",
        notes: "",

        progress: {
          current: 0,
          target: 10,
        },

        subtasks: [
          {
            id: "task-1",
            title: "Pierwsze zadanie",
            completed: false,
          },
        ],

        links: [],
      },
    ],
  };
}