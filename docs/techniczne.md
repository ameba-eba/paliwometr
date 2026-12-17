# Architektura i format danych

[Spis dokumentacji](../README.md) · [Manifest](../app/src/main/AndroidManifest.xml)

## Granice systemu

Jedna aktywność Androida obsługuje WebView, fotografowanie oraz systemowe okna wyboru i zapisu plików. Kod HTML, CSS i JavaScript działa lokalnie. Dane robocze znajdują się w pamięci WebView. Manifest ustawia minimalny poziom API 28, docelowy 35 i wyłącza systemowe kopie aplikacji. Do działania potrzebny jest aktualny WebView z obsługą m.in. dialogów, WebAssembly i `createImageBitmap`.

| Moduł | Odpowiedzialność |
| --- | --- |
| [Main.java](../app/src/main/java/pl/paliwometr/auto/Main.java) | Konfiguracja WebView, filtrowanie żądań, aparat, wybór pliku, eksport i przycisk Wstecz |
| [Photo.java](../app/src/main/java/pl/paliwometr/auto/Photo.java) | Dostęp aplikacji aparatu do jednego tymczasowego pliku JPEG |
| [index.html](../app/src/main/assets/index.html) i [style.css](../app/src/main/assets/style.css) | Kontenery, nawigacja, komunikaty, układ mobilny i motyw OLED |
| [seed.js](../app/src/main/assets/seed.js) | Pusta lista dla pierwszego uruchomienia |
| [model.js](../app/src/main/assets/model.js) | Walidacja, migracja, cykle, przedziały dat, filtrowanie i agregaty stacji |
| [app.js](../app/src/main/assets/app.js) | Stan widoków, zapis, ekran Start, historia, wykresy SVG i ranking |
| [editor.js](../app/src/main/assets/editor.js) | Formularz, szkic, operacje na wpisach i kontrola trwającego rozpoznawania |
| [settings.js](../app/src/main/assets/settings.js) | Preferencje, import, eksport, dyspozycja kliknięć i inicjalizacja aplikacji |
| [ocr.js](../app/src/main/assets/ocr.js) | Obróbka obrazu, odczyt segmentów licznika, OCR i interpretacja paragonu |

## Przechowywanie i zapis

WebView ładuje zasoby z wirtualnego adresu `https://appassets.androidplatform.net/index.html`. Odpowiedzi pochodzą z pakietu aplikacji. Przy zmianie domeny WebView może utracić dostęp do danych powiązanych z poprzednim originem. Manifest nie żąda uprawnienia INTERNET.

| Klucz localStorage | Zawartość |
| --- | --- |
| `paliwometr.data.v1` | Cały zweryfikowany obiekt z wpisami i ustawieniami |
| `paliwometr.draft` | Identyfikator edycji, bieżące pola i tryb liczenia kosztu |
| `paliwometr-1` | Lista ze starszej wersji, używana przy braku aktualnego klucza |

`readData()` odczytuje bieżący stan. Jeżeli klucza jeszcze nie ma, nadaje starszym wpisom identyfikatory `start-0`, `start-1` itd. i dodaje domyślne ustawienia. Przy braku obu wersji sięga po `seed`. Błąd odczytu powoduje przejście do widoku odzyskiwania.

Przy zapisie `saveEntry()` składa lokalną datę i godzinę, normalizuje liczby, zachowuje identyfikator edycji lub nadaje nowy i sortuje listę według daty, a potem przebiegu. `chronology()` odrzuca ten sam czas z takim samym przebiegiem oraz spadek licznika. Data przyszła, powtórzony przebieg o innej godzinie i różnica kosztu względem iloczynu powyżej 0,02 zł wymagają potwierdzenia przy odpowiednich zmianach.

`persist()` najpierw sprawdza cały obiekt za pomocą `parseData()`. Po udanym `localStorage.setItem` przełącza stan widoku. Błąd zapisu pozostawia poprzedni stan w pamięci aplikacji. Lista jest przeliczana w całości. Ograniczenia przestrzeni WebView i wydajność renderowania mają znaczenie dla dużych historii.

## Przykładowa pełna kopia JSON

Dane poniżej są fikcyjne. Po zapisaniu bloku jako pliku UTF-8 można go użyć do próby importu w pustej instalacji testowej.

```json
{
  "format": "Paliwometr-1",
  "settings": {
    "car": "Auto testowe",
    "fuel": "Pb95",
    "type": "Do pełna",
    "reuse": false,
    "period": "",
    "font": "100",
    "autoCost": true
  },
  "rows": [
    {
      "id": "test-1",
      "date": "2025-02-01T09:00",
      "km": 10000,
      "station": "Stacja A",
      "address": "Łąkowa 1",
      "fuel": "Pb95",
      "type": "Do pełna",
      "liters": 25,
      "price": 6,
      "cost": 150,
      "note": ""
    }
  ]
}
```

