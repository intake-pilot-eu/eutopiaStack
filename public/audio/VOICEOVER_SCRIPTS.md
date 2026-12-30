# Voiceover scripts

Four scripts for the guided tour, one for each language of the site.

**Voice:** female, deep, calm and modern. Clear diction, a steady pace and no sales tone.

**Files:** export each recording as MP3, mono, 128 kbps, and save it in this folder:

| Language | File |
| --- | --- |
| English | `briefing-en.mp3` |
| Polish | `briefing-pl.mp3` |
| French | `briefing-fr.mp3` |
| German | `briefing-de.mp3` |

The next build finds the files and plays them. A language without a file keeps the captions and the ambient tones.

**Timing:** the tour lasts 24 seconds. The first line is long for its six seconds, so a calm reading will take more time. That is
fine: the tour stretches to the length of the recording. If the page moves on too early or too late, enter the start of each part
under `VOICE_CUES` in `src/lib/tour.ts`.

## English

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Welcome to Eutopia Stack. From the heart of Warsaw, we engineer high-velocity digital products, conversion websites, and scalable web applications for ambitious European teams. |
| 00:06–00:12 | Capabilities | One team covers rapid web engineering, full-stack apps and launch systems, all built from tested modules. |
| 00:12–00:19 | Projects | Step inside three flagship concepts: FinOps Flow, Klinika Wilanów and Veloce Gear EU. Turn them, open them, try them. |
| 00:19–00:24 | Quote builder | Now it's your turn. Choose a track and see your price live. |

## Polski

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Witamy w Eutopia Stack. Z serca Warszawy tworzymy szybkie produkty cyfrowe, strony, które sprzedają, i skalowalne aplikacje webowe dla ambitnych zespołów z całej Europy. |
| 00:06–00:12 | Capabilities | Jeden zespół: szybkie strony, aplikacje webowe i materiały na start, zbudowane ze sprawdzonych modułów. |
| 00:12–00:19 | Projects | Zajrzyj do trzech flagowych koncepcji: FinOps Flow, Klinika Wilanów i Veloce Gear EU. Obróć je, otwórz i wypróbuj. |
| 00:19–00:24 | Quote builder | Teraz Twoja kolej. Wybierz pakiet i od razu zobacz cenę. |

## Français

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Bienvenue chez Eutopia Stack. Au cœur de Varsovie, nous concevons des produits numériques rapides, des sites qui convertissent et des applications web évolutives pour des équipes européennes ambitieuses. |
| 00:06–00:12 | Capabilities | Une seule équipe pour les sites rapides, les applications full-stack et le lancement, à partir de modules éprouvés. |
| 00:12–00:19 | Projects | Explorez trois concepts phares : FinOps Flow, Klinika Wilanów et Veloce Gear EU. Tournez-les, ouvrez-les, essayez-les. |
| 00:19–00:24 | Quote builder | À vous de jouer. Choisissez une formule et voyez votre prix en direct. |

## Deutsch

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Willkommen bei Eutopia Stack. Im Herzen von Warschau entwickeln wir schnelle digitale Produkte, Websites, die verkaufen, und skalierbare Web-Apps für ambitionierte Teams in Europa. |
| 00:06–00:12 | Capabilities | Ein Team für schnelle Websites, Full-Stack-Apps und den Launch, gebaut aus erprobten Modulen. |
| 00:12–00:19 | Projects | Entdecken Sie drei Konzepte: FinOps Flow, Klinika Wilanów und Veloce Gear EU. Drehen, öffnen, ausprobieren. |
| 00:19–00:24 | Quote builder | Jetzt sind Sie dran. Paket wählen und den Preis sofort sehen. |
