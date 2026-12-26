# Third-party data notices

## Kanji alive radicals data

The 214-radical catalog, Japanese radical names and reference examples are
adapted from the open [Kanji alive data and media repository](https://github.com/kanjialive/kanji-data-media).
The source data is distributed under the
[Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) license.
Russian meanings, explanations and mnemonics were prepared for this project.

## Tatoeba sentence pairs

Some Japanese example sentences and their Russian translations are sourced from
[Tatoeba](https://tatoeba.org/). They are distributed under the
[Creative Commons Attribution 2.0 France](https://creativecommons.org/licenses/by/2.0/fr/) license.

The application uses linked Japanese–Russian sentence pairs from Tatoeba's
official per-language exports. Additional examples marked as curated were
written specifically for this project.

## Vocabulary images

Vocabulary photographs and illustrations sourced from
[Wikimedia Commons](https://commons.wikimedia.org/) and Openverse are bundled
locally with the desktop application. The author, source page and license for
each image are stored in `public/data/word_images.json` and shown alongside the
corresponding dictionary entry. Individual files may use Public Domain, CC0,
CC BY, CC BY-SA or another license recorded in that manifest.

Some abstract Japanese associations were generated specifically for étudier
with OpenAI image generation. Those entries are identified by the
`openai-imagegen` provider in the same manifest.

## Word frequencies

`public/data/word_rank_fr.json` and `public/data/word_rank_ja.json` (the order in
which new words are taught and the share of everyday text they make up) are
derived from [wordfreq](https://github.com/rspeer/wordfreq) by Robyn Speer. Its
data is distributed under the
[Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/) license.

## JLPT vocabulary levels

`src/data/japaneseJlpt.ts` assigns JLPT levels using the word lists from
[open-anki-jlpt-decks](https://github.com/jamsinclair/open-anki-jlpt-decks)
(MIT License, © 2020 Jamie Sinclair), which are based on Jonathan Waller's
JLPT resources at [tanos.co.uk](http://www.tanos.co.uk/jlpt/) (CC BY).
