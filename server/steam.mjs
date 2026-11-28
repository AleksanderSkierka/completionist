const STEAM_API_BASE =
  "https://api.steampowered.com";

const CACHE_TTL = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const schemaCache = new Map();

export class SteamError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = "SteamError";
    this.status = status;
  }
}

export function validateAppId(value) {
  const appId = String(value ?? "").trim();

  if (
    !/^[1-9]\d{0,9}$/.test(appId) ||
    Number(appId) > 4294967295
  ) {
    throw new SteamError(
      "Nieprawidłowy Steam App ID.",
      400
    );
  }

  return appId;
}

export function validateSteamId(value) {
  const steamId = String(value ?? "").trim();

  if (!/^\d{17}$/.test(steamId)) {
    throw new SteamError(
      "Steam ID64 musi zawierać 17 cyfr.",
      400
    );
  }

  return steamId;
}

function safeUrl(value) {
  if (typeof value !== "string") {
    return "";
  }

  try {
    const url = new URL(value);

    return url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

async function steamRequest(
  endpoint,
  parameters,
  useKey = true
) {
  const url = new URL(
    endpoint,
    STEAM_API_BASE
  );

  for (const [key, value] of Object.entries(
    parameters
  )) {
    url.searchParams.set(
      key,
      String(value)
    );
  }

  if (useKey) {
    const apiKey =
      process.env.STEAM_API_KEY;

    if (!apiKey) {
      throw new SteamError(
        "Brak konfiguracji Steam API.",
        500
      );
    }

    url.searchParams.set("key", apiKey);
  }

  let response;

  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(15000),

      headers: {
        Accept: "application/json",
      },
    });
  } catch {
    throw new SteamError(
      "Nie udało się połączyć ze Steam."
    );
  }

  if (response.status === 429) {
    throw new SteamError(
      "Steam ograniczył liczbę zapytań. Spróbuj później.",
      429
    );
  }

  if (response.status === 401) {
    throw new SteamError(
      "Steam odrzucił klucz API.",
      502
    );
  }

  if (response.status === 403) {
    throw new SteamError(
      "Steam odmówił dostępu do danych.",
      403
    );
  }

  if (response.status === 404) {
    throw new SteamError(
      "Nie znaleziono danych w Steam.",
      404
    );
  }

  if (!response.ok) {
    throw new SteamError(
      `Steam zwrócił błąd HTTP ${response.status}.`
    );
  }

  try {
    return await response.json();
  } catch {
    throw new SteamError(
      "Steam zwrócił nieprawidłową odpowiedź."
    );
  }
}

/* CACHE */

function getCached(key) {
  const entry = schemaCache.get(key);

  if (!entry) {
    return null;
  }

  if (Date.now() > entry.expiresAt) {
    schemaCache.delete(key);
    return null;
  }

  return entry.data;
}

function setCached(key, data) {
  if (
    schemaCache.size >= MAX_CACHE_ENTRIES
  ) {
    const firstKey =
      schemaCache.keys().next().value;

    schemaCache.delete(firstKey);
  }

  schemaCache.set(key, {
    data,
    expiresAt: Date.now() + CACHE_TTL,
  });
}

/* SCHEMAT GRY */

export async function getGameSchema(
  appId,
  language = "polish"
) {
  const id = validateAppId(appId);

  const cacheKey =
    `schema:${id}:${language}`;

  const cached = getCached(cacheKey);

  if (cached) {
    return cached;
  }

  const response = await steamRequest(
    "/ISteamUserStats/GetSchemaForGame/v2/",
    {
      appid: id,
      l: language,
    }
  );

  const game = response?.game;

  const achievements =
    game?.availableGameStats?.achievements;

  if (
    !Array.isArray(achievements) ||
    achievements.length === 0
  ) {
    throw new SteamError(
      "Gra nie udostępnia osiągnięć przez Steam API.",
      404
    );
  }

  const result = {
    appId: id,

    gameName:
      typeof game.gameName === "string"
        ? game.gameName
        : `Steam App ${id}`,

    achievements: achievements
      .filter(
        (item) =>
          typeof item.name === "string" &&
          item.name.length > 0
      )
      .map((item) => ({
        apiName: item.name,

        name:
          item.displayName ||
          item.name,

        description:
          item.description || "",

        hidden:
          Number(item.hidden) === 1,

        iconUrl:
          safeUrl(item.icon),

        lockedIconUrl:
          safeUrl(item.icongray),
      })),
  };

  setCached(cacheKey, result);

  return result;
}

/* GLOBALNA RZADKOŚĆ */

export async function getGlobalPercentages(
  appId
) {
  const id = validateAppId(appId);

  const cacheKey = `global:${id}`;

  const cached = getCached(cacheKey);

  if (cached) {
    return cached;
  }

  const response = await steamRequest(
    "/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/",
    {
      gameid: id,
    },
    false
  );

  const achievements =
    response?.achievementpercentages
      ?.achievements;

  const result = new Map();

  if (Array.isArray(achievements)) {
    for (const item of achievements) {
      const percent = Number(item.percent);

      if (
        typeof item.name === "string" &&
        Number.isFinite(percent) &&
        percent >= 0 &&
        percent <= 100
      ) {
        result.set(item.name, percent);
      }
    }
  }

  setCached(cacheKey, result);

  return result;
}

