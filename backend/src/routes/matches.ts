
import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const router = Router();
const prisma = new PrismaClient();

// Get all matches
router.get("/", async (_req, res) => {
  try {
    const matches = await prisma.match.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });

    res.json(matches);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Unable to fetch matches" });
  }
});

// Get balls after a particular sequence number
router.get("/:id/balls", async (req, res) => {
  try {
    const matchId = req.params.id;
    const since = Number(req.query.since ?? 0);

    if (!Number.isSafeInteger(since) || since < 0) {
      return res.status(400).json({
        message: "Invalid sequence number",
      });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      return res.status(404).json({
        message: "Match not found",
      });
    }

    const balls = await prisma.ball.findMany({
      where: {
        matchId,
        seq: {
          gt: since,
        },
      },
      orderBy: {
        seq: "asc",
      },
    });

    return res.json(balls);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Unable to fetch balls",
    });
  }
});

export default router;
