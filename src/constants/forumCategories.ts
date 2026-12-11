import type {
  ForumCategory,
  ForumCategoryDefinition,
} from "../types/forum";

export const FORUM_CATEGORIES:
  readonly ForumCategoryDefinition[] = [
  {
    id: "general",
    name: "Dyskusje ogólne",
    description:
      "Rozmawiaj z innymi członkami społeczności.",
  },
  {
    id: "games",
    name: "Gry",
    description:
      "Dyskutuj o ulubionych grach i nowych premierach.",
  },
  {
    id: "achievements",
    name: "Osiągnięcia",
    description:
      "Dziel się sukcesami i pomagaj zdobywać osiągnięcia.",
  },
  {
    id: "guides",
    name: "Poradniki",
    description:
      "Publikuj poradniki, wskazówki i strategie.",
  },
  {
    id: "looking-for-players",
    name: "Szukam graczy",
    description:
      "Znajdź osoby do wspólnej gry.",
  },
  {
    id: "suggestions",
    name: "Sugestie i pomysły",
    description:
      "Zaproponuj nowe funkcje Completionist.",
  },
];

export function getForumCategory(
  category: ForumCategory
) {
  return FORUM_CATEGORIES.find(
    item => item.id === category
  );
}

export function isForumCategory(
  value: unknown
): value is ForumCategory {
  return FORUM_CATEGORIES.some(
    category => category.id === value
  );
}
