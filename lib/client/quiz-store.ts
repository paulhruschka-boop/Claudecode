"use client";

import type { Quiz } from "@/lib/news/types";
import { shiftDay } from "./time";

export const QUIZ_KEY = "wp:quiz:current:v1";
export const STATS_KEY = "wp:quiz:stats:v1";

export interface DayResult {
  answers: (number | null)[];
  total: number;
  score: number;
  completed: boolean;
}

export interface QuizStats {
  days: Record<string, DayResult>;
  streak: number;
  bestStreak: number;
  lastCompleted?: string;
}

export const EMPTY_STATS: QuizStats = { days: {}, streak: 0, bestStreak: 0 };

/** Speichert eine Antwort und aktualisiert Punkte und Streak, sobald das Quiz abgeschlossen ist. */
export function recordAnswer(stats: QuizStats, quiz: Quiz, questionIndex: number, option: number): QuizStats {
  const total = quiz.questions.length;
  const prev = stats.days[quiz.date] ?? { answers: Array(total).fill(null), total, score: 0, completed: false };
  if (prev.completed || prev.answers[questionIndex] != null) return stats;

  const answers = [...prev.answers];
  while (answers.length < total) answers.push(null);
  answers[questionIndex] = option;
  const score = answers.reduce<number>(
    (sum, a, i) => sum + (a != null && a === quiz.questions[i]?.correctIndex ? 1 : 0),
    0,
  );
  const completed = answers.every((a) => a != null);
  const day: DayResult = { answers, total, score, completed };

  let { streak, bestStreak, lastCompleted } = stats;
  if (completed && lastCompleted !== quiz.date) {
    streak = lastCompleted === shiftDay(quiz.date, -1) ? streak + 1 : 1;
    bestStreak = Math.max(bestStreak, streak);
    lastCompleted = quiz.date;
  }
  return { ...stats, days: { ...stats.days, [quiz.date]: day }, streak, bestStreak, lastCompleted };
}

/** Aktueller Streak – verfällt, wenn gestern und heute nicht gespielt wurde. */
export function currentStreak(stats: QuizStats, today: string): number {
  if (!stats.lastCompleted) return 0;
  if (stats.lastCompleted === today || stats.lastCompleted === shiftDay(today, -1)) return stats.streak;
  return 0;
}

export function summary(stats: QuizStats) {
  const done = Object.values(stats.days).filter((d) => d.completed);
  const correct = done.reduce((s, d) => s + d.score, 0);
  const total = done.reduce((s, d) => s + d.total, 0);
  return {
    played: done.length,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
    perfect: done.filter((d) => d.score === d.total).length,
  };
}

export function lastDays(stats: QuizStats, today: string, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const day = shiftDay(today, i - (n - 1));
    const result = stats.days[day];
    return { day, score: result?.completed ? result.score : null, total: result?.total ?? 5 };
  });
}
