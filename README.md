# Completionist

**Your Road to 100%**

Completionist to prywatna aplikacja webowa przeznaczona do
zarządzania biblioteką gier, śledzenia osiągnięć oraz planowania
ukończenia gier w 100%.

Aplikacja łączy zarządzanie osiągnięciami, integrację ze Steam,
interaktywne mapy, roadmapy, szczegółowe statystyki
oraz rozbudowany system gamifikacji w jednym miejscu.

System gamifikacji pozwala zdobywać punkty doświadczenia
(XP), rozwijać poziom gracza, odblokowywać rangi i odznaki
oraz monitorować własny rozwój na drodze do ukończenia
gier w 100%.

![Version](https://img.shields.io/badge/version-1.2.0-brightgreen)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB)
![Firebase](https://img.shields.io/badge/Database-Firebase-FFCA28)
![Deployment](https://img.shields.io/badge/Deployment-Vercel-black)
![Status](https://img.shields.io/badge/status-release_candidate-blue)

## Wersja produkcyjna

https://completionist-nine.vercel.app/

Dostęp do aplikacji wymaga autoryzacji.

Każdy zalogowany użytkownik posiada niezależną bibliotekę
gier, osiągnięć, roadmap oraz map.

## Nowości w wersji 1.2.0

### Game Management, Personalisation & Social Update

Aktualizacja rozszerza Completionist o zaawansowane
zarządzanie biblioteką, personalizację interfejsu
oraz funkcje społecznościowe.

### Game Tracker

- Widok tabeli inspirowany systemami zarządzania zadaniami.
- Tablica Kanban z obsługą przeciągania gier.
- Pięć statusów: lista życzeń, do zagrania, w trakcie,
  wstrzymane i ukończone.
- Trzy poziomy priorytetów.
- Konfigurowalne kolumny tabeli.
- Rozwijanie list osiągnięć.
- Panel szczegółów gry.
- Zbiorcza zmiana statusów i priorytetów.
- Zapisywanie własnych filtrów.

Status gry w Game Trackerze jest niezależny od procentowego
postępu zdobywania osiągnięć.

### Lista życzeń

- Zarządzanie grami planowanymi do zakupu.
- Import informacji o osiągnięciach.
- Przenoszenie gier do właściwej biblioteki.
- Niezależne ustawienia prywatności.

Gry znajdujące się na liście życzeń nie zwiększają
punktacji XP ani statystyk posiadanej biblioteki.

### Rozszerzona biblioteka

- Widok kafelków oraz widok listy.
- Sortowanie według nazwy, postępu, XP i daty dodania.
- Rosnący i malejący kierunek sortowania.
- Opcjonalne ukrywanie ukończonych gier.
- Opcjonalne wyświetlanie punktów XP.
- Zapamiętywanie preferencji użytkownika.

### Kalendarz aktywności

- Widok ostatnich 365 dni.
- Przeglądanie pełnych lat kalendarzowych.
- Wybór historycznego roku aktywności.
- Podsumowanie aktywności dla wybranego okresu.

### Personalizacja

Cztery motywy interfejsu:

- Steam.
- OLED.
- Light.
- Midnight.

Sześć kolorów akcentu:

- Niebieski.
- Zielony.
- Fioletowy.
- Złoty.
- Czerwony.
- Turkusowy.

Dodatkowo dostępny jest tryb kompaktowy
oraz możliwość ograniczenia animacji interfejsu.

### Profile użytkowników

- Własna nazwa wyświetlana.
- Awatar i baner profilu.
- Opis BIO.
- Unikalny sześciocyfrowy identyfikator.
- Wyróżnione ulubione gry.
- Wyróżnione odznaki.
- Informacja o dacie dołączenia.
- Integracja z systemem gamifikacji.

### Znajomi

- Wyszukiwanie użytkowników według identyfikatora.
- Wysyłanie i odbieranie zaproszeń.
- Akceptowanie, odrzucanie i anulowanie zaproszeń.
- Zarządzanie listą znajomych.
- Przeglądanie udostępnionych profili.
- Przeglądanie bibliotek, osiągnięć i odznak.
- Kalendarze aktywności znajomych.
- Udostępniane listy życzeń.

### Rankingi znajomych

Porównywanie graczy według:

- Łącznej liczby punktów XP.
- Liczby ukończonych gier.
- Liczby zdobytych osiągnięć.
- Liczby odblokowanych odznak.

Ranking uwzględnia ustawienia prywatności użytkowników.

### Prywatność

Niezależna konfiguracja widoczności:

- Profilu.
- Biblioteki.
- Osiągnięć i statystyk.
- Aktywności.
- Listy życzeń.

Dostępne poziomy widoczności to wszyscy zalogowani
użytkownicy, znajomi oraz tylko właściciel.

Dostęp do niektórych danych wymaga jednoczesnego
spełnienia kilku ustawień prywatności.

Możliwe jest również blokowanie nowych zaproszeń.

### Ustawienia aplikacji

- Wybór domyślnej strony startowej.
- Personalizacja wyglądu.
- Preferencje biblioteki i Game Trackera.
- Domyślny okres kalendarza aktywności.
- Preferencje wyświetlania osiągnięć.
- Ochrona przed spoilerami na kartach osiągnięć.
- Konfiguracja powiadomień gamifikacji.
- Czas wyświetlania powiadomień.
- Domyślny język importu Steam.
- Preferencje synchronizacji postępu Steam.
- Ustawienia prywatności.
- Przywracanie domyślnych ustawień.

Ustawienia są synchronizowane za pomocą Cloud Firestore.

### Rozszerzona integracja Steam

Możliwe jest importowanie informacji o osiągnięciach
Steam również do gier przypisanych do innych platform,
takich jak Epic Games lub GOG.

Import nie wymaga posiadania gry na Steam, jeżeli
pobierane są wyłącznie publiczne informacje o osiągnięciach.

Postęp gier z innych platform jest zarządzany ręcznie.
Listy osiągnięć mogą różnić się pomiędzy platformami.

### Ograniczenia funkcji społecznościowych

- Ranking bazuje na danych obliczanych przez klienta
  aplikacji i nie jest systemem antycheat.
- Nick, awatar i identyfikator pozostają dostępne
  dla zalogowanych użytkowników znających identyfikator
  odpowiedniego dokumentu.
- Identyfikatory wyróżnionych gier i odznak mogą być
  dostępne w udostępnionym dokumencie profilu.
- Zmiana prywatności nie usuwa danych wcześniej
  pobranych lub skopiowanych przez innego użytkownika.
- Widoki społecznościowe okresowo weryfikują dostęp.
- Reguły Firestore nie przeszły formalnego audytu
  bezpieczeństwa ani pełnych testów emulatora.
- Pełny system kopii zapasowych nie należy do zakresu
  aktualizacji 1.2.0.

---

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
- Aktualny poziom i ranga gracza.
- Łączna liczba punktów doświadczenia.
- Postęp do następnego poziomu.
- Podsumowanie odblokowanych odznak.
- Postęp zdobywania kolejnych odznak.
- Statystyki systemu gamifikacji.

### Biblioteka gier

- Dodawanie, edycja i usuwanie gier.
- Obsługa wielu platform gamingowych.
- Okładki oraz opisy gier.
- Wyszukiwanie, filtrowanie i sortowanie.
- Automatyczne obliczanie postępu ukończenia.
- Wielokolorowe paski postępu uwzględniające DLC.
- Punkty doświadczenia zdobyte w poszczególnych grach.
- Szczegółowe podsumowanie punktacji gry.
- Podział punktacji na osiągnięcia i bonusy.
- Informacje o ukończeniu podstawowej gry oraz DLC.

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
- Wyświetlanie wartości XP osiągnięć.
- Rozróżnienie zdobytych i potencjalnych punktów XP.
- Automatyczne przeliczanie punktacji po zmianie
  statusu lub rzadkości osiągnięcia.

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

### System gamifikacji

Gamification Update wprowadza system rozwoju gracza
oparty na aktualnym stanie jego biblioteki gier.

System obejmuje:

- Punkty doświadczenia (XP).
- Poziomy gracza.
- Osiem rang gracza.
- Czterdzieści odznak.
- Osiem kategorii odznak.
- Pięć poziomów odznak.
- Bonusy za ukończenie gier, DLC i roadmap.
- Statystyki punktacji.
- Powiadomienia o postępach.

#### Punkty doświadczenia

Punkty XP są przyznawane za ukończone osiągnięcia
na podstawie ich globalnej rzadkości.

| Rzadkość | Globalny procent ukończenia | XP |
| --- | --- | ---: |
| Common | 50–100% | 10 |
| Uncommon | 25–poniżej 50% | 25 |
| Rare | 10–poniżej 25% | 50 |
| Very Rare | 1–poniżej 10% | 100 |
| Legendary | 0–poniżej 1% | 250 |
| Unknown | Brak danych | 10 |

Nieukończone osiągnięcia nie zwiększają aktualnej
punktacji gracza.

#### Bonusy

| Rodzaj bonusu | XP |
| --- | ---: |
| Ukończenie podstawowej gry | 250 |
| Ukończenie pojedynczego DLC | 100 |
| Ukończenie całej gry wraz z DLC | 250 |
| Ukończenie roadmapy | 100 |

Bonusy mogą się sumować.

Gra bez DLC może zapewnić łącznie 500 XP bonusu
za ukończenie podstawowej gry i całej gry.

Gry bez osiągnięć nie otrzymują bonusów za ukończenie.
Puste lub nieprawidłowe roadmapy nie otrzymują bonusu.

#### Poziomy gracza

Każdy użytkownik rozpoczyna na poziomie 1.

Liczba punktów wymagana do osiągnięcia poziomu L
jest obliczana według wzoru:

    XP(L) = 100 × (L - 1) × L / 2

Przejście z aktualnego poziomu L na następny poziom
wymaga 100 × L dodatkowych punktów XP.

| Poziom | Łączne wymagane XP |
| --- | ---: |
| 1 | 0 |
| 2 | 100 |
| 5 | 1000 |
| 10 | 4500 |
| 25 | 30000 |
| 50 | 122500 |
| 75 | 277500 |
| 100 | 495000 |

System nie posiada skonfigurowanego maksymalnego
poziomu gracza.

#### Rangi gracza

| Ranga | Poziom |
| --- | --- |
| Rookie | 1–4 |
| Explorer | 5–9 |
| Collector | 10–19 |
| Achievement Hunter | 20–34 |
| Elite Hunter | 35–49 |
| Completion Master | 50–74 |
| Grandmaster | 75–99 |
| Completionist Legend | 100+ |

Ranga jest automatycznie wyznaczana na podstawie
aktualnego poziomu użytkownika.

### Profil użytkownika

Profil użytkownika stanowi centralne miejsce
prezentowania postępów systemu gamifikacji.

- Aktualny poziom gracza.
- Aktualna ranga.
- Łączna liczba punktów doświadczenia.
- Postęp do następnego poziomu.
- Informacje o kolejnej randze.
- Podział XP według rzadkości osiągnięć.
- Podział XP według rodzaju bonusów.
- Statystyki ukończonych gier i DLC.
- Statystyki ukończonych roadmap.
- Statystyki aktywności.
- Podsumowanie odblokowanych odznak.
- Statystyki osiągnięć potwierdzonych przez Steam.

### Galeria odznak

System zawiera 40 odznak podzielonych na osiem
kategorii, z których każda posiada pięć poziomów.

| Kategoria | Kryterium |
| --- | --- |
| Achievement Collector | Ukończone osiągnięcia |
| Perfectionist | Ukończone gry |
| Legend Hunter | Ukończone legendarne osiągnięcia |
| On Fire | Najdłuższa seria aktywności |
| Roadmap Master | Ukończone roadmapy |
| DLC Conqueror | Ukończone dodatki DLC |
| Game Explorer | Gry z ukończonym osiągnięciem |
| Veteran | Poziom gracza |

Poziomy odznak:

1. Bronze.
2. Silver.
3. Gold.
4. Platinum.
5. Diamond.

Galeria umożliwia przeglądanie odblokowanych
i zablokowanych odznak, filtrowanie kategorii
oraz monitorowanie postępu.

Odznaki są automatycznie odblokowywane po spełnieniu
odpowiednich wymagań.

### Powiadomienia gamifikacji

Aplikacja wyświetla powiadomienia informujące o:

- Zdobyciu dodatkowych punktów XP.
- Osiągnięciu nowego poziomu.
- Osiągnięciu nowej rangi.
- Odblokowaniu nowych odznak.

System wykorzystuje kolejkę powiadomień oraz
mechanizm grupowania zmian punktacji.

Jednocześnie mogą być widoczne maksymalnie trzy
powiadomienia, a kolejka może zawierać do dwunastu
oczekujących powiadomień.

Powiadomienia nie są generowane na podstawie samego
pierwszego odczytu istniejącego stanu biblioteki.

Animacje uwzględniają ustawienie ograniczonego ruchu
(prefers-reduced-motion).

### Dynamiczna punktacja

Punktacja nie jest zapisywana jako niezależne saldo.

XP, poziomy, rangi i odznaki są obliczane na podstawie
aktualnych danych użytkownika.

Cofnięcie ukończenia osiągnięcia, usunięcie gry
lub zmiana rzadkości może spowodować zmniejszenie
punktacji oraz utratę poziomu, rangi lub odznaki.

Wielokrotne oznaczanie tego samego osiągnięcia
nie powoduje kumulowania dodatkowych punktów XP.

Ponowna synchronizacja Steam przy niezmienionych
danych nie zwiększa punktacji.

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
| Administracja Firebase | Firebase Admin SDK 14.5.1 |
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

### Architektura systemu gamifikacji

```mermaid
flowchart TD
    F[Cloud Firestore] --> G[GameProvider]
    G --> R[Dane gier i roadmap]
    R --> S[ScoreProvider]
    S --> X[Silnik XP]
    X --> L[Poziomy i rangi]
    X --> B[Statystyki i bonusy]
    L --> O[Silnik odznak]
    B --> O
    S --> C[ScoreContext]
    C --> D[Dashboard]
    C --> P[Profil użytkownika]
    C --> W[Sidebar]
    C --> K[Karty gier i osiągnięć]
    C --> A[Galeria odznak]
    C --> N[Powiadomienia]
```

ScoreProvider udostępnia wspólny stan punktacji
komponentom aplikacji.

Obliczenia punktacji są wykonywane po stronie
frontendu na podstawie istniejących danych użytkownika.

System nie wymaga:

- Dodatkowych kolekcji Cloud Firestore.
- Osobnych dokumentów XP.
- Osobnych dokumentów poziomów i rang.
- Osobnych dokumentów odznak.
- Migracji istniejących danych.
- Dodatkowych indeksów Firestore.
- Nowych reguł bezpieczeństwa Firestore.
- Nowych płatnych usług.
- Nowych zależności npm.

Gamifikacja wykorzystuje istniejące mechanizmy
autoryzacji oraz izolacji danych użytkowników.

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

### Aktualizacje bezpieczeństwa w wersji 1.1.0

Podczas przygotowywania Release Candidate zaktualizowano
zależności bezpośrednie i przechodnie projektu.

| Pakiet | Wersja końcowa |
| --- | --- |
| firebase | 13.4.0 |
| firebase-admin | 14.5.1 |
| cross-spawn | 7.1.2 |
| minimatch | 11.0.10 |
| websocket-driver | 0.8.3 |
| @grpc/grpc-js | 1.14.7 |

Firebase Admin SDK został zaktualizowany zarówno
w głównym projekcie, jak i w lokalnym backendzie.

W głównym package.json zastosowano ograniczony override
pakietu @grpc/grpc-js dla @firebase/firestore.

Override wymusza wersję 1.14.7, która wykracza poza
zakres wersji deklarowany przez aktualny pakiet Firestore.

Rozwiązanie zostało zweryfikowane podczas lokalnych
testów regresji, jednak wymaga ponownego przeglądu
przy kolejnych aktualizacjach Firebase.

Końcowy wynik npm audit:

- Główny projekt: 0 wykrytych podatności.
- Backend: 0 wykrytych podatności.

Wyniki odnoszą się do audytu wykonanego 07.12.2026
i nie stanowią gwarancji braku przyszłych podatności.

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
- Centralizacja obliczeń systemu gamifikacji.
- Memoizacja obliczeń punktacji użytkownika.
- Współdzielenie wyników przez ScoreContext.
- Indeksowanie punktacji gier według identyfikatora.
- Ograniczanie zbędnych przeliczeń podczas nawigacji.
- Grupowanie powiadomień o zmianach punktacji.
- Brak dodatkowych zapisów Firestore na potrzeby XP.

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

### Completionist 1.1.0 – Gamification Update

Aktualizacja została poddana testom funkcjonalnym,
regresyjnym, wydajnościowym oraz końcowej
weryfikacji produkcyjnego buildu.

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
| Raport końcowy i formalne zamknięcie QA | 40/40 |
| Łącznie | 812/812 |

Wszystkie zgłoszone kryteria zostały zaliczone.
Nie zgłoszono nierozwiązanych błędów blokujących wydanie.

Wynik 812/812 obejmuje kryteria testowe, audytowe
oraz organizacyjne. Nie jest liczbą wszystkich
automatycznych asercji.

#### Benchmark silnika XP

Testy przeprowadzono na syntetycznych bibliotekach
w środowisku macOS ARM64 i Node.js 22.14.0.

| Gry | Osiągnięcia | Średni czas | Mediana | P95 |
| ---: | ---: | ---: | ---: | ---: |
| 5 | 100 | 0.20 ms | 0.15 ms | 0.47 ms |
| 25 | 1000 | 0.85 ms | 0.70 ms | 1.78 ms |
| 100 | 10000 | 5.14 ms | 5.01 ms | 6.56 ms |
| 500 | 50000 | 33.35 ms | 34.72 ms | 42.17 ms |
| 1000 | 100000 | 74.36 ms | 72.43 ms | 107.69 ms |

Wszystkie pięć scenariuszy spełniło skonfigurowane
wymagania wydajnościowe.

Wyniki nie obejmują renderowania interfejsu,
opóźnień sieciowych ani operacji Firebase.

#### Benchmark silnika odznak

- 40 definicji odznak.
- 10 scenariuszy testowych.
- 100000 zmierzonych operacji.
- 10/10 zaliczonych scenariuszy.

| Scenariusz | Odblokowane odznaki | Mediana |
| --- | ---: | ---: |
| New Player | 0/40 | 0.0027 ms |
| Beginner | 7/40 | 0.0018 ms |
| Intermediate | 23/40 | 0.0011 ms |
| Advanced | 32/40 | 0.0008 ms |
| Maximum | 40/40 | 0.0005 ms |

Szczegółowe wyniki, zakres testów oraz ich ograniczenia
znajdują się w raporcie:

[Completionist 1.1.0 – QA Report](docs/qa/v1.1.0-qa-report.md)

Testy nie stanowią formalnego audytu bezpieczeństwa,
certyfikacji dostępności ani dowodu całkowitego
braku błędów.

### Końcowa weryfikacja Release Candidate

Końcową weryfikację przeprowadzono w środowisku:

| Parametr | Wartość |
| --- | --- |
| System | macOS |
| Architektura | ARM64 |
| Node.js | 24.23.0 |
| npm | 11.21.3 |
| NVM | 0.41.0 |

| Obszar | Wynik |
| --- | --- |
| Funkcjonalne zestawy testowe | 5/5 |
| Benchmarki na Node.js 24 | 2/2 |
| Końcowa regresja po aktualizacji zależności | 10/10 |
| ESLint | PASS |
| TypeScript | PASS |
| Production Build | PASS |
| npm audit – główny projekt | 0 podatności |
| npm audit – backend | 0 podatności |

Historyczne wyniki benchmarków na Node.js 22.14.0
pozostają zachowane.

Końcowy build po aktualizacji zależności przetworzył
2874 moduły i zakończył się powodzeniem.

Wdrożenie produkcyjne zakończono 07.12.2026.

Production Smoke Test: 6/6 PASS.

Wersja 1.1.0 działa poprawnie w środowisku Vercel.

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
- XP jest obliczane na podstawie aktualnego stanu biblioteki.
- Poziomy, rangi i odznaki mogą zostać utracone.
- Zmiana rzadkości osiągnięcia może zmienić punktację.
- Historia punktacji XP nie jest trwale przechowywana.
- Historia powiadomień nie jest trwale przechowywana.
- Ponowne odblokowanie utraconej odznaki może wygenerować
  kolejne powiadomienie.
- Kolejka powiadomień ma ograniczoną pojemność.
- Grupowanie powiadomień nie gwarantuje pojedynczego
  powiadomienia dla całej synchronizacji Steam.
- Benchmarki gamifikacji nie obejmują pełnego środowiska
  przeglądarkowego ani produkcyjnych testów obciążeniowych.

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
| 1.1.0 | Gamification Update | XP, poziomy, rangi, odznaki, profil użytkownika i powiadomienia |

Szczegółowa historia zmian znajduje się w pliku
[CHANGELOG.md](CHANGELOG.md).

## Dalszy rozwój

Potencjalne kierunki rozwoju:

- Ewentualny powrót do eksperymentalnej integracji
  Epic Games po rozwiązaniu ograniczeń technicznych.
- Rozbudowa systemu gamifikacji.
- Historia zdobywania punktów doświadczenia.
- Dodatkowe kategorie odznak.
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

Wersja 1.0.1 – Steam Multi-User Update została wydana
4 grudnia 2026 roku.

Wersja 1.1.0 – Gamification Update została wydana
07.12.2026 i działa w środowisku produkcyjnym.

Aktualizacja jest przygotowywana do wydania
produkcyjnego.

- Feature Complete: zakończono.
- Quality Assurance: zakończono.
- Documentation and Versioning: zakończono.
- Release Candidate: zweryfikowano lokalnie.
- Production Release: zakończono 07.12.2026.

System gamifikacji nie wymaga migracji bazy danych
ani dodatkowych bezpośrednich zależności npm.

Przygotowanie wydania obejmuje jednak aktualizację
istniejących zależności ze względów bezpieczeństwa.

Completionist jest projektem prywatnym,
przeznaczonym do użytku osobistego, z obsługą
wielu niezależnych kont użytkowników.

## Dokumentacja projektu

| Dokument | Opis |
| --- | --- |
| [README.md](README.md) | Główna dokumentacja projektu |
| [CHANGELOG.md](CHANGELOG.md) | Historia zmian i wydań |
| [Gamification System](docs/gamification.md) | Dokumentacja techniczna gamifikacji |
| [QA Report 1.1.0](docs/qa/v1.1.0-qa-report.md) | Raport testów Gamification Update |

Szczegółowa dokumentacja techniczna systemu
gamifikacji znajduje się w pliku:

[Gamification System](docs/gamification.md)

## Autor

Aleksander Skierka

---

**Completionist – Your Road to 100%**
