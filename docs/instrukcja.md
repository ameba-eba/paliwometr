# Instrukcja użytkownika

[Powrót do spisu dokumentacji](../README.md)

## Konfiguracja

W zakładce **Ustawienia** wybierz wartości, które mają się pojawiać przy dodawaniu kolejnych wpisów. Użyj przycisku **Zapisz ustawienia**. Zmiana nazwy samochodu zmienia podpis wspólnego rejestru. Wszystkie wpisy nadal należą do jednej historii.

| Ustawienie | Działanie |
| --- | --- |
| Nazwa samochodu | Opis na ekranie Start, do 90 znaków |
| Domyślne paliwo | Pb95, Pb98, ON, LPG lub Inne |
| Tankowanie | Domyślnie Do pełna albo Częściowe |
| Podpowiadaj ostatnią stację i adres | Wypełnia te pola przy dodawaniu wpisu. Przy zmianie stacji sprawdź oba pola |
| Wyliczaj kwotę z litrów i ceny | Przelicza kwotę podczas wpisywania ilości i ceny |
| Początkowy okres filtrowania | Ustawia okres przy starcie aplikacji. Własne daty wybierzesz w filtrach |
| Wielkość tekstu | Standardowa, większa lub duża, odpowiednio 100%, 112% i 125% |

## Dodawanie tankowania

1. Wybierz **Start → Dodaj tankowanie** albo **Historia → ＋**.
2. W sekcji **Licznik** wybierz **Aparat** lub **Galeria**. Na zdjęciu powinien być widoczny cały przebieg, bez odblasków. Porównaj wynik z licznikiem całkowitym. Na wyświetlaczu może być też widoczny przebieg dzienny lub zasięg.
3. W sekcji **Paragon** wskaż zdjęcie wykonanego na wprost, rozłożonego paragonu. Ujmij nagłówek, pozycję z paliwem i datę z godziną. Poczekaj na wynik. Rozwiń **Tekst z paragonu**, jeśli chcesz sprawdzić, co odczytał program.
4. Sprawdź datę, godzinę, paliwo, typ tankowania, litry, cenę jednostkową, koszt i stację. Odczyt zdjęcia może zastąpić wcześniej wpisane wartości. Uzupełnij brakujące pola ręcznie. Przy zakupach dodatkowych wpisz wyłącznie kwotę za paliwo.
5. Wybierz stację z listy albo wpisz nazwę i ewentualnie adres. W notatce możesz podać np. „trasa autostradowa”.
6. Dotknij **Zapisz tankowanie**. Jeśli zobaczysz ostrzeżenie, porównaj dane z paragonem. Zatwierdź dopiero po sprawdzeniu.

Zdjęcia są opcjonalne. Możesz całkowicie pominąć ich wybór. Podczas skanowania formularz jest czasowo zablokowany. **Przerwij odczyt** pozwala przejść do wpisywania ręcznego. Aplikacja przerywa zbyt długi odczyt po około minucie.

### Wartości i zaokrąglenia

| Pole | Zasada | Przykład |
| --- | --- | --- |
| Przebieg całkowity | Liczba całkowita od 0 do 9 999 999 km | 10400 |
| Ilość paliwa | Dodatnia, do 3 miejsc po przecinku | 20,075 |
| Cena litra | Dodatnia, do 3 miejsc po przecinku | 6,159 |
| Kwota za paliwo | Dodatnia, maksymalnie 2 miejsca po przecinku | 123,64 |
| Nazwa stacji | Wymagana, maksymalnie 160 znaków w formularzu | Stacja A |
| Adres i notatka | Opcjonalne, do 220 i 600 znaków | Łąkowa 1 |

Można używać przecinka lub kropki dziesiętnej. Ręczna zmiana kwoty wyłącza automatyczne przeliczanie dla tego wpisu. Przycisk **Oblicz kwotę z litrów i ceny** włącza je ponownie. Przy rabacie możesz zachować faktycznie zapłaconą kwotę i potwierdzić różnicę.

### Rodzaj tankowania

- **Do pełna** rozpoczyna pomiar albo kończy bieżący odcinek i otwiera następny.
- **Częściowe** oznacza dolewkę. Jej litry i koszt trafią do wyniku po następnym pełnym baku.
- **Nowa baza** rozpoczyna pomiar od początku przy pełnym baku. Wybierz ją, jeżeli po drodze pominięto zakup i nie da się ustalić ilości paliwa. Wcześniejsze zakończone cykle pozostają w statystykach.

## Poprawianie i usuwanie

W **Historii** dotknij wybranego wpisu lub napisu **Edytuj**. Możesz też wybrać jeden z dwóch ostatnich wpisów na ekranie Start. Popraw dane i wybierz **Zapisz zmiany**. Po zmianie przebiegu, daty lub rodzaju tankowania sprawdź także odcinek zakończony kolejnym pełnym tankowaniem.

