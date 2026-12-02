"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  currentStreak,
  EMPTY_STATS,
  lastDays,
  QUIZ_KEY,
  type QuizStats,
  recordAnswer,
  STATS_KEY,
  summary,
} from "@/lib/client/quiz-store";
import { readJSON, useLocalStorage, writeJSON } from "@/lib/client/storage";
import { useNow, viennaDay } from "@/lib/client/time";
import type { Quiz } from "@/lib/news/types";

const LETTERS = ["A", "B", "C", "D"];

type LoadState = "loading" | "ready" | "error";

function useDailyQuiz(stats: QuizStats) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  useEffect(() => {
    let cancelled = false;
    const stored = readJSON<Quiz | null>(QUIZ_KEY, null);
    (async () => {
      try {
        const res = await fetch("/api/quiz", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const fresh = (await res.json()) as Quiz;
        if (cancelled) return;
        if (!fresh.questions?.length) throw new Error("leer");
        const started = stored && readJSON<QuizStats>(STATS_KEY, EMPTY_STATS).days[stored.date]?.answers.some((a) => a != null);
        // Gleicher Tag: bereits begonnenes Quiz oder KI-Quiz behalten, damit es den ganzen Tag gleich bleibt
        const keep = stored && stored.date === fresh.date && (stored.generatedBy === "claude" || started);
        const chosen = keep ? stored : fresh;
        if (!keep) writeJSON(QUIZ_KEY, fresh);
        setQuiz(chosen);
        setState("ready");
      } catch {
        if (cancelled) return;
        if (stored && stored.date === viennaDay()) {
          setQuiz(stored);
          setState("ready");
        } else {
          setState("error");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { quiz, state, day: quiz ? stats.days[quiz.date] : undefined };
}

function Countdown() {
  const now = useNow(30_000);
  if (now == null) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Vienna",
    hour: "numeric",
    minute: "numeric",
    hour12: false,
  }).formatToParts(new Date(now));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  const left = 24 * 60 - (h * 60 + m);
  return (
    <span>
      Neues Quiz in {Math.floor(left / 60)} Std. {left % 60} Min.
    </span>
  );
}

function Confetti() {
  const reduce = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        angle: (i / 28) * Math.PI * 2 + (i % 3) * 0.2,
        distance: 90 + ((i * 37) % 80),
        color: ["#ff4d40", "#fbbf24", "#2dd4bf", "#8b9cff", "#c084fc", "#38bdf8"][i % 6],
        rotate: (i * 47) % 360,
      })),
    [],
  );
  if (reduce) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-24 z-10" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="absolute h-2.5 w-1.5 rounded-sm"
          style={{ background: p.color }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
          animate={{
            x: Math.cos(p.angle) * p.distance,
            y: Math.sin(p.angle) * p.distance + 60,
            opacity: 0,
            rotate: p.rotate + 360,
            scale: 1,
          }}
          transition={{ duration: 1.6, ease: [0.2, 0.7, 0.3, 1], delay: 0.15 }}
        />
      ))}
    </div>
  );
}

function ScoreRing({ score, total }: { score: number; total: number }) {
  const reduce = useReducedMotion();
  const ratio = total ? score / total : 0;
  return (
    <div className="relative grid h-36 w-36 place-items-center">
      <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90">
        <circle cx="60" cy="60" r="52" fill="none" stroke="var(--line-strong)" strokeWidth="9" />
        <motion.circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="url(#ring)"
          strokeWidth="9"
          strokeLinecap="round"
          initial={{ pathLength: reduce ? ratio : 0 }}
          animate={{ pathLength: ratio }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        />
        <defs>
          <linearGradient id="ring" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#ff6a4d" />
            <stop offset="100%" stopColor="#ff2d55" />
          </linearGradient>
        </defs>
      </svg>
      <div className="text-center">
        <motion.div
          className="font-display text-5xl leading-none"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.5 }}
        >
          {score}
          <span className="text-2xl text-muted">/{total}</span>
        </motion.div>
        <div className="mt-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Punkte</div>
      </div>
    </div>
  );
}

