import type {
  GameMap,
  GameMapInput,
} from "../types/gameMap";

import {
  MAP_HEIGHT_OPTIONS,
} from "../types/gameMap";

export function normalizeMapUrl(
  input: string
): string {
  let value = input.trim();

  if (!value) {
    throw new Error("Podaj adres mapy MapGenie.");
  }

  if (value.length > 10000) {
    throw new Error("Adres lub kod iframe jest za długi.");
  }

  // Obsługa kodu iframe.
  if (value.startsWith("<")) {
    const parser = new DOMParser();

    const document = parser.parseFromString(
      value,
      "text/html"
    );

    const frames = document.querySelectorAll("iframe");

    if (frames.length !== 1) {
      throw new Error(
        "Wklej kod zawierający dokładnie jeden iframe."
      );
    }

    value = frames[0].getAttribute("src")?.trim() || "";
  }

  let url: URL;

  try {
    url = new URL(value);
  } catch {
    throw new Error("Nieprawidłowy adres URL.");
  }

  if (
    url.protocol !== "https:" ||
    url.hostname !== "mapgenie.io" ||
    url.username ||
    url.password ||
    url.port
  ) {
    throw new Error(
      "Dozwolone są wyłącznie adresy HTTPS z mapgenie.io."
    );
  }

  const segments = url.pathname
    .split("/")
    .filter(Boolean);

  if (
    segments.length !== 3 ||
    segments[1] !== "maps"
  ) {
    throw new Error(
      "Podaj adres konkretnej mapy MapGenie."
    );
  }

  url.searchParams.set("embed", "light");
  url.hash = "";

  return url.toString();
}

export function getSafeMapUrl(
  value: string
): string | null {
  try {
    return normalizeMapUrl(value);
  } catch {
    return null;
  }
}

export function getExternalMapUrl(
  value: string
): string | null {
  const safeUrl = getSafeMapUrl(value);

  if (!safeUrl) return null;

  const url = new URL(safeUrl);

  url.searchParams.delete("embed");

  return url.toString();
}

export function normalizeMapInput(
  input: GameMapInput
): GameMapInput {
  const name = input.name.trim();
  const group = input.group.trim();
  const description = input.description.trim();

  if (!name || name.length > 100) {
    throw new Error(
      "Nazwa mapy musi mieć od 1 do 100 znaków."
    );
  }

  if (group.length > 100) {
    throw new Error(
      "Nazwa grupy może mieć maksymalnie 100 znaków."
    );
  }

  if (description.length > 2000) {
    throw new Error(
      "Opis może mieć maksymalnie 2000 znaków."
    );
  }

  if (
    !MAP_HEIGHT_OPTIONS.some(
      (option) => option.value === input.height
    )
  ) {
    throw new Error(
      "Nieprawidłowa wysokość mapy."
    );
  }

  return {
    name,
    url: normalizeMapUrl(input.url),
    group,
    description,
    height: input.height,
  };
}

export function sortGameMaps(
  maps: GameMap[]
): GameMap[] {
  return [...maps].sort(
    (a, b) =>
      a.order - b.order ||
      a.name.localeCompare(b.name, "pl") ||
      a.id.localeCompare(b.id)
  );
}

export interface GameMapGroup {
  name: string;
  maps: GameMap[];
}

export function groupGameMaps(
  maps: GameMap[]
): GameMapGroup[] {
  const groups = new Map<string, GameMap[]>();

  for (const map of sortGameMaps(maps)) {
    const group = map.group.trim() || "Pozostałe mapy";

    const existing = groups.get(group);

    if (existing) {
      existing.push(map);
    } else {
      groups.set(group, [map]);
    }
  }

  return [...groups.entries()].map(
    ([name, groupMaps]) => ({
      name,
      maps: groupMaps,
    })
  );
}