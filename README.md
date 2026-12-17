# Paliwometr 1.1

Paliwometr to aplikacja na Androida do prowadzenia dziennika tankowań jednego samochodu. Rozpoznaje stan licznika i pozycję paliwową na paragonie, oblicza spalanie oraz koszt jazdy i porównuje stacje na podstawie zapisanych zakupów. Działa lokalnie, także w trybie samolotowym. Interfejs jest po polsku i ma czarne tło dostosowane do ekranów OLED.

| Chcę… | Gdzie zajrzeć |
| --- | --- |
| Dodać lub poprawić wpis, odczytać zdjęcie, ustawić filtry | [Instrukcja użytkownika](docs/instrukcja.md) |
| Sprawdzić wynik spalania albo ranking | [Obliczenia z przykładami](docs/obliczenia.md) |
| Przenieść historię na inny telefon | [Kopie i przenoszenie danych](docs/instrukcja.md#kopia-i-przenoszenie-danych) |
| Zbudować APK i zweryfikować podpis | [Budowanie i instalacja](docs/budowanie.md) |
| Zmienić kod, odczyt zdjęć lub format danych | [Architektura i dane](docs/techniczne.md) |
| Sprawdzić poprawność kolejnej wersji | [Testy i kryteria odbioru](docs/testy.md) |

## Pierwszy pomiar

1. W **Ustawieniach** wpisz nazwę auta, wybierz paliwo i zapisz ustawienia.
2. Po napełnieniu baku wybierz **Start → Dodaj tankowanie**. Wprowadź przebieg całkowity i dane paliwa. Ustaw **Do pełna**.
3. Rejestruj każdą dolewkę jako **Częściowe**. Po następnym tankowaniu do pełna zobaczysz pierwszy wynik w l/100 km.
4. Wybierz **Ustawienia → Zapisz kopię** i zachowaj JSON poza pamięcią aplikacji.

## Zakres wersji w repozytorium

To odtworzony projekt wersji 1.1. Interfejs, logika i kod rozpoznawania zdjęć pochodzą z działającego APK. Warstwę Androida odtworzono, a narzędzia budowania i testy dodano do repozytorium. Historia startowa jest pusta. Własne dane można wczytać z kopii aplikacji.

**Masz już zainstalowany Paliwometr 1.1?** Zachowaj działającą instalację. Kompilacja z repozytorium tworzy lokalny klucz testowy. Aktualizacja istniejącej instalacji wymaga zgodnego podpisu. Przed przenosinami wykonaj kopię i sprawdź jej zawartość na urządzeniu testowym.

## Szybki start dla programisty

W katalogu głównym projektu, w środowisku [opisanym w instrukcji budowania](docs/budowanie.md), uruchom kolejno

```sh
node --test tests/model.test.cjs
python3 tools/build.py
```

Wynik znajdziesz w `build/Paliwometr-1.1-dev.apk`. Pierwsze budowanie pobiera zweryfikowane składniki OCR. Dane użytkownika, zdjęcia, klucze i wynikowe APK pozostają poza kontrolą wersji.
