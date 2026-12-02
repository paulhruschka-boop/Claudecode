import { connection } from "next/server";
import { getDailyQuiz } from "@/lib/quiz/daily";
import { viennaDate } from "@/lib/quiz/random";

// Die Quiz-Erzeugung mit Claude kann einige Sekunden dauern
export const maxDuration = 60;

/** Das Tagesquiz – einmal pro Tag (Zeitzone Wien) erzeugt und gecacht. */
export async function GET() {
  await connection();
  const quiz = await getDailyQuiz(viennaDate());
  return Response.json(quiz, { headers: { "Cache-Control": "no-store" } });
}
