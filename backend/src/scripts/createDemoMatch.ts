
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const match = await prisma.match.upsert({
    where: { id: "demo" },
    update: { status: "UPCOMING" },
    create: {
      id: "demo",
      title: "India vs Australia",
      teamA: "India",
      teamB: "Australia",
      status: "UPCOMING",
    },
  });

  console.log("Demo match prepared successfully!");
  console.log(match);
}

main()
  .catch((error) => {
    console.error("Error creating demo match:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
