
import { Server } from "http";
import { WebSocket, WebSocketServer } from "ws";
import { PrismaClient, Ball } from "@prisma/client";

const prisma = new PrismaClient();

interface ClientState {
  matchId: string;
  replaying: boolean;
  lastSeq: number;
  buffer: Ball[];
}
interface CommentaryPayload {
  matchId: string;
  seq: number;
  innings: number;
  commentary: string;
}

interface ChatMessagePayload {
  id: string;
  matchId: string;
  userId: string;
  text: string;
  createdAt: Date;
  user: {
    name: string;
  };
}

const clients = new Map<WebSocket, ClientState>();
export function broadcastCommentary(commentary: CommentaryPayload) {
  for (const [socket, state] of clients.entries()) {
    if (state.matchId !== commentary.matchId) continue;

    if (socket.readyState !== WebSocket.OPEN) continue;

    socket.send(
      JSON.stringify({
        type: "commentary",
        commentary,
      })
    );
  }
}

export function setupWebSocket(server: Server) {
  const wss = new WebSocketServer({
    server,
    path: "/ws",
  });

  wss.on("connection", async (socket, request) => {
    try {
      const requestUrl = new URL(
        request.url || "/ws",
        "http://localhost"
      );

      const matchId = requestUrl.searchParams.get("matchId");
      const sinceValue = Number(
        requestUrl.searchParams.get("since") || 0
      );

      if (
        !matchId ||
        !Number.isSafeInteger(sinceValue) ||
        sinceValue < 0
      ) {
        socket.close(1008, "Invalid matchId or sequence number");
        return;
      }

      const state: ClientState = {
        matchId,
        replaying: true,
        lastSeq: sinceValue,
        buffer: [],
      };

      clients.set(socket, state);

      socket.on("close", () => {
        clients.delete(socket);
      });

      const missedBalls = await prisma.ball.findMany({
        where: {
          matchId,
          seq: {
            gt: sinceValue,
          },
        },
        orderBy: {
          seq: "asc",
        },
      });

      for (const ball of missedBalls) {
        if (socket.readyState !== WebSocket.OPEN) return;

        if (ball.seq > state.lastSeq) {
          socket.send(
            JSON.stringify({
              type: "ball",
              ball,
            })
          );

          state.lastSeq = ball.seq;
        }
      }

      state.buffer.sort((a, b) => a.seq - b.seq);

      for (const ball of state.buffer) {
        if (socket.readyState !== WebSocket.OPEN) return;

        if (ball.seq > state.lastSeq) {
          socket.send(
            JSON.stringify({
              type: "ball",
              ball,
            })
          );

          state.lastSeq = ball.seq;
        }
      }

      state.buffer = [];
      state.replaying = false;

      console.log(`WebSocket connected: ${matchId}`);
    } catch (error) {
      console.error("WebSocket connection error:", error);
      socket.close(1011, "Unable to load match history");
    }
  });

  console.log("WebSocket server initialized");
}

export function broadcastBall(ball: Ball) {
  for (const [socket, state] of clients.entries()) {
    if (state.matchId !== ball.matchId) continue;

    if (socket.readyState !== WebSocket.OPEN) continue;

    if (state.replaying) {
      state.buffer.push(ball);
      continue;
    }

    if (ball.seq > state.lastSeq) {
      socket.send(
        JSON.stringify({
          type: "ball",
          ball,
        })
      );

      state.lastSeq = ball.seq;
    }
  }
}

export function broadcastChat(message: ChatMessagePayload) {
  for (const [socket, state] of clients.entries()) {
    if (state.matchId !== message.matchId) continue;

    if (socket.readyState !== WebSocket.OPEN) continue;

    socket.send(
      JSON.stringify({
        type: "chat",
        message,
      })
    );
  }
}
export function broadcastMatchReset(matchId: string) {
  for (const [socket, state] of clients.entries()) {
    if (state.matchId !== matchId) continue;
    if (socket.readyState !== WebSocket.OPEN) continue;

    socket.send(
      JSON.stringify({
        type: "match_reset",
        matchId,
      })
    );
  }
}
