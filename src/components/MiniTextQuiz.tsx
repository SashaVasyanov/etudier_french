import { useEffect, useMemo, useRef, useState } from 'react';
import type { MiniText } from '../data/miniTexts';
import { MINI_TEXT_QUESTIONS } from '../data/miniTextQuestions';
import { shuffleArray } from '../lib/utils';
import { JapaneseSentence } from './JapaneseSentence';

interface MiniTextQuizProps {
  text: MiniText;
  onFinish: (correct: number, total: number) => void;
  onClose: () => void;
}

/**
 * Two or three questions on a short text. The text stays in sight without its
 * translation; after an answer the sentence it was in is shown.
 */
export function MiniTextQuiz({ text, onFinish, onClose }: MiniTextQuizProps) {
  const [attempt, setAttempt] = useState(0);
  const questions = useMemo(
    () => (MINI_TEXT_QUESTIONS[text.id] ?? []).map((item) => ({ ...item, correct: item.options[0], shuffled: shuffleArray([...item.options]) })),
    // A new attempt gets a new order of options.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [text.id, attempt],
  );
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const question = questions[index];
  const isDone = index >= questions.length;
  const lang = text.language === 'japanese' ? 'ja' : 'fr';

  function pick(option: string) {
    if (!question || picked !== null) return;
    setPicked(option);
    if (option === question.correct) setScore((value) => value + 1);
  }

  function next() {
    if (picked === null) return;
    if (index + 1 >= questions.length) onFinish(score, questions.length);
    setPicked(null);
    setIndex((value) => value + 1);
  }

  useEffect(() => {
    if (picked !== null) nextRef.current?.focus();
  }, [picked]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || !question || picked !== null) return;
      if (event.target instanceof Element && event.target.closest('input, textarea, select')) return;
      const option = question.shuffled[Number(event.key) - 1];
      if (option) {
        event.preventDefault();
        pick(option);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (isDone) {
    const isPerfect = score === questions.length;
    return (
      <section className="mini-text-quiz" aria-live="polite">
        <h3>{score} из {questions.length}</h3>
        <p>{isPerfect ? 'Вы поняли текст целиком.' : 'Перечитайте текст и попробуйте ещё раз.'}</p>
        <div className="mini-text-quiz-actions">
          {!isPerfect ? (
            <button
              type="button"
              className="radical-primary-button"
              onClick={() => { setAttempt((value) => value + 1); setIndex(0); setScore(0); }}
            >
              Ещё раз
            </button>
          ) : null}
          <button type="button" className={isPerfect ? 'radical-primary-button' : 'radical-secondary-button'} onClick={onClose}>Готово</button>
        </div>
      </section>
    );
  }

  const source = text.sentences[question.sentence];
  const isCorrect = picked === question.correct;

  return (
    <section className="mini-text-quiz">
      <span className="radical-question-kicker">Вопрос {index + 1} из {questions.length}</span>
      <h3>{question.question}</h3>
      <div className="radical-options">
        {question.shuffled.map((option, optionIndex) => {
          const state = picked === null ? '' : option === question.correct ? ' correct' : option === picked ? ' incorrect' : ' muted';
          return (
            <button key={option} type="button" className={`radical-option${state}`} disabled={picked !== null} onClick={() => pick(option)}>
              <span className="choice-key" aria-hidden="true">{optionIndex + 1}</span>{' '}{option}
            </button>
          );
        })}
      </div>
      {picked !== null ? (
        <div className={isCorrect ? 'mini-text-quiz-answer success' : 'mini-text-quiz-answer error'} aria-live="polite">
          <strong>{isCorrect ? 'Верно' : `Правильно: ${question.correct}`}</strong>
          <p lang={lang}><JapaneseSentence text={source.original} reading={source.reading} /></p>
          <p>{source.translation}</p>
          <button ref={nextRef} type="button" className="radical-primary-button" onClick={next}>
            {index + 1 >= questions.length ? 'Результат' : 'Дальше'}
          </button>
        </div>
      ) : null}
    </section>
  );
}
