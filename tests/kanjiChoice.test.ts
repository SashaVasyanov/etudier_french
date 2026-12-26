import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { haveSimilarKanji } from '../src/data/similarKanji';
import { getLessonPoolWords, loadWords } from '../src/data/words';
import { createExercise, createLessonSession } from '../src/lib/exercises';
import { getActiveWords } from '../src/lib/packs';
import { containsJapaneseKanji, getJapaneseHiraganaReading } from '../src/lib/wordPresentation';
import type { LearningLanguage, Word } from '../src/types';
import { progress, storage } from './fixtures';

const originalFetch = globalThis.fetch;

async function coursePool(language: LearningLanguage): Promise<Word[]> {
  return getLessonPoolWords(getActiveWords(await loadWords(language), []));
}

const senses = (translation: string) =>
  translation.toLocaleLowerCase('ru').replace(/\([^)]*\)/g, ' ').split(/\s*[/,;…]\s*/).map((part) => part.trim()).filter((part) => part.length >= 2);

describe('«Как это пишется?»: choosing the kanji', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: globalThis });
    globalThis.fetch = (async (url: string) => ({
      ok: true,
      json: async () => JSON.parse(readFileSync(join(process.cwd(), 'public', url), 'utf8')),
    })) as unknown as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = originalFetch; });

  it('offers four words in kanji, exactly one of them right, for every kanji word of the course', async () => {
    const pool = await coursePool('japanese');
    const byId = new Map(pool.map((item) => [item.id, item]));
    const problems: string[] = [];
    let sameShape = 0;
    let options = 0;
    let byReading = 0;
    const kanjiWords = pool.filter((item) => containsJapaneseKanji(item.original));
    expect(kanjiWords.length).toBeGreaterThan(1000);
    kanjiWords.forEach((item, index) => {
      const exercise = createExercise(item, pool, 'kanji_choice', index);
      const reading = getJapaneseHiraganaReading(item);
      if (exercise.type !== 'kanji_choice' || exercise.options?.length !== 4) { problems.push(`${item.original}: ${exercise.type}`); return; }
      if (exercise.prompt === reading) byReading += 1;
      else if (exercise.prompt !== item.translation) problems.push(`${item.original}: prompt ${exercise.prompt}`);
      if (exercise.options.filter((option) => option.label === exercise.correctAnswer).length !== 1) problems.push(`${item.original}: answers`);
      if (new Set(exercise.options.map((option) => option.label)).size !== 4) problems.push(`${item.original}: repeated option`);
      for (const option of exercise.options) {
        const other = byId.get(option.id)!;
        if (!containsJapaneseKanji(option.label)) problems.push(`${item.original}: ${option.label} has no kanji`);
        if (!option.note?.includes(' · ')) problems.push(`${option.label}: note ${option.note}`);
        if (other.id === item.id) continue;
        if (getJapaneseHiraganaReading(other) === reading) problems.push(`${item.original}: ${other.original} is read the same`);
        const own = new Set(senses(item.translation));
        if (senses(other.translation).some((part) => own.has(part))) problems.push(`${item.original}: ${other.original} means the same`);
        const shape = (text: string) => text.replace(/[\p{Script=Han}々]/gu, '漢');
        options += 1;
        if (shape(other.original).slice(-1) === shape(item.original).slice(-1)) sameShape += 1;
      }
    });
    expect(problems).toEqual([]);
    expect(byReading / kanjiWords.length).toBeGreaterThan(0.4);
    expect(byReading / kanjiWords.length).toBeLessThan(0.6);
    // The kana after the kanji must not give the answer away.
    expect(sameShape / options).toBeGreaterThan(0.95);
  }, 60_000);

  it('replaces the plain word choice in Japanese lessons and never appears in French ones', async () => {
    const pool = await coursePool('japanese');
    const known = Object.fromEntries(pool.slice(0, 60).map((item) => [item.id, progress(item.id, 'review', { next_review_at: '2026-01-01T00:00:00.000Z', interval_days: 3 })]));
    const byId = new Map(pool.map((item) => [item.id, item]));
    // Task types are drawn at random, so several lessons are looked at together.
    const exercises = Array.from({ length: 6 }, () =>
      createLessonSession({ mode: 'default', words: pool, storage: { ...storage(known), learningLanguage: 'japanese' }, durationMinutes: 20 })!.exercises).flat();
    expect(exercises.filter((exercise) => exercise.type === 'kanji_choice').length).toBeGreaterThanOrEqual(12);
    expect(exercises.some((exercise) => exercise.type === 'translation_to_original_choice' && containsJapaneseKanji(byId.get(exercise.wordId)!.original))).toBe(false);

    const french = createLessonSession({ mode: 'default', words: await coursePool('french'), storage: storage(), durationMinutes: 20 })!;
    expect(french.exercises.some((exercise) => exercise.type === 'kanji_choice')).toBe(false);
  });

  it('knows which kanji look alike', () => {
    expect(haveSimilarKanji('待つ', '持つ')).toBe(true);
    expect(haveSimilarKanji('大', '犬')).toBe(true);
    expect(haveSimilarKanji('山', '魚')).toBe(false);
  });
});
