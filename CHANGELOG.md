
# Changelog

Wszystkie istotne zmiany w projekcie Completionist
będą dokumentowane w tym pliku.

Format bazuje na Keep a Changelog.
Projekt wykorzystuje Semantic Versioning.

## [Unreleased]

## [1.2.0] – 2026-12-08 – Game Management, Personalisation & Social Update

### Dodano

#### Game Management

- Game Tracker z widokiem tabeli i tablicą Kanban.
- Przeciąganie gier pomiędzy statusami.
- Listę życzeń oraz status wstrzymanej gry.
- Priorytety gier.
- Konfigurowalne kolumny tabeli.
- Rozwijane listy osiągnięć.
- Panel szczegółów gry.
- Operacje zbiorcze.
- Zapisywanie własnych filtrów.
- Widok listy biblioteki.
- Sortowanie biblioteki według XP.
- Przeglądanie historycznych lat kalendarza aktywności.

#### Personalisation

- Centralny panel ustawień aplikacji.
- Cztery motywy interfejsu.
- Sześć kolorów akcentu.
- Tryb kompaktowy.
- Konfigurację animacji.
- Wybór domyślnej strony startowej.
- Preferencje biblioteki i osiągnięć.
- Konfigurację powiadomień gamifikacji.
- Preferencje integracji Steam.
- Synchronizację ustawień pomiędzy urządzeniami.

#### Social

- Rozbudowane profile użytkowników.
- Awatary, banery i BIO.
- Unikalne sześciocyfrowe identyfikatory.
- Wyróżnione gry i odznaki.
- Wyszukiwanie znajomych.
- System zaproszeń do znajomych.
- Przeglądanie udostępnionych profili.
- Biblioteki i osiągnięcia znajomych.
- Galerie odznak znajomych.
- Kalendarze aktywności znajomych.
- Udostępniane listy życzeń.
- Rankingi znajomych według XP, gier,
  osiągnięć oraz odznak.

#### Privacy and Security

- Ustawienia widoczności poszczególnych sekcji.
- Blokowanie nowych zaproszeń.
- Reguły Firestore dla danych społecznościowych.
- Oddzielne dokumenty danych społecznościowych.
- Okresową weryfikację dostępu do danych znajomych.

### Zmieniono

- Rozszerzono bibliotekę o zapamiętywanie sortowania.
- Rozbudowano profil systemu gamifikacji.
- Dostosowano interfejs do wielu motywów.
- Rozszerzono kalendarz aktywności o wybór roku.
- Wyłączono gry z listy życzeń ze statystyk
  posiadanej biblioteki i punktacji XP.
- Rozdzielono adres startowy aplikacji od Dashboardu.
- Rozszerzono import osiągnięć Steam na gry
  przypisane do innych platform.
- Podłączono preferencje języka i synchronizacji Steam.
- Rozszerzono ustawienia wyświetlania osiągnięć.
- Dodano konfigurowalny czas powiadomień.

### Znane ograniczenia

- Ranking nie zapewnia ochrony przed celowym
  fałszowaniem własnej punktacji.
- Zmiany prywatności nie usuwają danych
  wcześniej pobranych przez innych użytkowników.
- Identyfikatory wyróżnionych elementów mogą być
  dostępne w udostępnionym profilu.
- Automatyczna weryfikacja dostępu może resetować
  stan aktualnie przeglądanej zakładki profilu.
- Ochrona przed spoilerami nie obejmuje wszystkich
  możliwych widoków aplikacji.
- Potwierdzanie cofnięcia osiągnięcia nie obejmuje
  wszystkich operacji zbiorczych.
- Import osiągnięć innych platform nie synchronizuje
  rzeczywistego postępu tych platform.
- Listy osiągnięć mogą różnić się między platformami.
- Nie przeprowadzono formalnego audytu bezpieczeństwa.

### Poza zakresem aktualizacji

