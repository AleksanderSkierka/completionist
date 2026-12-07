# Completionist – Gamification System

## Informacje o dokumencie

| Parametr | Wartość |
| --- | --- |
| Projekt | Completionist |
| Wersja docelowa | 1.1.0 |
| Nazwa aktualizacji | Gamification Update |
| Wersja konfiguracji punktacji | 1 |
| Rodzaj dokumentu | Dokumentacja techniczna |
| Status | Feature Complete / QA Passed / Ready for Release |

## 1. Wprowadzenie

System gamifikacji rozszerza Completionist o mechanizmy
rozwoju gracza oparte na rzeczywistym stanie jego
biblioteki gier i osiągnięć.

Główne elementy systemu:

- Punkty doświadczenia (XP).
- Poziomy gracza.
- Rangi gracza.
- Odznaki.
- Bonusy za ukończenie gier, DLC i roadmap.
- Statystyki aktywności.
- Profil użytkownika.
- Widgety punktacji.
- Powiadomienia o postępach.

System został zaprojektowany jako rozszerzenie istniejącej
architektury aplikacji, bez konieczności wprowadzania
osobnego modelu przechowywania punktacji.

## 2. Założenia projektowe

Podstawowe założenia:

1. Punktacja jest obliczana dynamicznie.
2. Źródłem danych jest aktualna biblioteka użytkownika.
3. XP nie jest przechowywane jako niezależne saldo.
4. Poziomy i rangi wynikają z aktualnego XP.
5. Odznaki wynikają z aktualnych statystyk.
6. Powtórzenie tej samej operacji nie kumuluje XP.
7. Cofnięcie ukończenia osiągnięcia usuwa jego wkład.
8. Usunięcie gry usuwa jej wkład do punktacji.
9. Zmiana rzadkości powoduje przeliczenie XP.
10. Dane poszczególnych użytkowników pozostają izolowane.
11. System nie wymaga migracji bazy danych.
12. System nie wymaga nowych zależności npm.
13. System nie wymaga dodatkowych płatnych usług.

### 2.1. Dynamiczna punktacja

Completionist nie wykorzystuje trwałego dziennika
transakcji XP.

Wynik jest wyprowadzany z aktualnego stanu danych.

Oznacza to, że użytkownik może zarówno zdobywać,
jak i tracić punkty doświadczenia.

Analogicznie może uzyskać lub utracić poziom,
rangę oraz odznaki.

Takie zachowanie jest zgodne z założeniami systemu
i nie stanowi błędu.

## 3. Architektura

### 3.1. Przepływ danych

```mermaid
flowchart TD
    F[Cloud Firestore] --> G[GameProvider]
    G --> R[Dane gier i roadmap]
    A[AuthProvider] --> S[ScoreProvider]
    R --> S
    S --> E[calculateCompletionistScore]
    E --> X[XP Engine]
    X --> L[Level Engine]
    X --> T[Score Statistics]
    L --> B[Badge Engine]
    T --> B
    X --> O[CompletionistScore]
    L --> O
    T --> O
    B --> O
    O --> C[ScoreContext]
    C --> D[Dashboard]
    C --> P[Profile]
    C --> W[Sidebar]
    C --> K[Game and Achievement Cards]
    C --> N[Notification Engine]
```

### 3.2. Główne moduły

| Moduł | Odpowiedzialność |
| --- | --- |
| score.ts | Typy danych systemu punktacji |
| scoreConfig.ts | Konfiguracja XP, bonusów, poziomów i rang |
| badgeConfig.ts | Konfiguracja kategorii, poziomów i definicji odznak |
| scoreUtils.ts | Obliczanie XP, bonusów i statystyk |
| levelUtils.ts | Obliczanie poziomów i rang |
| badgeUtils.ts | Obliczanie odznak i ich postępu |
| completionistScoreUtils.ts | Agregacja wyników |
| ScoreProvider.tsx | Zarządzanie stanem punktacji |
| ScoreContext.ts | Interfejs kontekstu React |
| useCompletionistScore.ts | Dostęp do kontekstu |
| notificationConfig.ts | Konfiguracja powiadomień |
| scoreNotificationUtils.ts | Wykrywanie zdarzeń i kolejka |
| useScoreNotifications.ts | Cykl życia powiadomień |
| ScoreNotification.tsx | Prezentacja powiadomień |

### 3.3. Podział odpowiedzialności

Funkcje obliczeniowe odpowiadają za logikę biznesową.

ScoreProvider odpowiada za:

- Pobieranie istniejącego stanu aplikacji.
- Uruchamianie obliczeń punktacji.
- Memoizację wyników.
- Udostępnianie punktacji komponentom.
- Obsługę stanów ładowania i błędów.

Komponenty interfejsu odpowiadają za prezentację
wyników i interakcję z użytkownikiem.

Logika punktacji nie powinna być duplikowana
w poszczególnych komponentach.

## 4. Model danych

### 4.1. Główny model punktacji

Głównym wynikiem obliczeń jest CompletionistScore.

```typescript
interface CompletionistScore {
  totalXP: number;
  level: ScoreLevelProgress;
  breakdown: ScoreBreakdown;
  statistics: ScoreStatistics;
  games: GameScore[];
  badges: BadgeSummary;
}
```

### 4.2. Punktacja gry

GameScore przechowuje obliczony wynik pojedynczej gry.

Najważniejsze informacje:

- Identyfikator gry.
- Tytuł gry.
- Liczba wszystkich osiągnięć.
- Liczba ukończonych osiągnięć.
- XP za osiągnięcia.
- XP za bonusy.
- Łączna punktacja.
- Status ukończenia podstawowej gry.
- Status ukończenia całej gry.
- Status ukończenia roadmapy.
- Liczba DLC.
- Liczba ukończonych DLC.
- Podział punktacji według rzadkości.
- Podział punktacji według bonusów.

### 4.3. Statystyki

ScoreStatistics obejmuje między innymi:

- Liczbę wszystkich gier.
- Liczbę gier z ukończonym osiągnięciem.
- Liczbę wszystkich osiągnięć.
- Liczbę ukończonych osiągnięć.
- Liczbę ukończonych podstawowych gier.
- Liczbę ukończonych całych gier.
- Liczbę ukończonych DLC.
- Liczbę ukończonych roadmap.
- Liczbę legendarnych osiągnięć.
- Liczbę osiągnięć potwierdzonych przez Steam.
- Liczbę osiągnięć niepotwierdzonych przez Steam.
- Aktualną serię aktywności.
- Najdłuższą serię aktywności.
- Liczbę aktywnych dni.

