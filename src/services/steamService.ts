
import { auth } from "../lib/firebase";

import type {
  SteamGameData,
  SteamLanguage,
} from "../types/steam";

/* KOMUNIKACJA Z BACKENDEM */

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const user = auth?.currentUser;

  if (!user) {
    throw new Error(
      "Musisz zalogować się do Completionist."
    );
  }

  const token = await user.getIdToken();

  const headers = new Headers(
    options.headers
  );

  headers.set(
    "Authorization",
    `Bearer ${token}`
  );

  headers.set(
    "Accept",
    "application/json"
  );

  if (options.body) {
    headers.set(
      "Content-Type",
      "application/json"
    );
  }

  let response: Response;

  try {
    response = await fetch(path, {
      ...options,

      headers,

      cache: "no-store",

      signal: AbortSignal.timeout(90000),
    });
} catch (error: unknown) {
  if (
    error instanceof DOMException &&
    error.name === "TimeoutError"
  ) {
    throw new Error(
      "Przekroczono czas oczekiwania na odpowiedź serwera.",
      { cause: error }
    );
  }

  throw new Error(
    import.meta.env.DEV
      ? "Nie można połączyć się z lokalnym backendem Completionist. Sprawdź, czy serwer jest uruchomiony."
      : "Nie można połączyć się z serwerem Completionist. Spróbuj ponownie później.",
    { cause: error }
  );
}

let data: unknown;

try {
  data = await response.json();
} catch (error: unknown) {
  throw new Error(
    `Backend zwrócił nieprawidłową odpowiedź (HTTP ${response.status}).`,
    { cause: error }
  );
}

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "error" in data &&
      typeof data.error === "string"
        ? data.error
        : `Błąd serwera: ${response.status}`;

    throw new Error(message);
  }

  return data as T;
}

/* OPCJE POBIERANIA */

interface FetchSteamOptions {
  appId: string;

  steamId?: string;

  language: SteamLanguage;

  includeProgress: boolean;
}

/* POBIERANIE OSIĄGNIĘĆ */

export async function fetchSteamAchievements({
  appId,
  steamId,
  language,
  includeProgress,
}: FetchSteamOptions): Promise<SteamGameData> {
  const normalizedAppId = appId.trim();

  if (
    !/^[1-9]\d{0,9}$/.test(normalizedAppId) ||
    Number(normalizedAppId) > 4294967295
  ) {
    throw new Error(
      "Podaj prawidłowy Steam App ID."
    );
  }

  const params = new URLSearchParams({
    language,

    includeProgress:
      String(includeProgress),
  });

  if (includeProgress) {
    const normalizedSteamId =
      steamId?.trim();

    if (
      !normalizedSteamId ||
      !/^\d{17}$/.test(normalizedSteamId)
    ) {
      throw new Error(
        "Podaj prawidłowy Steam ID64."
      );
    }

    params.set(
      "steamId",
      normalizedSteamId
    );
  }

  const data = await apiRequest<SteamGameData>(
    `/api/steam/games/${encodeURIComponent(
      normalizedAppId
    )}/achievements?${params.toString()}`
  );

  if (
    !data ||
    data.appId !== normalizedAppId ||
    !Array.isArray(data.achievements)
  ) {
    throw new Error(
      "Otrzymano nieprawidłowe dane gry."
    );
  }

  return data;
}

/* ROZPOZNAWANIE PROFILU */

export async function resolveSteamProfile(
  profile: string
): Promise<string> {
  const normalizedProfile = profile.trim();

  if (
    !normalizedProfile ||
    normalizedProfile.length > 500
  ) {
    throw new Error(
      "Podaj prawidłowy profil Steam."
    );
  }

  const data = await apiRequest<{
    steamId: string;
  }>(
    "/api/steam/resolve-profile",

    {
      method: "POST",

      body: JSON.stringify({
        profile: normalizedProfile,
      }),
    }
  );

  if (
    !data ||
    !/^\d{17}$/.test(data.steamId)
  ) {
    throw new Error(
      "Nie udało się rozpoznać Steam ID64."
    );
  }

  return data.steamId;
}
