# Completionist

**Your Road to 100%**

Completionist to prywatna aplikacja webowa przeznaczona do
zarządzania biblioteką gier, śledzenia osiągnięć oraz planowania
ukończenia gier w 100%.

Aplikacja łączy zarządzanie osiągnięciami, integrację ze Steam,
interaktywne mapy, roadmapy oraz szczegółowe statystyki
w jednym miejscu.

![Version](https://img.shields.io/badge/version-1.0.1-brightgreen)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Firebase](https://img.shields.io/badge/Database-Firebase-FFCA28)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-black)
![Status](https://img.shields.io/badge/status-stable-brightgreen)

## Wersja produkcyjna

https://completionist-nine.vercel.app/

Dostęp do aplikacji wymaga autoryzacji.

Każdy zalogowany użytkownik posiada niezależną bibliotekę
gier, osiągnięć, roadmap oraz map.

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
- Obsługa wszystkich zalogowanych użytkowników.
- Niezależna synchronizacja danych każdego użytkownika.

Od wersji 1.0.1 integracja Steam jest dostępna dla wszystkich
zalogowanych użytkowników Completionist.

Dostęp do integracji nie wymaga przypisywania identyfikatora
Firebase UID do konfiguracji backendu.

Synchronizacja postępu Steam jest uruchamiana przez użytkownika.

Dostępność danych zależy od ustawień prywatności profilu Steam,
dostępności Steam Web API oraz obsługi osiągnięć przez daną grę.

Integracja nie weryfikuje własności wskazanego profilu Steam.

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
| Uwierzytelnianie | Firebase Authentication |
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

Firebase Authentication zapewnia uwierzytelnianie, natomiast
Cloud Firestore odpowiada za przechowywanie i synchronizację
danych pomiędzy urządzeniami.

Backend Express obsługuje integrację Steam i zabezpiecza
dostęp do klucza Steam Web API.

### Architektura dostępu do Steam API

```mermaid
flowchart TD
    U[Zalogowany użytkownik] --> F[Frontend Completionist]
    F --> T[Żądanie z tokenem Firebase]
    T --> I[Limit adresu IP]
    I --> A[Weryfikacja tokenu Firebase]
    A --> L[Limit użytkownika Firebase UID]
    L --> G[Wspólny limit instancji backendu]
    G --> E[Endpoint Steam]
    E --> S[Steam Web API]
    S --> E
    E --> F
```

Każde żądanie do chronionych endpointów Steam wymaga
prawidłowego tokenu Firebase.

Identyfikator użytkownika jest pobierany ze zweryfikowanego
tokenu po stronie backendu.

Dostęp do integracji Steam nie jest ograniczony do jednego
konta Firebase.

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
FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json
```

Umieść klucz konta serwisowego Firebase w pliku:

```text
server/serviceAccountKey.json
```

Pliki zawierające dane dostępowe nie mogą być publikowane
w repozytorium Git.

### Migracja z wersji 1.0.0

Od wersji 1.0.1 zmienna środowiskowa `ALLOWED_FIREBASE_UID`
nie jest wymagana.

Można ją usunąć z lokalnego pliku `server/.env`.

W środowisku produkcyjnym zmienną należy usunąć dopiero
po pomyślnym wdrożeniu i zweryfikowaniu wersji 1.0.1.

Przed usunięciem zmiennej należy zabezpieczyć jej poprzednią
wartość na potrzeby ewentualnego powrotu do wersji 1.0.0.

Aktualizacja nie wymaga migracji danych Cloud Firestore
ani zmiany istniejących reguł bezpieczeństwa.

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
- FIREBASE_SERVICE_ACCOUNT_JSON

Domena produkcyjna musi być dodana do autoryzowanych
domen Firebase Authentication.

W przypadku testowania wdrożeń Preview należy również
zapewnić odpowiednią konfigurację zmiennych środowiskowych
oraz autoryzowanych domen Firebase.

## Bezpieczeństwo

- Uwierzytelnianie przez Firebase Authentication.
- Izolacja danych poszczególnych użytkowników.
- Reguły bezpieczeństwa Cloud Firestore.
- Weryfikacja tokenów Firebase po stronie backendu.
- Sprawdzanie unieważnienia tokenów Firebase.
- Obowiązkowe uwierzytelnianie dla endpointów Steam.
- Dostęp do integracji Steam dla zalogowanych użytkowników.
- Ograniczanie liczby żądań według adresu IP.
- Ograniczanie liczby żądań według Firebase UID.
- Wspólny limit żądań dla instancji backendu.
- Nagłówki bezpieczeństwa HTTP.
- Wyłączenie przechowywania odpowiedzi API w pamięci cache.
- Przechowywanie kluczy serwerowych poza frontendem.
- Wykluczenie plików z sekretami z repozytorium Git.

### Ograniczenia liczby zapytań

Od wersji 1.0.1 backend wykorzystuje trzy mechanizmy
ograniczania liczby żądań do endpointów integracji Steam.

| Rodzaj limitu | Liczba żądań | Okno czasowe |
| --- | --- | --- |
| Adres IP | 30 | 60 sekund |
| Użytkownik Firebase UID | 15 | 60 sekund |
| Wspólny limit instancji backendu | 120 | 60 sekund |

Limit adresu IP jest sprawdzany przed uwierzytelnieniem.

Limit użytkownika jest sprawdzany na podstawie UID
pobranego ze zweryfikowanego tokenu Firebase.

Wspólny limit ogranicza liczbę żądań dopuszczonych
przez wcześniejsze mechanizmy zabezpieczeń.

Po przekroczeniu odpowiedniego limitu backend zwraca
kod HTTP 429 Too Many Requests.

Liczniki są przechowywane w pamięci poszczególnych
instancji backendu.

W środowisku wieloinstancyjnym, takim jak Vercel,
limity nie są współdzielone pomiędzy instancjami.

Limity dotyczą żądań do backendu Completionist,
a nie bezpośrednio liczby wywołań Steam Web API.

### Kody odpowiedzi API

| Kod HTTP | Znaczenie |
| --- | --- |
| 200 | Prawidłowo obsłużone żądanie |
| 400 | Nieprawidłowe dane wejściowe |
| 401 | Brak uwierzytelnienia lub nieprawidłowy token |
| 429 | Przekroczony limit zapytań |
| 500 | Wewnętrzny błąd serwera |

Tabela przedstawia wybrane kody odpowiedzi API.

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

### Completionist 1.0.0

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

### Completionist 1.0.1 – Steam Multi-User Update

W ramach aktualizacji przeprowadzono dodatkowe testy
funkcjonalne, techniczne, regresyjne oraz testy bezpieczeństwa.

| Obszar | Wynik |
| --- | --- |
| Wstępna weryfikacja | 11/11 |
| Testy bezpieczeństwa i regresyjne | 24/24 |
| Łącznie | 35/35 |

Zweryfikowano między innymi:

- Uruchamianie frontendu i backendu.
- Poprawność kompilacji produkcyjnej.
- Poprawność kodu według ESLint.
- Dostęp do integracji Steam z dwóch niezależnych kont.
- Odrzucanie żądań bez tokenu Firebase.
- Odrzucanie nieprawidłowych tokenów Firebase.
- Działanie limitu zapytań dla adresu IP.
- Działanie limitu zapytań dla użytkownika Firebase.
- Odnawianie limitów zapytań.
- Import i synchronizację osiągnięć Steam.
- Zachowywanie ręcznie wprowadzonych danych.
- Ochronę przed powstawaniem duplikatów.
- Niezależność bibliotek poszczególnych użytkowników.
- Brak ujawniania klucza Steam Web API we frontendzie.

### Wyniki testów limitów zapytań

| Scenariusz | Oczekiwany wynik | Status |
| --- | --- | --- |
| Brak tokenu Firebase | HTTP 401 | Zaliczony |
| Nieprawidłowy token Firebase | HTTP 401 | Zaliczony |
| Przekroczenie limitu IP | HTTP 429 | Zaliczony |
| Przekroczenie limitu UID | HTTP 429 | Zaliczony |
| Przekroczenie wspólnego limitu | HTTP 429 | Nie testowano |

Testy limitów zapytań przeprowadzono w środowisku lokalnym.

W ramach przeprowadzonych testów nie zgłoszono
nierozwiązanych błędów.

Wyniki dotyczą sprawdzonych scenariuszy manualnych
i nie stanowią pełnego audytu bezpieczeństwa ani
automatycznych testów obciążeniowych.

Część pozycji testowych pokrywa się pomiędzy
poszczególnymi etapami weryfikacji.

## Znane ograniczenia

- Limity zapytań są przechowywane w pamięci poszczególnych
  instancji backendu.
- Brak współdzielonego magazynu liczników zapytań.
- Wspólny limit 120 żądań na minutę nie został zweryfikowany
  testem obciążeniowym.
- Integracja Steam nie weryfikuje własności profilu Steam.
- Dostępność danych Steam zależy od ustawień prywatności
  profilu oraz dostępności zewnętrznego API.
- Synchronizacja Steam jest uruchamiana ręcznie.
- Historia aktywności jest obliczana na podstawie aktualnego
  stanu osiągnięć.
- Znaczniki map są przechowywane niezależnie przez MapGenie.

## Wersjonowanie

Projekt wykorzystuje Semantic Versioning:

MAJOR.MINOR.PATCH

- MAJOR – zmiany niekompatybilne.
- MINOR – nowe kompatybilne funkcjonalności.
- PATCH – poprawki błędów.

Numer wersji wyświetlany w interfejsie aplikacji
jest automatycznie pobierany z package.json
podczas budowania projektu.

### Historia wydań

| Wersja | Nazwa | Opis |
| --- | --- | --- |
| 1.0.0 | Initial Release | Pierwsze stabilne wydanie aplikacji |
| 1.0.1 | Steam Multi-User Update | Usunięcie ograniczenia dostępu do integracji Steam i dodatkowe zabezpieczenia |

Szczegółowa historia zmian znajduje się w pliku
[CHANGELOG.md](CHANGELOG.md).

## Dalszy rozwój

Potencjalne kierunki rozwoju:

- Eksperymentalna integracja Epic Games.
- Integracja PlayStation Network.
- Wielojęzyczny interfejs aplikacji.
- Rozbudowany system kopii zapasowych.
- Współdzielony mechanizm ograniczania liczby zapytań.
- Dalsze rozszerzanie funkcjonalności aplikacji.

Realizacja integracji z dodatkowymi platformami gamingowymi
zależy od dostępności odpowiednich interfejsów API,
możliwości technicznych oraz warunków korzystania z usług.

## Status projektu

Wersja 1.0.0 została wydana jako pierwsza stabilna
wersja aplikacji.

Wersja 1.0.1 – Steam Multi-User Update została przygotowana
do wydania i przeszła lokalne testy funkcjonalne,
regresyjne oraz testy bezpieczeństwa.

Completionist jest projektem prywatnym,
przeznaczonym do użytku osobistego, z obsługą
wielu niezależnych kont użytkowników.

## Autor

Aleksander Skierka

---

**Completionist – Your Road to 100%**