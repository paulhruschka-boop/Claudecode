import { REGION_BY_ID, REGIONS } from "../news/taxonomy";
import { isStopword } from "../news/text";
import type { Quiz, QuizQuestion, RegionId, Story } from "../news/types";
import { createRng, seedFromString, shuffle } from "./random";

type Rng = () => number;

const WORD = /^([„"'(«‚‹]*)([\p{L}][\p{L}\p{N}-]*[\p{L}\p{N}])([“”"'),.:;!?»‘’›]*)$/u;

interface Candidate {
  word: string;
  index: number;
  capitalized: boolean;
}

function candidateWords(title: string): Candidate[] {
  return title
    .split(/\s+/)
    .map((token, index) => {
      const m = WORD.exec(token);
      if (!m) return null;
      const word = m[2];
      if (word.length < 5 || /\d/.test(word) || isStopword(word)) return null;
      return { word, index, capitalized: /^\p{Lu}/u.test(word) };
    })
    .filter((c): c is Candidate => c !== null);
}

function withOptions(
  base: Omit<QuizQuestion, "options" | "correctIndex">,
  correct: string,
  distractors: string[],
  rng: Rng,
): QuizQuestion {
  const options = shuffle([correct, ...distractors], rng);
  return { ...base, options, correctIndex: options.indexOf(correct) };
}

function clozeQuestion(story: Story, pool: Story[], rng: Rng, id: string): QuizQuestion | null {
  const candidates = candidateWords(story.title).filter((c) => c.index > 0);
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.word.length + (b.capitalized ? 3 : 0) - (a.word.length + (a.capitalized ? 3 : 0)));
  const answer = candidates[Math.floor(rng() * Math.min(2, candidates.length))];

  const titleWords = new Set(story.title.toLowerCase().split(/\s+/));
  const seen = new Set([answer.word.toLowerCase()]);
  const distractorPool: string[] = [];
  for (const other of pool) {
    if (other.id === story.id || other.lang !== story.lang) continue;
    for (const c of candidateWords(other.title)) {
      const key = c.word.toLowerCase();
      if (seen.has(key) || titleWords.has(key)) continue;
      if (c.capitalized !== answer.capitalized) continue;
      if (Math.abs(c.word.length - answer.word.length) > 4) continue;
      seen.add(key);
      distractorPool.push(c.word);
    }
  }
  if (distractorPool.length < 3) return null;
  const distractors = shuffle(distractorPool, rng).slice(0, 3);

  const tokens = story.title.split(/\s+/);
  const m = WORD.exec(tokens[answer.index]);
  tokens[answer.index] = `${m?.[1] ?? ""}_____${m?.[3] ?? ""}`;

  return withOptions(
    {
      id,
      question: "Welches Wort fehlt in dieser Schlagzeile?",
      headline: tokens.join(" "),
      explanation: `Gesucht war „${answer.word}“. Die vollständige Schlagzeile von ${story.sourceName} lautet: „${story.title}“.`,
      url: story.url,
      sourceName: story.sourceName,
    },
    answer.word,
    distractors,
    rng,
  );
}

function regionQuestion(story: Story, rng: Rng, id: string): QuizQuestion | null {
  if (!story.region || !story.regionDetected) return null;
  const correct = story.region;
  // Österreich liegt in Europa – beide gemeinsam als Antworten wären verwirrend.
  const excluded = new Set<RegionId>([correct]);
  excluded.add(correct === "oesterreich" ? "europa" : "oesterreich");
  const distractors = shuffle(
    REGIONS.filter((r) => !excluded.has(r.id)).map((r) => r.label),
    rng,
  ).slice(0, 3);
  const label = REGION_BY_ID[correct].label;
  return withOptions(
    {
      id,
      question: "Aus welcher Region der Welt kommt diese Meldung?",
      headline: story.title,
      explanation: `Richtig ist ${label}.${story.teaser ? ` ${story.teaser}` : ""}`,
      url: story.url,
      sourceName: story.sourceName,
    },
    label,
    distractors,
    rng,
  );
}

function sourceQuestion(story: Story, allSources: string[], rng: Rng, id: string): QuizQuestion | null {
  if (story.coverage !== 1) return null;
  const others = allSources.filter((s) => s !== story.sourceName);
  if (others.length < 3) return null;
  return withOptions(
    {
      id,
      question: "Welches Medium hat diese Meldung veröffentlicht?",
      headline: story.title,
      explanation: `Die Meldung stammt von ${story.sourceName}.${story.teaser ? ` ${story.teaser}` : ""}`,
      url: story.url,
      sourceName: story.sourceName,
    },
    story.sourceName,
    shuffle(others, rng).slice(0, 3),
    rng,
  );
}

/**
 * Baut ein einfaches Quiz direkt aus den Schlagzeilen – ohne KI.
 * Deterministisch pro Datum, damit es den ganzen Tag gleich bleibt.
 */
export function buildFallbackQuiz(stories: Story[], date: string, count = 5): Quiz {
  const rng = createRng(seedFromString(`worldpulse-${date}`));
  const pool = stories.slice(0, 60);
  const allSources = [...new Set(pool.map((s) => s.sourceName))];
  // Wichtigste Meldungen bevorzugen, aber etwas mischen
  const ordered = [...pool.slice(0, 12), ...shuffle(pool.slice(12), rng)];
  const plan = ["cloze", "region", "cloze", "source", "region", "cloze", "source", "region"];

  const used = new Set<string>();
  const questions: QuizQuestion[] = [];
  for (const kind of plan) {
    if (questions.length >= count) break;
    for (const story of ordered) {
      if (used.has(story.id)) continue;
      const id = `${date}-${questions.length + 1}`;
      const q =
        kind === "cloze"
          ? clozeQuestion(story, pool, rng, id)
          : kind === "region"
            ? regionQuestion(story, rng, id)
            : sourceQuestion(story, allSources, rng, id);
      if (q) {
        used.add(story.id);
        questions.push(q);
        break;
      }
    }
  }
  return { date, generatedBy: "fallback", questions };
}