- Pełne kopie zapasowe danych.
- Globalny import i eksport danych użytkownika.
- Integracja PlayStation Network.
- Automatyczna synchronizacja postępu Epic Games i GOG.

### Status wydania

- Feature Complete: zakończono.
- Weryfikacja funkcjonalna: potwierdzona przez użytkownika
  podczas implementacji poszczególnych etapów.
- Production Release: zakończono pomyślnie (08.12.2026).

---

## [1.1.0] – Gamification Update - 07.12.2026

### Dodano

#### System punktów doświadczenia (XP)

- Dynamiczny system punktów doświadczenia oparty na ukończonych osiągnięciach.
- Sześć kategorii rzadkości osiągnięć:
  - Common – 10 XP.
  - Uncommon – 25 XP.
  - Rare – 50 XP.
  - Very Rare – 100 XP.
  - Legendary – 250 XP.
  - Unknown – 10 XP.
- Automatyczne przeliczanie punktacji na podstawie globalnej rzadkości osiągnięć Steam.
- Obsługę osiągnięć bez informacji o globalnej rzadkości.
- Rozróżnienie zdobytych oraz potencjalnych punktów doświadczenia.
- Szczegółowe podsumowanie punktacji poszczególnych gier.
- Podział punktacji na XP za osiągnięcia oraz bonusy.

#### Bonusy za ukończenie

- Bonus 250 XP za ukończenie podstawowej gry.
- Bonus 100 XP za ukończenie pojedynczego DLC.
- Bonus 250 XP za ukończenie całej gry wraz z DLC.
- Bonus 100 XP za ukończenie roadmapy.
- Automatyczne przeliczanie bonusów po zmianie postępu.
- Obsługę gier bez DLC oraz gier bez osiągnięć.
- Weryfikację poprawności roadmap przed przyznaniem bonusu.

#### Poziomy i rangi gracza

- System poziomów rozpoczynający się od poziomu 1.
- Rosnące wymagania XP dla kolejnych poziomów.
- Automatyczne obliczanie aktualnego poziomu.
- Informacje o postępie do następnego poziomu.
- Informacje o liczbie punktów wymaganych do kolejnego poziomu.
- Informacje o następnej randze.
- Osiem rang gracza:
  - Rookie.
  - Explorer.
  - Collector.
  - Achievement Hunter.
  - Elite Hunter.
  - Completion Master.
  - Grandmaster.
  - Completionist Legend.
- Graficzne oznaczenia poziomów i rang.

#### System odznak

- 40 automatycznie przyznawanych odznak.
- Osiem kategorii odznak:
  - Achievement Collector.
  - Perfectionist.
  - Legend Hunter.
  - On Fire.
  - Roadmap Master.
  - DLC Conqueror.
  - Game Explorer.
  - Veteran.
- Pięć poziomów odznak: Bronze, Silver, Gold, Platinum i Diamond.
- Automatyczne obliczanie postępu każdej odznaki.
- Informacje o wymaganiach odblokowania.
- Wykrywanie nowo odblokowanych odznak.
- Wykrywanie utraconych odznak.
- Podsumowanie odblokowanych i zablokowanych odznak.
- Informacje o kolejnej odznace możliwej do zdobycia.

#### Profil użytkownika

- Nową stronę profilu użytkownika.
- Podsumowanie punktów doświadczenia.
- Aktualny poziom i rangę gracza.
- Pasek postępu do następnego poziomu.
- Podział XP według rzadkości osiągnięć.
- Podział XP według rodzaju bonusów.
- Statystyki ukończonych gier, DLC i roadmap.
- Statystyki legendarnych osiągnięć.
- Statystyki aktywności i serii aktywności.
- Statystyki osiągnięć potwierdzonych przez Steam.
- Podsumowanie kolekcji odznak.

#### Galeria odznak

- Galerię wszystkich 40 odznak.
- Rozróżnienie odznak odblokowanych i zablokowanych.
- Filtrowanie odznak.
- Graficzne oznaczenia poziomów odznak.
- Szczegółowe informacje o wymaganiach.
- Wizualizację postępu zdobywania odznak.
- Responsywny układ galerii.

