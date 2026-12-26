import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createExercise, createLessonSession, getPhraseOrders, isAcceptedAnswer, MAX_RETRIES_PER_WORD, scheduleExerciseRetry, startsWithWriting,
} from '../src/lib/exercises';
import { MINI_TEXTS } from '../src/data/miniTexts';
import { MINI_TEXT_QUESTIONS } from '../src/data/miniTextQuestions';
import {
  exportStorageSnapshot, importStorageSnapshot, isTroubleWord, recordMiniTextResult, setWordNote, TROUBLE_LAPSES,
} from '../src/lib/storage';
import { getJapaneseAnswerComparison } from '../src/lib/utils';
import { cropToFrame } from '../src/lib/wordPictures';
import { getPhraseRomaji } from '../src/lib/wordPresentation';
import type { LessonSession, Word, WordPhrase } from '../src/types';
import { now, progress, storage, word } from './fixtures';

const due = new Date(now.getTime() - 86_400_000).toISOString();

function firstTypeOf(session: LessonSession, wordId: string): string | undefined {
  const step = session.steps.find((item) => item.kind === 'exercise' && item.wordId === wordId);
  return step?.kind === 'exercise' ? step.exercise.type : undefined;
}

describe('a review starts with writing', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now); });
  afterEach(() => { vi.useRealTimers(); });

  it('asks known words to be written and offers a choice to weak ones', () => {
    const words = Array.from({ length: 30 }, (_, index) => word(`w${index}`));
    const state = storage({
      w0: progress('w0', 'review', { next_review_at: due, repetition_step: 3 }),
      w1: progress('w1', 'mastered', { next_review_at: due, repetition_step: 6 }),
      w2: progress('w2', 'learning', { next_review_at: due, repetition_step: 1 }),
      w3: progress('w3', 'difficult', { next_review_at: due, repetition_step: 1, lapses: 2 }),
    });
    expect(['w0', 'w1', 'w2', 'w3'].map((id) => startsWithWriting(state.progressByWordId[id]))).toEqual([true, true, false, false]);
    for (const options of [{ mode: 'default' as const }, { mode: 'extra' as const, quick: true }]) {
      for (let round = 0; round < 10; round += 1) {
        const session = createLessonSession({ ...options, words, storage: state, durationMinutes: 20, wordTarget: 20 })!;
        for (const id of ['w0', 'w1']) expect(firstTypeOf(session, id)).toBe('translation_to_original_input');
        for (const id of ['w2', 'w3']) {
          expect(firstTypeOf(session, id)).toMatch(/_choice$/);
          // …and the word is still written later in the lesson.
          expect(session.exercises.some((exercise) => exercise.wordId === id && exercise.type === 'translation_to_original_input')).toBe(true);
        }
      }
    }
  });

  it('brings a mistake back until the first right answer, three times at most', () => {
    const words = Array.from({ length: 12 }, (_, index) => word(`w${index}`));
    let session = createLessonSession({ mode: 'default', words, storage: storage(), durationMinutes: 10 })!;
    let index = session.steps.findIndex((step) => step.kind === 'exercise');
    const target = session.steps[index].wordId;
    const failed = words.find((item) => item.id === target)!;
    const before = session.steps.length;
    const retryTypes: string[] = [];
    for (let miss = 0; miss < 6; miss += 1) {
      const step = session.steps[index];
      if (step.kind !== 'exercise') throw new Error('Expected an exercise');
      const next = scheduleExerciseRetry(session, index, step.exercise, failed);
      if (next === session) break;
      session = next;
      index = session.steps.findIndex((item, at) => at > index && item.kind === 'exercise' && item.wordId === target && Boolean(item.exercise.retryOfExerciseId));
      const retry = session.steps[index];
      if (retry.kind === 'exercise') retryTypes.push(retry.exercise.type);
    }
    expect(session.steps).toHaveLength(before + MAX_RETRIES_PER_WORD);
    expect(new Set(session.exerciseIds).size).toBe(session.exerciseIds.length);
    expect(retryTypes).toHaveLength(3);
  });
});