### 4.4. Model odznak

BadgeSummary zawiera:

- Łączną liczbę odznak.
- Liczbę odblokowanych odznak.
- Liczbę zablokowanych odznak.
- Procent ukończenia kolekcji.
- Listę wszystkich odznak wraz z postępem.
- Listę odblokowanych odznak.
- Listę zablokowanych odznak.
- Informację o następnej odznace.

Po odblokowaniu wszystkich odznak nextBadge
przyjmuje wartość null.

## 5. Konfiguracja systemu

Konfiguracja systemu gamifikacji jest podzielona
na trzy niezależne moduły:

- src/config/scoreConfig.ts – XP, bonusy, poziomy, rangi i kolory.
- src/config/badgeConfig.ts – kategorie, poziomy i definicje odznak.
- src/config/notificationConfig.ts – konfiguracja powiadomień.

Najważniejsze elementy konfiguracji:

| Element | Plik | Przeznaczenie |
| --- | --- | --- |
| SCORE_CONFIG_VERSION | scoreConfig.ts | Wersja konfiguracji |
| SCORE_LEVEL_CONFIG | scoreConfig.ts | Parametry poziomów |
| SCORE_RARITIES | scoreConfig.ts | Definicje rzadkości |
| SCORE_RARITY_ORDER | scoreConfig.ts | Kolejność rzadkości |
| SCORE_BONUSES | scoreConfig.ts | Definicje bonusów |
| SCORE_BONUS_ORDER | scoreConfig.ts | Kolejność bonusów |
| SCORE_RANKS | scoreConfig.ts | Definicje rang |
| SCORE_COLORS | scoreConfig.ts | Kolory elementów gamifikacji |
| BADGE_TIERS | badgeConfig.ts | Poziomy odznak |
| BADGE_CATEGORIES | badgeConfig.ts | Kategorie odznak |
| BADGE_DEFINITIONS | badgeConfig.ts | Definicje wszystkich odznak |
| TOTAL_BADGES | badgeConfig.ts | Łączna liczba definicji odznak |
| SCORE_NOTIFICATION_CONFIG | notificationConfig.ts | Parametry powiadomień |

Wartości punktowe i progi nie powinny być powielane
w komponentach interfejsu.

Zmiana konfiguracji może wpłynąć na punktację
wszystkich użytkowników.

SCORE_CONFIG_VERSION jest wersją konfiguracji,
a nie numerem wydania całej aplikacji.

### 5.1. Kolory systemu gamifikacji

Stała SCORE_COLORS definiuje wspólną paletę kolorów.

| Identyfikator | Kolor |
| --- | --- |
| xp | #66c0f4 |
| level | #66c0f4 |
| completed | #91ba54 |
| bonus | #e8bd68 |
| badge | #b49ae8 |
| locked | #63768a |
| streak | #f39c62 |

## 6. XP Engine

### 6.1. Rzadkość osiągnięć

| Identyfikator | Rzadkość | Globalny procent ukończenia | XP |
| --- | --- | --- | ---: |
| common | Common | 50–100% | 10 |
| uncommon | Uncommon | 25–poniżej 50% | 25 |
| rare | Rare | 10–poniżej 25% | 50 |
| very_rare | Very Rare | 1–poniżej 10% | 100 |
| legendary | Legendary | 0–poniżej 1% | 250 |
| unknown | Unknown | Brak danych | 10 |

Rzadkość jest wyznaczana na podstawie wartości
steamGlobalPercent.

Brak danych nie jest równoważny wartości 0%.

Osiągnięcie z wartością 0% należy do kategorii
Legendary, natomiast brak danych oznacza Unknown.

### 6.2. Potencjalne i zdobyte XP

Potencjalne XP oznacza wartość punktową osiągnięcia.

Zdobyte XP oznacza wartość punktową uwzględnianą
w aktualnym wyniku gracza.

Nieukończone osiągnięcie może posiadać potencjalną
wartość XP, ale jego wkład do aktualnego wyniku
wynosi 0 XP.

### 6.3. Przykładowe wartości graniczne

| Globalny procent | Rzadkość | XP po ukończeniu |
| ---: | --- | ---: |
| 100 | Common | 10 |
| 50 | Common | 10 |
| 49.99 | Uncommon | 25 |
| 25 | Uncommon | 25 |
| 24.99 | Rare | 50 |
| 10 | Rare | 50 |
| 9.99 | Very Rare | 100 |
| 1 | Very Rare | 100 |
| 0.99 | Legendary | 250 |
| 0 | Legendary | 250 |
| null | Unknown | 10 |

### 6.4. Bonusy

| Identyfikator | Rodzaj bonusu | XP |
| --- | --- | ---: |
| base_game | Ukończenie podstawowej gry | 250 |
| dlc | Ukończenie pojedynczego DLC | 100 |
| full_game | Ukończenie całej gry | 250 |
| roadmap | Ukończenie roadmapy | 100 |

Bonusy są niezależnymi składnikami punktacji
i mogą się sumować.

### 6.5. Ukończenie podstawowej gry

Bonus jest przyznawany, gdy:

- Gra posiada co najmniej jedno osiągnięcie podstawowe.
- Wszystkie osiągnięcia podstawowe są ukończone.

Osiągnięcia DLC nie są wymagane do uzyskania
bonusu za podstawową grę.

Gra zawierająca wyłącznie osiągnięcia DLC nie
otrzymuje bonusu za podstawową grę.

### 6.6. Ukończenie DLC

Każde ukończone DLC zapewnia osobny bonus 100 XP.

Bonus wymaga ukończenia wszystkich osiągnięć
należących do danego DLC.

Cofnięcie ukończenia osiągnięcia należącego do DLC
może spowodować utratę bonusu.

### 6.7. Ukończenie całej gry

Bonus wymaga ukończenia wszystkich osiągnięć gry,
łącznie z osiągnięciami DLC.

Gra bez osiągnięć nie otrzymuje bonusu.

W przypadku gry bez DLC możliwe jest jednoczesne
uzyskanie bonusu za podstawową grę i całą grę.

