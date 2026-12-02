import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import * as z from "zod/v4";
import { CATEGORY_BY_ID, REGION_BY_ID } from "../news/taxonomy";
import type { Quiz, QuizQuestion, Story } from "../news/types";
import { createRng, seedFromString, shuffle } from "./random";

export const DEFAULT_MODEL = "claude-opus-5-5";

const QuizSchema = z.object({
  questions: z.array(
    z.object({
      question: z.string(),
      options: z.array(z.string()),
      correctIndex: z.number().int(),
      explanation: z.string(),
      articleNumber: z.number().int(),
    }),
  ),
});

type RawQuiz = z.infer<typeof QuizSchema>;

const SYSTEM_PROMPT = `Du bist Quiz-Redakteurin einer deutschsprachigen Nachrichten-App.
Du erstellst aus den Meldungen des Tages ein kurzes Multiple-Choice-Quiz.

Regeln:
- Genau 5 Fragen auf Deutsch, jede zu einer anderen Meldung. Mische Regionen und Themen.
- Jede Frage muss allein mit den Informationen aus Schlagzeile und Teaser der Meldung beantwortbar sein. Verwende kein Wissen von außerhalb, denn es könnte veraltet sein.
- Genau 4 Antwortmöglichkeiten, genau eine ist richtig. Die falschen Antworten sind plausibel, aber eindeutig falsch.
- Fragen sind kurz (höchstens 20 Wörter) und verständlich, ohne Fangfragen.
- Die Erklärung (1–2 Sätze) nennt die richtige Antwort und den Zusammenhang aus der Meldung.
- Formuliere respektvoll: Mache keine Opferzahlen oder Leid zum Ratespiel.
- articleNumber ist die Nummer der Meldung in eckigen Klammern, auf die sich die Frage bezieht.
- correctIndex ist der Index (0–3) der richtigen Antwort in options.`;

function formatStories(stories: Story[]): string {
  return stories
    .map((s, i) => {
      const meta = [s.sourceName, s.region ? REGION_BY_ID[s.region].label : null, CATEGORY_BY_ID[s.category].label]
        .filter(Boolean)
        .join(" · ");
      return `[${i + 1}] (${meta}) ${s.title}${s.teaser ? ` — ${s.teaser}` : ""}`;
    })
    .join("\n");
}

/** Prüft und normalisiert die Antwort von Claude. Ungültige Fragen werden verworfen. */
export function validateQuiz(raw: RawQuiz, stories: Story[], date: string): QuizQuestion[] {
  const rng = createRng(seedFromString(`claude-${date}`));
  const usedArticles = new Set<number>();
  const out: QuizQuestion[] = [];

  for (const q of raw.questions) {
    const options = q.options.map((o) => o.trim()).filter(Boolean);
    const story = stories[q.articleNumber - 1];
    if (
      !story ||
      usedArticles.has(q.articleNumber) ||
      options.length !== 4 ||
      new Set(options.map((o) => o.toLowerCase())).size !== 4 ||
      !Number.isInteger(q.correctIndex) ||
      q.correctIndex < 0 ||
      q.correctIndex > 3 ||
      !q.question.trim()
    ) {
      continue;
    }
    usedArticles.add(q.articleNumber);
    const correct = options[q.correctIndex];
    // Antworten neu mischen, damit die richtige nicht immer an derselben Stelle steht
    const shuffled = shuffle(options, rng);
    out.push({
      id: `${date}-${out.length + 1}`,
      question: q.question.trim(),
      options: shuffled,
      correctIndex: shuffled.indexOf(correct),
      explanation: q.explanation.trim(),
      url: story.url,
      sourceName: story.sourceName,
      headline: story.title,
    });
    if (out.length === 5) break;
  }
  return out;
}

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
}

/** Erzeugt das Tagesquiz mit Claude. Wirft bei Fehlern (der Aufrufer greift dann auf das Fallback zurück). */
export async function generateClaudeQuiz(
  stories: Story[],
  date: string,
  client: Anthropic = new Anthropic({ timeout: 50_000, maxRetries: 1 }),
): Promise<Quiz> {
  const selection = stories.slice(0, 24);

  const response = await client.beta.messages.parse({
    model: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL,
    max_tokens: 16000,
    // Falls das Modell eine Anfrage ablehnt, springt serverseitig ein Ersatzmodell ein.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: betaZodOutputFormat(QuizSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content: `Datum: ${date}\n\nMeldungen des Tages:\n${formatStories(selection)}\n\nErstelle jetzt das Quiz mit 5 Fragen.`,
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("Anfrage wurde abgelehnt");
  if (response.stop_reason === "max_tokens") throw new Error("Antwort wurde abgeschnitten");
  if (!response.parsed_output) throw new Error("Antwort konnte nicht gelesen werden");

  const questions = validateQuiz(response.parsed_output, selection, date);
  if (questions.length < 3) throw new Error(`Nur ${questions.length} gültige Fragen erhalten`);
  return { date, generatedBy: "claude", questions };
}
