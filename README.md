# Physillion

A browser physics guessing game. You get 7 questions and 25 seconds for each one. The rarer your answer, the more points it scores, and your score takes you from the Planck scale up to the size of a galaxy.

This is an expanded version of the original [Physillion](https://github.com/Physillion/physillion.github.io).

## What this version adds

- 51 questions (up from 23), all in English and Korean
- 37 characters (up from 6), on all 10 stages
- A searchable library of 6,354 physicists and 2,471 other entries, with a star on the ones you have found
- Chemical elements can be answered with just the symbol, such as `Au` for gold
- Small spelling mistakes are forgiven, and a surname is enough for famous people: `Enstien` counts as Albert Einstein
- Up to 5 answers per question. The best one counts in full, the next ones for less, and each one adds 5 seconds
- A one-line fact from Wikipedia after every right answer
- **Play** gives new random questions every time. **Daily** is the same set for everyone that day
- An online leaderboard for the daily game and for all-time bests, kept in a free Supabase database
- "You could have said" examples at the end of each game
- Fixes: speech bubbles now appear, the last background loads, and the "alpha" question checks for alpha

## Play it on your computer

There is nothing to install or build. On Windows, right-click `play-local.ps1`, choose **Run with PowerShell**, then open http://localhost:8124/.

You need an internet connection, because answers are checked against Wikipedia while you play.

## Put it online

In the repository, go to **Settings > Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.

## Files

| File | What it does |
|---|---|
| `questions.js` | The questions and the rules for a right answer |
| `characters.js`, `characters/` | The characters, their lines and their drawings |
| `bubbles.js` | Speech bubble lines for each stage |
| `library.js`, `library-data.js` | The library |
| `wiki.js` | Checks answers with Wikipedia |
| `board.js` | The online leaderboard |
| `lang.js` | English and Korean text |

## Credits and license

- Original game: [Physillion](https://github.com/Physillion/physillion.github.io), under the Boost Software License 1.0. See `LICENSE`.
- Library data: mostly [Wikidata](https://www.wikidata.org/) (CC0), with some short descriptions and date checks from [Wikipedia](https://en.wikipedia.org/).
