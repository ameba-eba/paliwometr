# Testy i kryteria odbioru

[Spis dokumentacji](../README.md) · [Kod testów](../tests/model.test.cjs)

## Testy automatyczne

W katalogu głównym uruchom `node --test tests/model.test.cjs`. Testy korzystają z wbudowanych modułów Node.js i uruchamiają kod aplikacji z pamięcią symulującą localStorage. Oczekiwany wynik dla tej wersji to 12 zaliczonych testów i 0 błędów.

Zakres obejmuje pierwszy start i migrację, pełne oraz częściowe tankowania, nową bazę, zerowy dystans, zapis dziesiętny i precyzję, chronologię, kombinacje filtrów, przełom roku i luty przestępny, ranking, walidację kopii oraz dwa warianty tekstu paragonu. Testy parsera przyjmują tekst. Rozpoznawanie obrazu, aparat i systemowy wybór plików wymagają oddzielnej próby na Androidzie.

## Wynik sprawdzenia odtworzonego projektu 1.1

| Kontrola | Wynik |
| --- | --- |
| Testy modelu i parsera | 12/12 zaliczonych |
| Pobranie zasobów OCR bez lokalnej kopii | Sumy SHA-256 trzech wejść zgodne. Wygenerowany offline.js zgodny z oryginalnym |
| Budowanie APK z ECJ 3.38.0, SDK 35, Build Tools 35.0.0 | Zakończone. Kompilator zgłosił użycie starszych metod WindowInsets |
| Weryfikacja podpisu deweloperskiego | apksigner potwierdził podpis v3 |
| Porównanie z APK 1.1 | Wszystkie pierwotne pliki assets oprócz celowo wyzerowanego seed.js są zgodne bajtowo. Dodano plik licencji Tesseract.js |
| Pełny przebieg na fizycznym telefonie z odtworzoną warstwą Androida | Do wykonania przed wydaniem |

## Próby na telefonie lub emulatorze

Użyj pustego profilu testowego. Do odtworzenia wartości liczbowych przygotuj [trzy przykładowe zakupy](obliczenia.md). Ustaw tę samą stację i adres dla wszystkich trzech wpisów oraz kolejne dni od 1 do 3 lutego 2025 r. Wyłącz filtry przed rozpoczęciem.

| Próba | Czynność | Kryterium zaliczenia |
| --- | --- | --- |
| Pierwszy start | Uruchom świeżą instalację w trybie samolotowym | Brak wpisów i wyniku spalania, formularz otwiera się |
| Dodawanie | Zapisz pierwszy wpis z ekranu Start, drugi i trzeci z Historii | Trzy wpisy, 55 l, 320 zł, 7,50 l/100 km i 42,50 zł/100 km |
| Trwałość | Zakończ aplikację i uruchom ją ponownie | Wszystkie trzy wpisy oraz wyniki są dostępne |
| Edycja | Zmień drugą ilość na 8 l i koszt na 40 zł | Trzy wpisy, 7,00 l/100 km, koszt 40 zł/100 km. Przywróć 10 l i 50 zł |
| Usuwanie | Anuluj usunięcie dolewki, następnie potwierdź usunięcie | Po anulowaniu są trzy wpisy, po potwierdzeniu dwa i 5,00 l/100 km. Dodaj ponownie dolewkę |
| Walidacja | Wprowadź malejący przebieg, duplikat i zero litrów | Każdy błąd blokuje zapis. Poprzednie wpisy pozostają dostępne |
| Rabat | Zmień 120 zł na 118 zł, anuluj ostrzeżenie i wróć bez zapisu | Oryginalna kwota wynosi 120 zł |
| Filtry | Ogranicz datę do 2 lutego oraz cenę do 5 zł/l. Otwórz Ceny i Stacje | Jeden wpis za 50 zł we wszystkich trzech zakładkach. Start pokazuje cały rejestr |
| Wykres i ranking | Wyczyść filtry, wybierz stację, przełącz widok na średnie miesięczne | Jedna stacja, trzy wizyty i średnia 5,82 zł/l. W lutym jest jeden punkt miesięczny |
| Ustawienia | Zmień rozmiar tekstu, paliwo, typ i podpowiedź stacji. Zapisz i uruchom ponownie | Nowy formularz stosuje ustawienia, dawne wpisy zachowują poprzednie wartości |
| Szkic | Rozpocznij wpis, zmień pola i wznów aplikację po zakończeniu procesu | Przywrócone pola, brak dodatkowego rekordu przed zatwierdzeniem |
| Aparat i galeria | Zrób zdjęcie licznika, wybierz paragon z galerii, powtórz odwrotnie bez sieci | Aplikacja wraca do edycji, pokazuje wynik lub komunikat o korekcie. Porównaj każde pole ze zdjęciem |
| Anulowanie | Zamknij aparat, anuluj wybór pliku, przerwij skan i spróbuj ponownie | Formularz odblokowany, starszy wynik nie nadpisuje nowszego |
| Kopia | Wyeksportuj JSON, zmień testowy wpis, przywróć plik i uruchom ponownie | Przywrócona liczba, kwoty i ustawienia, zmieniony wpis zgodny z kopią |
| Uszkodzona kopia | Wskaż niepełny JSON, obcy format oraz plik powyżej 4 000 000 bajtów | Każda próba kończy się komunikatem, dotychczasowa historia dostępna |
| Ergonomia | Otwórz klawiaturę, obróć ekran i sprawdź duży tekst | Można przewinąć do pól, odczytać błędy i użyć przycisku zapisu |

W zgłoszeniu usterki podaj wersję APK, model telefonu, wersję Androida i WebView, kroki, oczekiwany wynik oraz rzeczywisty objaw. Użyj danych przykładowych i zasłoń identyfikatory paragonów.
