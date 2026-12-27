# 🏏 Krikbuzz Live

**An interactive real-time cricket platform powered by AI.**

Krikbuzz Live brings the excitement of live cricket into an interactive experience with real-time score updates, ball-by-ball commentary, predictions, and AI-powered features.

## 🚀 Features

- **Live Scoreboard:** Real-time match scores and innings information.
- **Ball-by-Ball Updates:** Follow every delivery through WebSockets.
- **AI Commentary:** Automated cricket commentary with fallback support.
- **Voice Commentary:** Listen to match commentary directly in your browser.
- **Match Predictions:** Predict runs for upcoming deliveries.
- **Leaderboard:** Compete with other users through prediction points.
- **Fan Chat:** Interact with other cricket fans.
- **Ask the Match:** Ask an AI assistant questions about the ongoing match.
- **AI Innings Summary:** Generate summaries of completed innings.
- **Automatic Match Restart:** Automatically prepare a fresh demo match after completion.

## 🛠️ Tech Stack

**Frontend**
- Next.js
- React
- TypeScript
- Tailwind CSS

**Backend**
- Node.js
- Express.js
- TypeScript
- WebSockets

**Database & ORM**
- PostgreSQL
- Prisma

**AI**
- Google Gemini API

## 🏗️ Project Structure

```text
krikbuzz-live/
├── frontend/
│   └── app/
├── backend/
│   ├── prisma/
│   └── src/
├── README.md
└── ARCHITECTURE.md
```

## 🌐 Live Demo

https://krikbuzz-live-beta-seven.vercel.app

## 💻 GitHub Repository

https://github.com/singhanupam096-sys/krikbuzz-live

## ⚙️ Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/singhanupam096-sys/krikbuzz-live.git
cd krikbuzz-live
```

### 2. Install frontend dependencies

```bash
cd frontend
npm install
npm run dev
```

### 3. Install backend dependencies

Open another terminal:

```bash
cd backend
npm install
```

Configure the required environment variables for PostgreSQL, JWT authentication, and optional Gemini AI integration before starting the backend.

## 👨‍💻 Author

**Anupam Singh**

B.Tech Information Technology  
IIEST Shibpur