/* POSTĘP GRACZA */

export async function getPlayerAchievements(
  appId,
  steamId
) {
  const id = validateAppId(appId);
  const playerId = validateSteamId(steamId);

  const response = await steamRequest(
    "/ISteamUserStats/GetPlayerAchievements/v1/",
    {
      appid: id,
      steamid: playerId,
      l: "english",
    }
  );

  const playerStats =
    response?.playerstats;

  if (
    !playerStats ||
    playerStats.success !== true ||
    !Array.isArray(
      playerStats.achievements
    )
  ) {
    throw new SteamError(
      "Nie można pobrać postępu gracza. Sprawdź prywatność profilu i szczegółów gier.",
      403
    );
  }

  const result = new Map();

  for (const item of playerStats.achievements) {
    if (
      typeof item.apiname !== "string" ||
      ![0, 1].includes(
        Number(item.achieved)
      )
    ) {
      continue;
    }

    const unlockTime =
      Number(item.unlocktime);

    result.set(item.apiname, {
      completed:
        Number(item.achieved) === 1,

      unlockTime:
        Number.isSafeInteger(unlockTime) &&
        unlockTime > 0 &&
        unlockTime <= 253402300799
          ? unlockTime
          : null,
    });
  }

  return result;
}

/* ŁĄCZENIE DANYCH */

export async function getSteamGameData({
  appId,
  steamId,
  language = "polish",
  includeProgress = false,
}) {
  const warnings = [];

  const schema = await getGameSchema(
    appId,
    language
  );

  let englishSchema = null;

  if (language !== "english") {
    try {
      englishSchema = await getGameSchema(
        appId,
        "english"
      );
    } catch {
      warnings.push(
        "Nie udało się pobrać angielskich nazw osiągnięć."
      );
    }
  }

  const englishNames = new Map(
    (
      englishSchema?.achievements ?? []
    ).map((item) => [
      item.apiName,
      item.name,
    ])
  );

  let percentages = new Map();

  try {
    percentages =
      await getGlobalPercentages(appId);
  } catch {
    warnings.push(
      "Globalna rzadkość jest obecnie niedostępna."
    );
  }

  let playerAchievements = null;

  if (includeProgress) {
    // Nie ignorujemy błędu pobierania postępu.
    // Brak danych nie oznacza 0% ukończenia.

    playerAchievements =
      await getPlayerAchievements(
        appId,
        steamId
      );
  }

  return {
    appId: schema.appId,
    gameName: schema.gameName,
    language,
    progressIncluded: includeProgress,
    fetchedAt: new Date().toISOString(),
    warnings,

    achievements: schema.achievements.map(
      (achievement) => {
        const player =
          playerAchievements?.get(
            achievement.apiName
          );

        return {
          ...achievement,

          englishName:
            englishNames.get(
              achievement.apiName
            ) || achievement.name,

          globalPercent:
            percentages.get(
              achievement.apiName
            ) ?? null,

          completed:
            player?.completed ?? null,

          unlockTime:
            player?.unlockTime ?? null,
        };
      }
    ),
  };
}

/* IDENTYFIKATOR PROFILU */

export async function resolveSteamProfile(
  value
) {
  let profile = String(value ?? "").trim();

  if (/^\d{17}$/.test(profile)) {
    return {
      steamId: validateSteamId(profile),
    };
  }

  if (
    profile.startsWith("https://") ||
    profile.startsWith("http://")
  ) {
    let url;

    try {
      url = new URL(profile);
    } catch {
      throw new SteamError(
        "Nieprawidłowy adres profilu.",
        400
      );
    }

    if (
      url.hostname !== "steamcommunity.com" &&
      url.hostname !== "www.steamcommunity.com"
    ) {
      throw new SteamError(
        "Podaj adres profilu Steam Community.",
        400
      );
    }

    const parts = url.pathname
      .split("/")
      .filter(Boolean);

    if (parts[0] === "profiles") {
      return {
        steamId: validateSteamId(parts[1]),
      };
    }

    if (parts[0] === "id") {
      profile = parts[1] || "";
    } else {
      throw new SteamError(
        "Nieprawidłowy adres profilu Steam.",
        400
      );
    }
  }

  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(profile)) {
    throw new SteamError(
      "Nieprawidłowa nazwa profilu Steam.",
      400
    );
  }

  const response = await steamRequest(
    "/ISteamUser/ResolveVanityURL/v1/",
    {
      vanityurl: profile,
    }
  );

  if (response?.response?.success !== 1) {
    throw new SteamError(
      "Nie znaleziono profilu Steam.",
      404
    );
  }

  return {
    steamId: validateSteamId(
      response.response.steamid
    ),
  };
}