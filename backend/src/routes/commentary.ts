import { Router } from "express";
import { PrismaClient } from "@prisma/client";
import { authenticateToken } from "../middleware/auth";

const router = Router({ mergeParams: true });
const prisma = new PrismaClient();

router.get("/", authenticateToken, async (req, res) => {
  try {
    const matchId = String(req.params.id);

    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const commentary = await prisma.commentary.findMany({
      where: { matchId },
      orderBy: { seq: "desc" },
      take: 50,
    });

    return res.json(
  commentary.reverse().map((item) => ({
    matchId: item.matchId,
    seq: item.seq,
    innings: item.innings,
    commentary: item.text,
    createdAt: item.createdAt,
  }))
);
  } catch (error) {
    console.error("Commentary fetch error:", error);

    return res.status(500).json({
      message: "Unable to fetch commentary",
    });
  }
});

export default router;