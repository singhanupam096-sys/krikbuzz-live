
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
      data: { status: "LIVE" },
    }),
  ]);

  console.log("Demo match reset successfully!");
  console.log("All old balls deleted.");
  console.log("All old AI commentary deleted.");
  console.log("All old innings summaries deleted.");
  console.log("All old predictions deleted.");
  console.log("Users and authentication data are untouched.");
  console.log("Chat history is untouched.");
}

main()
  .catch((error) => {
    console.error("Reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
