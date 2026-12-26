
import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { GoogleGenAI } from "@google/genai";
import { authenticateToken } from "../middleware/auth";

const router = Router({ mergeParams: true });
const prisma = new PrismaClient();

router.post("/", authenticateToken, async (req, res) => {
  try {
    const matchId = String(req.params.id);
    const question = req.body.question;

    if (
      typeof question !== "string" ||
      !question.trim() ||
      question.trim().length > 500
    ) {
      return res.status(400).json({
        message: "Question must contain between 1 and 500 characters",
      });
    }
    const apiKey = process.env.GEMINI_API_KEY;

    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }
    const foundMatch = match;

    const balls = await prisma.ball.findMany({
      where: { matchId },
      orderBy: { seq: "asc" },
    });

    const firstInningsBalls = balls.filter(
      (ball) => ball.innings === 1
    );

    const secondInningsBalls = balls.filter(
      (ball) => ball.innings === 2
    );

    function getStats(inningsBalls: typeof balls) {
      const runs = inningsBalls.reduce(
        (sum, ball) => sum + ball.runs,
        0
      );

      const wickets = inningsBalls.filter(
        (ball) => ball.isWicket
      ).length;

      const legalBalls = inningsBalls.filter(
        (ball) => ball.isLegal
      ).length;

      const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

      const runRate =
        legalBalls > 0
          ? ((runs / legalBalls) * 6).toFixed(2)
          : "0.00";

      return {
        runs,
        wickets,
        legalBalls,
        overs,
        runRate,
      };
    }

    const firstStats = getStats(firstInningsBalls);
    const secondStats = getStats(secondInningsBalls);

    const currentInnings =
      secondInningsBalls.length > 0
        ? 2
        : 1;

    const currentStats =
      currentInnings === 1
        ? firstStats
        : secondStats;

    const target = firstStats.runs + 1;

    const runsRequired = Math.max(
      0,
      target - secondStats.runs
    );

    const matchData = {
      matchTitle: match.title,
      teamA: match.teamA,
      teamB: match.teamB,
      matchStatus: match.status,
      currentInnings,
      firstInnings: {
        battingTeam: match.teamA,
        ...firstStats,
      },
      secondInnings: {
        battingTeam: match.teamB,
        ...secondStats,
        target,
        runsRequired,
      },
      currentScore: {
        battingTeam:
          currentInnings === 1
            ? match.teamA
            : match.teamB,
        ...currentStats,
      },
      recentDeliveries: balls.slice(-12).map((ball) => ({
        innings: ball.innings,
        over: ball.overNumber + 1,
        ball: ball.deliveryInOver,
        runs: ball.runs,
        wicket: ball.isWicket,
        legal: ball.isLegal,
      })),
    };

    let answer = "";

function generateFallbackAnswer(question: string): string {
  const q = question.toLowerCase();
  const score = matchData.currentScore;

  if (
    q.includes("current score") ||
    q.includes("score") ||
    q.includes("run rate") ||
    q.includes("rr")
  ) {
    return `${score.battingTeam} are currently ${score.runs}/${score.wickets} in ${score.overs} overs. The current run rate is ${score.runRate}.`;
  }

  if (q.includes("wicket")) {
    return `${score.battingTeam} have lost ${score.wickets} wickets and scored ${score.runs} runs in ${score.overs} overs.`;
  }

  if (q.includes("over")) {
    return `${score.battingTeam} have completed ${score.overs} overs, with ${score.runs} runs on the scoreboard.`;
  }

  if (q.includes("target") || q.includes("required")) {
    if (currentInnings === 1) {
      return `The first innings is currently in progress. The target will be determined after ${foundMatch.teamA} complete their innings.`;
    }

    return `${foundMatch.teamB} need ${runsRequired} more runs to reach the target of ${target}.`;
  }

  if (q.includes("first innings")) {
    return `${foundMatch.teamA} scored ${firstStats.runs}/${firstStats.wickets} in ${firstStats.overs} overs, with a run rate of ${firstStats.runRate}.`;
  }

  if (q.includes("second innings")) {
    return `${foundMatch.teamB} have scored ${secondStats.runs}/${secondStats.wickets} in ${secondStats.overs} overs. Their target is ${target}.`;
  }

  if (q.includes("recent") || q.includes("last ball") || q.includes("last delivery")) {
    if (matchData.recentDeliveries.length === 0) {
      return "No deliveries have been recorded yet.";
    }

    return "Recent deliveries: " +
      matchData.recentDeliveries
        .map((ball) =>
          ball.wicket
            ? "Wicket"
            : `${ball.runs} run${ball.runs === 1 ? "" : "s"}`
        )
        .join(", ");
  }

  if (q.includes("team")) {
    return `This match is between ${foundMatch.teamA} and ${foundMatch.teamB}.`;
  }

  if (q.includes("status") || q.includes("result")) {
    return `The current match status is ${foundMatch.status}.`;
  }

  return `I can provide information about the current score, run rate, wickets, overs, innings, target, recent deliveries and match status. Please ask a question about ${foundMatch.teamA} vs ${foundMatch.teamB}.`;
}

if (apiKey) {
  try {
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: `
You are the AI cricket match assistant for Krikbuzz Live.

Answer using ONLY the verified match data below.
Do not invent information.
Keep answers friendly, clear and concise.
If information is unavailable, say so.
Only answer questions related to this match.

VERIFIED MATCH DATA:
${JSON.stringify(matchData, null, 2)}

USER QUESTION:
${JSON.stringify(question.trim())}
      `,
    });

    answer = response.text?.trim() || "";
  } catch (error) {
    console.error("Gemini unavailable. Using match data fallback:", error);
  }
}

if (!answer) {
  answer = generateFallbackAnswer(question.trim());
}

return res.json({
  answer,
  matchId,
});
  } catch (error) {
    console.error("Ask match error:", error);

    return res.status(503).json({
      message: "Unable to answer your question right now. Please try again.",
    });
  }
});

export default router;
