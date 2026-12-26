import matchRoutes from "./routes/matches";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth";
import predictionRoutes from "./routes/predictions";
import leaderboardRoutes from "./routes/leaderboard";
import chatRoutes from "./routes/chat";
import askRoutes from "./routes/ask";
import commentaryRoutes from "./routes/commentary";
import inningsSummaryRoutes from "./routes/inningsSummary";

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
}));

app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/matches", matchRoutes);
app.use("/api/matches/:id/predictions", predictionRoutes);
app.use("/api/matches/:id/leaderboard", leaderboardRoutes);
app.use("/api/matches/:id/chat", chatRoutes);
app.use("/api/matches/:id/ask", askRoutes);
app.use("/api/matches/:id/commentary", commentaryRoutes);
app.use("/api/matches/:id/innings-summary", inningsSummaryRoutes);

export default app;
