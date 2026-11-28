import type {
  AchievementInput,
} from "../services/achievementService";

import type {
  AchievementPack,
  BuiltInAchievementPack,
} from "../types/achievementPack";

function achievement(
  input: Partial<AchievementInput> &
    Pick<
      AchievementInput,
      "name" | "description"
    >
): AchievementInput {
  return {
    category: "other",
    completed: false,
    hidden: false,
    missable: false,
    online: false,
    guide: "",
    notes: "",
    iconUrl: "",
    dlc: "",
    subtasks: [],
    links: [],

    ...input,
  };
}

function createPack(
  title: string,
  steamAppId: string,
  achievements: AchievementInput[]
): BuiltInAchievementPack {
  const pack: AchievementPack = {
    format: "completionist",
    version: 1,

    metadata: {
      title: `${title} – pakiet startowy`,
      description:
        "Przykładowe osiągnięcia z polskimi poradnikami.",
      author: "Completionist",
      language: "pl",
      packVersion: "1.0.0",
      createdAt: "2026-11-27T00:00:00.000Z",
      includesProgress: false,
    },

    game: {
      title,
      platform: "Steam",
      steamAppId,
    },

    achievements,
  };

  return {
    id: `steam-${steamAppId}`,

    coverUrl:
      `https://cdn.cloudflare.steamstatic.com/steam/apps/${steamAppId}/header.jpg`,

    pack,
  };
}

/* RED DEAD REDEMPTION 2 */

const rdr2 = createPack(
  "Red Dead Redemption 2",
  "1174180",
  [
    achievement({
      name: "Gold Rush",

      description:
        "Zdobądź 70 złotych medali w misjach fabularnych.",

      category: "challenge",
      difficulty: 4,

      guide: [
        "Otwórz menu pauzy i przejdź do sekcji Postęp, a następnie Fabuła.",
        "Wybierz ukończoną misję i sprawdź wymagania złotego medalu.",
        "Powtarzaj misje, aż zdobędziesz łącznie 70 złotych medali.",
        "Zacznij od krótszych misji, których wymagania są dla Ciebie najłatwiejsze.",
      ].join("\n\n"),

      progress: {
        current: 0,
        target: 70,
      },

      subtasks: [
        {
          id: "gold-10",
          title: "Zdobądź 10 złotych medali",
          completed: false,
        },
        {
          id: "gold-20",
          title: "Zdobądź 20 złotych medali",
          completed: false,
        },
        {
          id: "gold-30",
          title: "Zdobądź 30 złotych medali",
          completed: false,
        },
        {
          id: "gold-40",
          title: "Zdobądź 40 złotych medali",
          completed: false,
        },
        {
          id: "gold-50",
          title: "Zdobądź 50 złotych medali",
          completed: false,
        },
        {
          id: "gold-60",
          title: "Zdobądź 60 złotych medali",
          completed: false,
        },
        {
          id: "gold-70",
          title: "Zdobądź 70 złotych medali",
          completed: false,
        },
      ],

      links: [
        "https://steamcommunity.com/app/1174180/guides/",
      ],
    }),

    achievement({
      name: "Lending a Hand",

      description:
        "Ukończ wszystkie wymagane opcjonalne misje fabularne związane z honorem.",

      category: "story",
      difficulty: 3,
      missable: true,

      guide: [
        "Regularnie sprawdzaj dostępne opcjonalne misje fabularne.",
        "Wykonuj misje związane z honorem przed przejściem do kolejnego rozdziału.",
        "Korzystaj z pełnego poradnika osiągnięcia, aby nie pominąć wymaganych misji.",
        "Utrzymuj odpowiednio wysoki poziom honoru.",
      ].join("\n\n"),

      links: [
        "https://steamcommunity.com/app/1174180/guides/",
      ],
    }),

    achievement({
      name: "Notorious",

      description:
        "Osiągnij rangę 50 w Red Dead Online.",

      category: "multiplayer",
      difficulty: 4,
      online: true,

      guide:
        "Zdobywaj doświadczenie w Red Dead Online, wykonując misje, aktywności i zadania związane z rolami. Aktualizuj licznik zgodnie ze swoją rangą.",

      progress: {
        current: 0,
        target: 50,
      },
    }),

    achievement({
      name: "Zoologist",

      description:
        "Zbadaj wszystkie gatunki zwierząt wymagane do osiągnięcia.",

      category: "exploration",
      difficulty: 4,

      guide: [
        "Podczas eksploracji badaj napotkane zwierzęta.",
        "Korzystaj z lornetki i funkcji badania zwierząt.",
        "Sprawdzaj wpisy w kompendium.",
        "Porównuj swoje kompendium z pełną listą gatunków wymaganych do osiągnięcia.",
      ].join("\n\n"),

      links: [
        "https://steamcommunity.com/app/1174180/guides/",
      ],
    }),
  ]
);

