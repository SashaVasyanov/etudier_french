import { createContext, useContext, useId, useRef, useState } from 'react';
import type { Word } from '../types';
import { MAX_NOTE_LENGTH } from '../lib/storage';
import { removeWordPicture, saveWordPicture, useWordPicture } from '../lib/wordPictures';
import { pluralRu } from '../lib/utils';

interface WordMemoryAidContextValue {
  /** The learner's own association for the word, or ''. */
  getNote: (wordId: string) => string;
  setNote: (wordId: string, note: string) => void;
  /** Times the word was forgotten when that is often enough to need help, else 0. */
  getTrouble: (wordId: string) => number;
}

/** Provided by the app; without it the memory aid is not shown. */
export const WordMemoryAidContext = createContext<WordMemoryAidContextValue | null>(null);

/** How often a hard word was forgotten; 0 for a word that needs no special care. */
export function useWordTrouble(wordId: string): number {
  return useContext(WordMemoryAidContext)?.getTrouble(wordId) ?? 0;
}

export function useWordNote(wordId: string): string {
  return useContext(WordMemoryAidContext)?.getNote(wordId) ?? '';
}

interface WordMemoryAidProps {
  word: Word;
  /** In the dictionary: offered for every word, not only for the hard ones. */
  always?: boolean;
}

/**
 * Help for a word that keeps being forgotten: an association in the learner's
 * own words and a picture of their choice. A note once written is shown with
 * every answer.
 */
export function WordMemoryAid({ word, always = false }: WordMemoryAidProps) {
  const context = useContext(WordMemoryAidContext);
  const note = useWordNote(word.id);
  const trouble = useWordTrouble(word.id);
  const picture = useWordPicture(word.id);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const fieldId = useId();

  if (!context || (!always && !trouble && !note)) return null;
  const isEditing = draft !== null;
  const canEdit = always || trouble > 0;

  function save() {
    context?.setNote(word.id, draft ?? '');
    setDraft(null);
  }

  function run(action: Promise<void>) {
    setError(null);
    action.catch((reason: unknown) => setError(reason instanceof Error ? reason.message : 'Не удалось сохранить картинку.'));
  }

  return (
    <section className="memory-aid" lang="ru" aria-label="Помощь с запоминанием">
      {trouble > 0 ? (
        <p className="memory-aid-title">
          Слово забывалось {trouble} {pluralRu(trouble, ['раз', 'раза', 'раз'])}. Придумайте, за что его зацепить.
        </p>
      ) : null}
      {note && !isEditing ? (
        <p className="memory-aid-note"><span>Моя ассоциация</span>{note}</p>
      ) : null}
      {isEditing ? (
        <div className="memory-aid-editor">
          <label htmlFor={fieldId}>На что похоже слово? Чем смешнее, тем лучше запомнится.</label>
          <textarea
            id={fieldId}
            rows={2}
            maxLength={MAX_NOTE_LENGTH}
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              // Typing here must not trigger the lesson's shortcuts.
              event.stopPropagation();
              if (event.key === 'Escape') setDraft(null);
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                save();
              }
            }}
          />
          <div className="memory-aid-actions">
            <button type="button" className="primary-button" onClick={save}>Сохранить</button>
            <button type="button" className="secondary-button" onClick={() => setDraft(null)}>Отмена</button>
          </div>
        </div>
      ) : canEdit ? (
        <div className="memory-aid-actions">
          <button type="button" className="secondary-button" onClick={() => setDraft(note)}>
            {note ? 'Изменить ассоциацию' : 'Добавить ассоциацию'}
          </button>
          <button type="button" className="secondary-button" onClick={() => fileRef.current?.click()}>
            {picture ? 'Другая картинка' : 'Своя картинка'}
          </button>
          {picture ? (
            <button type="button" className="secondary-button" onClick={() => run(removeWordPicture(word.id))}>Вернуть прежнюю</button>
          ) : null}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) run(saveWordPicture(word.id, file));
            }}
          />
        </div>
      ) : null}
      {error ? <p className="memory-aid-error" role="alert">{error}</p> : null}
    </section>
  );
}