Łączna wartość tych dwóch bonusów wynosi 500 XP.

### 6.8. Ukończenie roadmapy

Bonus wymaga ukończenia prawidłowej roadmapy.

Pusta roadmapa nie jest uznawana za ukończoną.

Pusty etap roadmapy nie powinien skutkować
przyznaniem bonusu.

Odwołanie do nieistniejącego osiągnięcia
uniemożliwia uznanie roadmapy za ukończoną.

Powtórzone odwołania do tego samego osiągnięcia
nie przyznają dodatkowego XP.

Bonus roadmapy jest niezależny od bonusu za
ukończenie całej gry.

### 6.9. Łączna punktacja

```text
Game XP =
    Achievement XP
  + Base Game Bonus
  + DLC Bonuses
  + Full Game Bonus
  + Roadmap Bonus

Total XP = suma Game XP wszystkich gier
```

### 6.10. Przykład obliczeń

Przykładowa gra posiada pięć osiągnięć:

| Osiągnięcie | Rzadkość | XP |
| --- | --- | ---: |
| A | Common | 10 |
| B | Uncommon | 25 |
| C | Rare | 50 |
| D | Very Rare | 100 |
| E | Legendary | 250 |
| Łącznie | | 435 |

Gra nie posiada DLC ani roadmapy.

Po ukończeniu wszystkich osiągnięć:

```text
Achievement XP: 435
Base Game Bonus: 250
Full Game Bonus: 250

Total XP: 935
```

Cofnięcie ukończenia legendarnego osiągnięcia:

```text
Achievement XP: 185
Base Game Bonus: 0
Full Game Bonus: 0

Total XP: 185
```

Ponowne ukończenie osiągnięcia przywraca 935 XP.

Nie powoduje przyznania dodatkowej kopii bonusów.

### 6.11. Główne funkcje

| Funkcja | Odpowiedzialność |
| --- | --- |
| getScoreRarity | Wyznaczenie rzadkości |
| getAchievementXPValue | Potencjalna wartość XP |
| getAchievementXP | Zdobyte XP |
| isScoreRoadmapCompleted | Weryfikacja roadmapy |
| calculateGameScore | Punktacja pojedynczej gry |
| calculateGameScores | Punktacja biblioteki |
| calculateScoreBreakdown | Podział punktacji |
| calculateScoreStatistics | Statystyki użytkownika |
| calculateScoreData | Agregacja danych punktacji |

## 7. Level Engine

### 7.1. Konfiguracja

```text
Starting level: 1
XP multiplier: 100
```

### 7.2. Wymagania poziomów

Łączne XP wymagane do osiągnięcia poziomu L:

```text
XP(L) = 100 × (L - 1) × L / 2
```

Poziom wynikający z aktualnej punktacji:

```text
L = floor((sqrt(1 + 8 × XP / 100) - 1) / 2) + 1
```

Wymagania pomiędzy kolejnymi poziomami:

```text
XP(L + 1) - XP(L) = 100 × L
```

### 7.3. Przykładowe progi

| Poziom | Łączne XP | XP do następnego poziomu |
| ---: | ---: | ---: |
| 1 | 0 | 100 |
| 2 | 100 | 200 |
| 3 | 300 | 300 |
| 4 | 600 | 400 |
| 5 | 1000 | 500 |
| 10 | 4500 | 1000 |
| 20 | 19000 | 2000 |
| 25 | 30000 | 2500 |
| 35 | 59500 | 3500 |
| 50 | 122500 | 5000 |
| 75 | 277500 | 7500 |
| 100 | 495000 | 10000 |

System nie posiada skonfigurowanego maksymalnego
poziomu.

### 7.4. Postęp poziomu

```text
Earned XP = Total XP - XP(Current Level)

Required XP =
    XP(Next Level) - XP(Current Level)

Remaining XP = Required XP - Earned XP

Progress = Earned XP / Required XP × 100%
```

Przykład dla 935 XP:

```text
Current Level: 4
Current Level Threshold: 600 XP
Next Level Threshold: 1000 XP
Earned XP: 335
Required XP: 400
Remaining XP: 65
Progress: 83.75%
```

### 7.5. Rangi

| Identyfikator | Ranga | Poziomy | Minimalne XP |
| --- | --- | --- | ---: |
| rookie | Rookie | 1–4 | 0 |
| explorer | Explorer | 5–9 | 1000 |
| collector | Collector | 10–19 | 4500 |
| achievement_hunter | Achievement Hunter | 20–34 | 19000 |
| elite_hunter | Elite Hunter | 35–49 | 59500 |
| completion_master | Completion Master | 50–74 | 122500 |
| grandmaster | Grandmaster | 75–99 | 277500 |
| completionist_legend | Completionist Legend | 100+ | 495000 |

### 7.6. Główne funkcje

| Funkcja | Odpowiedzialność |
| --- | --- |
| getXPForLevel | Próg XP poziomu |
| getLevelFromXP | Poziom wynikający z XP |
| getXPToNextLevel | XP wymagane do następnego poziomu |
| getRankForLevel | Ranga dla poziomu |
| getNextRank | Następna ranga |
| getRankFromXP | Ranga wynikająca z XP |
| getXPToNextRank | XP wymagane do następnej rangi |
| getLevelProgress | Postęp poziomu |
| calculatePlayerLevel | Kompletny wynik poziomu |

## 8. Badge Engine

### 8.1. Struktura

System zawiera:

- 8 kategorii.
- 5 poziomów w każdej kategorii.
- 40 unikalnych definicji odznak.

Definicje BADGE_DEFINITIONS są generowane
automatycznie na podstawie kategorii oraz
przypisanych do nich progów.

Każda definicja zawiera między innymi:

- Unikalny identyfikator.
- Identyfikator kategorii.
- Numer poziomu.
- Nazwę i opis.
- Ikonę.
- Kolor poziomu.
- Kolor kategorii.
- Metrykę.
- Wymaganą wartość metryki.

Stała TOTAL_BADGES jest wyznaczana dynamicznie
na podstawie BADGE_DEFINITIONS.length.

W wersji 1.1.0 jej wartość wynosi 40.

### 8.2. Poziomy odznak

