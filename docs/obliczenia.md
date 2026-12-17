# Jak sprawdzić wyniki

[Spis dokumentacji](../README.md) · [Kod obliczeń](../app/src/main/assets/model.js)

## Zakupy i cykle pomiarowe

Łączne wydatki i zakupione litry obejmują wszystkie zapisane tankowania. Do spalania i kosztu 100 km wchodzą tylko zamknięte cykle o dodatnim dystansie. Bez pierwszego zakończonego pomiaru ekran pokazuje kreskę.

Pierwsze tankowanie do pełna wyznacza początek odcinka. Paliwo kupione wtedy uzupełnia wcześniejsze zużycie. Od tego punktu program dodaje litry i kwoty kolejnych dolewek, łącznie z tankowaniem zamykającym cykl. Przy kolejnym pełnym baku licznik sum wraca do zera.

| Wpis przykładowy | Przebieg | Typ | Litry | Cena litra | Koszt |
| --- | ---: | --- | ---: | ---: | ---: |
| 1 | 10 000 km | Do pełna | 25 | 6,00 zł | 150 zł |
| 2 | 10 100 km | Częściowe | 10 | 5,00 zł | 50 zł |
| 3 | 10 400 km | Do pełna | 20 | 6,00 zł | 120 zł |

- Dystans pomiaru wynosi 10 400 − 10 000 = **400 km**.
- Na odcinku zużyto 10 + 20 = **30 l**, a uzupełnienie paliwa kosztowało **170 zł**.
- Spalanie wynosi 100 × 30 / 400 = **7,50 l/100 km**.
- Koszt przejazdu wynosi 100 × 170 / 400 = **42,50 zł/100 km**.
- Cały rejestr obejmuje **55 l i 320 zł**. Średnia cena zakupu wynosi 320 / 55 = **5,82 zł/l** po zaokrągleniu.

## Kilka odcinków

Średnie spalanie to 100 × suma litrów z zamkniętych cykli / suma ich dystansów. Koszt 100 km liczy się analogicznie, używając sumy kwot. Jeśli kolejny odcinek ma 100 km i zużyto na nim 6 l, łączny wynik wynosi 100 × 36 / 500 = **7,20 l/100 km**. Dłuższy odcinek ma proporcjonalnie większą wagę.

Minimalne i maksymalne spalanie odnoszą się do pojedynczych zakończonych cykli. W historii wynik jest przypisany do wpisu zamykającego odcinek. Filtrowanie listy zachowuje jego wynik policzony z pełnej historii, nawet jeśli filtr ukryje część dolewek.

**Nowa baza** odcina niepełny odcinek. Pełny bak przy takim samym przebiegu jak poprzedni również rozpoczyna kolejny pomiar bez wyniku za zerowy dystans. Ewentualne pomyłki popraw w Historii. Program traktuje wszystkie paliwa jako jeden rejestr. W samochodzie z osobnymi zbiornikami różnych paliw wynik łączny może być mylący.

## Ceny i ranking

- Wykres pojedynczych transakcji korzysta z ceny jednostkowej wpisanej przy zakupie. Punkty odpowiadają kolejnym wpisom.
- Średnia miesięczna, średnia dla stacji i średnia cena zakupu to suma zapłaconych kwot podzielona przez sumę litrów w danej grupie. Wpływają na nie rabaty i zaokrąglenia. Miesiące bez zakupów są pomijane.
- Stację identyfikuje para nazwy i adresu po normalizacji liter oraz odstępów. Adres pusty i uzupełniony mogą dać dwie pozycje.
- Ranking obejmuje wyłącznie zapisane zakupy po zastosowaniu filtrów. Najniższa średnia cena jest pierwsza. Pozostałe tryby pokazują najwyższe wartości lub najnowsze daty na początku. Przy remisie program porządkuje stacje według nazwy.

Porównanie po rabacie. Przy 10 l po 6 zł/l i zniżce 2 zł wpisz 58 zł jako zapłaconą kwotę. Na wykresie tej transakcji zobaczysz 6,00 zł/l. Przy jednej wizycie średnia dla stacji wyniesie 5,80 zł/l.