**Usuń wpis** wymaga potwierdzenia. Przed usunięciem prawidłowego zakupu wykonaj kopię. Jeśli usuniesz dolewkę, aplikacja ponownie policzy spalanie z pozostałych zakupów. W razie luki zastosuj **Nową bazę**.

Wrócenie z formularza z niezapisanymi zmianami powoduje pytanie o ich odrzucenie. Po przerwaniu pracy aplikacja próbuje otworzyć lokalny szkic. Szkic zawiera pola formularza. Zdjęcia trzeba w razie potrzeby wybrać ponownie.

## Historia, ceny i stacje

Te trzy zakładki współdzielą filtry. **Start** zawsze podsumowuje cały dziennik. Aby zobaczyć wszystkie wpisy w bieżącym widoku, dotknij **Wyczyść filtry**.

- Pole wyszukiwania sprawdza nazwę stacji, adres, notatkę, przebieg, paliwo i datę. Wpisane słowa muszą wystąpić łącznie. Wielkość liter i polskie znaki są pomijane.
- **Okres** obejmuje cały rejestr, ostatnie 7, 30, 90 lub 365 dni, bieżący lub poprzedni miesiąc, bieżący rok i własne daty. Granice są włączone. Można wskazać tylko jedną granicę.
- **Więcej filtrów** pozwala wybrać stację z adresem, rodzaj tankowania oraz przedziały ceny, kwoty, litrów i przebiegu. Puste pole pozostawia daną granicę otwartą.
- **Historia** udostępnia kolejność od najnowszych lub najstarszych, według rosnącej lub malejącej ceny litra oraz malejąco według kwoty, litrów i przebiegu.
- **Ceny** pokazują kolejne zakupy lub średnie miesięczne. Aby porównać stacje, wybierz najpierw to samo paliwo i ten sam okres.
- **Stacje** pozwalają sortować według średniej ceny, liczby wizyt, litrów, wydatków lub ostatniej wizyty. Dotknięcie stacji otwiera jej wykres cen z zachowaniem pozostałych filtrów.

Przykład porównania zakupów Pb95 w poprzednim miesiącu. W zakładce **Stacje** wyczyść filtry, wybierz **Poprzedni miesiąc**, **Pb95** i **Najniższa średnia cena**. Porównaj też liczbę wizyt. Dotknij stacji, aby sprawdzić, czy wynik wynika z jednego zakupu.

## Kopia i przenoszenie danych

1. Na starym telefonie zapisz edytowany wpis i ustawienia. W **Ustawieniach** zanotuj liczbę tankowań.
2. Wybierz **Zapisz kopię**. W systemowym oknie wskaż folder i zapisz plik `Paliwometr-RRRR-MM-DD.json`. Poczekaj na potwierdzenie.
3. Zachowaj plik poza aplikacją, np. na własnym komputerze. JSON zawiera czytelne dane o miejscach i terminach tankowań. Przechowuj go prywatnie.
4. Na docelowym urządzeniu wykonaj osobną kopię istniejącej historii. **Przywrócenie zastępuje cały rejestr i zapisane ustawienia.** Szkic formularza zostaje usunięty.
5. Wybierz **Ustawienia → Przywróć**, wskaż plik, porównaj liczbę wpisów w komunikacie i zatwierdź. Po przywróceniu wyczyść filtry, sprawdź ostatni przebieg, łączną kwotę i liczbę wpisów. Uruchom aplikację ponownie i sprawdź je jeszcze raz.

Limit pliku to 4 000 000 bajtów. Import przyjmuje kopię JSON Paliwometru w formacie `Paliwometr-1`. Zdjęcia i pliki Excel można wykorzystać jako źródło przy ręcznym wprowadzaniu danych. Odinstalowanie lub wyczyszczenie danych aplikacji może usunąć całą lokalną historię.

## Rozwiązywanie problemów

| Objaw | Co sprawdzić |
| --- | --- |
| Zapis zatrzymuje się na polu | Przeczytaj komunikat przy przycisku. Sprawdź precyzję liczb, godzinę oraz przebiegi przed i po wpisie |
| Aplikacja wykrywa duplikat | Wyszukaj datę i przebieg w Historii. Popraw istniejący wpis |
| Wpis zniknął po zapisie | Wyczyść filtry. Przy edycji sprawdź też zmienioną datę i stację |
| Brak wyniku spalania | Sprawdź, czy od ostatniej bazy kolejny pełny bak ma większy przebieg |
| Stacja występuje dwa razy | Ujednolić trzeba nazwę oraz adres. W edycji wybierz tę samą zapisaną stację |
| Błędne cyfry lub brak odczytu | Zrób ostre zdjęcie bez refleksów albo wybierz zdjęcie z galerii. Wpisz brakujące wartości ręcznie |
| Brak miejsca lub błąd odczytu danych | Zachowaj dostępny eksport, zwolnij miejsce, użyj **Ponów**. Przywracaj wyłącznie sprawdzoną kopię |
| Plik kopii jest odrzucony | Sprawdź rozmiar, format, kompletność pliku i wersję aplikacji. Wykonaj ponowny eksport ze źródła |