| Poziom | Nazwa | Oznaczenie | Kolor |
| ---: | --- | --- | --- |
| 1 | Bronze | I | #b87942 |
| 2 | Silver | II | #aeb9c7 |
| 3 | Gold | III | #e8bd68 |
| 4 | Platinum | IV | #83b9dd |
| 5 | Diamond | V | #b49ae8 |

### 8.3. Wszystkie wymagania odznak

| Kategoria | Bronze | Silver | Gold | Platinum | Diamond |
| --- | ---: | ---: | ---: | ---: | ---: |
| Achievement Collector | 10 | 50 | 100 | 500 | 1000 |
| Perfectionist | 1 | 5 | 10 | 25 | 50 |
| Legend Hunter | 1 | 5 | 10 | 25 | 50 |
| On Fire | 3 | 7 | 14 | 30 | 100 |
| Roadmap Master | 1 | 5 | 10 | 25 | 50 |
| DLC Conqueror | 1 | 5 | 10 | 25 | 50 |
| Game Explorer | 5 | 10 | 25 | 50 | 100 |
| Veteran | 10 | 25 | 50 | 75 | 100 |

### 8.4. Metryki

| Kategoria | Metryka |
| --- | --- |
| Achievement Collector | completedAchievements |
| Perfectionist | completedGames |
| Legend Hunter | legendaryAchievements |
| On Fire | longestStreak |
| Roadmap Master | completedRoadmaps |
| DLC Conqueror | completedDlc |
| Game Explorer | gamesWithCompletedAchievements |
| Veteran | level |

Achievement Collector uwzględnia ukończone
osiągnięcia ze wszystkich gier użytkownika.

Perfectionist uwzględnia w pełni ukończone gry,
łącznie z DLC.

Legend Hunter uwzględnia ukończone osiągnięcia
należące aktualnie do kategorii Legendary.

On Fire wykorzystuje najdłuższą serię kolejnych
dni aktywności, a nie wyłącznie aktualną serię.

Roadmap Master uwzględnia ukończone roadmapy.

DLC Conqueror uwzględnia ukończone dodatki DLC.

Game Explorer uwzględnia unikalne gry posiadające
co najmniej jedno ukończone osiągnięcie.

Veteran wykorzystuje aktualny poziom gracza.

### 8.5. Postęp odznaki

```text
Unlocked = Current Value >= Requirement

Progress = min(Current Value / Requirement × 100, 100)

Remaining = max(Requirement - Current Value, 0)
```

Przykład:

Achievement Collector II wymaga ukończenia
50 osiągnięć.

Przy 35 ukończonych osiągnięciach:

```text
Unlocked: false
Progress: 70%
Remaining: 15
```

### 8.6. Identyfikatory

Definicje odznak wykorzystują identyfikatory
oparte na kategorii oraz numerze poziomu.

Przykładowy format:

```text
achievement_collector_1
achievement_collector_2
achievement_collector_3
achievement_collector_4
achievement_collector_5
```

Identyfikatory powinny pozostać unikalne i stabilne.

### 8.7. Utrata odznak

Odznaki są wyznaczane na podstawie aktualnych
statystyk.

Nie są trwale przypisywane do konta użytkownika.

Przykładowo usunięcie ukończonej gry może
spowodować utratę odznaki Perfectionist.

Zmiana rzadkości osiągnięcia może spowodować
utratę odznaki Legend Hunter.

### 8.8. Główne funkcje

| Funkcja | Odpowiedzialność |
| --- | --- |
| getBadgeMetricValue | Wartość metryki |
| calculateBadgeProgress | Postęp pojedynczej odznaki |
| calculateBadgeProgressList | Postęp wszystkich odznak |
| getUnlockedBadges | Odblokowane odznaki |
| getLockedBadges | Zablokowane odznaki |
| getBadgesByCategory | Odznaki kategorii |
| getNextBadge | Następna odznaka |
| getNextBadgeInCategory | Następna odznaka kategorii |
| getHighestUnlockedBadge | Najwyższa odblokowana odznaka |
| calculateBadgeSummary | Podsumowanie kolekcji |
| getNewlyUnlockedBadges | Nowo odblokowane odznaki |
| getLostBadges | Utracone odznaki |

## 9. Statystyki aktywności

Statystyki aktywności wykorzystują daty ukończenia
osiągnięć.

Najważniejsze wartości:

- Current streak.
- Longest streak.
- Active days.

Wiele osiągnięć ukończonych tego samego dnia
nie zwiększa liczby aktywnych dni wielokrotnie.

Dni aktywności są wyznaczane według lokalnych
dni kalendarzowych.

Statystyki mogą zostać przeliczone po zmianie
daty lokalnej.

Ponieważ historia aktywności jest wyprowadzana
z aktualnych danych, usunięcie osiągnięcia lub
cofnięcie jego ukończenia może zmienić statystyki.

Nie jest to niezależny, niezmienny dziennik aktywności.

## 10. Agregacja punktacji

Główna funkcja calculateCompletionistScore
łączy wyniki poszczególnych silników.

```mermaid
flowchart TD
    A[Games and Roadmaps] --> B[calculateScoreData]
    B --> C[Game Scores]
    B --> D[Score Breakdown]
    B --> E[Score Statistics]
    D --> F[calculatePlayerLevel]
    E --> G[calculateBadgeSummary]
    F --> G
    C --> H[CompletionistScore]
    D --> H
    E --> H
    F --> H
    G --> H
```

Agregacja powinna być wykonywana na aktualnym
i spójnym stanie danych użytkownika.

Dla niezmienionych danych i tego samego kontekstu
czasowego wynik powinien pozostać niezmieniony.

## 11. ScoreProvider

### 11.1. Umiejscowienie

ScoreProvider działa wewnątrz kontekstu danych gier.

Uproszczona struktura:

```text
AuthProvider
└── App
    └── GameProvider
        └── ScoreProvider
            ├── Routes
            │   └── Layout
            │       └── Pages
            └── ScoreNotification
```

### 11.2. Źródła danych

ScoreProvider korzysta z:

- Aktualnego użytkownika.
- Danych biblioteki gier.
- Danych osiągnięć.
- Danych roadmap.
- Lokalnej daty.

### 11.3. Publiczny interfejs

Kontekst udostępnia:

