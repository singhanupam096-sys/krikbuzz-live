
import { Ball, PrismaClient } from "@prisma/client";
import { broadcastCommentary } from "./websocket";

const prisma = new PrismaClient();

function generateFallbackCommentary(ball: Ball): string {
  if (ball.isWicket) {
    return "OUT! A wicket falls, and the bowling side gets a breakthrough!";
  }

  if (ball.extras > 0) {
    return `Extras added to the total, ${ball.extras} extra run${ball.extras > 1 ? "s" : ""} conceded.`;
  }

  if (ball.batterRuns === 6) {
    return "What a shot! That's gone all the way over the boundary for six!";
  }

  if (ball.batterRuns === 4) {
    return "Beautifully struck! The ball races away for four!";
  }

  if (ball.runs === 0) {
    return "Good delivery! No run taken.";
  }

  if (ball.runs === 1) {
    return "Quick single taken!";
  }

  if (ball.runs === 2) {
    return "They come back for two runs!";
  }

  if (ball.runs === 3) {
    return "Excellent running! Three runs added.";
  }

  return `${ball.runs} runs added to the scoreboard.`;
}

export async function generateAICommentary(ball: Ball) {
  try {
    const commentary = generateFallbackCommentary(ball);

    const saved = await prisma.commentary.upsert({
      where: {
        matchId_seq: {
          matchId: ball.matchId,
          seq: ball.seq,
        },
      },
      update: {},
      create: {
        matchId: ball.matchId,
        seq: ball.seq,
        innings: ball.innings,
        text: commentary,
      },
    });

    broadcastCommentary({
      matchId: saved.matchId,
      seq: saved.seq,
      innings: saved.innings,
      commentary: saved.text,
    });

    console.log(
      `Live commentary saved | Ball ${saved.seq}: ${saved.text}`
    );
  } catch (error: any) {
    console.error(
      `Commentary failed for ball ${ball.seq}:`,
      error?.message || error
    );
  }
}
