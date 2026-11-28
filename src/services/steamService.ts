import { auth } from "../lib/firebase";

import type {
  SteamGameData,
  SteamLanguage,
} from "../types/steam";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "";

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
    response = await fetch(
      `${API_BASE}${path}`,
      {
        ...options,
        headers,
        signal: AbortSignal.timeout(90000),
      }
    );
  } catch {
    throw new Error(
      "Nie można połączyć się z backendem Completionist. Sprawdź, czy serwer jest uruchomiony."
    );
  }

  let data: unknown;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "Backend zwrócił nieprawidłową odpowiedź."
    );
  }

  if (!response.ok) {
    const error = data as {
      error?: string;
    };

    throw new Error(
      error.error ||
        `Błąd serwera: ${response.status}`
    );
  }

  return data as T;
}

interface FetchSteamOptions {
  appId: string;
  steamId?: string;
  language: SteamLanguage;
  includeProgress: boolean;
}

export async function fetchSteamAchievements({
  appId,
  steamId,
  language,
  includeProgress,
}: FetchSteamOptions): Promise<SteamGameData> {
  if (!/^[1-9]\d{0,9}$/.test(appId)) {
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
    if (
      !steamId ||
      !/^\d{17}$/.test(steamId)
    ) {
      throw new Error(
        "Podaj prawidłowy Steam ID64."
      );
    }

    params.set("steamId", steamId);
  }

  const data = await apiRequest<SteamGameData>(
    `/api/steam/games/${encodeURIComponent(
      appId
    )}/achievements?${params.toString()}`
  );

  if (
    data.appId !== appId ||
    !Array.isArray(data.achievements)
  ) {
    throw new Error(
      "Otrzymano nieprawidłowe dane gry."
    );
  }

  return data;
}

export async function resolveSteamProfile(
  profile: string
): Promise<string> {
  const data = await apiRequest<{
    steamId: string;
  }>(
    "/api/steam/resolve-profile",

    {
      method: "POST",

      body: JSON.stringify({
        profile: profile.trim(),
      }),
    }
  );

  if (!/^\d{17}$/.test(data.steamId)) {
    throw new Error(
      "Nie udało się rozpoznać Steam ID64."
    );
  }

  return data.steamId;
}