function resultMessage(score: number, total: number): string {
  if (score === total) return "Perfekt! Du bist bestens informiert.";
  if (score >= total - 1) return "Stark! Fast alles richtig.";
  if (score >= Math.ceil(total / 2)) return "Gut gemacht – solide informiert.";
  if (score > 0) return "Ein Anfang! Morgen klappt’s noch besser.";
  return "Heute war’s knifflig – lies dich morgen wieder ein.";
}

function Stats({ stats, today }: { stats: QuizStats; today: string }) {
  const s = summary(stats);
  const streak = currentStreak(stats, today);
  const days = lastDays(stats, today);
  const tiles = [
    { label: "Streak", value: streak, icon: "flame" as const, accent: true },
    { label: "Bester Streak", value: stats.bestStreak, icon: "trophy" as const },
    { label: "Gespielt", value: s.played, icon: "check" as const },
    { label: "Trefferquote", value: `${s.accuracy}%`, icon: "sparkles" as const },
  ];
  const weekday = new Intl.DateTimeFormat("de-AT", { weekday: "short", timeZone: "UTC" });
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((t, i) => (
          <motion.div
            key={t.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 + i * 0.06 }}
            className="rounded-2xl border border-line bg-card p-4"
          >
            <div className={`mb-2 ${t.accent ? "text-accent" : "text-muted"}`}>
              <Icon name={t.icon} size={18} filled={t.icon === "flame" && streak > 0} />
            </div>
            <div className="text-2xl font-semibold tabular-nums tracking-tight">{t.value}</div>
            <div className="text-xs text-muted">{t.label}</div>
          </motion.div>
        ))}
      </div>
      <div className="rounded-2xl border border-line bg-card p-4">
        <div className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Letzte 7 Tage</div>
        <div className="flex h-24 items-stretch gap-2">
          {days.map((d, i) => {
            const h = d.score == null ? 6 : Math.max(10, (d.score / d.total) * 100);
            return (
              <div key={d.day} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex w-full flex-1 items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${h}%` }}
                    transition={{ delay: 0.4 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-full rounded-md ${
                      d.score == null ? "bg-line" : d.day === today ? "bg-accent" : "bg-fg/70"
                    }`}
                    title={d.score == null ? "nicht gespielt" : `${d.score}/${d.total}`}
                  />
                </div>
                <span className={`text-[10px] ${d.day === today ? "font-semibold text-fg" : "text-subtle"}`}>
                  {weekday.format(new Date(`${d.day}T12:00:00Z`)).replace(".", "")}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function DailyQuiz() {
  const [stats, setStats] = useLocalStorage<QuizStats>(STATS_KEY, EMPTY_STATS);
  const { quiz, state, day } = useDailyQuiz(stats);
  const [phase, setPhase] = useState<"intro" | "playing">("intro");
  const [index, setIndex] = useState(0);
  const [review, setReview] = useState(false);
  const reduce = useReducedMotion();

  if (state === "loading") {
    return <div className="skeleton h-[420px] rounded-[32px]" aria-busy="true" aria-label="Quiz wird geladen" />;
  }
  if (state === "error" || !quiz || quiz.questions.length === 0) {
    return (
      <div className="rounded-[32px] border border-dashed border-line-strong p-8 text-center text-sm text-muted">
        Das Tagesquiz ist gerade nicht verfügbar. Versuch es später noch einmal.
      </div>
    );
  }

  const total = quiz.questions.length;
  const answers = day?.answers ?? Array(total).fill(null);
  const answeredCount = answers.filter((a) => a != null).length;
  const completed = Boolean(day?.completed);
  const streak = currentStreak(stats, quiz.date);

  const start = () => {
    const firstOpen = answers.findIndex((a) => a == null);
    setIndex(firstOpen === -1 ? 0 : firstOpen);
    setPhase("playing");
  };

  const choose = (option: number) => {
    if (answers[index] != null) return;
    setStats((prev) => recordAnswer(prev, quiz, index, option));
    if (option === quiz.questions[index].correctIndex) navigator.vibrate?.(10);
    else navigator.vibrate?.([20, 40, 20]);
  };

  // Abgeschlossen → Ergebnis, außer man sieht sich gerade die Antworten an
  const showResult = completed && phase !== "playing";

  return (
    <section
      aria-labelledby="quiz-title"
      className="relative overflow-clip rounded-[32px] border border-line bg-gradient-to-br from-[color-mix(in_oklab,var(--accent)_14%,var(--bg-elev))] via-bg-elev to-bg-elev p-5 shadow-card sm:p-8"
    >
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" />

      <div className="relative mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Dein Tagesquiz</p>
          <h2 id="quiz-title" className="font-display text-[2.3rem] leading-[1.02] text-balance sm:text-5xl">
            Wie gut kennst du den Tag?
          </h2>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 font-semibold">
            <Icon name="flame" size={14} filled={streak > 0} className={streak > 0 ? "text-accent" : "text-muted"} />
            {streak} {streak === 1 ? "Tag" : "Tage"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-muted">
            <Icon name="sparkles" size={14} />
            {quiz.generatedBy === "claude" ? "Erstellt mit Claude" : "Automatisch erstellt"}
          </span>
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {showResult ? (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex flex-col gap-6"
          >
            {day && day.score === day.total && <Confetti />}
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <ScoreRing score={day?.score ?? 0} total={total} />
              <div className="flex flex-col gap-2">
                <p className="font-display text-3xl leading-tight text-balance">{resultMessage(day?.score ?? 0, total)}</p>
                <p className="text-sm text-muted">
                  <Countdown />
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReview(true);
                    setIndex(0);
                    setPhase("playing");
                  }}
                  className="mt-1 inline-flex w-fit items-center gap-2 self-center rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:bg-card sm:self-start"
                >
                  Antworten ansehen
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            </div>
            <Stats stats={stats} today={quiz.date} />
          </motion.div>
        ) : phase === "intro" ? (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="relative flex flex-col gap-6"
          >
            <p className="max-w-xl text-base text-muted text-pretty sm:text-lg">
              {total} Fragen zu den Nachrichten von heute. Nach jeder Antwort erfährst du, was dahintersteckt – mit Link zum
              Artikel.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                whileHover={{ scale: 1.02 }}
                onClick={start}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-accent/30"
              >
                {answeredCount > 0 ? `Weiter mit Frage ${Math.min(answeredCount + 1, total)}` : "Quiz starten"}
                <Icon name="arrowRight" size={16} />
              </motion.button>
              <span className="inline-flex items-center gap-1.5 text-sm text-muted">
                <Icon name="clock" size={15} />
                ca. 1 Minute
              </span>
            </div>
          </motion.div>
        ) : (
          <motion.div key={`q-${index}`} className="relative">
            <QuestionView
              quiz={quiz}
              index={index}
              answer={answers[index]}
              reviewing={review}
              reduce={Boolean(reduce)}
              onChoose={choose}
              onNext={() => {
                if (index < total - 1) setIndex(index + 1);
                else {
                  setReview(false);
                  setPhase("intro");
                }
              }}
              onBack={() => index > 0 && setIndex(index - 1)}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function QuestionView({
  quiz,
  index,
  answer,
  reviewing,
  reduce,
  onChoose,
  onNext,
  onBack,
}: {
  quiz: Quiz;
  index: number;
  answer: number | null;
  reviewing: boolean;
  reduce: boolean;
  onChoose: (option: number) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const q = quiz.questions[index];
  const total = quiz.questions.length;
  const answered = answer != null;
  const correct = answered && answer === q.correctIndex;

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={reduce ? undefined : { opacity: 0, x: -40 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="flex flex-col gap-5"
    >
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden="true">
          {quiz.questions.map((_, i) => (
            <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
              <motion.span
                className="block h-full rounded-full bg-accent"
                initial={false}
                animate={{ width: i < index || (i === index && answered) ? "100%" : "0%" }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              />
            </span>
          ))}
        </div>
        <span className="text-xs font-semibold tabular-nums text-muted">
          Frage {index + 1} von {total}
        </span>
      </div>

      <h3 className="font-display text-[1.9rem] leading-[1.08] text-balance sm:text-4xl">{q.question}</h3>
      {q.headline && (
        <blockquote className="rounded-2xl border border-line bg-card px-4 py-3 text-[0.95rem] leading-snug text-pretty">
          „{q.headline}“
          {q.sourceName && <span className="mt-1 block text-xs text-muted">{q.sourceName}</span>}
        </blockquote>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Antwortmöglichkeiten">
        {q.options.map((option, i) => {
          const isCorrect = i === q.correctIndex;
          const isChosen = i === answer;
          let tone = "border-line bg-card hover:border-line-strong hover:bg-bg-elev";
          if (answered && isCorrect) tone = "border-success/60 bg-success/15";
          else if (answered && isChosen) tone = "border-danger/60 bg-danger/15";
          else if (answered) tone = "border-line bg-card opacity-55";
          return (
            <motion.button
              key={option}
              type="button"
              disabled={answered}
              onClick={() => onChoose(i)}
              whileTap={answered ? undefined : { scale: 0.98 }}
              animate={
                answered && isChosen && !isCorrect && !reduce
                  ? { x: [0, -8, 8, -5, 5, 0] }
                  : answered && isCorrect && !reduce
                    ? { scale: [1, 1.03, 1] }
                    : { x: 0, scale: 1 }
              }
              transition={{ duration: 0.45 }}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left text-[0.95rem] font-medium transition-colors ${tone}`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                  answered && isCorrect
                    ? "bg-success text-white"
                    : answered && isChosen
                      ? "bg-danger text-white"
                      : "bg-fg/8 text-muted ring-1 ring-line"
                }`}
              >
                {answered && isCorrect ? <Icon name="check" size={14} strokeWidth={3} /> : answered && isChosen ? <Icon name="close" size={13} strokeWidth={3} /> : LETTERS[i]}
              </span>
              <span className="text-pretty">{option}</span>
            </motion.button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
            aria-live="polite"
          >
            <div className={`rounded-2xl border p-4 ${correct ? "border-success/40 bg-success/10" : "border-danger/40 bg-danger/10"}`}>
              <p className={`mb-1 text-sm font-bold ${correct ? "text-success" : "text-danger"}`}>
                {correct ? "Richtig!" : "Leider falsch"}
              </p>
              <p className="text-sm leading-relaxed text-pretty">{q.explanation}</p>
              {q.url && (
                <a
                  href={q.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-line-strong underline-offset-4 hover:decoration-fg"
                >
                  Zum Artikel{q.sourceName ? ` bei ${q.sourceName}` : ""}
                  <Icon name="external" size={14} />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3">
        {reviewing && index > 0 ? (
          <button type="button" onClick={onBack} className="text-sm font-medium text-muted hover:text-fg">
            Zurück
          </button>
        ) : (
          <span />
        )}
        {answered && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            whileTap={{ scale: 0.96 }}
            onClick={onNext}
            className="inline-flex items-center gap-2 rounded-full bg-fg px-5 py-3 text-sm font-semibold text-bg"
          >
            {index < total - 1 ? "Nächste Frage" : reviewing ? "Zum Ergebnis" : "Ergebnis anzeigen"}
            <Icon name="arrowRight" size={16} />
          </motion.button>
        )}
      </div>
    </motion.div>
  );
}
