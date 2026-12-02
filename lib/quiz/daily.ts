import Anthropic from "@anthropic-ai/sdk";
import { unstable_cache } from "next/cache";
import { getNews } from "../news/get-news";
import type { Quiz, Story } from "../news/types";
import { generateClaudeQuiz, hasAnthropicKey } from "./claude";
import { buildFallbackQuiz } from "./fallback";

const RETRY_AFTER_FAILURE_MS = 10 * 60 * 1000;
let lastFailure = 0;

function describeClaudeError(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "API-Key ungültig";
  if (error instanceof Anthropic.RateLimitError) return "Rate-Limit erreicht";
  if (error instanceof Anthropic.APIConnectionError) return "Keine Verbindung zur Claude API";
  if (error instanceof Anthropic.APIError) return `API-Fehler ${error.status ?? ""}`.trim();
  return error instanceof Error ? error.message : String(error);
}

/** Ergänzt ein KI-Quiz mit weniger als 5 Fragen um automatisch erzeugte Fragen. */
function topUp(quiz: Quiz, stories: Story[]): Quiz {
  if (quiz.questions.length >= 5) return quiz;
  const used = new Set(quiz.questions.map((q) => q.url));
  const extra = buildFallbackQuiz(
    stories.filter((s) => !used.has(s.url)),
    quiz.date,
    5 - quiz.questions.length,
  ).questions.map((q, i) => ({ ...q, id: `${quiz.date}-${quiz.questions.length + i + 1}` }));
  return { ...quiz, questions: [...quiz.questions, ...extra] };
}

async function createQuiz(stories: Story[], date: string): Promise<Quiz> {
  if (!hasAnthropicKey()) return buildFallbackQuiz(stories, date);
  if (Date.now() - lastFailure < RETRY_AFTER_FAILURE_MS) {
    throw new Error("Claude kurz pausiert nach Fehler");
  }
  try {
    return topUp(await generateClaudeQuiz(stories, date), stories);
  } catch (error) {
    lastFailure = Date.now();
    console.warn(`[WorldPulse] Quiz mit Claude fehlgeschlagen: ${describeClaudeError(error)}`);
    // Werfen, damit das Ersatz-Quiz NICHT für den ganzen Tag gecacht wird
    throw error;
  }
}

/**
 * Das Quiz des Tages. Wird pro Datum dauerhaft gecacht (überlebt auch neue Deployments),
 * damit alle Nutzer den ganzen Tag dieselben Fragen sehen.
 */
export async function getDailyQuiz(date: string): Promise<Quiz> {
  const news = await getNews();
  const stories = news.stories;
  if (stories.length < 8) return buildFallbackQuiz(stories, date);

  const cached = unstable_cache(() => createQuiz(stories, date), ["worldpulse-daily-quiz-v1", date], {
    revalidate: 60 * 60 * 36,
    tags: ["quiz"],
  });
  try {
    return await cached();
  } catch {
    return buildFallbackQuiz(stories, date);
  }
}