#### Dashboard i nawigacja

- Widget aktualnego poziomu i rangi gracza.
- Widget łącznej punktacji XP.
- Pasek postępu do kolejnego poziomu.
- Podsumowanie odznak na Dashboardzie.
- Informacje o kolejnych odznakach.
- Widget punktacji w bocznym panelu nawigacyjnym.
- Dostęp do profilu użytkownika z nawigacji.

#### Powiadomienia i animacje

- Powiadomienia o zdobyciu punktów XP.
- Powiadomienia o osiągnięciu nowego poziomu.
- Powiadomienia o osiągnięciu nowej rangi.
- Powiadomienia o odblokowaniu odznak.
- Mechanizm grupowania zmian punktacji.
- Kolejkę powiadomień.
- Limit trzech jednocześnie widocznych powiadomień.
- Limit dwunastu oczekujących powiadomień.
- Automatyczne zamykanie powiadomień.
- Możliwość ręcznego zamknięcia powiadomienia.
- Obsługę preferencji ograniczonego ruchu.
- Pomijanie powiadomień podczas pierwszego odczytu istniejącego stanu biblioteki.

### Zmieniono

- Rozszerzono karty gier o informacje dotyczące zdobytych punktów XP.
- Rozszerzono karty osiągnięć o wartość punktową.
- Rozszerzono szczegóły gry o podsumowanie punktacji i bonusów.
- Rozszerzono Dashboard o statystyki systemu gamifikacji.
- Rozszerzono panel nawigacyjny o informacje dotyczące poziomu gracza.
- Zintegrowano istniejące dane Steam z systemem punktacji.
- Zintegrowano postęp DLC i roadmap z systemem bonusów.
- Rozszerzono obsługę stanów ładowania i błędów o elementy gamifikacji.

### Architektura

- Dodano centralną konfigurację systemu punktacji.
- Dodano niezależny silnik obliczania XP.
- Dodano silnik obliczania poziomów i rang.
- Dodano silnik obliczania postępu odznak.
- Dodano wspólny model danych CompletionistScore.
- Dodano ScoreProvider oraz ScoreContext.
- Dodano hook useCompletionistScore.
- Dodano mechanizm indeksowania punktacji gier według identyfikatora.
- Dodano mechanizm aktualizacji statystyk aktywności po zmianie dnia.
- Zachowano obliczanie punktacji po stronie klienta.
- Zachowano istniejący model danych użytkownika.
- Nie wprowadzono nowych kolekcji Firestore na potrzeby gamifikacji.
- Nie wprowadzono dodatkowych dokumentów XP, poziomów, rang ani odznak.
- Nie wprowadzono wymaganej migracji bazy danych.
- System gamifikacji nie wymaga nowych bezpośrednich zależności npm.
- Nie wprowadzono dodatkowych wymaganych płatnych usług.

### Wydajność

- Zastosowano memoizację obliczeń punktacji.
- Scentralizowano obliczenia systemu gamifikacji.
- Ograniczono zbędne przeliczanie punktacji podczas nawigacji.
- Udostępniono wspólny wynik obliczeń komponentom aplikacji.
- Zachowano brak dodatkowych zapisów Firestore na potrzeby punktacji.
- Dodano benchmarki silnika XP.
- Dodano benchmarki silnika odznak.

Wyniki benchmarku silnika XP:

| Gry | Osiągnięcia | Średni czas | Mediana | P95 |
| ---: | ---: | ---: | ---: | ---: |
| 5 | 100 | 0.20 ms | 0.15 ms | 0.47 ms |
| 25 | 1000 | 0.85 ms | 0.70 ms | 1.78 ms |
| 100 | 10000 | 5.14 ms | 5.01 ms | 6.56 ms |
| 500 | 50000 | 33.35 ms | 34.72 ms | 42.17 ms |
| 1000 | 100000 | 74.36 ms | 72.43 ms | 107.69 ms |

