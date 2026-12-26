
import { Router } from "express";
import { PrismaClient, PredictionBucket } from "@prisma/client";
import { authenticateToken } from "../middleware/auth";

const router = Router({ mergeParams: true });
const prisma = new PrismaClient();

const bucketMap: Record<string, PredictionBucket> = {
  "0-5": "RUNS_0_5",
  "6-10": "RUNS_6_10",
  "11+": "RUNS_11_PLUS",
};

router.post("/", authenticateToken, async (req, res) => {
  try {
    const matchId = String(req.params.id);
    const userId = res.locals.user.userId;

    const { innings, over, bucket } = req.body;

    if (
      !Number.isInteger(innings) ||
      innings < 1 ||
      !Number.isInteger(over) ||
      over < 0 ||
      over >= 20 ||
      !bucketMap[bucket]
    ) {
      return res.status(400).json({
        message: "Invalid innings, over or prediction bucket",
      });
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match || match.status !== "LIVE") {
      return res.status(404).json({
        message: "Live match not found",
      });
    }

    const existingBall = await prisma.ball.findFirst({
      where: {
        matchId,
        innings,
        overNumber: over,
      },
    });

    if (existingBall) {
      return res.status(409).json({
        message: "Predictions for this over are locked",
      });
    }

    const prediction = await prisma.prediction.create({
      data: {
        userId,
        matchId,
        innings,
        overNumber: over,
        bucket: bucketMap[bucket],
      },
    });

    return res.status(201).json({
      message: "Prediction submitted successfully",
      prediction,
    });
  } catch (error: any) {
    if (error.code === "P2002") {
      return res.status(409).json({
        message: "You have already predicted for this over",
      });
    }

    console.error("Prediction error:", error);

    return res.status(500).json({
      message: "Unable to submit prediction",
    });
  }
});

export default router;
