import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router({ mergeParams: true });
const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
  const matchId = (req as any).params.id as string;

    const leaderboard = await prisma.prediction.groupBy({
      by: ["userId"],
      where: {
        matchId,
      },
      _sum: {
        points: true,
      },
      orderBy: {
        _sum: {
          points: "desc",
        },
      },
    });

    const result = await Promise.all(
      leaderboard.map(async (entry) => {
        const user = await prisma.user.findUnique({
          where: { id: entry.userId },
          select: { name: true },
        });

        return {
          name: user?.name,
          points: entry._sum.points || 0,
        };
      })
    );

    res.json(result);
  } catch (error) {
    console.error("Leaderboard error:", error);
    res.status(500).json({
      message: "Unable to fetch leaderboard",
    });
  }
});

export default router;