| Pole | Przeznaczenie |
| --- | --- |
| score | Obliczony wynik lub null |
| loading | Stan ładowania |
| error | Informacja o błędzie |
| isReady | Gotowość punktacji |
| gameScores | Mapa punktacji gier |
| getGameScore | Dostęp do punktacji pojedynczej gry |

Komponenty powinny korzystać z hooka
useCompletionistScore.

### 11.4. Memoizacja

Wynik obliczeń jest memoizowany.

Celem jest ograniczenie zbędnych przeliczeń
przy operacjach niezwiązanych z punktacją.

Operacje mogące wymagać przeliczenia:

- Załadowanie biblioteki.
- Dodanie gry.
- Usunięcie gry.
- Zmiana osiągnięcia.
- Zmiana rzadkości osiągnięcia.
- Zmiana roadmapy.
- Synchronizacja Steam.
- Zmiana lokalnego dnia.
- Zmiana użytkownika.

Operacje takie jak filtrowanie widoku, otwieranie
modalu lub nawigacja nie powinny samodzielnie
wymuszać przeliczenia całej biblioteki.

Memoizacja stanowi optymalizację wydajności,
a nie mechanizm gwarantujący poprawność danych.

### 11.5. Stany ładowania i błędów

Podczas ładowania źródeł danych punktacja
może nie być dostępna.

Komponenty nie powinny interpretować braku
gotowego wyniku jako rzeczywistego wyniku 0 XP.

W przypadku błędu należy obsłużyć stan błędu
zamiast prezentować nieprawidłową punktację.

### 11.6. Izolacja użytkowników

Zmiana użytkownika wymaga wykorzystania
danych nowej sesji.

Wynik poprzedniego użytkownika nie powinien
być prezentowany w nowej sesji.

## 12. Notification Engine

### 12.1. Rodzaje zdarzeń

| Identyfikator | Zdarzenie |
| --- | --- |
| xp_gained | Wzrost XP |
| level_up | Osiągnięcie wyższego poziomu |
| rank_up | Osiągnięcie wyższej rangi |
| badge_unlocked | Odblokowanie odznaki |

### 12.2. Konfiguracja

| Parametr | Wartość |
| --- | ---: |
| Maksymalna liczba widocznych powiadomień | 3 |
| Maksymalna liczba oczekujących powiadomień | 12 |
| Debounce | 800 ms |
| Czas wyświetlania XP | 3000 ms |
| Czas wyświetlania poziomu | 5000 ms |
| Czas wyświetlania rangi | 6000 ms |
| Czas wyświetlania odznaki | 6000 ms |

Kolory powiadomień są definiowane w
SCORE_NOTIFICATION_CONFIG.colors.

| Typ powiadomienia | Kolor |
| --- | --- |
| xp_gained | #66c0f4 |
| level_up | #66c0f4 |
| rank_up | #b49ae8 |
| badge_unlocked | #e8bd68 |

### 12.3. Przepływ powiadomień

```mermaid
flowchart TD
    A[New CompletionistScore] --> B{Previous score exists?}
    B -->|No| C[Set baseline]
    B -->|Yes| D[Debounce]
    D --> E[Compare score snapshots]
    E --> F[Detect XP gain]
    E --> G[Detect level increase]
    E --> H[Detect rank increase]
    E --> I[Detect new badges]
    F --> J[Notification queue]
    G --> J
    H --> J
    I --> J
    J --> K[Maximum 3 visible]
    K --> L[Dismiss or timeout]
    L --> J
```

Diagram przedstawia logiczny przepływ systemu,
a nie dokładną kolejność wszystkich efektów React.

### 12.4. Pierwsze załadowanie

Pierwszy gotowy wynik stanowi stan odniesienia.

Nie należy generować powiadomień o wszystkich
wcześniej zdobytych osiągnięciach i odznakach.

Analogiczna zasada obowiązuje przy rozpoczęciu
nowej sesji użytkownika.

### 12.5. Wykrywanie zmian

Powiadomienia wynikają z porównania poprzedniego
i aktualnego wyniku punktacji.

System wykrywa dodatnie zmiany XP, wzrost poziomu,
wzrost rangi oraz nowo odblokowane odznaki.

Utrata XP nie jest osobnym typem powiadomienia.

Utrata poziomu, rangi lub odznaki nie generuje
dedykowanego powiadomienia o stracie.

### 12.6. Kolejka

Jednocześnie mogą być widoczne maksymalnie
trzy powiadomienia.

Kolejka oczekujących powiadomień jest ograniczona
do dwunastu elementów.

Przy przekroczeniu pojemności część starszych
oczekujących powiadomień może zostać pominięta.

Powiadomienia mogą zostać zamknięte ręcznie
lub automatycznie.

### 12.7. Grupowanie zmian

Debounce ogranicza liczbę powiadomień przy
szybkich zmianach punktacji.

Nie gwarantuje jednak pojedynczej partii
powiadomień dla całej synchronizacji Steam.

### 12.8. Trwałość

Powiadomienia są przechowywane w pamięci aplikacji.

Nie istnieje trwały dziennik zdarzeń gamifikacji.

Ponowne odblokowanie utraconej odznaki może
wygenerować kolejne powiadomienie.

Odświeżenie aplikacji lub zakończenie sesji
nie przywraca poprzedniej kolejki.

### 12.9. Dostępność

System uwzględnia:

- Preferencję prefers-reduced-motion.
- Możliwość zamknięcia powiadomienia.
- Obsługę interakcji klawiaturą.
- Komunikaty dostępne dla technologii asystujących.

### 12.10. Główne funkcje

| Funkcja | Odpowiedzialność |
| --- | --- |
| detectScoreNotifications | Wykrywanie zdarzeń na podstawie zmiany punktacji |
| enqueueScoreNotifications | Dodawanie powiadomień do ograniczonej kolejki |
| removeScoreNotification | Usuwanie powiadomienia z kolejki |
| getVisibleScoreNotifications | Wyznaczanie widocznych powiadomień |
| getNotificationDuration | Czas wyświetlania danego typu powiadomienia |

Funkcje znajdują się w scoreNotificationUtils.ts.

## 13. Integracja z Firebase

### 13.1. Istniejący model danych

Gamifikacja korzysta z istniejącej struktury
danych użytkownika.

```text
users/{userId}
└── games/{gameId}
    └── achievements/{achievementId}
```

