import { broadcastMatchReset } from "./websocket";
import { PrismaClient } from "@prisma/client";
import { scoreCompletedOver } from "./predictionScoring";
import { broadcastBall } from "./websocket";
import { generateAICommentary } from "./aiCommentary";
import { generateInningsSummary } from "./aiInningsSummary";

const prisma = new PrismaClient();

const MATCH_ID = "demo";
const INTERVAL = 3000;
const MAX_OVERS = 20;
const MAX_WICKETS = 10;

let isGenerating = false;
let restartTimeout: ReturnType<typeof setTimeout> | null = null;

function scheduleMatchRestart() {
  if (restartTimeout) return;

  console.log("Next match will start in 30 seconds.");

  restartTimeout = setTimeout(async () => {
    try {
      await prisma.$transaction([
        prisma.ball.deleteMany({
          where: { matchId: MATCH_ID },
        }),
        prisma.commentary.deleteMany({
          where: { matchId: MATCH_ID },
        }),
        prisma.inningsSummary.deleteMany({
          where: { matchId: MATCH_ID },
        }),
        prisma.prediction.deleteMany({
          where: { matchId: MATCH_ID },
        }),
        prisma.match.update({
          where: { id: MATCH_ID },
          data: { status: "UPCOMING" },
        }),
      ]);

      console.log("Old match data cleared. Fresh match is ready.");

      broadcastMatchReset(MATCH_ID);
    } catch (error) {
      console.error("Automatic match restart failed:", error);
    } finally {
      restartTimeout = null;
    }
  }, 30000);
}

function generateDelivery() {
  const outcomes = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 4, 6];
  const isWicket = Math.random() < 0.04;

  const runs = outcomes[Math.floor(Math.random() * outcomes.length)];

  return {
    runs: isWicket ? 0 : runs,
    batterRuns: isWicket ? 0 : runs,
    extras: 0,
    isLegal: true,
    isWicket,
    extrasType: null,
  };
}

async function generateBall() {
  if (isGenerating) return;

  isGenerating = true;

  try {
    const match = await prisma.match.findUnique({
      where: { id: MATCH_ID },
    });

    if (!match || match.status !== "LIVE") return;

    const firstInningsBalls = await prisma.ball.findMany({
      where: { matchId: MATCH_ID, innings: 1 },
    });

    const firstLegalBalls = firstInningsBalls.filter(
      (ball) => ball.isLegal
    ).length;

    const firstWickets = firstInningsBalls.filter(
      (ball) => ball.isWicket
    ).length;

    const firstInningsComplete =
      firstLegalBalls >= MAX_OVERS * 6 ||
      firstWickets >= MAX_WICKETS;

    const innings = firstInningsComplete ? 2 : 1;

    const firstInningsRuns = firstInningsBalls.reduce(
      (sum, ball) => sum + ball.runs,
      0
    );

    const target = firstInningsRuns + 1;

    const currentBalls = await prisma.ball.findMany({
      where: { matchId: MATCH_ID, innings },
    });

    const legalBallCount = currentBalls.filter(
      (ball) => ball.isLegal
    ).length;

    const wicketCount = currentBalls.filter(
      (ball) => ball.isWicket
    ).length;

    const totalRuns = currentBalls.reduce(
      (sum, ball) => sum + ball.runs,
      0
    );

    if (
      innings === 2 &&
      (totalRuns >= target ||
        legalBallCount >= MAX_OVERS * 6 ||
        wicketCount >= MAX_WICKETS)
    ) {
      await prisma.match.update({
        where: { id: MATCH_ID },
        data: { status: "COMPLETED" },
      });

      console.log("Match completed!");
      scheduleMatchRestart();
      return;
    }

    if (innings === 1 && firstInningsComplete) {
      console.log("First innings completed. Starting second innings.");
    }

    const latestCommentary = await prisma.commentary.findFirst({
  where: { matchId: MATCH_ID },
  orderBy: { seq: "desc" },
});

const latestBall = await prisma.ball.findFirst({
  where: { matchId: MATCH_ID },
  orderBy: { seq: "desc" },
});

const latestSeq = Math.max(
  latestCommentary?.seq ?? 0,
  latestBall?.seq ?? 0
);

const seq = latestSeq + 1;

  
    const overNumber = Math.floor(legalBallCount / 6);
    const deliveryInOver = (legalBallCount % 6) + 1;

    const delivery = generateDelivery();

    const ball = await prisma.ball.create({
      data: {
        matchId: MATCH_ID,
        seq,
        innings,
        overNumber,
        deliveryInOver,
        batter:
          innings === 1
            ? `${match.teamA} Batter`
            : `${match.teamB} Batter`,
        bowler:
          innings === 1
            ? `${match.teamB} Bowler`
            : `${match.teamA} Bowler`,
        ...delivery,
      },
    });
broadcastBall(ball);
void generateAICommentary(ball);
    const newWickets = wicketCount + (ball.isWicket ? 1 : 0);
    const newLegalBalls = legalBallCount + (ball.isLegal ? 1 : 0);
    const newTotalRuns = totalRuns + ball.runs;

    const overCompleted =
      ball.isLegal && newLegalBalls % 6 === 0;

    const inningsCompleted =
      newWickets >= MAX_WICKETS ||
      newLegalBalls >= MAX_OVERS * 6 ||
      (innings === 2 && newTotalRuns >= target);

    if (overCompleted || inningsCompleted) {
      await scoreCompletedOver(MATCH_ID, innings, overNumber);
    }

    console.log(
      `Innings ${innings} | ${match.teamA} vs ${match.teamB} | Ball ${seq} | ${overNumber}.${deliveryInOver} | Runs: ${ball.runs} | Wickets: ${newWickets}`
    );

    if (inningsCompleted) {
  void generateInningsSummary(MATCH_ID, innings);

  if (innings === 1) {
    console.log("First innings completed. AI summary generation started.");
  } else {
    await prisma.match.update({
      where: { id: MATCH_ID },
      data: { status: "COMPLETED" },
    });

    console.log("T20 match completed!");
    scheduleMatchRestart();
  }
}
  } catch (error) {
    console.error("Ball generation error:", error);
  } finally {
    isGenerating = false;
  }
}

let simulatorInterval: ReturnType<typeof setInterval> | null = null;

export function startSimulator() {
  if (simulatorInterval) {
    console.log("Simulator is already running.");
    return;
  }

  console.log("T20 cricket simulator started!");

  void (async () => {
    const match = await prisma.match.findUnique({
      where: { id: MATCH_ID },
    });

    if (match?.status === "COMPLETED") {
      console.log("Found completed match. Scheduling fresh match.");
      scheduleMatchRestart();
    }

    await generateBall();
  })();

  simulatorInterval = setInterval(() => {
    void generateBall();
  }, INTERVAL);
}