/* ELDEN RING */

const eldenRing = createPack(
  "Elden Ring",
  "1245620",
  [
    achievement({
      name: "Elden Lord",

      description:
        "Osiągnij zakończenie Elden Lord.",

      category: "story",
      difficulty: 4,
      hidden: true,

      guide:
        "Ukończ główną fabułę i wybierz zakończenie prowadzące do zostania Elden Lord.",
    }),

    achievement({
      name: "Age of the Stars",

      description:
        "Osiągnij zakończenie Age of the Stars.",

      category: "story",
      difficulty: 4,
      hidden: true,
      missable: true,

      guide:
        "Ukończ linię zadań Ranni. Po pokonaniu ostatniego bossa użyj niebieskiego znaku przywołania Ranni, aby wybrać jej zakończenie.",
    }),

    achievement({
      name: "Legendary Armaments",

      description:
        "Zdobądź wszystkie 9 legendarnych broni.",

      category: "collectible",
      difficulty: 4,
      missable: true,

      guide: [
        "Zbierz wszystkie dziewięć legendarnych broni.",
        "Pamiętaj o Bolt of Gransax przed przemianą Leyndell.",
        "Zaznaczaj każdą zdobytą broń na checkliście.",
      ].join("\n\n"),

      progress: {
        current: 0,
        target: 9,
      },

      subtasks: [
        "Devourer's Scepter",
        "Grafted Blade Greatsword",
        "Sword of Night and Flame",
        "Ruins Greatsword",
        "Marais Executioner's Sword",
        "Dark Moon Greatsword",
        "Bolt of Gransax",
        "Eclipse Shotel",
        "Golden Order Greatsword",
      ].map((title, index) => ({
        id: `armament-${index + 1}`,
        title,
        completed: false,
      })),

      links: [
        "https://steamcommunity.com/app/1245620/guides/",
      ],
    }),
  ]
);

/* CYBERPUNK 2077 */

const cyberpunk = createPack(
  "Cyberpunk 2077",
  "1091500",
  [
    achievement({
      name: "The Fool",

      description:
        "Zostań najemnikiem.",

      category: "story",
      difficulty: 1,
      hidden: true,

      guide:
        "Kontynuuj główną fabułę. Osiągnięcie zostanie odblokowane automatycznie.",
    }),

    achievement({
      name: "The World",

      description:
        "Ukończ główną fabułę gry.",

      category: "story",
      difficulty: 3,
      hidden: true,

      guide:
        "Ukończ główną linię fabularną i doprowadź do jednego z zakończeń gry.",
    }),

    achievement({
      name: "Legend of The Afterlife",

      description:
        "Osiągnij maksymalny poziom reputacji.",

      category: "challenge",
      difficulty: 2,

      guide:
        "Wykonuj kontrakty, zadania poboczne i aktywności w Night City, aby zwiększać reputację.",

      progress: {
        current: 0,
        target: 50,
      },
    }),
  ]
);

export const BUILT_IN_ACHIEVEMENT_PACKS:
  BuiltInAchievementPack[] = [
    rdr2,
    eldenRing,
    cyberpunk,
  ];