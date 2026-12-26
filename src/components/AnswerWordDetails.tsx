import type { Word } from '../types';
import { getDisplayWord, getJapaneseHiraganaReading, getJapaneseRomaji } from '../lib/wordPresentation';
import { getReadingPreferences } from '../lib/readingPrefs';

interface AnswerWordDetailsProps {
  word: Word;
}

/**
 * The word under the verdict. Japanese: kanji, kana and romaji, so the reading
 * stays on screen after a right or a wrong answer. Romaji follows the «Ромадзи»
 * setting.
 */
export function AnswerWordDetails({ word }: AnswerWordDetailsProps) {
  if (word.language !== 'japanese') {
    return <span>{getDisplayWord(word)}</span>;
  }

  const kana = getJapaneseHiraganaReading(word);
  const reading = kana && kana !== word.original ? kana : null;
  const romaji = getReadingPreferences().romaji ? getJapaneseRomaji(word) : null;

  return (
    <span className="answer-word-details" lang="ja">
      <span className="answer-feedback-word">{word.original}</span>
      {reading || romaji ? (
        <span className="answer-feedback-readings">
          {reading ? <span className="answer-feedback-reading">{reading}</span> : null}
          {romaji ? <span className="answer-feedback-romaji" lang="ja-Latn">{romaji}</span> : null}
        </span>
      ) : null}
      <span className="answer-feedback-translation" lang="ru">{word.translation}</span>
    </span>
  );
}
