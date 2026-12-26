# Kujon – učení na zkoušky z vlastních poznámek

Webová aplikace pro počítač i telefon. Zadáš předmět, datum zkoušky a body, nahraješ materiály a dostaneš denní plán, kartičky, testy a výpočet, kolik bodů ti chybí na známku. Bez účtu, bez serveru, bez měsíčních nákladů. Data zůstávají v prohlížeči (IndexedDB). Patří do rodiny [hrot.org](https://hrot.org). Stav: vydáno, verze 1.0.

## Stavba
- **Zkoušky:** přehled všech předmětů, dnešní čas a společná zátěž na 14 dní.
- **Předmět** má pět záložek: Přehled (co dnes, body, odhad, mezery), Plán (den po dni), Učení (způsoby, kartičky, tahák), Materiály, Nastavení (zkouška, body, čas).
- **Průvodce** (`#novy`): sylabus → datum → body → forma a způsoby → materiály.

## Jak to funguje
- **Materiály** (`js/files.js`): PDF, DOCX, PPTX, MD a TXT se čtou v prohlížeči. `parseNotes` v `js/core.js` najde vyznačené pojmy, otázky, body pod nadpisy, a v souvislém textu věty „X je …“ a letopočty.
- **AI je dobrovolná a cizí:** appka připraví prompt, člověk ho vloží do své AI a odpověď vrátí zpátky. `js/ai.js` umí i přímé napojení uvnitř artefaktu, ale je vypnuté (artefakt nedeklaruje `sample`). Vlastní placený klíč ani server appka nemá a mít nemá.
- **Opakování:** FSRS (ts-fsrs 5.4.2), cílová vybavitelnost 90 %. Do plánu se počítá první odpověď dne v denní dávce, den končí ve 4 ráno.
- **Plán:** nové kartičky se rozdělí do pracovních dní, poslední tři dny se vše zopakuje. Zkoušky nanečisto rozvrhuje `milestones`.
- **Nalejvárna** (`cramPick`): když zbývají nejvýš tři dny, vybere podle důležitosti jen to, co se vejde do času, a den předem to zopakuje.
- **Body** (`grades`): kolik chybí ze zkoušky na každou známku, když zbylé části dopadnou nejlíp a nejhůř.
- **Kolik si vybavíš:** průměr odhadu FSRS, neprobraná kartička je 0. Je to odhad, ne předpověď známky.

## Identita
Růžový piják, fialový inkoust, bílý sešit s okrajem a žlutý zvýrazňovač. Maskot a logo je kaňka v brýlích (`js/blot.js`).
Růžová `#F7A9BC`, inkoust `#24104F`, bílá `#FFFFFF`, zvýrazňovač `#FFE94A`. Tmavý režim barvy prohodí.
Písma: Kujon Display (Caprasimo s doplněnou češtinou, OFL, postup v `tools/font.py`) a Atkinson Hyperlegible Next (OFL).

**Úvodní animace** (`js/intro.js`, styly na konci `app.css`, asi 3,9 s, jednou za spuštění): kápne inkoust, rozstříkne se v kaňku, spadnou jí brýle, rozhlédne se, dopadnou písmena „kujon“, podtrhne je zvýrazňovač a aplikace se otevře průletem skrz pravé sklo. Ťuknutím jde přeskočit, při omezení pohybu se jen krátce ukáže hotové logo. Znovu ji pustíš v Datech.

**Maskot v pózách** (`js/pose.js`, pohyb v `app.css`): v záhlaví zůstává jen logo (`js/blot.js`), jinde má Kujon ruce, nohy a rekvizity podle situace: `jede` na zvýrazňovači (domů, je co dělat), `vyhlizi` s otazníkem na knihách (prázdno, forma zkoušky), `kalendar` (kdy tě co čeká), `ji` papíry (chybí nebo se čtou materiály), `cte`, `pise`, `panika` (nalejvárna), `spi` (volno), `jasa` (hotovo), `absolvent` (po zkoušce, zvládnutý test), `rozlity` (nezvládnutý test). `buddy()` je postava, na kterou jde ťuknout, `peek()` vykukuje zpoza karty předmětu a výrazem říká, jak na tom předmět je. V klidu se nic nehýbe, postava ožije až pod myší (a poskočí po ťuknutí). Každá póza má deset hlášek (`SAY`), jdou náhodně a žádná se nevrátí, dokud nezazní všechny; kdo ťuká rychle za sebou, dočká se i reakce na to (`tuk`).

**Orientace:** stálý obsah (`index()` v `js/app.js`): Dnes a zkoušky, předměty podle data, Data. Každý předmět jde rozbalit na části s počty odkudkoli, bez otevírání: šipkou, na telefonu i klepnutím na název; na počítači název předmět otevře. Na počítači je obsah po straně, pod 1000 px pod tlačítkem a předmět má navíc záložky. Domovská stránka má tři oddělené pruhy (`.zone`, `.band`) s nadpisem přejetým zvýrazňovačem (`.hl`): co dnes (úkoly pohromadě podle předmětu), zkoušky (hlavička karty je celé datum a za kolik dní to je) a příštích 14 dní, kde jde každý den rozkliknout (`fortnight()`).

**Pohodlí:** při učení je nahoře jedna lišta (zavřít, postup, vrátit) a na telefonu zůstávají tlačítka dole u palce. Po dokončení aplikace nabídne rovnou další věc na dnešek. Ikona bez textu je jen tam, kde je její význam zažitý (obsah, zavřít, vrátit, upravit, smazat, hvězdička), a vždy má popis pro čtečky.

**Data:** záloha se ukládá jako soubor (na telefonu přes sdílení), po dvou týdnech bez ní se připomene, obnovení se ptá, než něco přepíše. Prohlížeč se žádá o trvalé uložení. Vzhled jde přepnout ručně (`kujon.vzhled`). Když vyjde nová verze, stránka se sama jednou obnoví, ale nikdy při učení nebo vyplňování.

**Kartičky bez AI:** rychlé psaní (Enter, Enter, další), import textového exportu z Anki, Quizletu a CSV (`js/table.js`), obrázky se zakrytými popisky (`js/pics.js`, uložené zmenšené v IndexedDB pod klíči `pic:*`, v záloze uvnitř souboru). Co aplikace najde v materiálech, jde nejdřív ke kontrole (`subject.inbox`) a do plánu až po potvrzení. Odhady ze souvislého textu jsou při kontrole zvlášť.

**Navíc:** učení a zkouška do kalendáře jako `.ics` (`js/cal.js`), předčítání a poslech hlasem zařízení (`js/say.js`), nic se nestahuje.

**Čeština a angličtina:** přepínač je v Datech a nastavení, přepne se hned a bez obnovení. Bez výběru rozhodne prohlížeč (čeština a slovenština česky, jinak anglicky), kdo aplikaci používal před verzí 1.1, zůstane v češtině. V kódu je české znění v `tr('…')` (`js/i18n.js`), překlad pod stejným textem v `js/en.js`; čísla a jména jdou přes `{0}`. Seznamy textů mimo funkce patří do `live()`, ať se při přepnutí přepíšou. Interní hodnoty (`kind`, `stage`) se nepřekládají. `parseNotes` a `parseSyllabus` rozumí i anglickým materiálům a předčítá se jazykem kartiček.

## Vývoj
Při každé změně zvýšit verzi ve `version.json`, `js/ui.js` a `sw.js`; hlídá to `python3 tools/check.py`.
Čisté HTML, CSS a ES moduly, bez buildu. `python3 -m http.server 8123`, pak `node tools/test.mjs` (hlídá i chybějící překlady), `node tools/e2e.cjs` a `node tools/en.cjs` (celá aplikace anglicky).
Jméno, verze a stav jsou nahoře v `js/ui.js`, verze a stav i ve `version.json` (čte ho hrot.org/projects.html). Patička je v `js/support.js`: vlevo autoři s pixelovou hvězdou Hrotu, uprostřed podpora, vpravo verze a kód. Prázdný `STATE` znamená vydáno a nic se nepíše, jinak je za verzí třeba „V přípravě“.

## Zatím chybí
Návod „Přidat na plochu“ jako v Soustu, synchronizace mezi zařízeními jinak než zálohou.
