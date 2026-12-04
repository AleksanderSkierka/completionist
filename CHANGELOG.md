
# Changelog

Wszystkie istotne zmiany w projekcie Completionist
będą dokumentowane w tym pliku.

Format bazuje na Keep a Changelog.
Projekt wykorzystuje Semantic Versioning.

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
