import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { AnswerWordDetails } from '../src/components/AnswerWordDetails';
import { setReadingPreferences } from '../src/lib/readingPrefs';
import { getJapaneseRomaji } from '../src/lib/wordPresentation';
import type { Word } from '../src/types';
import { word } from './fixtures';

const jp = (original: string, transcription: string): Word => ({
  ...word(original), language: 'japanese', original, transcription, translation: 'перевод',
});
const render = (item: Word) => renderToStaticMarkup(createElement(AnswerWordDetails, { word: item }));

describe('the word shown after an answer', () => {
  afterEach(() => setReadingPreferences({ furigana: false, romaji: true }));

  it('shows kanji, kana and romaji together', () => {
    const html = render(jp('食べる', '[たべる · taberu]'));
    expect(html).toContain('食べる');
    expect(html).toContain('たべる');
    expect(html).toContain('taberu');
  });

  it('shows romaji for a kana word without repeating the kana', () => {
    const html = render(jp('これ', '[これ · kore]'));
    expect(html.match(/これ/g)).toHaveLength(1);
    expect(html).toContain('kore');
  });

  it('follows the romaji setting', () => {
    setReadingPreferences({ furigana: false, romaji: false });
    const html = render(jp('食べる', '[たべる · taberu]'));
    expect(html).toContain('たべる');
    expect(html).not.toContain('taberu');
  });

  it('spells romaji from kana when none is stored and never guesses for bare kanji', () => {
    expect(getJapaneseRomaji(jp('学校', '[がっこう]'))).toBe('gakkou');
    expect(getJapaneseRomaji(jp('ドア', ''))).toBe('doa');
    expect(getJapaneseRomaji(jp('学校', ''))).toBeNull();
    expect(getJapaneseRomaji(word('maison'))).toBeNull();
  });
});
