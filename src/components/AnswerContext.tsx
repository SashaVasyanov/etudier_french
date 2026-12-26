import type { Word } from '../types';
import { JapaneseSentence } from './JapaneseSentence';
import { useWordTrouble, WordMemoryAid } from './WordMemoryAid';
import { WordExamplesList } from './WordExamplesList';
import { getWordExamples } from '../lib/wordPresentation';

interface AnswerContextProps {
  word: Word;
  /** Hide the definition when the task itself was built on it. */
  showDefinition?: boolean;
}

/**
 * Under the verdict: what the word means (a short definition) and one more
 * example — the second one when there is one, so the learner meets the word
 * in a new sentence rather than the one on the word card. A word that keeps
 * being forgotten gets another example each time and a place for the learner's
 * own association and picture.
 */
export function AnswerContext({ word, showDefinition = true }: AnswerContextProps) {
  const lang = word.language === 'japanese' ? 'ja' : 'fr';
  const definition = showDefinition && word.definition ? word.definition : null;
  const trouble = useWordTrouble(word.id);
  const exampleOffset = trouble > 0 ? trouble % Math.max(1, getWordExamples(word).length) : 1;
  const hasExamples = Boolean(word.examples?.length) || Boolean(word.example_original && word.example_original !== word.original);
  if (!definition && !hasExamples) return <WordMemoryAid word={word} />;

  return (
    <div className="answer-context">
      {definition ? (
        <p className="answer-context-definition">
          <span lang={lang}><JapaneseSentence text={definition} reading={word.definition_reading} /></span>
          {word.definition_translation ? <span className="answer-context-definition-translation" lang="ru">{word.definition_translation}</span> : null}
        </p>
      ) : null}
      {hasExamples ? <WordExamplesList word={word} limit={1} offset={exampleOffset} className="answer-context-examples" /> : null}
      <WordMemoryAid word={word} />
    </div>
  );
}
