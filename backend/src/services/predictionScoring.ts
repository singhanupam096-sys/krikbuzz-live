import { PrismaClient, PredictionBucket } from "@prisma/client";

const prisma = new PrismaClient();

const bucketValues: Record<PredictionBucket, number> = {
  RUNS_0_5: 0,
  RUNS_6_10: 1,
  RUNS_11_PLUS: 2,
};

export async function scoreCompletedOver(
  matchId: string,
  innings: number,
  overNumber: number
) {
  const balls = await prisma.ball.findMany({
    where: {
      matchId,
      innings,
      overNumber,
    },
  });

  if (balls.length === 0) return;

  const totalRuns = balls.reduce((sum, ball) => sum + ball.runs, 0);

  const actualBucket: PredictionBucket =
    totalRuns <= 5
      ? "RUNS_0_5"
      : totalRuns <= 10
      ? "RUNS_6_10"
      : "RUNS_11_PLUS";

  const predictions = await prisma.prediction.findMany({
    where: {
      matchId,
      innings,
      overNumber,
      points: 0,
    },
  });

  for (const prediction of predictions) {
    const predictedValue = bucketValues[prediction.bucket];
    const actualValue = bucketValues[actualBucket];

    const points =
      predictedValue === actualValue
        ? 10
        : Math.abs(predictedValue - actualValue) === 1
        ? 3
        : 0;

    await prisma.prediction.update({
      where: { id: prediction.id },
      data: { points },
    });
  }

  console.log(
    `Scored innings ${innings}, over ${overNumber}. Total runs: ${totalRuns}`
  );
}