import { describe, expect, it } from "vitest";
import { currentStreak, EMPTY_STATS, lastDays, recordAnswer, summary } from "@/lib/client/quiz-store";
import { shiftDay } from "@/lib/client/time";
import { demoNews } from "@/lib/news/demo";
import { searchStories, trendingTerms } from "@/lib/news/search";
import type { Quiz } from "@/lib/news/types";

const quizFor = (date: string): Quiz => ({
  date,
  generatedBy: "fallback",
  questions: Array.from({ length: 5 }, (_, i) => ({
    id: `${date}-${i}`,
    question: `Frage ${i}`,
    options: ["A", "B", "C", "D"],
    correctIndex: i % 4,
    explanation: "…",
  })),
});

function play(stats = EMPTY_STATS, date: string, answers: number[]) {
  const quiz = quizFor(date);
  return answers.reduce((s, a, i) => recordAnswer(s, quiz, i, a), stats);
}

describe("Quiz-Statistik", () => {
  it("zählt Punkte und schließt nach 5 Antworten ab", () => {
    const s = play(EMPTY_STATS, "2026-12-01", [0, 1, 0, 0, 0]);
    expect(s.days["2026-12-01"]).toMatchObject({ score: 3, completed: true });
    expect(s.streak).toBe(1);
  });

  it("ignoriert doppelte Antworten", () => {
    const quiz = quizFor("2026-12-01");
    const once = recordAnswer(EMPTY_STATS, quiz, 0, 0);
    expect(recordAnswer(once, quiz, 0, 3)).toBe(once);
  });

  it("erhöht den Streak an aufeinanderfolgenden Tagen und setzt ihn nach einer Pause zurück", () => {
    let s = play(EMPTY_STATS, "2026-12-01", [0, 0, 0, 0, 0]);
    s = play(s, "2026-12-02", [0, 0, 0, 0, 0]);
    expect(s.streak).toBe(2);
    expect(currentStreak(s, "2026-12-03")).toBe(2); // gestern gespielt → zählt noch
    expect(currentStreak(s, "2026-12-04")).toBe(0); // Pause → verfallen
    s = play(s, "2026-12-05", [0, 0, 0, 0, 0]);
    expect(s.streak).toBe(1);
    expect(s.bestStreak).toBe(2);
  });

  it("berechnet Trefferquote und 7-Tage-Verlauf", () => {
    const s = play(EMPTY_STATS, "2026-12-01", [0, 1, 2, 3, 0]); // alles richtig
    expect(summary(s)).toEqual({ played: 1, accuracy: 100, perfect: 1 });
    const days = lastDays(s, "2026-12-03");
    expect(days).toHaveLength(7);
    expect(days.at(-1)?.day).toBe("2026-12-03");
    expect(days.find((d) => d.day === "2026-12-01")?.score).toBe(5);
  });

  it("verschiebt Tage korrekt über Monatsgrenzen", () => {
    expect(shiftDay("2026-03-01", -1)).toBe("2026-02-28");
    expect(shiftDay("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("Suche", () => {
  const now = Date.parse("2026-12-01T14:00:00Z");

  it("findet Meldungen unabhängig von Umlauten und Groß-/Kleinschreibung", async () => {
    const { stories } = await demoNews(now);
    expect(searchStories(stories, "BRUSSEL")[0].title).toMatch(/Brüssel/);
    expect(searchStories(stories, "österreich inflation")).toHaveLength(1);
    expect(searchStories(stories, "gibtsnicht")).toEqual([]);
    expect(searchStories(stories, "a")).toEqual([]);
  });

  it("durchsucht auch Quellen und Regionen", async () => {
    const { stories } = await demoNews(now);
    expect(searchStories(stories, "Ozeanien").length).toBeGreaterThanOrEqual(2);
    expect(searchStories(stories, "heise").length).toBe(1);
  });

  it("ermittelt Trend-Begriffe aus mehreren Schlagzeilen", async () => {
    const { stories } = await demoNews(now);
    const trending = trendingTerms(stories);
    expect(trending.length).toBeGreaterThan(0);
    expect(trending.every((t) => /^\p{Lu}/u.test(t))).toBe(true);
  });
});