- Wszystkie pięć scenariuszy benchmarku XP spełniło skonfigurowane wymagania.
- Wszystkie dziesięć scenariuszy benchmarku odznak zakończyło się powodzeniem.
- Benchmark silnika odznak obejmował 100000 zmierzonych operacji.
- Testy wykonano na macOS ARM64 z Node.js 22.14.0.
- Wyniki dotyczą obliczeń na danych syntetycznych, a nie renderowania interfejsu lub opóźnień Firebase.

### Bezpieczeństwo i integralność danych

- Zachowano izolację bibliotek, punktacji i odznak poszczególnych użytkowników.
- Zachowano istniejące mechanizmy autoryzacji Firebase.
- Zachowano istniejące reguły dostępu do danych.
- Zachowano mechanizmy zabezpieczeń integracji Steam.
- Zachowano istniejące limity zapytań Steam API.
- Punktacja jest wyznaczana na podstawie aktualnego stanu biblioteki.
- Wielokrotna zmiana statusu osiągnięcia nie kumuluje dodatkowych punktów XP.
- Cofnięcie ukończenia osiągnięcia powoduje ponowne przeliczenie punktacji.
- Usunięcie gry powoduje usunięcie jej wkładu do punktacji.
- Ponowna synchronizacja Steam przy niezmienionych danych nie zwiększa punktacji.
- Powiadomienia gamifikacji są izolowane pomiędzy sesjami użytkowników.

### Aktualizacje bezpieczeństwa i zależności

- Zaktualizowano Firebase Admin SDK z 13.10.0 do 14.5.1
  w głównym projekcie oraz lokalnym backendzie.
- Zaktualizowano cross-spawn z 7.0.6 do 7.1.2.
- Zaktualizowano minimatch z 11.0.9 do 11.0.10.
- Zaktualizowano websocket-driver z 0.8.1 do 0.8.3
  w głównym projekcie i backendzie.
- Zachowano Firebase SDK w wersji 13.4.0.
- Zastosowano ograniczony override @grpc/grpc-js
  do wersji 1.14.7 dla @firebase/firestore.
- Zaktualizowano przechodnie zależności Firebase Admin SDK.
- Usunięto podatności zgłoszone przez końcowy npm audit.
- Uzyskano wynik 0 wykrytych podatności dla głównego
  projektu i backendu w dniu 07.12.2026.

Override gRPC wykracza poza zakres wersji deklarowany
przez aktualny pakiet Firestore i wymaga ponownego
przeglądu przy kolejnych aktualizacjach Firebase.

### Środowisko deweloperskie

- Przeprowadzono migrację lokalnego środowiska do Node.js 24.
- Zweryfikowano projekt na Node.js 24.23.0 i npm 11.21.3.
- Skonfigurowano NVM 0.41.0.
- Zachowano architekturę ARM64.
- Dodano konfigurację .gitattributes.
- Ujednolicono zakończenia linii plików tekstowych do LF.
- Zachowano niezależne wersjonowanie lokalnego backendu.

### Testy i weryfikacja

| Obszar | Wynik |
| --- | ---: |
| Audyt repozytorium | 14/14 |
| Testy automatyczne | 13/13 |
| Wydajność silnika XP | 5/5 |
| Wydajność silnika odznak | 10/10 |
| Wydajność ScoreProvider | 30/30 |
| Przypadki skrajne | 42/42 |
| Audyt operacji Firebase | 30/30 |
| Autoryzacja i izolacja użytkowników | 56/56 |
| Regresja biblioteki gier | 70/70 |
| Regresja osiągnięć | 104/104 |
| Regresja roadmap | 75/75 |
| Regresja integracji Steam | 106/106 |
| Regresja interfejsu | 135/135 |
| Audyt produkcyjnego buildu | 82/82 |
| Suma kryteriów testowych i audytowych | 772/772 |
| Raport końcowy i zamknięcie QA | 40/40 |
| Łącznie | 812/812 |