Dane roadmap są wykorzystywane z istniejącego
modelu gry.

### 13.2. Brak nowych kolekcji

System nie wymaga tworzenia osobnych kolekcji:

- scores
- xp
- levels
- ranks
- badges
- notifications
- xpHistory

Nie wymaga również dodatkowych dokumentów
przechowujących obliczone wyniki.

### 13.3. Operacje Firestore

Obliczenia punktacji są wykonywane lokalnie.

Nie wymagają osobnego zapisu XP po ukończeniu
osiągnięcia.

Istniejące operacje zapisu osiągnięć, gier
i roadmap nadal pozostają źródłem zmian danych.

Brak dodatkowych zapisów gamifikacji nie oznacza,
że cała aplikacja nie wykonuje operacji Firestore.

### 13.4. Migracja

Aktualizacja nie wymaga migracji istniejącej
biblioteki użytkownika.

Punktacja może zostać obliczona na podstawie
wcześniej zapisanych osiągnięć.

### 13.5. Bezpieczeństwo

System wykorzystuje istniejącą autoryzację
Firebase oraz reguły dostępu właściciela danych.

Punktacja obliczana po stronie klienta nie powinna
być traktowana jako zaufane źródło danych dla
przyszłego publicznego rankingu lub nagród
posiadających wartość materialną.

Wprowadzenie takich funkcji wymagałoby osobnej
analizy bezpieczeństwa i architektury.

## 14. Integracja ze Steam

### 14.1. Źródło rzadkości

Gamifikacja wykorzystuje istniejące informacje
o globalnej rzadkości osiągnięć Steam.

Nie wymaga osobnego zapytania do Steam API
wyłącznie w celu obliczenia XP.

### 14.2. Synchronizacja

Synchronizacja może zmienić:

- Status ukończenia osiągnięcia.
- Datę ukończenia osiągnięcia.
- Globalną rzadkość.
- Statystyki potwierdzenia przez Steam.

Zmiana danych powoduje ponowne obliczenie
wyniku gamifikacji.

### 14.3. Idempotencja

Powtórzenie synchronizacji przy niezmienionych
danych nie zwiększa punktacji.

XP nie jest przyznawane za sam fakt wykonania
synchronizacji.

### 14.4. Zmiana rzadkości

| Poprzednia rzadkość | Nowa rzadkość | Zmiana XP |
| ---: | ---: | ---: |
| 0.8% | 1.2% | -150 |
| 1.2% | 0.8% | +150 |
| 8% | 12% | -50 |
| 12% | 30% | -25 |
| 30% | 65% | -15 |
| null | 0.8% | +240 |
| 0.8% | null | -240 |

Tabela zakłada ukończone osiągnięcie oraz brak
zmian pozostałych składników punktacji.

### 14.5. Ograniczenia bezpieczeństwa

Integracja zachowuje istniejące zabezpieczenia
Steam API.

Limity zapytań pozostają zależne od instancji
backendu.

Własność skonfigurowanego profilu Steam nie jest
niezależnie potwierdzana przez system.

## 15. Interfejs użytkownika

### 15.1. Dashboard

Dashboard prezentuje najważniejsze informacje
o aktualnym rozwoju użytkownika.

- Łączne XP.
- Aktualny poziom.
- Aktualną rangę.
- Postęp do następnego poziomu.
- Podsumowanie odznak.
- Informacje o kolejnych odznakach.

### 15.2. Profil użytkownika

Profil prezentuje szczegółowe statystyki
systemu gamifikacji.

Obejmuje punktację, poziomy, rangi, aktywność,
bonusy oraz kolekcję odznak.

### 15.3. Sidebar

Panel nawigacyjny prezentuje skrócone
informacje dotyczące poziomu i punktacji.

### 15.4. Karty gier i osiągnięć

Komponenty związane z prezentacją XP:

- AchievementXP.tsx.
- GameXP.tsx.
- GameScoreDetails.tsx.

Karty osiągnięć rozróżniają potencjalne
i zdobyte punkty doświadczenia.

Karty gier prezentują obliczony wynik gry.

Szczegóły punktacji prezentują składniki
wyniku oraz bonusy.

### 15.5. Komponenty poziomów i odznak

- LevelBadge.tsx.
- BadgeCard.tsx.

Komponenty wykorzystują konfigurację rang
oraz poziomów odznak.

### 15.6. Style

Główne arkusze stylów gamifikacji:

- score.css.
- card-score.css.
- score-notifications.css.

Interfejs zachowuje stylistykę Completionist
inspirowaną platformą Steam.

## 16. Wydajność

### 16.1. Strategia optymalizacji

System wykorzystuje:

- Centralizację obliczeń.
- Memoizację.
- Współdzielenie wyników przez kontekst.
- Mapę punktacji gier.
- Ograniczoną kolejkę powiadomień.
- Grupowanie szybkich zmian punktacji.
- Brak dodatkowych zapisów punktacji w Firebase.

### 16.2. Benchmark XP Engine

Środowisko:

- macOS.
- ARM64.
- Node.js 22.14.0.
- Dane syntetyczne.
- 100 zmierzonych obliczeń.
- 15 obliczeń rozgrzewających.
- Ręcznie udostępniony garbage collector.

Wszystkie czasy podano w milisekundach.

| Gry | Osiągnięcia | Średnia | Mediana | P95 | Maksimum | Próg testu |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 100 | 0.20 | 0.15 | 0.47 | 0.53 | 5 |
| 25 | 1000 | 0.85 | 0.70 | 1.78 | 1.91 | 15 |
| 100 | 10000 | 5.14 | 5.01 | 6.56 | 6.97 | 50 |
| 500 | 50000 | 33.35 | 34.72 | 42.17 | 42.17 | 200 |
| 1000 | 100000 | 74.36 | 72.43 | 107.69 | 107.69 | 500 |

Wszystkie pięć scenariuszy spełniło skonfigurowane
wymagania wydajnościowe.

### 16.3. Benchmark Badge Engine

- 40 definicji odznak.
- 5 scenariuszy obliczania kolekcji.
- 5 scenariuszy wykrywania zmian.
- 100000 zmierzonych operacji.

