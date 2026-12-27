# Krikbuzz Live – System Architecture

## 1. Overview

Krikbuzz Live follows a full-stack client-server architecture. The Next.js frontend communicates with an Express.js backend through REST APIs and WebSockets. PostgreSQL stores application data, while Prisma manages database access.

Google Gemini provides AI-powered functionality.

## 2. Architecture Diagram

```text
                 USER
                  |
                  v
          NEXT.JS FRONTEND
          (React + TypeScript)
                  |
          -------------------
          |                 |
          v                 v
       REST APIs         WebSocket
          |                 |
          v                 v
          EXPRESS BACKEND SERVER
          (Node.js + TypeScript)
                  |
          -------------------
          |                 |
          v                 v
       PRISMA ORM       GEMINI API
          |
          v
       POSTGRESQL
```

## 3. Frontend

The frontend is built with Next.js, React, and TypeScript.

Responsibilities:
- Display live match scores and innings information.
- Receive real-time ball updates.
- Display commentary and match summaries.
- Handle user authentication.
- Support predictions, leaderboard, and fan chat.
- Provide browser-based voice commentary.
- Communicate with backend REST APIs and WebSockets.

## 4. Backend

The backend uses Node.js, Express.js, and TypeScript.

Responsibilities:
- Handle authentication and authorization.
- Provide REST API endpoints.
- Manage cricket match simulation.
- Generate ball-by-ball updates.
- Broadcast real-time events through WebSockets.
- Process predictions and leaderboard data.
- Manage fan chat and AI-related requests.
- Handle automatic demo match restarts.

## 5. Database

PostgreSQL is used for persistent storage.

Prisma ORM manages database operations and provides structured access to application data, including users, matches, balls, commentary, predictions, and innings summaries.

## 6. Real-Time Communication

WebSockets provide real-time communication between the backend and frontend.

The simulator generates deliveries periodically. Each delivery is stored in PostgreSQL and broadcast to connected clients, allowing the scoreboard and ball feed to update automatically.

## 7. AI Integration

Google Gemini API supports:
- AI-generated cricket commentary.
- Match-related question answering.
- Innings summaries.
- Fan chat moderation.

Fallback logic helps maintain core functionality when AI services are unavailable or rate-limited.

## 8. Match Simulation

The backend runs a T20 cricket simulator that generates deliveries and updates match statistics.

When a match finishes, the automatic restart mechanism clears the previous demo match data after a delay and prepares a fresh match. The frontend receives a reset event and reloads to display the new match.

## 9. Deployment

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** PostgreSQL hosted on Render
- **Source Code:** GitHub

## 10. Technology Summary

| Layer | Technology |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Real-time | WebSockets |
| AI | Google Gemini |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