- Wszystkie zgłoszone kryteria zostały zaliczone.
- Nie zgłoszono nierozwiązanych błędów.
- Zgłoszony wynik weryfikacji TypeScript: PASS.
- Zgłoszony wynik weryfikacji ESLint: PASS.
- Zgłoszony wynik produkcyjnego buildu Vite: PASS.
- Przeprowadzono regresję istniejących funkcjonalności.
- Przeprowadzono testy responsywności i nawigacji klawiaturą.
- Przeprowadzono weryfikację Production Preview.
- Przeprowadzono przegląd Lighthouse oraz npm audit.

Wynik 812/812 obejmuje kryteria testowe, audytowe i organizacyjne,
a nie całkowitą liczbę automatycznych asercji.

Szczegółowy raport:

[Completionist 1.1.0 – QA Report](docs/qa/v1.1.0-qa-report.md)

### Końcowa weryfikacja Release Candidate

- Ponownie wykonano pięć funkcjonalnych zestawów testowych
  na Node.js 24.23.0: 5/5 PASS.
- Ponownie wykonano dwa zestawy benchmarków: 2/2 PASS.
- Nie zgłoszono regresji wydajności blokujących wydanie.
- Po aktualizacji zależności wykonano końcową regresję: 10/10 PASS.
- Potwierdzono poprawne działanie uwierzytelniania,
  biblioteki, osiągnięć, gamifikacji i integracji Steam.
- ESLint, TypeScript i Production Build: PASS.
- Końcowy npm audit: 0 wykrytych podatności w obu projektach.

Wyniki końcowej weryfikacji są odrębne od historycznego
wyniku 812/812 kryteriów etapu Quality Assurance.

### Dokumentacja

- Rozszerzono README o opis systemu gamifikacji.
- Dodano tabele punktacji, bonusów, poziomów i rang.
- Dodano diagram architektury systemu gamifikacji.
- Udokumentowano wyniki testów i benchmarków.
- Udokumentowano ograniczenia systemu punktacji.
- Dodano szczegółowy raport Quality Assurance.
- Dodano szczegółową dokumentację techniczną systemu gamifikacji.
- [Gamification System](docs/gamification.md).

### Znane ograniczenia

- Punkty XP są obliczane dynamicznie na podstawie aktualnej biblioteki.
- Zmiana rzadkości osiągnięcia może zwiększyć lub zmniejszyć punktację.
- Poziomy, rangi i odznaki mogą zostać utracone.
- Historia zdobywania XP nie jest trwale przechowywana.
- Historia powiadomień nie jest trwale przechowywana.
- Ponowne odblokowanie utraconej odznaki może wygenerować kolejne powiadomienie.
- Kolejka powiadomień ma ograniczoną pojemność.
- Grupowanie zmian nie gwarantuje pojedynczego powiadomienia dla całej synchronizacji Steam.
- Limity Steam API pozostają zależne od instancji backendu.
- Własność profilu Steam nie jest niezależnie weryfikowana.
- Benchmarki nie obejmują pełnego środowiska przeglądarkowego.
- Globalny limit Steam API nie został zweryfikowany produkcyjnymi testami obciążeniowymi.
- Testy nie stanowią formalnego audytu bezpieczeństwa ani certyfikacji dostępności.

### Status wydania

- Feature Complete: zakończono.
- Quality Assurance: zakończono.
- Documentation and Versioning: zakończono.
- Release Candidate: zweryfikowano lokalnie.
- Production Release: zakończono 07.12.2026.

Wersja 1.1.0 została wdrożona produkcyjnie
07.12.2026.

- Vercel Production Deployment: PASS.
- Production Smoke Test: 6/6 PASS.
- Potwierdzono poprawne działanie aplikacji na produkcji.

---

## [1.0.1] – Steam Multi-User Update - 04.12.2026

