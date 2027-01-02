# Physillion

A browser physics guessing game. You get 7 questions, with 25 seconds and one right answer for each. The rarer your answer, the more points it scores, and your score takes you from the Planck scale up to the size of a galaxy.

This is an expanded version of the original [Physillion](https://github.com/Physillion/physillion.github.io).

## What this version adds

- 51 questions (up from 23), all in English and Korean
- 37 characters (up from 6), on all 10 stages
- A searchable library of 6,354 physicists and 4,950 other entries, with a star on the ones you have found. The game judges all of them itself, at once, and looks everything else up on Wikipedia
- Chemical elements can be answered with just the symbol, such as `Au` for gold
- Small spelling mistakes are forgiven, and a surname is enough for famous people: `Enstien` counts as Albert Einstein
- Short forms count too: `Newton` is Newton's rings when an effect is asked for, and `F=ma`, `JWST` or `sin` are fine. Half a name scores less than the full one
- A one-line fact from Wikipedia after every right answer
- **Play** gives new random questions every time. **Daily** is the same set for everyone that day
- An online leaderboard for the daily game and for all-time bests, kept in a free Supabase database
- "You could have said" examples at the end of each game
- Fixes: speech bubbles now appear, the last background loads, and the "alpha" question checks for alpha

## Play it on your computer

There is nothing to install or build. On Windows, right-click `play-local.ps1`, choose **Run with PowerShell**, then open http://localhost:8124/.

You need an internet connection: answers the game does not know itself are checked with Wikipedia while you play.

## Put it online

In the repository, go to **Settings > Pages**, choose **Deploy from a branch**, then pick `main` and `/ (root)`.

## Files

| File | What it does |
|---|---|
| `questions.js` | The questions and the rules for a right answer |
| `characters.js`, `characters/` | The characters, their lines and their drawings |
| `bubbles.js` | Speech bubble lines for each stage |
| `judge.js` | Decides whether an answer is right |
| `library.js`, `library-data.js` | The library |
| `wiki.js` | Looks up what the library does not know on Wikipedia |
| `board.js` | The online leaderboard |
| `lang.js` | English and Korean text |

## Credits and license

- Original game: [Physillion](https://github.com/Physillion/physillion.github.io), under the Boost Software License 1.0. See `LICENSE`.
- Library data: mostly [Wikidata](https://www.wikidata.org/) (CC0), with some short descriptions and date checks from [Wikipedia](https://en.wikipedia.org/).