- `format` identyfikuje schemat niezależnie od numeru APK. `rows` jest tablicą. Każdy identyfikator zawiera od 1 do 80 liter ASCII, cyfr lub łączników i jest unikalny w kopii.
- `date` zawiera czas lokalny w formacie `RRRR-MM-DDTHH:mm` z dokładnością do minuty. Porządek chronologiczny wynika z porównania tekstu. Zmiana strefy nie przelicza zapisanych godzin.
- `km` jest liczbą całkowitą. `liters` i `price` mają do trzech miejsc dziesiętnych, `cost` do dwóch. W JSON separatorem jest kropka. Te trzy wartości muszą być dodatnie i mniejsze od 10 000 000.
- `station` jest wymagane. `address` i `note` przy braku treści zawierają puste ciągi. `fuel` przyjmuje Pb95, Pb98, ON, LPG lub Inne. `type` przyjmuje Do pełna, Częściowe albo Nowa baza. Domyślne ustawienie typu dopuszcza dwa pierwsze warianty.
- `period` przyjmuje pusty tekst lub `week`, `month`, `previous`, `days30`, `days90`, `year`, `days365`. `font` jest tekstem o wartości `100`, `112` lub `125`. `reuse` i `autoCost` są wartościami logicznymi.

Wielkość pliku importu i eksportu ograniczono do 4 000 000 bajtów. Przywracanie waliduje całość przed potwierdzeniem zastąpienia. Kopia zawiera wpisy oraz preferencje. Tymczasowe filtry, surowy tekst OCR, zdjęcia i szkic pozostają poza kopią.

## Odczyt zdjęć

1. `WebChromeClient` rozróżnia zdjęcie z aparatu i wybór dokumentu. Aparat otrzymuje czasowy dostęp do `content://pl.paliwometr.auto.photo/capture.jpg`. Dostawca obsługuje wyłącznie tę ścieżkę. Ostatnie zdjęcie może pozostać w pamięci podręcznej do kolejnego użycia aparatu lub wyczyszczenia cache.
2. `recognize()` dekoduje obraz zgodnie z orientacją, ogranicza dłuższy bok do 2400 pikseli i blokuje pola na czas rozpoznawania. Numer generacji pozwala pominąć spóźnioną odpowiedź po anulowaniu.
3. `dash()` szuka jasnych segmentów na pomarańczowym wyświetlaczu i porównuje je z wzorcami siedmiosegmentowymi. Zapasowy odczyt OCR wyszukuje sześciocyfrową liczbę. Inne kolory, refleksy, obrócone kadry i liczniki innej długości mogą wymagać korekty.
4. `paper()` próbuje wyodrębnić papier, odbarwić obraz i zwiększyć kontrast. `parseReceipt()` szuka pozycji paliwowej, kombinacji litrów i ceny, kwoty pozycji oraz nagłówka i czasu. Przy braku kwoty szacuje ją na podstawie iloczynu. Brak daty może uruchomić ponowny odczyt fragmentu zdjęcia. Niepełny wynik może spowodować dodatkowy odczyt całego obrazu.
5. `applyReceipt()` uzupełnia rozpoznane wartości. Użytkownik zatwierdza wpis po porównaniu ze źródłem. Dla paragonów z wieloma paliwami lub rabatem zbiorczym trzeba zweryfikować właściwą pozycję i zapłaconą kwotę.

Worker OCR powstaje przy pierwszym odczycie wymagającym silnika. `offline.js` osadza binaria i polski model. Zastąpienie funkcji pobierania w workerze zakłada jeden język i jeden model. Dodanie kolejnego wymaga osobnego kierowania żądań do właściwych zasobów.

## Integracja z Androidem

Metoda `Backup.save(json)` otwiera `ACTION_CREATE_DOCUMENT`. Po wskazaniu miejsca aplikacja zapisuje UTF-8 w osobnym wątku. Import korzysta z `ACTION_OPEN_DOCUMENT` i walidacji w JavaScript. Androidowy przycisk Wstecz wywołuje `backApp()`. Zamykane jest okno modalne, przerywany odczyt lub obsługiwane wyjście z formularza. Z ekranu Start aplikacja przechodzi w tło.

Przy rozwijaniu aplikacji zachowaj ograniczenie zasobów do lokalnego pakietu i kodowanie danych wstawianych do HTML. Most JavaScript ma dostęp do natywnego okna eksportu. Wczytywanie dowolnych zewnętrznych stron w tej samej WebView naruszyłoby założenie o zaufanym kodzie.
