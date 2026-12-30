# Voiceover scripts

Four scripts for the guided tour, one for each language of the site.

**Voice:** female, deep and calm, with the echo of a laboratory. Clear diction, a steady pace and no sales tone.

**Files:** export each recording as MP3, stereo, 160 kbps, and save it in this folder:

| Language | File |
| --- | --- |
| English | `briefing-en.mp3` |
| Polish | `briefing-pl.mp3` |
| French | `briefing-fr.mp3` |
| German | `briefing-de.mp3` |

The next build finds the files and plays them. A language without a file keeps the captions and the ambient tones.

**Timing:** the times below are for the captions alone, 24 seconds in all. The recordings take 35 to 39 seconds, and the tour follows
them. The start of each part is under `VOICE_CUES` in `src/lib/tour.ts`. Update it with every new recording.

## English

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Welcome to Eutopia Stack. From the heart of Warsaw, we engineer high-velocity digital products, conversion websites, and scalable web applications for ambitious European teams. |
| 00:06–00:12 | Capabilities | One team covers rapid web engineering, full-stack apps and launch systems, all built from tested modules. |
| 00:12–00:19 | Sprint process | Four steps from day one to launch. You know what happens every day, and the code is yours at the end. |
| 00:19–00:24 | Quote builder | Now it's your turn. Choose a track and see your price live. |

## Polski

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Witamy w Eutopia Stack. Z serca Warszawy tworzymy szybkie produkty cyfrowe, strony, które sprzedają, i skalowalne aplikacje webowe dla ambitnych zespołów z całej Europy. |
| 00:06–00:12 | Capabilities | Jeden zespół: szybkie strony, aplikacje webowe i materiały na start, zbudowane ze sprawdzonych modułów. |
| 00:12–00:19 | Sprint process | Cztery kroki od pierwszego dnia do startu. Wiesz, co dzieje się każdego dnia, a na końcu kod należy do Ciebie. |
| 00:19–00:24 | Quote builder | Teraz Twoja kolej. Wybierz pakiet i od razu zobacz cenę. |

## Français

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Bienvenue chez Eutopia Stack. Au cœur de Varsovie, nous concevons des produits numériques rapides, des sites qui convertissent et des applications web évolutives pour des équipes européennes ambitieuses. |
| 00:06–00:12 | Capabilities | Une seule équipe pour les sites rapides, les applications full-stack et le lancement, à partir de modules éprouvés. |
| 00:12–00:19 | Sprint process | Quatre étapes, du premier jour au lancement. Vous savez ce qui se passe chaque jour et, à la fin, le code est à vous. |
| 00:19–00:24 | Quote builder | À vous de jouer. Choisissez une formule et voyez votre prix en direct. |

## Deutsch

| Time | Stage | Script |
| --- | --- | --- |
| 00:00–00:06 | Warsaw | Willkommen bei Eutopia Stack. Im Herzen von Warschau entwickeln wir schnelle digitale Produkte, Websites, die verkaufen, und skalierbare Web-Apps für ambitionierte Teams in Europa. |
| 00:06–00:12 | Capabilities | Ein Team für schnelle Websites, Full-Stack-Apps und den Launch, gebaut aus erprobten Modulen. |
| 00:12–00:19 | Sprint process | Vier Schritte vom ersten Tag bis zum Launch. Sie wissen jeden Tag, was passiert, und am Ende gehört der Code Ihnen. |
| 00:19–00:24 | Quote builder | Jetzt sind Sie dran. Paket wählen und den Preis sofort sehen. |
