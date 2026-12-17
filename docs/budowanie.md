# Budowanie, podpis i instalacja testowa

[Spis dokumentacji](../README.md) · [Skrypt budowania](../tools/build.py) · [Pakowanie OCR](../tools/prepare_ocr.py)

## Środowisko

Skrypt jest przeznaczony dla Linuksa, również pod WSL2. Wszystkie polecenia wykonuj w katalogu zawierającym `README.md`. Do budowania używane są bezpośrednio narzędzia SDK Androida.

| Składnik | Wymagania |
| --- | --- |
| Java | JDK 17 lub 21, w PATH polecenia `java`, `javac` i `keytool`. Alternatywny kompilator ECJ opisano poniżej |
| Android SDK | Platforma 35 oraz Build Tools 35.0.0, opcjonalnie Platform Tools do instalacji przez ADB |
| Python | Python 3.10 lub nowszy, biblioteka standardowa |
| Node.js | 18 lub nowszy do uruchomienia testów modelu |
| Połączenie internetowe | Do pobrania SDK oraz przy pierwszym kompletowaniu plików OCR |

Ustaw `ANDROID_HOME` na faktyczny katalog SDK. Przykład dla lokalnej instalacji z narzędziami w `cmdline-tools/latest`

```sh
export ANDROID_HOME="$HOME/Android/Sdk"
"$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" "platforms;android-35" "build-tools;35.0.0" "platform-tools"
node --test tests/model.test.cjs
python3 tools/build.py
```

Domyślnie skrypt używa `javac --release 8`. W środowisku testowym użyto Java 21 i kompilatora Eclipse ECJ 3.38.0. Aby wybrać ten wariant, ustaw `ECJ_JAR` na pełną ścieżkę do pobranego pliku `ecj-3.38.0.jar`. Wariant ECJ wymaga `java` i `keytool`.

```sh
ECJ_JAR=/opt/ecj-3.38.0.jar python3 tools/build.py
```

## Przebieg kompilacji

1. Skrypt kopiuje zasoby z `app/src/main/assets` do `build/assets`. Pliki w katalogu wynikowym są generowane ponownie przy każdym uruchomieniu.
2. Pobiera Tesseract.js 7.0.0, Tesseract.js Core 7.0.0 i polski model `pol.traineddata` z tessdata_fast. Adresy i oczekiwane SHA-256 zawiera słownik `SOURCES`. Skrypt sprawdza również pliki z pamięci podręcznej.
3. Łączy kod workera, silnik LSTM w formacie WebAssembly i model językowy w `offline.js`. Kopiuje pliki licencyjne składników.
4. AAPT2 kompiluje zasoby i pakuje manifest, kompilator Java tworzy klasy, a D8 tworzy `classes.dex`. Skrypt dodaje kod do APK, wyrównuje archiwum przez `zipalign`, podpisuje i weryfikuje je przez `apksigner`.
5. Plik wynikowy to `build/Paliwometr-1.1-dev.apk`. Przed instalacją sprawdź, czy komenda zakończyła się kodem 0 i wypisała ścieżkę do pliku. Po nieudanej kompilacji w katalogu może pozostać poprzedni APK.

Po udanym pobraniu trzy zasoby `.cache/tess.tgz`, `.cache/core.tgz` i `.cache/pol.traineddata` wystarczą do kolejnej kompilacji offline przy zainstalowanych narzędziach. W przypadku błędu sumy kontrolnej sprawdź źródło i usuń wyłącznie uszkodzony plik. Zachowaj `.cache/development.jks`. Przy zmianie wersji OCR porównaj zawartość archiwum, warunki licencji i wyniki rozpoznawania przed aktualizacją sum.

## Podpis i instalacja

Lokalny klucz `.cache/development.jks` powstaje przy pierwszym budowaniu. Ma jawne hasło testowe. Używaj go wyłącznie do kompilacji deweloperskich. Klucz podpisujący oryginalną wersję 1.1 nie jest częścią projektu. Oba warianty mają ten sam identyfikator `pl.paliwometr.auto`.

Porównaj podpisy przy użyciu poniższego polecenia osobno dla obu plików APK. Odczytaj `Signer #1 certificate SHA-256 digest`.

```sh
"$ANDROID_HOME/build-tools/35.0.0/apksigner" verify --verbose --print-certs build/Paliwometr-1.1-dev.apk
"$ANDROID_HOME/build-tools/35.0.0/aapt2" dump badging build/Paliwometr-1.1-dev.apk
```

Do pierwszej próby użyj emulatora lub osobnego telefonu testowego z aktualnym Android System WebView. Sprawdź identyfikator urządzenia w `adb devices`. Przy kilku urządzeniach dodaj `-s IDENTYFIKATOR` po `adb`.

```sh
"$ANDROID_HOME/platform-tools/adb" devices
"$ANDROID_HOME/platform-tools/adb" install -r build/Paliwometr-1.1-dev.apk
"$ANDROID_HOME/platform-tools/adb" shell am start -n pl.paliwometr.auto/.Main
```

Błąd `INSTALL_FAILED_UPDATE_INCOMPATIBLE` może wynikać z różnicy podpisów. Zachowaj dotychczasową instalację i wykonaj [kopię JSON](instrukcja.md#kopia-i-przenoszenie-danych). Sprawdź jej odtworzenie w instalacji testowej. Aktualizacje w miejscu wymagają zachowania tożsamości podpisu i odpowiedniego kodu wersji.

## Przygotowanie kolejnej wersji

- Zwiększ `versionCode` i zaktualizuj `versionName`, etykietę aplikacji, napisy wersji w JS, nazwę pliku wynikowego i dokumentację.
- Zachowaj identyfikator pakietu, domenę WebView oraz obsługę istniejących danych. Zmiany schematu poprzedź testami migracji i odtwarzania kopii.
- Uruchom [testy](testy.md) i sprawdź aktualizację na urządzeniu testowym zawierającym przykładową historię.
- Do dystrybucji przygotuj osobny proces podpisania wyrównanego `build/aligned.apk` właściwym kluczem wydania. Przechowuj go z bezpieczną kopią poza repozytorium i poza katalogami roboczymi. Po podpisaniu zweryfikuj APK i zapisz jego SHA-256.

## Składniki zewnętrzne

Źródła silnika i modelu zawierają warunki licencji Apache 2.0. Pakiety JavaScript zawierają również informacje o składnikach zależnych. Pliki `LICENSE`, `tesseract.LICENSE.md` i `*.LICENSE.txt` są dołączane do zasobów APK. Przy zmianie zależności sprawdź ich aktualne informacje o prawach autorskich.

[Tesseract.js](https://github.com/naptha/tesseract.js) · [Tesseract.js Core](https://github.com/naptha/tesseract.js-core) · [tessdata_fast](https://github.com/tesseract-ocr/tessdata_fast)
