import type { AppStorage, LearningLanguage, LessonPace, LessonSession } from '../types';

/**
 * How long a lesson lasts. The learner chooses minutes; the lesson is made of
 * tasks, so the minutes are turned into a number of tasks by this learner's own
 * pace, measured on finished daily lessons (see finishLessonSession).
 */

/** Until there is a finished lesson to measure. */
const DEFAULT_SECONDS_PER_STEP = 13;
const MIN_SECONDS_PER_STEP = 6;
const MAX_SECONDS_PER_STEP = 30;
/** Weight of the latest lesson: one unusual day must not reshape the next one. */
const LATEST_WEIGHT = 0.5;
/** Times recorded before the pace was measured include breaks. */
const MAX_SECONDS_FROM_HISTORY = 18;
const MIN_MEASURED_STEPS = 10;
/** Looking at one task longer than this means the learner has stepped away. */
export const MAX_ACTIVE_MS_PER_STEP = 90_000;

const clampPace = (seconds: number) => Math.min(MAX_SECONDS_PER_STEP, Math.max(MIN_SECONDS_PER_STEP, seconds));

/**
 * Seconds one planned task takes, with looking at the answer and coming back to
 * mistakes. Lessons finished before the pace was measured give a first estimate;
 * their time includes breaks, so the quicker ones among them are nearer the truth.
 */
export function getSecondsPerStep(storage: AppStorage, language: LearningLanguage = storage.learningLanguage): number {
  const measured = storage.lessonPace?.[language];
  if (measured) return clampPace(measured.secondsPerStep);
  const past = storage.studyHistory
    .filter((entry) => entry.language === language && entry.mode === 'default' && entry.totalAnswers >= MIN_MEASURED_STEPS && entry.timeSpentSeconds > 0)
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))
    .slice(0, 7)
    .map((entry) => entry.timeSpentSeconds / entry.totalAnswers)
    .sort((left, right) => left - right);
  return past.length > 0
    ? clampPace(Math.min(MAX_SECONDS_FROM_HISTORY, past[Math.floor((past.length - 1) / 4)]))
    : DEFAULT_SECONDS_PER_STEP;
}

/** The pace after one more finished lesson; null when the lesson says nothing about it. */
export function updateLessonPace(storage: AppStorage, session: LessonSession, activeSeconds: number): LessonPace | null {
  // Repeats of mistakes are not planned, so their time belongs to the planned tasks.
  const planned = session.steps.filter((step) => step.kind !== 'exercise' || !step.exercise.retryOfExerciseId).length;
  if (planned < MIN_MEASURED_STEPS || !(activeSeconds > 0)) return null;
  const before = getSecondsPerStep(storage);
  const latest = clampPace(activeSeconds / planned);
  return {
    secondsPerStep: Math.round((before * (1 - LATEST_WEIGHT) + latest * LATEST_WEIGHT) * 10) / 10,
    lessons: (storage.lessonPace?.[storage.learningLanguage]?.lessons ?? 0) + 1,
  };
}

/** Tasks that fit the chosen minutes; undefined when the length is not limited. */
export function getLessonStepBudget(storage: AppStorage): number | undefined {
  return storage.lessonDurationEnabled ? Math.round((storage.lessonDurationMinutes * 60) / getSecondsPerStep(storage)) : undefined;
}

export function stepsToMinutes(steps: number, storage: AppStorage): number {
  return Math.max(1, Math.round((steps * getSecondsPerStep(storage)) / 60));
}

export interface DailyPlanInput {
  /** Tasks the lesson should have. */
  budget: number;
  /** New words a day by the learner's setting. */
  quota: number;
  /** Words whose review is due. */
  due: number;
  /** Words being learned whose review is not due yet. */
  practice: number;
  /** Words not started yet. */
  unseen: number;
  memoryChecks: number;
}

export interface DailyPlan {
  newWords: number;
  reviewWords: number;
  /** Words of the final check, new ones included. */
  recapWords: number;
  /** Words of the mixed reinforcement and tasks for each. */
  reinforcementWords: number;
  reinforcementPerWord: number;
  /** Words the first two modules go over on a day without new ones. */
  warmupWords: number;
  /** All steps of the lesson, word cards included. */
  steps: number;
}

/**
 * Fills the lesson up to its budget: due reviews come first, then the new words
 * of the day (half of them or none when reviews have piled up, half as many
 * again when there is little to review), and the rest is mixed reinforcement:
 * the reviewed words, the weakest ones learned before, then the new ones.
 *
 * A new word takes a card, two training tasks and the final check; a due one
 * takes two tasks, and a reinforcement task when there is room.
 */
export function planDailyLesson({ budget, quota, due, practice, unseen, memoryChecks }: DailyPlanInput): DailyPlan {
  const MIN_REINFORCEMENT = 3;
  const recapFor = (newWords: number) => Math.max(newWords, Math.round(budget * 0.08), 3);
  const reviewSlots = (newWords: number) =>
    Math.max(2, Math.floor((budget * 0.92 - newWords * 3 - recapFor(newWords) - memoryChecks) / 2));

  let newWords = Math.min(quota, unseen, Math.max(1, Math.floor((budget * 0.7) / 4)));
  const slots = reviewSlots(newWords);
  if (due >= slots * 2) newWords = 0;
  else if (due > slots) newWords = Math.max(Math.min(1, unseen), Math.floor(newWords / 2));

  let reviewWords: number;
  let warmupWords = 0;
  if (newWords > 0) {
    reviewWords = Math.min(due, reviewSlots(newWords));
    const spare = budget - newWords * 3 - recapFor(newWords) - reviewWords * 2;
    if (due <= slots) newWords += Math.max(0, Math.min(Math.floor(quota / 2), unseen - newWords, Math.floor((spare - budget * 0.4) / 4)));
  } else {
    // The first two modules ask three more tasks of each of their words, so the
    // warm-up is kept short: the room goes to reviewing more words.
    const warmup = Math.max(2, Math.min(quota, Math.round(budget * 0.03)));
    reviewWords = Math.min(due, Math.max(2, Math.floor((budget * 0.92 - recapFor(0) - memoryChecks - warmup * 3) / 2)));
    warmupWords = Math.min(warmup, reviewWords);
  }

  if (newWords === 0 && reviewWords === 0) {
    return { newWords, reviewWords, recapWords: 0, reinforcementWords: 0, reinforcementPerWord: 1, warmupWords, steps: 0 };
  }

  const recapWords = recapFor(newWords);
  // Without reviews the new words are gone over once more in their place.
  const reviewTasks = reviewWords > 0 ? reviewWords * 2 : newWords;
  const base = newWords * 3 + warmupWords * 3 + reviewTasks + Math.min(recapWords, newWords + reviewWords + practice) + memoryChecks;
  const wanted = Math.max(MIN_REINFORCEMENT, budget - base);
  const available = reviewWords + practice + newWords;
  const reinforcementPerWord = wanted > available ? 2 : 1;
  const reinforcementWords = Math.min(available, Math.max(1, Math.round(wanted / reinforcementPerWord)));
  return {
    newWords, reviewWords, recapWords, reinforcementWords, reinforcementPerWord, warmupWords,
    steps: base + reinforcementWords * reinforcementPerWord,
  };
}
