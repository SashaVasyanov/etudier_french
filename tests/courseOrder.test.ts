import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getLessonPoolWords, loadWords } from '../src/data/words';
import { areEasilyConfused, createExercise, getPhraseOrders, getTypingClue, pickNewWords } from '../src/lib/exercises';
import { getCourseRank } from '../src/lib/levels';
import { getKnownTextShare } from '../src/lib/milestones';
import { getActiveWords } from '../src/lib/packs';
import type { LearningLanguage, Word } from '../src/types';
import { progress, storage, word } from './fixtures';

const originalFetch = globalThis.fetch;

/** Words of the course as a new learner gets them: no packs added. */
async function coursePool(language: LearningLanguage): Promise<Word[]> {
  return getLessonPoolWords(getActiveWords(await loadWords(language), []));
}

/** The day each word is introduced on, at eight new words a day. */
function introductionDays(pool: Word[], days: number): Map<string, number> {
  const state = storage();
  const result = new Map<string, number>();
  for (let day = 1; day <= days; day += 1) {
    for (const item of pickNewWords(pool, state, 8)) {
      result.set(item.original, day);
      state.progressByWordId[item.id] = progress(item.id, 'learning');
    }
  }
  return result;
}

describe('new words by frequency', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: globalThis });
    globalThis.fetch = (async (url: string) => ({
      ok: true,
      json: async () => JSON.parse(readFileSync(join(process.cwd(), 'public', url), 'utf8')),
    })) as unknown as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = originalFetch; });

  it('teaches the most common French words first, not the alphabet', async () => {
    const pool = await coursePool('french');
    expect(pool.filter((item) => item.rank === undefined).map((item) => item.original)).toEqual([]);
    const days = introductionDays(pool, 30);
    for (const early of ['bonjour', 'être', 'avoir', 'faire', 'aller', 'que', 'pas', 'vouloir']) {
      expect(days.get(early), early).toBeLessThanOrEqual(8);
    }
    for (const rare of ['abricot', 'abeille', 'ambassade', 'amande']) expect(days.has(rare), rare).toBe(false);
  });

  it('includes the everyday Japanese words that used to be only in packs or missing', async () => {
    const pool = await coursePool('japanese');
    expect(pool.filter((item) => item.rank === undefined).map((item) => item.original)).toEqual([]);
    const days = introductionDays(pool, 45);
    for (const early of ['こんにちは', 'ありがとう', '食べる', '行く', '見る', 'ある', '日本語', '私']) {
      expect(days.get(early), early).toBeLessThanOrEqual(10);
    }
    for (const basic of ['駅', '犬', '思う', '時間', '高い']) expect(days.has(basic), basic).toBe(true);
    for (const rare of ['拷問する', '艦隊', '尋問する']) expect(days.has(rare), rare).toBe(false);
  });

  it('cuts Japanese phrases so that the tiles spell the example', async () => {
    const pool = await coursePool('japanese');
    const withPhrase = pool.filter((item) => item.phrase);
    expect(withPhrase.length / pool.length).toBeGreaterThan(0.85);
    for (const item of withPhrase) {
      const phrase = item.phrase!;
      const orders = getPhraseOrders(phrase);
      expect(orders[0]).toBe(phrase.tiles.map((tile) => tile.text).join(''));
      expect(orders[0]).toBe(phrase.original.replace(/[、。！？!?・\s]/g, ''));
      expect(orders.length).toBeLessThanOrEqual(24);
      expect(phrase.tiles.every((tile) => /^[\u3041-\u3096ー]+$/.test(tile.reading)), phrase.original).toBe(true);
    }
  });
});