### Zmieniono

- Udostępniono integrację Steam wszystkim zalogowanym użytkownikom Completionist.
- Usunięto ograniczenie dostępu do integracji Steam na podstawie pojedynczego identyfikatora UID Firebase.
- Zachowano niezależność bibliotek gier i osiągnięć poszczególnych użytkowników.

### Bezpieczeństwo

- Zachowano obowiązkową weryfikację tokenów Firebase dla wszystkich endpointów integracji Steam.
- Zachowano limit 30 zapytań na minutę dla adresu IP.
- Wprowadzono limit 15 zapytań na minutę dla użytkownika Firebase.
- Wprowadzono wspólny limit 120 zapytań na minutę dla pojedynczej instancji backendu.
- Usunięto zależność backendu od zmiennej środowiskowej `ALLOWED_FIREBASE_UID`.

### Testy

- Wstępna weryfikacja: 11/11 pozycji zaliczonych.
- Testy bezpieczeństwa i testy regresyjne: 24/24 pozycji zaliczonych.
- Potwierdzono poprawne działanie integracji Steam na dwóch niezależnych kontach.
- Nie zgłoszono błędów podczas przeprowadzonych testów.

### Znane ograniczenia

- Liczniki limitów zapytań są przechowywane w pamięci poszczególnych instancji backendu.
- Wspólny limit 120 zapytań na minutę nie został zweryfikowany testem obciążeniowym.
- Integracja Steam nie weryfikuje własności wskazanego profilu Steam.

---

## [1.0.0] - 2026-12-03

Pierwsze oficjalne wydanie aplikacji Completionist.

### Added

#### Podstawy aplikacji

- Interfejs użytkownika inspirowany platformą Steam.
- Responsywny układ aplikacji.
- Autoryzacja Firebase Authentication.
- Przechowywanie danych w Cloud Firestore.
- Synchronizacja danych pomiędzy urządzeniami.
- Prywatna przestrzeń danych użytkownika.

#### Biblioteka gier

- Dodawanie, edycja i usuwanie gier.
- Obsługa wielu platform gamingowych.
- Okładki oraz opisy gier.
- Wyszukiwanie, filtrowanie i sortowanie.
- Automatyczne obliczanie postępu ukończenia.
- Wielokolorowe paski postępu DLC.

#### Osiągnięcia

- Pełne zarządzanie osiągnięciami.
- Kategorie oraz poziomy trudności.
- Oznaczenia osiągnięć ukrytych, online i missable.
- Obsługa dodatków DLC.
- Liczniki postępu.
- Podzadania i checklisty.
- Własne poradniki, notatki i linki.
- Daty ukończenia osiągnięć.
- Zaawansowane filtrowanie i sortowanie.
- Zapamiętywanie ustawień filtrów.
- Zbiorcza edycja osiągnięć.
- Import i eksport osiągnięć w formacie JSON.

#### Steam

- Integracja ze Steam Web API.
- Import osiągnięć na podstawie Steam App ID.
- Rozpoznawanie profili Steam.
- Synchronizacja postępu gracza.
- Pobieranie ikon i opisów osiągnięć.
- Pobieranie dat zdobycia osiągnięć.
- Globalne statystyki rzadkości.
- Klasyfikacja osiągnięć według rzadkości.
- Zachowywanie ręcznie wprowadzonych danych.
- Zabezpieczenie przed duplikatami.

#### Roadmapy

- Tworzenie roadmap ukończenia gier.
- Tworzenie i edycja etapów.
- Priorytety etapów.
- Przypisywanie osiągnięć do etapów.
- Zmiana kolejności etapów.
- Automatyczne obliczanie postępu.
- Globalna przeglądarka roadmap.
- Statystyki realizacji roadmap.

#### Mapy

