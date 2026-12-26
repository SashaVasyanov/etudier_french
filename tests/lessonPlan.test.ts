import { describe, expect, it } from 'vitest';
import { createLessonSession, getDailyBalance } from '../src/lib/exercises';
import { getLessonStepBudget, getSecondsPerStep, planDailyLesson, updateLessonPace } from '../src/lib/lessonPlan';
import { finishLessonSession } from '../src/lib/lessonSession';
import { loadLessonDraft, saveLessonDraft } from '../src/lib/lessonDraft';
import { loadStorage, saveStorage } from '../src/lib/storage';
import type { AppStorage, ExerciseOutcome, LessonDurationMinutes, LessonSession, StudyHistoryEntry } from '../src/types';
import { installStorage, progress, storage, word } from './fixtures';

const at = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();
const pool = Array.from({ length: 400 }, (_, i) => word(`w${i}`));

/** A learner who knows `known` words, `due` of them waiting for a review. */
function learner(known: number, due: number, minutes: LessonDurationMinutes, secondsPerStep = 12): AppStorage {
  return {
    ...storage(Object.fromEntries(pool.slice(0, known).map((item, i) => [item.id, progress(item.id, 'review', {
      interval_days: 6, repetition_step: 2, next_review_at: i < due ? at(-1) : at(9), last_seen_at: at(-5), shown_count: 5, correct_count: 4,
    })]))),
    lessonDurationEnabled: true, lessonDurationMinutes: minutes, lessonWordTarget: minutes,
    lessonPace: { french: { secondsPerStep, lessons: 3 }, japanese: { secondsPerStep, lessons: 3 } },
  };
}
const lessonFor = (state: AppStorage) => createLessonSession({
  mode: 'default', words: pool, storage: state, durationMinutes: state.lessonDurationMinutes, wordTarget: state.lessonWordTarget,
  stepBudget: getLessonStepBudget(state),
})!;
const answersFor = (session: LessonSession): ExerciseOutcome[] => session.exercises.map((exercise) => ({
  exerciseId: exercise.id, wordId: exercise.wordId, type: exercise.type, userAnswer: exercise.correctAnswer,
  correctAnswer: exercise.correctAnswer, isCorrect: true,
}));

describe('a daily lesson lasts the chosen minutes', () => {
  const learners = [[0, 0], [5, 2], [40, 5], [150, 10], [150, 30], [300, 60], [300, 300]];

  it.each([10, 20, 30] as const)('fills %i minutes for a beginner, a steady learner and after a long break', (minutes) => {
    for (const [known, due] of learners) {
      for (const pace of [8, 12, 20]) {
        const state = learner(known, due, minutes, pace);
        const lasts = lessonFor(state).steps.length * pace / 60;
        const about = `${known} words, ${due} due, ${pace} s`;
        expect(lasts, about).toBeLessThanOrEqual(minutes * 1.12);
        // Whoever knows a few words has nothing else to repeat, and going over
        // the same ones again on one day teaches little: the lesson is shorter.
        if (known >= 40) expect(lasts, about).toBeGreaterThanOrEqual(minutes * 0.85);
        else if (pace >= 12) expect(lasts, about).toBeGreaterThanOrEqual(minutes * 0.75);
      }
    }
  });

  it('promises on the home screen what the lesson turns out to be', () => {
    for (const [known, due] of learners) {
      const state = learner(known, due, 30);
      const { plan } = getDailyBalance(pool, state, 30, 30, false, getLessonStepBudget(state));
      const session = lessonFor(state);
      expect(Math.abs(session.steps.length - plan!.steps)).toBeLessThanOrEqual(3);
      expect(session.steps.filter((step) => step.kind === 'preview')).toHaveLength(plan!.newWords);
    }
  });

  it('always keeps five modules, so the day can be completed and resumed', () => {
    for (const [known, due] of learners) expect(lessonFor(learner(known, due, 10, 28)).modules).toHaveLength(5);
  });

  it('does not wear the same words out on a day of reviews only', () => {
    const session = lessonFor(learner(300, 300, 30));
    const perWord = new Map<string, number>();
    session.exercises.forEach((exercise) => perWord.set(exercise.wordId, (perWord.get(exercise.wordId) ?? 0) + 1));
    expect(session.steps.some((step) => step.kind === 'preview')).toBe(false);
    expect(Math.max(...perWord.values())).toBeLessThanOrEqual(5);
    expect(perWord.size).toBeGreaterThan(45);
  });

  it('gives a quick learner more tasks than a slow one', () => {
    expect(lessonFor(learner(150, 30, 20, 8)).steps.length).toBeGreaterThan(lessonFor(learner(150, 30, 20, 16)).steps.length * 1.7);
  });

  it('leaves the lesson without a limit as it was and starts none when nothing is waiting', () => {
    expect(getLessonStepBudget({ ...learner(0, 0, 20), lessonDurationEnabled: false })).toBeUndefined();
    const known = pool.slice(0, 20);
    const state = learner(20, 0, 20);
    expect(createLessonSession({ mode: 'default', words: known, storage: state, durationMinutes: 20, stepBudget: getLessonStepBudget(state) })).toBeNull();
    expect(getDailyBalance(known, state, 20, 20, false, 100).plan?.steps).toBe(0);
  });
});