describe('choosing the next new words', () => {
  const jp = (id: string, original: string, kana: string, translation: string, rank: number): Word => ({
    ...word(id), language: 'japanese', jlpt: 'N5', original, transcription: `[${kana} · x]`, translation, rank,
  });

  it('holds harder levels back in proportion instead of waiting for the whole level', () => {
    const base = word('a');
    expect(getCourseRank({ ...base, rank: 60, level: 'A2' })).toBeLessThan(getCourseRank({ ...base, rank: 900, level: 'A1' }));
    expect(getCourseRank({ ...base, rank: 60, level: 'A2' })).toBeGreaterThan(getCourseRank({ ...base, rank: 60, level: 'A1' }));
  });

  it('does not introduce easily confused words on the same day', () => {
    const hot = jp('hot', '暑い', 'あつい', 'жаркий', 1);
    const warm = jp('warm', '熱い', 'あつい', 'горячий', 2);
    const thick = jp('thick', '厚い', 'あつい', 'толстый', 3);
    const others = ['一', '二', '三'].map((original, index) => jp(original, original, `か${'きくけ'[index]}`, `слово${index}`, 10 + index));
    expect(areEasilyConfused(hot, warm)).toBe(true);
    expect(pickNewWords([hot, warm, thick, ...others], storage(), 3).map((item) => item.id)).toEqual(['hot', '一', '二']);
    // With nothing else to teach they are not lost.
    expect(pickNewWords([hot, warm], storage(), 3).map((item) => item.id)).toEqual(['hot', 'warm']);
    const actor = { ...word('actor'), original: 'acteur', translation: 'актёр' };
    expect(areEasilyConfused(actor, { ...word('actress'), original: 'actrice', translation: 'актриса' })).toBe(false);
    expect(areEasilyConfused(actor, { ...word('factor'), original: 'facteur', translation: 'почтальон' })).toBe(true);
  });

  it('limits grammar words to a third of the day', () => {
    const grammar = Array.from({ length: 9 }, (_, index) => ({ ...word(`g${index}`), original: `qz${index}`, translation: `предлог${index}`, part_of_speech: 'preposition', rank: index + 1 }));
    const nouns = Array.from({ length: 9 }, (_, index) => ({ ...word(`n${index}`), original: `${'abcdefghi'[index].repeat(5)}`, translation: `предмет${index}`, part_of_speech: 'noun', rank: 100 + index }));
    const picked = pickNewWords([...grammar, ...nouns], storage(), 6);
    expect(picked.filter((item) => item.part_of_speech === 'preposition')).toHaveLength(2);
    expect(picked).toHaveLength(6);
  });
});

describe('known share of everyday text', () => {
  it('adds up only the words in memory, each spelling once', () => {
    const poste = { ...word('poste'), original: 'poste', share: 200_000 };
    const words = [poste, { ...poste, id: 'poste-2' }, { ...word('b'), share: 100_000 }, { ...word('c'), share: 50_000 }];
    const state = storage({
      poste: progress('poste', 'review'), 'poste-2': progress('poste-2', 'mastered'), b: progress('b', 'known'), c: progress('c', 'learning'),
    });
    expect(getKnownTextShare(words, state)).toBeCloseTo(0.3);
    expect(getKnownTextShare([word('x')], state)).toBeNull();
  });
});

describe('the first thousand words', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'window', { configurable: true, value: globalThis });
    globalThis.fetch = (async (url: string) => ({
      ok: true,
      json: async () => JSON.parse(readFileSync(join(process.cwd(), 'public', url), 'utf8')),
    })) as unknown as typeof fetch;
  });
  afterEach(() => { globalThis.fetch = originalFetch; });

  it('are the common ones in both languages', async () => {
    const common = {
      french: ['état', 'mort', 'président', 'gouvernement', 'entreprise', 'société', 'coup', 'point', 'se', 'dont', "d'abord", 'se marier'],
      japanese: ['もらう', 'くれる', '関係', '受ける', '送る', 'ゲーム', '歴史', '円', '続ける', '準備', '意見', 'アニメ'],
    } as const;
    const rare = { french: ['épaule', 'cousin', 'abricot'], japanese: ['拷問する', '艦隊'] } as const;
    for (const language of ['french', 'japanese'] as const) {
      const pool = await coursePool(language);
      const first = new Set([...pool].sort((left, right) => getCourseRank(left) - getCourseRank(right)).slice(0, 1000).map((item) => item.original));
      expect(common[language].filter((item) => !first.has(item))).toEqual([]);
      expect(rare[language].filter((item) => first.has(item))).toEqual([]);
    }
  });

  it('says «wa» for words that end in the particle は', async () => {
    const words = await loadWords('japanese');
    const reading = (original: string) => words.find((item) => item.original === original)?.transcription;
    expect(reading('または')).toBe('[または · matawa]');
    expect(reading('実は')).toBe('[じつは · jitsuwa]');
    expect(reading('こんにちは')).toBe('[こんにちは · konnichiwa]');
  });
});

describe('typing a word that has synonyms', () => {
  const protect = { ...word('protéger'), original: 'protéger', translation: 'защищать' };
  const defend = { ...word('défendre'), original: 'défendre', translation: 'защищать (от нападения)' };
  const cat = { ...word('chat'), original: 'chat', translation: 'кот' };

  it('says how the wanted one starts, and only then', () => {
    expect(getTypingClue(protect, [protect, defend, cat])).toBe('Подходит несколько слов. Нужное начинается на «p»');
    expect(getTypingClue(cat, [protect, defend, cat])).toBeUndefined();
    expect(createExercise(defend, [protect, defend, cat], 'translation_to_original_input', 0).context).toContain('«d»');
  });

  it('gives the first kana of a Japanese word, unless that is the whole word', () => {
    const japanese = (original: string, kana: string, translation: string): Word => ({ ...word(original), language: 'japanese', original, translation, transcription: `[${kana} · x]` });
    const city = japanese('市', 'し', 'город');
    const town = japanese('町', 'まち', 'город');
    expect(getTypingClue(town, [city, town])).toContain('«ま»');
    expect(getTypingClue(city, [city, town])).toBeUndefined();
  });
});
