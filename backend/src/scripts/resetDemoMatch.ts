
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.ball.deleteMany({
      where: { matchId: "demo" },
    }),

    prisma.commentary.deleteMany({
      where: { matchId: "demo" },
    }),

    prisma.inningsSummary.deleteMany({
      where: { matchId: "demo" },
    }),

    prisma.prediction.deleteMany({
      where: { matchId: "demo" },
    }),

    prisma.match.update({
      where: { id: "demo" },
      data: { status: "UPCOMING" },
    }),
  ]);

  console.log("Demo match prepared for evaluation!");
  console.log("Match status: UPCOMING");
  console.log("Score: 0/0");
  console.log("Old balls, commentary, summaries and predictions deleted.");
  console.log("Users, authentication and chat history are untouched.");
}

main()
  .catch((error) => {
    console.error("Reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