| Scenariusz | Odznaki | Mediana (ms) | P95 (ms) |
| --- | ---: | ---: | ---: |
| New Player | 0/40 | 0.0027 | 0.0040 |
| Beginner | 7/40 | 0.0018 | 0.0023 |
| Intermediate | 23/40 | 0.0011 | 0.0014 |
| Advanced | 32/40 | 0.0008 | 0.0014 |
| Maximum | 40/40 | 0.0005 | 0.0007 |

Wszystkie dziesięć scenariuszy benchmarku
zakończyło się powodzeniem.

### 16.4. Pamięć

W benchmarkach nie zaobserwowano niepokojącego
wzrostu pamięci pozostającej po garbage collection.

Nie stanowi to formalnego dowodu braku
wycieków pamięci.

### 16.5. Ograniczenia pomiarów

Benchmarki nie mierzą:

- Renderowania komponentów React.
- Opóźnień sieciowych.
- Czasu operacji Firebase.
- Wydajności wszystkich urządzeń mobilnych.
- Produkcyjnego obciążenia Steam API.

Nie należy utożsamiać czasu obliczenia punktacji
z całkowitym czasem odpowiedzi aplikacji.

## 17. Testowanie

### 17.1. Zakres

Testy obejmują:

- Konfigurację systemu.
- Granice rzadkości.
- Obliczenia XP.
- Bonusy.
- Poziomy.
- Rangi.
- Odznaki.
- Agregację punktacji.
- ScoreProvider.
- Powiadomienia.
- Wydajność.
- Regresję istniejących funkcjonalności.
- Autoryzację i izolację użytkowników.
- Produkcyjny build.

### 17.2. Pliki testów automatycznych

| Plik | Obszar testowania |
| --- | --- |
| tests/score.test.mjs | Silnik XP i punktacja |
| tests/level.test.mjs | Poziomy i rangi |
| tests/badge.test.mjs | Odznaki i ich postęp |
| tests/completionistScore.test.mjs | Agregacja punktacji |
| tests/scoreNotification.test.mjs | Powiadomienia |
| tests/scorePerformance.test.mjs | Wydajność silnika XP |
| tests/badgePerformance.test.mjs | Wydajność silnika odznak |

### 17.3. Uruchamianie benchmarków

```bash
node --expose-gc tests/scorePerformance.test.mjs
node --expose-gc tests/badgePerformance.test.mjs
```

### 17.4. Testy powiadomień

```bash
node tests/scoreNotification.test.mjs
```

### 17.5. Walidacja projektu

```bash
npx tsc -b
npm run lint
npm run build
```

### 17.6. Najważniejsze scenariusze regresji

| Operacja | Oczekiwany rezultat |
| --- | --- |
| Pusta biblioteka | 0 XP, poziom 1, Rookie |
| Ukończenie osiągnięcia | Wzrost XP |
| Cofnięcie ukończenia | Usunięcie wkładu XP |
| Ponowne ukończenie | Przywrócenie wkładu XP |
| Usunięcie gry | Usunięcie punktacji gry |
| Zmiana rzadkości | Przeliczenie XP |
| Ukończenie DLC | Bonus 100 XP |
| Ukończenie podstawowej gry | Bonus 250 XP |
| Ukończenie całej gry | Bonus 250 XP |
| Ukończenie roadmapy | Bonus 100 XP |
| Pusta roadmapa | Brak bonusu |
| Gra bez osiągnięć | Brak bonusu ukończenia |
| Identyczna synchronizacja Steam | Brak dodatkowego XP |
| Zmiana użytkownika | Niezależny wynik nowej sesji |
| Pierwszy odczyt punktacji | Brak historycznych powiadomień |
| Wszystkie odznaki odblokowane | 40/40 i nextBadge = null |

### 17.7. Wynik Quality Assurance

| Obszar | Wynik |
| --- | ---: |
| Kryteria testowe i audytowe | 772/772 |
| Kryteria końcowego zamknięcia QA | 40/40 |
| Łącznie | 812/812 |
| Niezaliczone kryteria | 0 |
| Zgłoszone nierozwiązane błędy | 0 |

Wyniki pochodzą ze zgłoszonej weryfikacji
projektu i dostarczonych wyników benchmarków.

Nie oznaczają całkowitej liczby automatycznych
asercji ani niezależnego audytu zewnętrznego.

Szczegółowy raport:

[Quality Assurance Report](qa/v1.1.0-qa-report.md)

## 18. Rozwiązywanie problemów

### 18.1. Punktacja nie aktualizuje się

Sprawdzić:

1. Czy osiągnięcie zostało zapisane.
2. Czy GameProvider otrzymał aktualne dane.
3. Czy ScoreProvider otrzymał nowe źródło danych.
4. Czy punktacja jest gotowa.
5. Czy występuje błąd kontekstu.
6. Czy komponent korzysta z aktualnego wyniku.

### 18.2. Użytkownik utracił XP

Sprawdzić:

1. Czy cofnięto ukończenie osiągnięcia.
2. Czy usunięto grę.
3. Czy zmieniła się rzadkość osiągnięcia.
4. Czy utracono bonus za ukończenie.
5. Czy zmieniono roadmapę.
6. Czy synchronizacja zmieniła dane.

Zmniejszenie punktacji może być prawidłowym
zachowaniem systemu.

### 18.3. Odznaka nie została odblokowana

Sprawdzić:

1. Wymaganie odznaki.
2. Metrykę przypisaną do kategorii.
3. Aktualną wartość metryki.
4. Gotowość punktacji.
5. Poprawność konfiguracji.

### 18.4. Brak powiadomienia

Sprawdzić:

1. Czy istnieje poprzedni gotowy wynik.
2. Czy nastąpiła dodatnia zmiana punktacji.
3. Czy nastąpił wzrost poziomu lub rangi.
4. Czy odblokowano nową odznakę.
5. Czy zakończył się okres debounce.
6. Czy kolejka nie osiągnęła limitu.
7. Czy ScoreNotification jest zamontowany.
8. Czy sesja użytkownika nie została zmieniona.

Pierwszy odczyt istniejącego wyniku nie powinien
generować historycznych powiadomień.

### 18.5. Nieoczekiwanie niska wydajność

Sprawdzić:

1. Liczbę gier i osiągnięć.
2. Częstotliwość przeliczania punktacji.
3. Stabilność zależności memoizacji.
4. Liczbę renderowanych komponentów.
5. Wydajność przy użyciu React Profiler.
6. Różnicę pomiędzy środowiskiem deweloperskim
   a produkcyjnym.

