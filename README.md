# Plaża dziś – Ustka

Adres: https://plaza.naszlastminute.pl (GitHub Pages, plik `CNAME` – nie usuwać).

- `pogoda.json` tworzy `generuj.py`. GitHub próbuje 3 razy na godzinę (zakładka **Actions**, zadanie „Aktualizacja pogody”), a dane młodsze niż 35 minut zostawia.
- Zapas: gdy `pogoda.json` ma ponad 2 godziny, `app.js` (funkcja `zapas`) pobiera prognozę prosto z MET Norway, najwyżej raz na 30 minut na telefon. Ostrzeżeń i pomiaru IMGW zapas nie obejmuje, a aplikacja mówi wtedy, że nie ma aktualnych ostrzeżeń. `prognoza()` w `app.js` i `generuj.py` musi robić to samo.
- Prognoza pogody, fal i temperatury wody: MET Norway, CC BY 4.0. Pomiar w Ustce i ostrzeżenia: IMGW-PIB. **Podpisy źródeł są obowiązkowe, nie usuwać. Są w stopce pod zwijanym napisem „Informacje o danych”.**
- `film-spacer.mp4` i `film-spacer.jpg`: film o spacerach (przycisk „Zobacz film”). Ten sam plik pokazuje portal, więc nie zmieniać jego nazwy ani nie usuwać.
- W tej aplikacji nie ma karty „Postaw kawę” (decyzja właściciela). Dane IMGW są bezpłatne do celów niekomercyjnych, a do zabezpieczania żeglugi i rybołówstwa wymagają umowy, dlatego aplikacja jest tylko dla spacerowiczów i plażowiczów.
- Po zmianie `index.html`, `app.js` lub `style.css` podnieść `?v=` w `index.html` i `sw.js` oraz `CACHE` w `sw.js`.

Do zrobienia przed sezonem 2027: daty i godziny kąpielisk (`app.js`, pole `sezon`), wejścia bez barier, parkingi.
