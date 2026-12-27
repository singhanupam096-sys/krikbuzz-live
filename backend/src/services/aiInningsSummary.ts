
import { GoogleGenAI } from "@google/genai";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function generateInningsSummary(
  matchId: string,
  innings: number
) {
  try {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) throw new Error("Match not found");

    const balls = await prisma.ball.findMany({
      where: { matchId, innings },
      orderBy: { seq: "asc" },
    });

    if (balls.length === 0) return;

    const totalRuns = balls.reduce((sum, ball) => sum + ball.runs, 0);
    const wickets = balls.filter((ball) => ball.isWicket).length;
    const legalBalls = balls.filter((ball) => ball.isLegal).length;

    const overs = Math.floor(legalBalls / 6);
    const remainingBalls = legalBalls % 6;

    const runRate =
      legalBalls > 0
        ? Number(((totalRuns / legalBalls) * 6).toFixed(2))
        : 0;

    const team = innings === 1 ? match.teamA : match.teamB;

    const fours = balls.filter(
      (ball) => ball.batterRuns === 4
    ).length;

    const sixes = balls.filter(
      (ball) => ball.batterRuns === 6
    ).length;

    const totalExtras = balls.reduce(
      (sum, ball) => sum + ball.extras,
      0
    );

    const deliveryData = balls.map((ball) => ({
      over: ball.overNumber + 1,
      ball: ball.deliveryInOver,
      runs: ball.runs,
      batterRuns: ball.batterRuns,
      extras: ball.extras,
      wicket: ball.isWicket,
    }));

    function generateFallbackSummary() {
      const summary =
        `${team} finished their innings with ${totalRuns}/${wickets} ` +
        `in ${overs}.${remainingBalls} overs at a run rate of ${runRate}. ` +
        `The innings included ${fours} fours and ${sixes} sixes.`;

      const keyMoments = [
        `${team} scored ${totalRuns} runs and lost ${wickets} wickets.`,
        `${fours} boundaries for four and ${sixes} sixes were recorded.`,
        `${totalExtras} extra runs were conceded during the innings.`,
      ];

      return { summary, keyMoments };
    }

    let result: {
      summary: string;
      keyMoments: string[];
    } | null = null;

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash-lite",
          contents: `
You are a professional cricket analyst.

Analyze this completed innings using ONLY the supplied delivery data.

Team: ${team}
Innings: ${innings}
Total: ${totalRuns}/${wickets}
Overs: ${overs}.${remainingBalls}
Run rate: ${runRate}

Delivery data:
${JSON.stringify(deliveryData)}

Return JSON with exactly these fields:
{
  "summary": "A professional 3-4 sentence innings summary",
  "keyMoments": [
    "Important moment 1",
    "Important moment 2",
    "Important moment 3"
  ]
}

Rules:
- Do not invent player names or statistics.
- Mention only events supported by delivery data.
- Do not invent partnerships or individual scores.
- Keep the analysis concise.
- Return valid JSON only.
          `,
        });

        const rawText = response.text?.trim();

        if (!rawText) {
          throw new Error("Empty AI response");
        }

        const cleanedText = rawText
          .replace(/^```json\s*/i, "")
          .replace(/^```\s*/i, "")
          .replace(/\s*```$/, "");

        const parsed = JSON.parse(cleanedText);

        if (
          typeof parsed.summary === "string" &&
          Array.isArray(parsed.keyMoments) &&
          parsed.keyMoments.every(
            (item: unknown) => typeof item === "string"
          )
        ) {
          result = {
            summary: parsed.summary,
            keyMoments: parsed.keyMoments,
          };
        } else {
          throw new Error("Invalid AI summary format");
        }
      } catch (error) {
        console.error(
          "Gemini summary unavailable. Using fallback:",
          error
        );
      }
    }

    if (!result) {
      result = generateFallbackSummary();
      console.log(`Fallback innings summary generated | Innings ${innings}`);
    }
const currentBalls = await prisma.ball.findMany({
  where: { matchId, innings },
  orderBy: { seq: "asc" },
  select: { id: true },
});

if (
  currentBalls.length !== balls.length ||
  currentBalls[0]?.id !== balls[0]?.id ||
  currentBalls[currentBalls.length - 1]?.id !==
    balls[balls.length - 1]?.id
) {
  console.log("Skipping outdated innings summary.");
  return;
}
    const savedSummary = await prisma.inningsSummary.upsert({
      where: {
        matchId_innings: { matchId, innings },
      },
      update: {
        team,
        totalRuns,
        wickets,
        legalBalls,
        runRate,
        summary: result.summary,
        keyMoments: result.keyMoments,
      },
      create: {
        matchId,
        innings,
        team,
        totalRuns,
        wickets,
        legalBalls,
        runRate,
        summary: result.summary,
        keyMoments: result.keyMoments,
      },
    });

    console.log(
      `Innings summary saved | Innings ${innings} | ${totalRuns}/${wickets}`
    );

    return savedSummary;
  } catch (error) {
    console.error("Innings summary generation failed:", error);
  }
}