describe('the daily balance under a time limit', () => {
  const plan = (due: number, budget = 140) => planDailyLesson({ budget, quota: 12, due, practice: 100, unseen: 500, memoryChecks: 0 });

  it('puts due reviews first and holds back new words when they pile up', () => {
    expect(plan(5).newWords).toBeGreaterThanOrEqual(12);
    expect(plan(5).newWords).toBeLessThanOrEqual(18);
    expect(plan(5).reviewWords).toBe(5);
    expect(plan(55).newWords).toBe(6);
    expect(plan(200).newWords).toBe(0);
    expect(plan(200).reviewWords).toBeGreaterThan(plan(55).reviewWords);
  });

  it('never drops a due review while there is room for reinforcement', () => {
    for (let due = 0; due <= 36; due += 1) expect(plan(due).reviewWords).toBe(due);
  });
});

describe('the pace of the learner', () => {
  const entry = (minutes: number, answers: number, overrides: Partial<StudyHistoryEntry> = {}): StudyHistoryEntry => ({
    id: `h${minutes}-${answers}-${overrides.language ?? ''}`, date: '2026-12-01', language: 'french', completedAt: '2026-12-01T10:00:00.000Z', sessionId: `s${minutes}-${answers}`,
    mode: 'default', durationMinutes: 20, moduleTitles: [], modulesCompleted: 5, wordsLearned: 0, mistakesMade: 0,
    correctAnswers: answers, totalAnswers: answers, timeSpentSeconds: minutes * 60, activePackIds: [], ...overrides,
  });

  it('starts from the lessons already finished, not misled by the ones with breaks', () => {
    expect(getSecondsPerStep(storage())).toBe(13);
    const studyHistory = [entry(10, 60), entry(11, 60), entry(12, 60), entry(100, 60), entry(110, 60), entry(5, 60, { language: 'japanese' })];
    expect(getSecondsPerStep({ ...storage(), studyHistory })).toBe(11);
    expect(getSecondsPerStep({ ...storage(), studyHistory: [entry(100, 60)] })).toBe(18);
  });

  it('is measured on finished daily lessons without breaks and settles within a few lessons', () => {
    let state = learner(150, 30, 30, 13);
    for (let day = 0; day < 4; day += 1) {
      const session = { ...lessonFor(state), id: `day-${day}`, startedAt: new Date(Date.now() - 3 * 3_600_000).toISOString() };
      const finished = finishLessonSession(state, session, answersFor(session), [], new Date(), { activeSeconds: session.steps.length * 8 });
      expect(finished.studyHistory.at(-1)?.timeSpentSeconds).toBe(session.steps.length * 8);
      state = { ...learner(150, 30, 30), lessonPace: finished.lessonPace };
    }
    expect(getSecondsPerStep(state)).toBeGreaterThanOrEqual(8);
    expect(getSecondsPerStep(state)).toBeLessThan(8.5);
    expect(state.lessonPace?.japanese?.secondsPerStep).toBe(13);
  });

  it('counts coming back to mistakes as part of the planned tasks and ignores unfinished lessons', () => {
    const state = learner(40, 5, 10, 12);
    const session = lessonFor(state);
    const last = session.steps[session.steps.length - 1];
    if (last.kind !== 'exercise') throw new Error('the last step is a task');
    const repeats = Array.from({ length: 10 }, (_, i) => ({ ...last, id: `r${i}`, exercise: { ...last.exercise, id: `r${i}`, retryOfExerciseId: last.exercise.id } }));
    const seconds = session.steps.length * 12;
    expect(updateLessonPace(state, { ...session, steps: [...session.steps, ...repeats] }, seconds)?.secondsPerStep).toBe(12);
    const unfinished = finishLessonSession(state, session, answersFor(session).slice(0, 5), [], new Date(), { partial: true, activeSeconds: 400 });
    expect(unfinished.lessonPace).toEqual(state.lessonPace);
    expect(finishLessonSession(state, session, answersFor(session), []).lessonPace).toEqual(state.lessonPace);
  });

  it('survives saving, and a draft keeps the time already spent', () => {
    installStorage();
    const state = learner(0, 0, 10, 9.5);
    expect(saveStorage(state).ok).toBe(true);
    expect(loadStorage().storage.lessonPace).toEqual(state.lessonPace);
    const draft = { session: lessonFor(state), stepIndex: 0, outcomes: [], knownWordIds: [], selectedAnswer: null, typedAnswer: '', isSubmitted: false };
    saveLessonDraft('french', { ...draft, activeMs: 61_000 });
    expect(loadLessonDraft('french')?.activeMs).toBe(61_000);
    saveLessonDraft('french', { ...draft, activeMs: -1 });
    expect(loadLessonDraft('french')).toBeNull();
    saveLessonDraft('french', draft);
    expect(loadLessonDraft('french')?.activeMs).toBeUndefined();
  });
});