describe('«Соберите фразу» in Japanese', () => {
  const tile = (text: string, reading = text) => ({ text, reading });
  const phrase: WordPhrase = {
    original: '私は駅で友達に会います。', reading: 'わたしはえきでともだちにあいます。', translation: 'Я встречаюсь с другом на станции.',
    tiles: [tile('私', 'わたし'), tile('は'), tile('駅', 'えき'), tile('で'), tile('友達', 'ともだち'), tile('に'), tile('会います', 'あいます')],
    units: [2, 2, 2, 1], fixedStart: false,
  };
  const jp: Word = { ...word('meet'), language: 'japanese', original: '会う', transcription: '[あう · au]', phrase };

  it('accepts every order that keeps the particles and the verb in place', () => {
    const exercise = createExercise(jp, [jp], 'sentence_order', 0);
    expect(exercise.type).toBe('sentence_order');
    expect(exercise.correctAnswer).toBe('私は駅で友達に会います');
    expect(isAcceptedAnswer(exercise, '駅で私は友達に会います')).toBe(true);
    expect(isAcceptedAnswer(exercise, '私は友達で駅に会います')).toBe(false);
    expect(isAcceptedAnswer(exercise, '会います私は駅で友達に')).toBe(false);
    expect(getPhraseOrders(phrase)).toHaveLength(6);
    // The shuffled tiles are never handed out in a right order.
    for (let round = 0; round < 20; round += 1) {
      const shuffled = createExercise(jp, [jp], 'sentence_order', round).options!.map((option) => option.label).join('');
      expect(isAcceptedAnswer(exercise, shuffled)).toBe(false);
    }
  });

  it('keeps an opening word first and what describes a noun before it', () => {
    const orders = getPhraseOrders({
      ...phrase, tiles: [tile('いいえ'), tile('赤い', 'あかい'), tile('傘', 'かさ'), tile('は'), tile('家', 'いえ'), tile('に'), tile('あります')],
      units: [1, 3, 2, 1], fixedStart: true,
    });
    expect(orders).toEqual(['いいえ赤い傘は家にあります', 'いいえ家に赤い傘はあります']);
  });

  it('spells the phrase in romaji with the particles as they are said', () => {
    expect(getPhraseRomaji(phrase.tiles)).toBe('watashi wa eki de tomodachi ni aimasu');
    expect(getPhraseRomaji([tile('本', 'ほん'), tile('を'), tile('読みます', 'よみます')])).toBe('hon o yomimasu');
  });
});

describe('letter-by-letter comparison for Japanese', () => {
  it('compares romaji with romaji and forgives other spelling systems', () => {
    expect(getJapaneseAnswerComparison('tabero', 'たべる', 'taberu')).toEqual({ typed: 'tabero', expected: 'taberu', script: 'romaji' });
    expect(getJapaneseAnswerComparison('sinbon', 'しんぶん', 'shinbun')).toEqual({ typed: 'shinbon', expected: 'shinbun', script: 'romaji' });
    expect(getJapaneseAnswerComparison('hutatu', 'ふたつ', 'futatsu')).toBeNull();
    expect(getJapaneseAnswerComparison('paatie', 'ぱーてぃー', 'paatii')).toEqual({ typed: 'paatie', expected: 'paatii', script: 'romaji' });
  });

  it('compares kana with kana and leaves kanji alone', () => {
    expect(getJapaneseAnswerComparison('タベロ', 'たべる', 'taberu')).toEqual({ typed: 'たべろ', expected: 'たべる', script: 'kana' });
    expect(getJapaneseAnswerComparison('飲む', 'たべる', 'taberu')).toBeNull();
  });
});

describe('help for words that keep being forgotten', () => {
  it('singles out a word after four lapses', () => {
    expect(isTroubleWord(progress('a', 'learning', { lapses: TROUBLE_LAPSES - 1 }))).toBe(false);
    expect(isTroubleWord(progress('a', 'difficult', { lapses: TROUBLE_LAPSES }))).toBe(true);
    expect(isTroubleWord(progress('a', 'known', { lapses: 9 }))).toBe(false);
  });

  it('saves the association, survives a backup and removes an empty one', () => {
    const state = setWordNote(storage(), 'a', '  похоже на «табор»  ');
    expect(importStorageSnapshot(exportStorageSnapshot(state)).wordNotes).toEqual({ a: 'похоже на «табор»' });
    expect(setWordNote(state, 'a', ' ').wordNotes).toBeUndefined();
  });

  it('cuts the middle 3:2 part out of any picture', () => {
    const wide = cropToFrame(2000, 500);
    expect(wide.height).toBe(500);
    expect(wide.x).toBeCloseTo((2000 - wide.width) / 2);
    const tall = cropToFrame(600, 1200);
    expect(tall.width).toBe(600);
    expect(tall.width / tall.height).toBeCloseTo(1.5, 1);
  });
});

describe('questions on short texts', () => {
  it('cover every text and point to an existing sentence', () => {
    expect(Object.keys(MINI_TEXT_QUESTIONS).sort()).toEqual(MINI_TEXTS.map((text) => text.id).sort());
    for (const text of MINI_TEXTS) {
      for (const item of MINI_TEXT_QUESTIONS[text.id]) {
        expect(new Set(item.options).size, item.question).toBe(3);
        expect(text.sentences[item.sentence], item.question).toBeDefined();
      }
    }
  });

  it('keeps the best result', () => {
    const first = recordMiniTextResult(storage(), 'fr-au-cafe', 2, 3, now);
    expect(recordMiniTextResult(first, 'fr-au-cafe', 1, 3, now)).toBe(first);
    const best = recordMiniTextResult(first, 'fr-au-cafe', 3, 3, now);
    expect(importStorageSnapshot(exportStorageSnapshot(best)).miniTextResults?.['fr-au-cafe']).toMatchObject({ correct: 3, total: 3 });
  });
});
