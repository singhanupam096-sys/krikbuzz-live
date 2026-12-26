
import "dotenv/config";
import { createServer } from "http";
import { PrismaClient } from "@prisma/client";
import app from "./app";
import { startSimulator } from "./services/simulator";
import { setupWebSocket } from "./services/websocket";

const PORT = process.env.PORT || 5000;
const prisma = new PrismaClient();

const server = createServer(app);

setupWebSocket(server);

server.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);

  try {
    const match = await prisma.match.findUnique({
      where: { id: "demo" },
    });

    if (match?.status === "LIVE") {
      console.log("Resuming previously started demo match.");
      startSimulator();
    } else {
      console.log("Demo match is waiting for its first visitor.");
    }
  } catch (error) {
    console.error("Unable to check demo match status:", error);
  }
});
