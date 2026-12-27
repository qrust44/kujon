# Kujon – učení na zkoušky z vlastních poznámek

Webová aplikace pro počítač i telefon. Zadáš předmět, datum zkoušky a body, nahraješ materiály a dostaneš denní plán, kartičky, testy a výpočet, kolik bodů ti chybí na známku. Bez účtu a bez měsíčních nákladů. Data zůstávají v prohlížeči (IndexedDB), na server jde jen to, co člověk sám zaškrtne nebo odešle. Patří do rodiny [hrot.org](https://hrot.org). Stav: vydáno, verze v `version.json`.

## Stavba
- **Zkoušky:** přehled všech předmětů, dnešní čas a společná zátěž na 14 dní.
- **Předmět** má pět záložek: Přehled (co dnes, body, odhad, mezery), Plán (den po dni), Učení (způsoby, kartičky, tahák), Materiály, Nastavení (zkouška, body, čas).
- **Průvodce** (`#novy`): sylabus → datum → body → forma a způsoby → materiály.

## Jak to funguje
- **Materiály** (`js/files.js`): PDF, DOCX, PPTX, ODT, MD a TXT se čtou v prohlížeči a převedou na jednoduchý Markdown včetně tučného písma, barvy, zvýraznění, rámečků a tabulek. `parseNotes` v `js/core.js` najde vyznačené pojmy, otázky, body pod nadpisy, a v souvislém textu věty „X je …“ a letopočty.
- **AI je dobrovolná a cizí:** appka připraví prompt, člověk ho vloží do své AI a odpověď vrátí zpátky. `js/ai.js` umí i přímé napojení uvnitř artefaktu, ale je vypnuté (artefakt nedeklaruje `sample`). Vlastní placený klíč appka nemá a mít nemá.
- **Co je důležité:** seznam v aplikaci (`guide()` v `js/app.js`) smí slibovat jen to, co `parseNotes` opravdu umí. Hlídá to `tools/test.mjs`.
- **Server** (`server/`, Cloudflare Worker `kujon-notes` a D1, bezplatný tarif): sbírá zápisky, u kterých to člověk zaškrtl (políčko je vždycky vypnuté a po nahrání se zase vypne), a hodnocení, které sám odeslal. Jediné místo v aplikaci, které něco posílá, je `js/share.js`. Kujon se z nich neučí sám: slouží jako další zkušební texty, podle kterých se ručně upravují pravidla čtení. Zápisky se mažou po roce, hodnocení po dvou. Nic odtud do repozitáře nepatří.
- **Učení v prohlížeči** (`tally`, `learned`): když někdo z jednoho druhu odhadů většinu vyhazuje, chodí mu příště předem odškrtnuté.
- **Zkoušky čtení** (`tools/deep/`): vymyšlené předměty v češtině a angličtině se vyrobí jako skutečné soubory (`make.py`) a přečtou v prohlížeči (`run.cjs`). Výsledek je podíl předem určených důležitých věcí, které Kujon našel. `tools/server.mjs` zkouší server a `tools/share.cjs` zaškrtávátko a hodnocení.
- **Opakování:** FSRS (ts-fsrs 5.4.2), cílová vybavitelnost 90 %. Do plánu se počítá první odpověď dne v denní dávce, den končí ve 4 ráno.
- **Plán:** nové kartičky se rozdělí do pracovních dní, poslední tři dny se vše zopakuje. Zkoušky nanečisto rozvrhuje `milestones`.
- **Nalejvárna** (`cramPick`): když zbývají nejvýš tři dny, vybere podle důležitosti jen to, co se vejde do času, a den předem to zopakuje.
- **Body** (`grades`): kolik chybí ze zkoušky na každou známku, když zbylé části dopadnou nejlíp a nejhůř.
- **Kolik si vybavíš:** průměr odhadu FSRS, neprobraná kartička je 0. Je to odhad, ne předpověď známky.

## Identita
Školní potřeby na lavici: žlutý trhací blok, pravítko, sešity se štítkem, tužky, kartotéční lístky a čtverečkovaný papír. Každá věc má svou práci, nic není jen ozdoba. Maskot a logo je kaňka v brýlích (`js/blot.js`).
Žlutá `#FFE53B` znamená teď a vybrané, fialová `#5B2BE0` tlačítka a sešity, růžová `#F7A3BB` zkoušku, inkoust je `#24104F`. Tmavý režim má tmavě fialovou lavici, blok, štítky a kartičky zůstávají světlé. Všechny barvy jsou nahoře v `app.css`.
Písma: nadpisy Recursive (OFL, ořezané na CASL 0,4 a tloušťku 500–900), text Atkinson Hyperlegible Next (OFL), Kujon Display (Caprasimo s doplněnou češtinou, OFL, postup v `tools/font.py`) už jen v logu.

**Úvodní animace** (`js/intro.js`, styly na konci `app.css`, asi 3,9 s, jednou za spuštění): kápne inkoust, rozstříkne se v kaňku, spadnou jí brýle, rozhlédne se, dopadnou písmena „kujon“, podtrhne je zvýrazňovač a aplikace se otevře průletem skrz pravé sklo. Ťuknutím jde přeskočit, při omezení pohybu se jen krátce ukáže hotové logo. Znovu ji pustíš v Nastavení.

**Maskot v pózách** (`js/pose.js`, pohyb v `app.css`): v záhlaví zůstává jen logo (`js/blot.js`), jinde má Kujon ruce, nohy a rekvizity podle situace: `jede` na zvýrazňovači (Učit se), `vyhlizi` s otazníkem na knihách (prázdno, forma zkoušky), `kalendar` (kdy tě co čeká), `ji` papíry (chybí nebo se čtou materiály), `cte`, `pise`, `panika` (nalejvárna), `spi` (volno), `jasa` (hotovo), `absolvent` (po zkoušce, zvládnutý test), `rozlity` (nezvládnutý test). `buddy()` je postava, na kterou jde ťuknout. V klidu se nic nehýbe, postava ožije až pod myší (a poskočí po ťuknutí). Každá póza má deset hlášek (`SAY`), jdou náhodně a žádná se nevrátí, dokud nezazní všechny; kdo ťuká rychle za sebou, dočká se i reakce na to (`tuk`).

**Orientace:** dole je pořád lišta s pěti záložkami jako rozlišovače v kartotéce (`nav()` v `js/props.js`), i při učení: rozdělané učení počká a na Dnes a Učit se k němu vede odkaz.

- **Dnes** (`#zkousky`): blok s úkoly na dnešek podle předmětu, kolik dní zbývá do každé zkoušky a pravítko (`ruler()`), kde den je centimetr, sloupec minuty a praporek zkouška.
- **Předměty** (`#predmety`): sešity. Ze sešitu koukají záložky, takže do každé části předmětu vede jedno ťuknutí. Obal (`s.c`, vzory `.c0` až `.c4`) jde změnit v nastavení předmětu.
- **Učit se** (`#penal`): každý způsob učení je tužka, zaškrtnutím se přidá do denního plánu.
- **Kalendář** (`#kalendar`): měsíc přes všechny předměty, zkoušky zakroužkované, minuty jako tah zvýrazňovačem.
- **Nastavení** (`#data`): jazyk, vzhled, záloha.

Rozvrh pro pravítko i kalendář počítá `sched()` jednou, dokud se neuloží změna (`app.rev`).

**Pohodlí:** při učení je nahoře jedna lišta (zavřít, postup, vrátit) a na telefonu zůstávají tlačítka dole u palce. Po dokončení aplikace nabídne rovnou další věc na dnešek. Ikona bez textu je jen tam, kde je její význam zažitý (zavřít, vrátit, upravit, smazat, hvězdička), a vždy má popis pro čtečky.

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

## Licence
Vlastní kód, texty a obrázky: [MIT](LICENSE), © Hrot. Cizí části mají dál svou licenci:
- písma ve `fonts/`: SIL OFL
- knihovny ve `vendor/`: pdf.js Apache 2.0, fflate a ts-fsrs MIT
