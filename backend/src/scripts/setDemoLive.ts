
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.match.update({
    where: { id: "demo" },
    data: { status: "LIVE" },
  });

  console.log("Demo match status changed to LIVE.");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
