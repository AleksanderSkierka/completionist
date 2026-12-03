
# Completionist

**Your Road to 100%**

Completionist to prywatna aplikacja webowa przeznaczona do
zarządzania biblioteką gier, śledzenia osiągnięć oraz planowania
ukończenia gier w 100%.

Aplikacja łączy zarządzanie osiągnięciami, integrację ze Steam,
interaktywne mapy, roadmapy oraz szczegółowe statystyki
w jednym miejscu.

![Version](https://img.shields.io/badge/version-1.0.0-brightgreen)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Firebase](https://img.shields.io/badge/Database-Firebase-FFCA28)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-black)
![Status](https://img.shields.io/badge/status-stable-brightgreen)

## Wersja produkcyjna

https://completionist-nine.vercel.app/

Dostęp do aplikacji wymaga autoryzacji.

## Funkcjonalności

### Dashboard

- Podsumowanie biblioteki gier.
- Ogólny postęp zdobywania osiągnięć.
- Gry najbliższe ukończenia.
- Ostatnio zdobyte osiągnięcia.
- Najrzadsze zdobyte osiągnięcia.
- Wykres aktywności z ostatnich 7 dni.
- Aktualna seria aktywności.
- Nadchodzące etapy roadmap.
- Osiągnięcia możliwe do pominięcia.
- Skróty do głównych modułów aplikacji.

### Biblioteka gier

- Dodawanie, edycja i usuwanie gier.
- Obsługa wielu platform gamingowych.
- Okładki oraz opisy gier.
- Wyszukiwanie, filtrowanie i sortowanie.
- Automatyczne obliczanie postępu ukończenia.
- Wielokolorowe paski postępu uwzględniające DLC.

### Zarządzanie osiągnięciami

- Dodawanie, edycja i usuwanie osiągnięć.
- Oznaczanie osiągnięć jako ukończone.
- Kategorie osiągnięć.
- Poziomy trudności.
- Daty ukończenia.
- Osiągnięcia ukryte.
- Osiągnięcia możliwe do pominięcia.
- Osiągnięcia wymagające gry online.
- Przypisywanie osiągnięć do DLC.
- Liczniki postępu.
- Podzadania i checklisty.
- Własne poradniki, notatki oraz linki.
- Zaawansowane filtrowanie i sortowanie.
- Zbiorcza edycja osiągnięć.
- Import i eksport osiągnięć w formacie JSON.

### Integracja Steam

- Import osiągnięć na podstawie Steam App ID.
- Pobieranie nazw, opisów oraz ikon osiągnięć.
- Rozpoznawanie profilu Steam.
- Synchronizacja zdobytych osiągnięć.
- Pobieranie dat zdobycia osiągnięć.
- Globalne statystyki rzadkości.
- Automatyczna klasyfikacja rzadkości.
- Ochrona ręcznie wprowadzonych danych podczas synchronizacji.
- Zabezpieczenie przed powstawaniem duplikatów.

Synchronizacja postępu Steam jest uruchamiana przez użytkownika.

### Roadmapy

- Tworzenie planów ukończenia gier.
- Podział roadmap na etapy.
- Przypisywanie osiągnięć do etapów.
- Ustalanie priorytetów.
- Zmiana kolejności etapów.
- Automatyczne obliczanie postępu.
- Globalny widok roadmap.
- Szczegółowe statystyki realizacji roadmap.

### Interaktywne mapy

- Integracja z MapGenie.
- Obsługa wielu map przypisanych do jednej gry.
- Dodawanie map przez adres URL lub kod iframe.
- Grupowanie map według regionów, światów i DLC.
- Tryb pełnoekranowy.
- Zwijany panel nawigacyjny.
- Zapamiętywanie ostatnio wybranej mapy.
- Ładowanie wyłącznie aktywnej mapy.
- Obsługa problemów z połączeniem internetowym.

Znaczniki map są zarządzane przez MapGenie, niezależnie
od bazy danych Completionist.

### Statystyki

- Ogólne statystyki biblioteki.
- Statystyki według platform.
- Statystyki według kategorii.
- Statystyki według rzadkości.
- Statystyki według poziomu trudności.
- Rankingi gier i osiągnięć.
- Interaktywne wykresy.
- Statystyki realizacji roadmap.

### Kalendarz aktywności

- Kalendarz aktywności z ostatnich 365 dni.
- Wizualizacja intensywności aktywności.
- Szczegółowa lista osiągnięć zdobytych danego dnia.
- Aktualna i najdłuższa seria aktywności.
- Najbardziej aktywny dzień i miesiąc.
- Filtrowanie według gry oraz zakresu czasu.
- Wykresy aktywności i postępu skumulowanego.

Historia aktywności jest obliczana na podstawie aktualnie
ukończonych osiągnięć i zapisanych dat ich zdobycia.

## Technologie

| Obszar | Technologia |
| --- | --- |
| Frontend | React |
| Język | TypeScript |
| Build tool | Vite |
| Routing | React Router |
| Backend | Node.js, Express |
| Baza danych | Cloud Firestore |
| Autoryzacja | Firebase Authentication |
| Administracja Firebase | Firebase Admin SDK |
| Integracja gamingowa | Steam Web API |
| Mapy | MapGenie |
| Wykresy | Recharts |
| Ikony | Lucide React |
| Stylowanie | CSS |
| Hosting | Vercel |
| Kontrola wersji | Git, GitHub |

## Architektura

```mermaid
flowchart TD
    U[Użytkownik] --> F[React + TypeScript]
    F --> A[Firebase Authentication]
    F --> D[Cloud Firestore]
    F --> B[Express API]
    B --> V[Firebase Admin SDK]
    B --> S[Steam Web API]
    F --> M[MapGenie]
```

Frontend odpowiada za interfejs użytkownika i zarządzanie
danymi aplikacji.

Firebase Authentication zapewnia autoryzację, natomiast
Cloud Firestore odpowiada za przechowywanie i synchronizację
danych pomiędzy urządzeniami.

Backend Express obsługuje integrację Steam i zabezpiecza
dostęp do klucza Steam Web API.

## Wymagania

- Node.js 24.x.
- npm.
- Konto Firebase.
- Projekt Cloud Firestore.
- Klucz Steam Web API.
- Konto GitHub.
- Konto Vercel w przypadku wdrożenia produkcyjnego.

## Instalacja lokalna

Po sklonowaniu prywatnego repozytorium przejdź do katalogu
projektu i zainstaluj zależności.

```bash
npm ci
npm --prefix server ci
```

## Konfiguracja środowiska

### Frontend

Utwórz plik `.env.local` w głównym katalogu projektu.

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Wartości należy pobrać z konfiguracji aplikacji webowej
w konsoli Firebase.

### Backend

Utwórz plik `server/.env`.

```env
STEAM_API_KEY=
ALLOWED_FIREBASE_UID=
FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
```

Umieść klucz konta serwisowego Firebase w pliku:

```text
server/serviceAccountKey.json
```

Pliki zawierające dane dostępowe nie mogą być publikowane
w repozytorium Git.

## Uruchamianie lokalne

Terminal 1 – backend:

```bash
npm run server
```

Terminal 2 – frontend:

```bash
npm run dev
```

Domyślny adres frontendu:

```text
http://localhost:5173
```

Domyślny adres backendu:

```text
http://localhost:3001
```

Żądania do backendu są przekazywane przez proxy Vite.

## Dostępne polecenia

| Polecenie | Opis |
| --- | --- |
| npm run dev | Uruchomienie frontendu |
| npm run server | Uruchomienie backendu |
| npm run lint | Sprawdzenie kodu przez ESLint |
| npm run build | Kompilacja produkcyjna |
| npm run preview | Podgląd produkcyjnego frontendu |

Vite Preview nie uruchamia backendu Express.

## Wdrożenie produkcyjne

Aplikacja jest wdrażana na platformie Vercel
z prywatnego repozytorium GitHub.

W konfiguracji projektu Vercel należy ustawić:

- VITE_FIREBASE_API_KEY
- VITE_FIREBASE_AUTH_DOMAIN
- VITE_FIREBASE_PROJECT_ID
- VITE_FIREBASE_STORAGE_BUCKET
- VITE_FIREBASE_MESSAGING_SENDER_ID
- VITE_FIREBASE_APP_ID
- STEAM_API_KEY
- ALLOWED_FIREBASE_UID
- FIREBASE_SERVICE_ACCOUNT_JSON

Domena produkcyjna musi być dodana do autoryzowanych
domen Firebase Authentication.

## Bezpieczeństwo

- Autoryzacja przez Firebase Authentication.
- Izolacja danych poszczególnych użytkowników.
- Reguły bezpieczeństwa Cloud Firestore.
- Weryfikacja tokenów Firebase po stronie backendu.
- Kontrola dostępu do Steam API na podstawie Firebase UID.
- Ograniczanie liczby żądań do Steam API.
- Nagłówki bezpieczeństwa HTTP.
- Przechowywanie kluczy serwerowych poza frontendem.
- Wykluczenie plików z sekretami z repozytorium Git.

## Optymalizacja

- Lazy loading podstron.
- Dzielenie kodu na mniejsze fragmenty.
- Optymalizacja subskrypcji Firestore.
- Eliminacja powielonych subskrypcji roadmap.
- Aktualizacja danych na podstawie zmian dokumentów.
- Zachowywanie referencji niezmienionych danych.
- Memoizacja komponentów React.
- Memoizacja filtrowania i sortowania.
- Memoizacja obliczeń statystycznych.
- Ładowanie wyłącznie aktywnej mapy.

## Testy

Przed wydaniem wersji 1.0.0 przeprowadzono manualne
testy funkcjonalne, regresyjne i integracyjne.

| Obszar | Wynik |
| --- | --- |
| Autoryzacja i bezpieczeństwo | 29/29 |
| Biblioteka i osiągnięcia | 79/79 |
| Integracja Steam | 61/61 |
| Roadmapy, mapy i statystyki | 123/123 |
| Końcowe testy integracyjne | 72/72 |
| Automatyczne wersjonowanie | 10/10 |
| Łącznie | 374/374 |

W ramach przeprowadzonych testów nie zgłoszono
nierozwiązanych błędów.

Wyniki dotyczą sprawdzonych scenariuszy manualnych
i nie stanowią pełnego audytu bezpieczeństwa ani
automatycznych testów obciążeniowych.

## Wersjonowanie

Projekt wykorzystuje Semantic Versioning:

MAJOR.MINOR.PATCH

- MAJOR – zmiany niekompatybilne.
- MINOR – nowe kompatybilne funkcjonalności.
- PATCH – poprawki błędów.

Numer wersji wyświetlany w interfejsie aplikacji
jest automatycznie pobierany z package.json
podczas budowania projektu.

## Dalszy rozwój

Potencjalne kierunki rozwoju:

- Integracja PlayStation Network.
- Rozbudowany system kopii zapasowych.
- Dalsze rozszerzanie funkcjonalności aplikacji.

## Status projektu

Wersja 1.0.0 została przygotowana do wydania.

Completionist jest projektem prywatnym,
przeznaczonym do użytku osobistego.

## Autor

Aleksander Skierka

---

**Completionist – Your Road to 100%**