Nie należy optymalizować silnika wyłącznie
na podstawie pojedynczego pomiaru.

## 19. Rozbudowa systemu

### 19.1. Dodawanie odznak

Zalecany proces:

1. Określić wymaganie biznesowe.
2. Wybrać istniejącą lub nową metrykę.
3. Zaktualizować konfigurację.
4. Zapewnić unikalne identyfikatory.
5. Uzupełnić logikę obliczeń.
6. Zaktualizować interfejs.
7. Dodać testy progów.
8. Zaktualizować testy liczby odznak.
9. Sprawdzić powiadomienia.
10. Zaktualizować dokumentację.

### 19.2. Zmiana wartości XP

Zmiana konfiguracji punktacji może wpłynąć
na wszystkich użytkowników.

Przed zmianą należy:

- Określić cel zmiany.
- Przeanalizować wpływ na poziomy.
- Przeanalizować wpływ na rangi.
- Przeanalizować wpływ na odznaki.
- Zaktualizować testy.
- Rozważyć aktualizację wersji konfiguracji.
- Udokumentować zmianę w CHANGELOG.

### 19.3. Dodawanie rang

Nowe rangi powinny posiadać:

- Unikalny identyfikator.
- Nazwę.
- Minimalny poziom.
- Kolor.
- Ikonę.

Należy zweryfikować kolejność rang, granice
poziomów oraz działanie następnej rangi.

### 19.4. Dodawanie bonusów

Nowy bonus powinien posiadać:

- Unikalny identyfikator.
- Wartość XP.
- Jednoznaczne wymaganie.
- Zasady utraty bonusu.
- Testy przypadków granicznych.
- Prezentację w podziale punktacji.

### 19.5. Trwała historia XP

Ewentualne wprowadzenie trwałej historii XP
wymaga osobnego projektu architektonicznego.

Należy uwzględnić:

- Idempotencję zdarzeń.
- Migrację istniejących danych.
- Koszty operacji Firestore.
- Reguły bezpieczeństwa.
- Wersjonowanie konfiguracji.
- Rozwiązywanie konfliktów.
- Obsługę synchronizacji.
- Zasady utraty i przywracania XP.

Nie należy dodawać trwałego salda XP bez
ustalenia relacji pomiędzy tym saldem a
dynamicznym wynikiem biblioteki.

## 19.1. Końcowa weryfikacja Release Candidate

Przed wydaniem wersji 1.1.0 przeprowadzono dodatkową
weryfikację systemu na docelowej głównej wersji Node.js.

Środowisko:

- macOS ARM64.
- Node.js 24.23.0.
- npm 11.21.3.
- NVM 0.41.0.

Wyniki:

| Obszar | Wynik |
| --- | --- |
| Funkcjonalne zestawy testowe | 5/5 PASS |
| Benchmarki XP i odznak | 2/2 PASS |
| Końcowa regresja po aktualizacji zależności | 10/10 PASS |
| ESLint | PASS |
| TypeScript | PASS |
| Production Build | PASS |

Historyczne pomiary przedstawione w rozdziale
dotyczącym wydajności wykonano na Node.js 22.14.0.

Ponowna weryfikacja benchmarków na Node.js 24
nie wykazała zgłoszonych regresji blokujących wydanie.

### Aktualizacje zależności

Podczas przygotowania wydania zaktualizowano
Firebase Admin SDK do wersji 14.5.1.

Zaktualizowano również wybrane zależności przechodnie
ze względów bezpieczeństwa.

Firebase SDK pozostał w wersji 13.4.0.

W głównym package.json zastosowano override
@grpc/grpc-js do wersji 1.14.7 dla @firebase/firestore.

Override wykracza poza deklarowany zakres kompatybilności
pakietu Firestore i powinien zostać ponownie oceniony
przy kolejnych aktualizacjach Firebase.

Końcowe audyty npm głównego projektu oraz backendu
wykazały 0 podatności w dniu 07.12.2026.

Aktualizacje zależności nie zmieniły założeń systemu
punktacji, konfiguracji XP ani modelu danych gamifikacji.

## 20. Znane ograniczenia

1. XP jest wyprowadzane z aktualnej biblioteki.
2. XP może wzrastać i maleć.
3. Poziomy mogą zostać utracone.
4. Rangi mogą zostać utracone.
5. Odznaki mogą zostać utracone.
6. Historia XP nie jest trwale przechowywana.
7. Historia powiadomień nie jest trwale przechowywana.
8. Ponowne zdobycie odznaki może wygenerować powiadomienie.
9. Kolejka powiadomień ma ograniczoną pojemność.
10. Debounce nie gwarantuje jednej partii dla całej synchronizacji.
11. Limity Steam API pozostają zależne od instancji.
12. Własność profilu Steam nie jest niezależnie weryfikowana.
13. Benchmarki wykorzystują dane syntetyczne.
14. Benchmarki nie obejmują renderowania przeglądarkowego.
15. Nie wykonano produkcyjnych testów obciążeniowych globalnego limitu Steam.
16. Testy nie stanowią formalnego audytu bezpieczeństwa.
17. Testy nie stanowią formalnej certyfikacji dostępności.
18. Override gRPC wykracza poza deklarowany zakres wersji Firestore.
19. Zerowy wynik npm audit nie gwarantuje braku przyszłych podatności.

## 21. Podsumowanie

System gamifikacji Completionist 1.1.0 został
zaprojektowany jako dynamiczna warstwa obliczeniowa
oparta na istniejących danych użytkownika.

Centralizacja konfiguracji, oddzielenie logiki
obliczeniowej od interfejsu oraz współdzielenie
wyników przez ScoreProvider umożliwiają dalszą
rozbudowę systemu.

System gamifikacji nie wymaga nowych bezpośrednich
zależności npm, migracji bazy danych ani osobnych
zapisów punktacji w Firebase.

Aktualizacje istniejących zależności związane
z bezpieczeństwem są niezależne od silnika gamifikacji.

## 22. Powiązana dokumentacja

- [README](../README.md)
- [CHANGELOG](../CHANGELOG.md)
- [Quality Assurance Report](qa/v1.1.0-qa-report.md)

---

**Completionist – Your Road to 100%**
