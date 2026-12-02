import { describe, expect, it } from "vitest";
import { demoNews } from "@/lib/news/demo";
import { validateQuiz } from "@/lib/quiz/claude";
import { buildFallbackQuiz } from "@/lib/quiz/fallback";
import { viennaDate } from "@/lib/quiz/random";

const now = Date.parse("2026-12-01T14:00:00Z");

describe("Fallback-Quiz", () => {
  it("erzeugt 5 gültige Fragen", async () => {
    const { stories } = await demoNews(now);
    const quiz = buildFallbackQuiz(stories, "2026-12-01");
    expect(quiz.generatedBy).toBe("fallback");
    expect(quiz.questions).toHaveLength(5);
    for (const q of quiz.questions) {
      expect(q.options).toHaveLength(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.explanation.length).toBeGreaterThan(10);
      expect(q.url).toMatch(/^https:/);
    }
    // jede Frage zu einer anderen Meldung
    expect(new Set(quiz.questions.map((q) => q.url)).size).toBe(5);
  });

  it("ist pro Tag stabil und an anderen Tagen anders", async () => {
    const { stories } = await demoNews(now);
    const a = buildFallbackQuiz(stories, "2026-12-01");
    const b = buildFallbackQuiz(stories, "2026-12-01");
    const c = buildFallbackQuiz(stories, "2026-12-02");
    expect(a).toEqual(b);
    expect(JSON.stringify(a.questions)).not.toEqual(JSON.stringify(c.questions));
  });

  it("verwechselt Österreich nicht mit Europa", async () => {
    const { stories } = await demoNews(now);
    for (const date of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) {
      for (const q of buildFallbackQuiz(stories, date).questions) {
        if (q.question.includes("Region")) {
          const labels = q.options;
          expect(labels.includes("Österreich") && labels.includes("Europa")).toBe(false);
        }
      }
    }
  });

  it("kommt mit wenigen Meldungen zurecht", () => {
    expect(buildFallbackQuiz([], "2026-12-01").questions).toEqual([]);
  });
});

describe("validateQuiz (Claude-Antwort)", () => {
  it("verwirft ungültige Fragen und mischt die Antworten", async () => {
    const { stories } = await demoNews(now);
    const raw = {
      questions: [
        { question: "Gültig?", options: ["A", "B", "C", "D"], correctIndex: 0, explanation: "A ist richtig.", articleNumber: 1 },
        { question: "Zu wenige Optionen", options: ["A", "B"], correctIndex: 0, explanation: "x", articleNumber: 2 },
        { question: "Index falsch", options: ["A", "B", "C", "D"], correctIndex: 7, explanation: "x", articleNumber: 3 },
        { question: "Gibt es nicht", options: ["A", "B", "C", "D"], correctIndex: 1, explanation: "x", articleNumber: 999 },
        { question: "Doppelte Meldung", options: ["E", "F", "G", "H"], correctIndex: 1, explanation: "x", articleNumber: 1 },
      ],
    };
    const result = validateQuiz(raw, stories, "2026-12-01");
    expect(result).toHaveLength(1);
    expect(result[0].options[result[0].correctIndex]).toBe("A");
    expect(result[0].url).toBe(stories[0].url);
  });
});

describe("viennaDate", () => {
  it("nutzt die Wiener Zeitzone", () => {
    expect(viennaDate(new Date("2026-12-01T23:30:00Z"))).toBe("2026-12-02");
    expect(viennaDate(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
  });
});

describe("generateClaudeQuiz (mit simulierter API)", () => {
  it("sendet eine Structured-Output-Anfrage und übernimmt gültige Fragen", async () => {
    const { generateClaudeQuiz } = await import("@/lib/quiz/claude");
    const Anthropic = (await import("@anthropic-ai/sdk")).default;
    const { stories } = await demoNews(now);
    let body: Record<string, unknown> = {};
    let beta = "";
    const questions = [1, 2, 3, 4, 5].map((n) => ({
      question: `Frage ${n}?`,
      options: [`A${n}`, `B${n}`, `C${n}`, `D${n}`],
      correctIndex: 2,
      explanation: `Erklärung ${n}.`,
      articleNumber: n,
    }));
    const client = new Anthropic({
      apiKey: "test-key",
      maxRetries: 0,
      fetch: async (_url: string | URL | Request, init?: RequestInit) => {
        body = JSON.parse(String(init?.body));
        beta = new Headers(init?.headers).get("anthropic-beta") ?? "";
        return new Response(
          JSON.stringify({
            id: "msg_test",
            type: "message",
            role: "assistant",
            model: "claude-opus-5-5",
            content: [{ type: "text", text: JSON.stringify({ questions }) }],
            stop_reason: "end_turn",
            stop_sequence: null,
            usage: { input_tokens: 10, output_tokens: 10 },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      },
    });
    const quiz = await generateClaudeQuiz(stories, "2026-12-01", client);
    expect(body.model).toBe("claude-opus-5-5");
    expect(body.fallbacks).toBe("default");
    expect(beta).toContain("server-side-fallback-2026-07-01");
    expect((body.output_config as { format: { type: string } }).format.type).toBe("json_schema");
    expect(quiz.generatedBy).toBe("claude");
    expect(quiz.questions).toHaveLength(5);
    expect(quiz.questions[0].options[quiz.questions[0].correctIndex]).toBe("C1");
    expect(quiz.questions[0].url).toBe(stories[0].url);
  });
});
