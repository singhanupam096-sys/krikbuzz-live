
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
      return res.status(404).json({ message: "Match not found" });
    }

    const summaries = await prisma.inningsSummary.findMany({
      where: { matchId },
      orderBy: { innings: "asc" },
    });

    return res.json(summaries);
  } catch (error) {
    console.error("Innings summary fetch error:", error);
    return res.status(500).json({
      message: "Unable to fetch innings summaries",
    });
  }
});

export default router;