- Integracja z MapGenie.
- Obsługa wielu map dla jednej gry.
- Import map przez URL lub kod iframe.
- Grupowanie map według regionów i światów.
- Edycja, usuwanie i zmiana kolejności map.
- Konfigurowalna wysokość mapy.
- Tryb pełnoekranowy.
- Zwijany panel boczny.
- Zapamiętywanie ostatnio wybranej mapy.
- Obsługa problemów z połączeniem internetowym.

#### Dashboard

- Podsumowanie biblioteki.
- Ogólny postęp osiągnięć.
- Gry najbliższe ukończenia.
- Ostatnio zdobyte osiągnięcia.
- Najrzadsze zdobyte osiągnięcia.
- Osiągnięcia możliwe do pominięcia.
- Nadchodzące etapy roadmap.
- Wykres aktywności z ostatnich 7 dni.
- Aktualna seria aktywności.
- Skróty nawigacyjne.

#### Statystyki i aktywność

- Szczegółowe statystyki biblioteki.
- Statystyki według platform.
- Statystyki według kategorii.
- Statystyki według rzadkości.
- Statystyki według trudności.
- Interaktywne wykresy.
- Rankingi gier i osiągnięć.
- Kalendarz aktywności z ostatnich 365 dni.
- Szczegółowy podgląd osiągnięć zdobytych danego dnia.
- Aktualna i najdłuższa seria aktywności.
- Najbardziej aktywny dzień i miesiąc.
- Filtrowanie historii aktywności.
- Wykres postępu skumulowanego.

#### Bezpieczeństwo

- Reguły dostępu do danych Cloud Firestore.
- Weryfikacja tokenów Firebase przez backend.
- Kontrola dostępu do integracji Steam.
- Ograniczanie liczby żądań API.
- Nagłówki bezpieczeństwa HTTP.
- Przechowywanie sekretów poza frontendem.
- Prywatne repozytorium GitHub.

#### Wdrożenie i wersjonowanie

- Wdrożenie produkcyjne na Vercelu.
- Obsługa backendu Express w środowisku produkcyjnym.
- Automatyczne wyświetlanie numeru wersji aplikacji.
- Dokumentacja projektu README.
- Historia zmian CHANGELOG.

### Changed

- Zoptymalizowano strukturę bundla produkcyjnego.
- Wprowadzono lazy loading podstron.
- Rozdzielono główne zależności na osobne fragmenty.
- Zoptymalizowano subskrypcje Firestore.
- Wyeliminowano powielone subskrypcje roadmap.
- Wprowadzono aktualizację danych na podstawie docChanges.
- Zoptymalizowano renderowanie komponentów React.
- Zoptymalizowano filtrowanie i sortowanie osiągnięć.
- Zoptymalizowano obliczenia statystyczne.
- Ograniczono ładowanie map do aktywnej mapy.

### Fixed

- Poprawiono wyświetlanie globalnej rzadkości osiągnięć.
- Poprawiono widoczność pól zaznaczania osiągnięć
  podczas edycji zbiorczej.
- Poprawiono wizualne oznaczenie ukończonych osiągnięć.
- Poprawiono odstępy w formularzach roadmap.
- Poprawiono konfigurację produkcyjnego backendu Steam.
- Dostosowano import package.json do trybu NodeNext.

### Verification

- Autoryzacja i bezpieczeństwo: 29/29.
- Biblioteka gier i osiągnięcia: 79/79.
- Integracja Steam: 61/61.
- Testy regresyjne modułów: 123/123.
- Końcowe testy integracyjne: 72/72.
- Automatyczne wersjonowanie: 10/10.

Łącznie: 374/374 zaliczonych pozycji testowych.

Brak zgłoszonych nierozwiązanych błędów
w ramach przeprowadzonych testów manualnych.

### Deferred

Poza zakresem wersji 1.0.0 pozostają:

- Integracja PlayStation Network.
- Pełny system kopii zapasowych.
- Implementacja PWA.
- Wirtualizacja list osiągnięć.
- Dodatkowa optymalizacja obrazów.
- Kolekcje osiągnięć z różnych gier.
