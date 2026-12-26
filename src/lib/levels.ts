import type { JlptLevel, LearningLanguage, Word, WordLevel } from '../types';

/**
 * French words are graded A1–B1; Japanese words by the JLPT (N5 easiest).
 * Everything that shows, filters or sorts by level goes through here.
 */
export const JLPT_LEVELS: JlptLevel[] = ['N5', 'N4', 'N3', 'N2', 'N1'];
export const CEFR_LEVELS: WordLevel[] = ['A1', 'A2', 'B1'];
export const NO_JLPT = 'none';

export type StudyLevel = WordLevel | JlptLevel | typeof NO_JLPT;

export function getStudyLevel(word: Pick<Word, 'language' | 'level' | 'jlpt'>): StudyLevel {
  return word.language === 'japanese' ? word.jlpt ?? NO_JLPT : word.level;
}

export function getStudyLevelLabel(level: StudyLevel): string {
  return level === NO_JLPT ? 'вне JLPT' : level;
}

export function getWordLevelLabel(word: Pick<Word, 'language' | 'level' | 'jlpt'>): string {
  return getStudyLevelLabel(getStudyLevel(word));
}

/** Smaller = earlier in the course. */
export function getStudyLevelRank(word: Pick<Word, 'language' | 'level' | 'jlpt'>): number {
  const level = getStudyLevel(word);
  if (level === NO_JLPT) return JLPT_LEVELS.length;
  const jlpt = JLPT_LEVELS.indexOf(level as JlptLevel);
  return jlpt >= 0 ? jlpt : CEFR_LEVELS.indexOf(level as WordLevel);
}

/**
 * How much later than an equally common first-level word a level comes. Kept
 * small, so that the first thousand words are the thousand most common ones.
 */
const LEVEL_DELAY: Record<StudyLevel, number> = { A1: 1, A2: 1.15, B1: 1.3, N5: 1, N4: 1.15, N3: 1.3, N2: 2, N1: 3, none: 3 };
const RANK_BY_LABEL = { high: 500, mid: 1200, low: 2200 } as const;
/** Words the learner added are wanted soon, but not before the very basics. */
const CUSTOM_WORD_RANK = 120;

/**
 * Place of a word in the course: the most common words first, harder levels
 * held back in proportion. A very common word of the next level (tout, 思う)
 * still comes before a rare one of the first (abricot, 飴).
 */
export function getCourseRank(word: Pick<Word, 'language' | 'level' | 'jlpt' | 'rank' | 'frequency' | 'source'>): number {
  if (word.source === 'custom') return CUSTOM_WORD_RANK;
  const rank = word.rank ?? (word.frequency ? RANK_BY_LABEL[word.frequency] : RANK_BY_LABEL.mid);
  return rank * LEVEL_DELAY[getStudyLevel(word)];
}

export function getLevelOptions(language: LearningLanguage): StudyLevel[] {
  return language === 'japanese' ? [...JLPT_LEVELS, NO_JLPT] : CEFR_LEVELS;
}
