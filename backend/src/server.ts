
import "dotenv/config";
import { createServer } from "http";
import app from "./app";
import { startSimulator } from "./services/simulator";
import { setupWebSocket } from "./services/websocket";

const PORT = process.env.PORT || 5000;

const server = createServer(app);

setupWebSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startSimulator();
});
