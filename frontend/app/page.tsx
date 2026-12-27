
"use client";

import { useEffect, useState, useRef } from "react";
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:5000";
interface Ball {
  id: string;
  seq: number;
  innings: number;
  overNumber: number;
  deliveryInOver: number;
  runs: number;
  isWicket: boolean;
  isLegal: boolean;
}

interface Match {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  status: string;
}

interface LeaderboardEntry {
  name: string;
  points: number;
}

interface Commentary {
  matchId: string;
  seq: number;
  innings: number;
  commentary: string;
}
interface InningsSummary {
  id: string;
  matchId: string;
  innings: number;
  team: string;
  totalRuns: number;
  wickets: number;
  legalBalls: number;
  runRate: number;
  summary: string;
  keyMoments: string[];
}

type PredictionBucket = "0-5" | "6-10" | "11+";

export default function Home() {
  const [commentaries, setCommentaries] = useState<Commentary[]>([]);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
const [speechRate, setSpeechRate] = useState(1);
const [speechVolume, setSpeechVolume] = useState(1);
const [voiceSupported, setVoiceSupported] = useState(false);

const lastSpokenSeq = useRef<number>(0);
const spokenSequences = useRef<Set<number>>(new Set());
const voiceEnabledRef = useRef(false);
const speechRateRef = useRef(1);
const speechVolumeRef = useRef(1);
const speechQueue = useRef<Array<{ seq: number; text: string }>>([]);
const isSpeaking = useRef(false);
  const [inningsSummaries, setInningsSummaries] =
  useState<InningsSummary[]>([]);
const [summaryLoading, setSummaryLoading] = useState(false);
const [summaryError, setSummaryError] = useState("");
  const [match, setMatch] = useState<Match | null>(null);
  const [balls, setBalls] = useState<Ball[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
const [email, setEmail] = useState("");
const [password, setPassword] = useState("");
const [token, setToken] = useState("");
const [loginMessage, setLoginMessage] = useState("");
const [isRegistering, setIsRegistering] = useState(false);

  const [selectedBucket, setSelectedBucket] =
    useState<PredictionBucket>("0-5");

  const [predictionMessage, setPredictionMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [askQuestion, setAskQuestion] = useState("");
const [askAnswer, setAskAnswer] = useState("");
const [askError, setAskError] = useState("");
const [asking, setAsking] = useState(false);

  const firstInningsBalls = balls.filter(
    (ball) => ball.innings === 1
  );

  const secondInningsBalls = balls.filter(
    (ball) => ball.innings === 2
  );

  function getInningsStats(inningsBalls: Ball[]) {
    const runs = inningsBalls.reduce(
      (sum, ball) => sum + ball.runs,
      0
    );

    const wickets = inningsBalls.filter(
      (ball) => ball.isWicket
    ).length;

    const legalBalls = inningsBalls.filter(
      (ball) => ball.isLegal
    ).length;

    const overs = `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`;

    const runRate =
      legalBalls > 0
        ? ((runs / legalBalls) * 6).toFixed(2)
        : "0.00";

    return { runs, wickets, legalBalls, overs, runRate };
  }

  const india = getInningsStats(firstInningsBalls);
  const australia = getInningsStats(secondInningsBalls);

  const currentInnings =
    secondInningsBalls.length > 0 ? 2 : 1;

  const currentInningsBalls =
    currentInnings === 1
      ? firstInningsBalls
      : secondInningsBalls;

  const currentStats =
    currentInnings === 1 ? india : australia;

  const target = india.runs + 1;
  const runsRequired = Math.max(0, target - australia.runs);
  const getWinProbability = (
  runs: number,
  wickets: number,
  legalBalls: number
) => {
  const remainingRuns = Math.max(0, target - runs);
  const remainingBalls = Math.max(0, 120 - legalBalls);
  const oversRemaining = remainingBalls / 6;

  if (remainingRuns === 0) return 100;
  if (wickets >= 10 || remainingBalls === 0) return 0;

  const requiredRate =
    oversRemaining > 0 ? remainingRuns / oversRemaining : 99;

  const currentRate =
    legalBalls > 0 ? (runs / legalBalls) * 6 : 0;

  const estimate =
    50 + (currentRate - requiredRate) * 7 - wickets * 3;

  return Math.max(3, Math.min(97, Math.round(estimate)));
};

const winProbabilityHistory = secondInningsBalls.reduce<{
  runs: number;
  wickets: number;
  legalBalls: number;
  probabilities: number[];
}>(
  (state, ball) => {
    state.runs += ball.runs;
    state.wickets += ball.isWicket ? 1 : 0;
    state.legalBalls += ball.isLegal ? 1 : 0;

    state.probabilities.push(
      getWinProbability(
        state.runs,
        state.wickets,
        state.legalBalls
      )
    );

    return state;
  },
  { runs: 0, wickets: 0, legalBalls: 0, probabilities: [50] }
);

const currentWinProbability =
  winProbabilityHistory.probabilities[
    winProbabilityHistory.probabilities.length - 1
  ];
  const matchResult = (() => {
  if (match?.status !== "COMPLETED") return "";

  if (india.runs === australia.runs) {
    return "Match tied!";
  }

  if (india.runs > australia.runs) {
    return `${match.teamA} won by ${india.runs - australia.runs} runs!`;
  }

  return `${match.teamB} won by ${10 - australia.wickets} wickets!`;
})();

  const currentOver =
    currentInningsBalls.length > 0
      ? Math.max(
          ...currentInningsBalls.map((ball) => ball.overNumber)
        )
      : -1;

  const nextOver = currentOver + 1;

  const currentInningsCompleted =
    currentStats.legalBalls >= 120 ||
    currentStats.wickets >= 10 ||
    (currentInnings === 2 && australia.runs >= target);

  const canPredict =
    match?.status === "LIVE" &&
    !currentInningsCompleted &&
    nextOver < 20;

  const recentBalls = balls.slice(-12).reverse();
  const overTimeline = Object.values(
  currentInningsBalls.reduce<Record<number, Ball[]>>(
    (groups, ball) => {
      if (!groups[ball.overNumber]) {
        groups[ball.overNumber] = [];
      }

      groups[ball.overNumber].push(ball);
      return groups;
    },
    {}
  )
).sort((a, b) => a[0].overNumber - b[0].overNumber);

  const latestCommentaries = [...commentaries]
    .filter((item) => item.innings === currentInnings)
    .sort((a, b) => b.seq - a.seq)
    .slice(0, 5);

  useEffect(() => {
    const savedToken = localStorage.getItem("krikbuzz_token");

    if (savedToken) {
      setToken(savedToken);
    }
  }, []);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let cancelled = false;

    async function connectMatch() {
      try {
        const matchResponse = await fetch(
          API_URL + "/api/matches"
        );

        if (!matchResponse.ok) {
          throw new Error("Unable to fetch matches");
        }

        const matches: Match[] = await matchResponse.json();
        const demoMatch = matches.find(
          (item) => item.id === "demo"
        );

        if (!demoMatch) {
          throw new Error("Demo match not found");
        }

        if (cancelled) return;

        setMatch(demoMatch);

        const ballResponse = await fetch(
          API_URL + "/api/matches/demo/balls?since=0"
        );

        if (!ballResponse.ok) {
          throw new Error("Unable to fetch ball history");
        }

        const history: Ball[] = await ballResponse.json();

        if (cancelled) return;

        setBalls(history);

        const lastSeq = history.length
          ? Math.max(...history.map((ball) => ball.seq))
          : 0;

        socket = new WebSocket(
          `${WS_URL}/ws?matchId=demo&since=${lastSeq}`
        );

        socket.onmessage = (event) => {
          const data = JSON.parse(event.data);
          if (data.type === "match_reset") {
  window.location.reload();
  return;
}

          if (data.type === "ball") {
            setBalls((previous) => {
              if (
                previous.some(
                  (ball) => ball.seq === data.ball.seq
                )
              ) {
                return previous;
              }

              return [...previous, data.ball];
            });
          }
console.log("WEBSOCKET MESSAGE:", data.type, data);
         if (data.type === "commentary") {
  console.log("COMMENTARY EVENT RECEIVED:", data);

  if (
    typeof data.commentary?.seq !== "number" ||
    typeof data.commentary?.commentary !== "string"
  ) {
    return;
  }

  setCommentaries((previous) => {
    const exists = previous.some(
      (item) =>
        item.seq === data.commentary.seq &&
        item.innings === data.commentary.innings
    );

    if (exists) return previous;

    return [...previous, data.commentary].slice(-30);
  });

  speakCommentary(
    data.commentary.seq,
    data.commentary.commentary
  );
}
        }

        socket.onerror = () => {
          setError("Live connection error. Refresh to reconnect.");
        };
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    connectMatch();

    return () => {
      cancelled = true;
      socket?.close();
    };
  }, []);

useEffect(() => {
  const supported =
    typeof window !== "undefined" &&
    "speechSynthesis" in window &&
    typeof SpeechSynthesisUtterance !== "undefined";

  setVoiceSupported(supported);

  return () => {
    voiceEnabledRef.current = false;
    speechQueue.current = [];
    isSpeaking.current = false;

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };
}, []);

  useEffect(() => {
    voiceEnabledRef.current = voiceEnabled;
    speechRateRef.current = speechRate;
    speechVolumeRef.current = speechVolume;
  }, [voiceEnabled, speechRate, speechVolume]);

  useEffect(() => {
  let cancelled = false;

  async function fetchCommentary() {
    const savedToken = localStorage.getItem("krikbuzz_token");

    if (!savedToken) return;

    try {
      const response = await fetch(
       API_URL + "/api/matches/demo/commentary",
        {
          headers: {
            Authorization: `Bearer ${savedToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load saved commentary");
      }

      const data: Commentary[] = await response.json();

      if (!cancelled) {
        setCommentaries(data.slice(-30));
      }
    } catch (error) {
      console.error("Commentary history error:", error);
    }
  }

  fetchCommentary();

  return () => {
    cancelled = true;
  };
}, []);
useEffect(() => {
  if (!token) {
    setInningsSummaries([]);
    return;
  }

  let cancelled = false;

  async function fetchInningsSummaries() {
    try {
      setSummaryLoading(true);

      const response = await fetch(
        API_URL + "/api/matches/demo/innings-summary",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Unable to load innings summaries");
      }

      const data: InningsSummary[] = await response.json();

      if (!cancelled) {
        setInningsSummaries(data);
        setSummaryError("");
      }
    } catch (error) {
      if (!cancelled) {
        setSummaryError(
          error instanceof Error
            ? error.message
            : "Unable to load summaries"
        );
      }
    } finally {
      if (!cancelled) {
        setSummaryLoading(false);
      }
    }
  }

  fetchInningsSummaries();

  const interval = setInterval(fetchInningsSummaries, 5000);

  return () => {
    cancelled = true;
    clearInterval(interval);
  };
}, [token]);

  useEffect(() => {
    let cancelled = false;

    async function fetchLeaderboard() {
      try {
        const response = await fetch(API_URL + "/api/matches/demo/leaderboard"
          
        );

        if (!response.ok) {
          throw new Error("Unable to fetch leaderboard");
        }

        const data: LeaderboardEntry[] = await response.json();

        if (!cancelled) {
          setLeaderboard(data);
        }
      } catch (error) {
        console.error("Leaderboard error:", error);
      } finally {
        if (!cancelled) {
          setLeaderboardLoading(false);
        }
      }
    }

    fetchLeaderboard();

    const interval = setInterval(fetchLeaderboard, 5000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoginMessage("");

    try {
      const response = await fetch(
        API_URL + "/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      setToken(data.token);
      localStorage.setItem("krikbuzz_token", data.token);

      setLoginMessage("Login successful! You can now predict.");
      setPassword("");
    } catch (err) {
      setLoginMessage(
        err instanceof Error ? err.message : "Login failed"
      );
    }
  }
  async function handleRegister(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();
  setLoginMessage("");

  try {
    const response = await fetch(
      API_URL + "/api/auth/signup",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          email,
          password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed");
    }

    setToken(data.token);
    localStorage.setItem("krikbuzz_token", data.token);

    setLoginMessage("Registration successful! You are now logged in.");

    setName("");
    setEmail("");
    setPassword("");
    setIsRegistering(false);
  } catch (err) {
    setLoginMessage(
      err instanceof Error ? err.message : "Registration failed"
    );
  }
}

  function handleLogout() {
    setToken("");
    localStorage.removeItem("krikbuzz_token");
    setLoginMessage("You have logged out.");
    setPredictionMessage("");
  }

  async function handlePrediction() {
    if (!token) {
      setPredictionMessage("Please log in first.");
      return;
    }

    if (!canPredict) {
      setPredictionMessage("Predictions are currently unavailable.");
      return;
    }

    setSubmitting(true);
    setPredictionMessage("");

    try {
      const response = await fetch(
        API_URL + "/api/matches/demo/predictions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            innings: currentInnings,
            over: nextOver,
            bucket: selectedBucket,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Prediction failed");
      }

      setPredictionMessage(
        `Prediction submitted successfully for innings ${currentInnings}, over ${nextOver + 1}!`
      );
    } catch (err) {
      setPredictionMessage(
        err instanceof Error
          ? err.message
          : "Unable to submit prediction"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAskAI(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  if (!token) {
    setAskError("Please log in first to use the AI Match Assistant.");
    return;
  }

  if (!askQuestion.trim()) {
    setAskError("Please enter a question.");
    return;
  }

  setAsking(true);
  setAskAnswer("");
  setAskError("");

  try {
    const response = await fetch(
      API_URL + "/api/matches/demo/ask",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: askQuestion.trim(),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Unable to get an AI response.");
    }

    setAskAnswer(data.answer);
  } catch (err) {
    setAskError(
      err instanceof Error
        ? err.message
        : "Something went wrong. Please try again."
    );
  } finally {
    setAsking(false);
  }
}


function speakNextInQueue() {
  if (isSpeaking.current || !voiceEnabledRef.current) return;

  const next = speechQueue.current.shift();

  if (!next) return;

  isSpeaking.current = true;

  const utterance = new SpeechSynthesisUtterance(next.text);

  utterance.lang = "en-IN";
  utterance.rate = speechRateRef.current;
  utterance.volume = speechVolumeRef.current;

  utterance.onstart = () => {
    console.log("SPEECH STARTED:", next.seq);
  };

  utterance.onend = () => {
    console.log("SPEECH FINISHED:", next.seq);
    isSpeaking.current = false;
    speakNextInQueue();
  };

  utterance.onerror = (event) => {
    console.log("SPEECH ERROR:", event.error);
    isSpeaking.current = false;
    speakNextInQueue();
  };

  window.speechSynthesis.speak(utterance);
}

function speakCommentary(seq: number, text: string) {
  const speechAvailable =
    typeof window !== "undefined" &&
    typeof window.speechSynthesis !== "undefined" &&
    typeof SpeechSynthesisUtterance !== "undefined";

  if (!voiceEnabledRef.current || !speechAvailable) return;

  if (spokenSequences.current.has(seq)) return;

  spokenSequences.current.add(seq);
  lastSpokenSeq.current = Math.max(lastSpokenSeq.current, seq);

  speechQueue.current.push({ seq, text });

  console.log("SPEECH ADDED TO APP QUEUE:", seq);

  speakNextInQueue();
}

 
function handleVoiceToggle() {
  if (!voiceSupported) return;

  if (voiceEnabled) {
    voiceEnabledRef.current = false;
    speechQueue.current = [];
    isSpeaking.current = false;

    setVoiceEnabled(false);
    window.speechSynthesis.cancel();

  } else {
    window.speechSynthesis.cancel();

    speechQueue.current = [];
    isSpeaking.current = true;

    voiceEnabledRef.current = true;
    setVoiceEnabled(true);

    const testSpeech = new SpeechSynthesisUtterance(
      "Welcome to Krikbuzz Live. Voice commentary is now enabled."
    );

    testSpeech.lang = "en-IN";
    testSpeech.rate = speechRateRef.current;
    testSpeech.volume = speechVolumeRef.current;

    testSpeech.onend = () => {
      isSpeaking.current = false;
      speakNextInQueue();
    };

    testSpeech.onerror = () => {
      isSpeaking.current = false;
      speakNextInQueue();
    };

    window.speechSynthesis.speak(testSpeech);
  }
}


  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Loading live match...
      </main>
    );
  }

  if (error || !match) {
    return (
      <main className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        {error || "Match unavailable"}
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950/95 px-4 py-3 shadow-xl backdrop-blur-lg sm:px-6">
  <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
    <a href="#" className="shrink-0 text-xl font-extrabold tracking-tight text-green-400 sm:text-2xl">
      KRIKBUZZ <span className="text-white">LIVE</span>
    </a>

    <div className="hidden items-center gap-5 text-sm font-semibold text-slate-300 md:flex">
      <a href="#match" className="transition hover:text-green-400">Match</a>
      <a href="#predictions" className="transition hover:text-green-400">Predictions</a>
      <a href="#commentary" className="transition hover:text-green-400">Commentary</a>
      <a href="#leaderboard" className="transition hover:text-green-400">Leaderboard</a>
      <a href="/chat" className="transition hover:text-green-400">Fan Chat</a>
    </div>

    <span
      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${
        match.status === "LIVE"
          ? "border border-green-500/30 bg-green-500/10 text-green-400"
          : match.status === "COMPLETED"
          ? "border border-yellow-500/30 bg-yellow-500/10 text-yellow-400"
          : "border border-blue-500/30 bg-blue-500/10 text-blue-400"
      }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          match.status === "LIVE"
            ? "animate-pulse bg-green-400"
            : match.status === "COMPLETED"
            ? "bg-yellow-400"
            : "bg-blue-400"
        }`}
      />
      {match.status}
    </span>
  </div>

  <div className="mt-3 flex gap-5 overflow-x-auto whitespace-nowrap pb-1 text-xs font-semibold text-slate-300 md:hidden">
    <a href="#match" className="hover:text-green-400">Match</a>
    <a href="#predictions" className="hover:text-green-400">Predictions</a>
    <a href="#commentary" className="hover:text-green-400">Commentary</a>
    <a href="#leaderboard" className="hover:text-green-400">Leaderboard</a>
    <a href="/chat" className="hover:text-green-400">Fan Chat</a>
  </div>
</nav>

      <section id="match" className="mx-auto max-w-5xl scroll-mt-24 px-3 py-4 sm:p-5">
       <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 p-4 shadow-2xl shadow-blue-950/30 sm:p-6">
          <p className="text-slate-400 text-sm mb-5">
            {match.title}
          </p>
          {matchResult && (
  <div className="mb-6 rounded-xl border border-yellow-400/30 bg-gradient-to-r from-yellow-500/20 via-amber-500/10 to-transparent p-5 text-center">
    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-yellow-400">
      Match Finished
    </p>
    <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">
      🏆 {matchResult}
    </h2>
  </div>
)}

        <div className="grid grid-cols-2 gap-3 sm:gap-5">
            <div>
             <div className="flex items-center gap-3">
  <img
    src="https://flagcdn.com/w80/in.png"
    alt="India flag"
    className="h-7 w-10 rounded object-cover shadow"
  />
  <h2 className="text-xl font-semibold">{match.teamA}</h2>
</div>
             <p className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
  {india.runs}/{india.wickets}
</p>
              <p className="text-slate-400 mt-2">
                {india.overs} Overs
              </p>

              <p className="text-xs text-slate-500 mt-1">
                First Innings
              </p>
            </div>

            <div className="text-right">
             <div className="flex items-center justify-end gap-3">
  <h2 className="text-xl font-semibold">{match.teamB}</h2>
  <img
    src="https://flagcdn.com/w80/au.png"
    alt="Australia flag"
    className="h-7 w-10 rounded object-cover shadow"
  />
</div>

              {secondInningsBalls.length > 0 ? (
                <>
                <p className="mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
  {australia.runs}/{australia.wickets}
</p>

                  <p className="text-slate-400 mt-2">
                    {australia.overs} Overs
                  </p>

                  <p className="text-xs text-slate-500 mt-1">
                    Second Innings
                  </p>
                </>
              ) : (
                <p className="text-lg text-slate-400 mt-3">
                  Batting not started
                </p>
              )}
            </div>
          </div>

          <div className="mt-8 border-t border-slate-700 pt-5">
           <div className="flex flex-wrap items-center justify-between gap-2">
            
              <p className="text-green-400 font-semibold">
                {currentInnings === 1
                  ? `${match.teamA} batting`
                  : `${match.teamB} batting`}
              </p>

              <p className="text-sm text-slate-400">
                Innings {currentInnings} of 2
              </p>
            </div>

            {currentInnings === 2 && (
              <div className="mt-4 rounded-xl border border-blue-400/20 bg-gradient-to-r from-blue-950 via-slate-800 to-slate-900 p-5 shadow-lg">
                <p className="text-sm text-slate-400">
                  Target: {target} runs
                </p>

                <p className="text-xl font-bold mt-1">
                  {runsRequired === 0
                    ? "Target achieved!"
                    : `${runsRequired} runs required`}
                </p>
              </div>
            )}

            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-4">
              <div>
                <p className="text-slate-400 text-xs">Current Run Rate</p>
                <p className="text-xl font-bold">
                  {currentStats.runRate}
                </p>
              </div>

              <div>
                <p className="text-slate-400 text-xs">Total Deliveries</p>
                <p className="text-xl font-bold">{balls.length}</p>
              </div>

              <div>
                <p className="text-slate-400 text-xs">Current Overs</p>
                <p className="text-xl font-bold">
                  {currentStats.overs}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-900 p-3 sm:mt-6 sm:p-6">
          <h2 className="text-xl font-bold mb-5">
            Ball by Ball
          </h2>

          <p className="text-sm text-slate-400 mb-3">
            Latest deliveries · Innings {currentInnings}
          </p>

          <div className="flex flex-wrap justify-center gap-2 sm:justify-start sm:gap-3">
           {recentBalls
  .filter((ball) => ball.innings === currentInnings)
  .map((ball) => (
    <div key={ball.id} className="flex flex-col items-center gap-1">
      <div
        title={`Over ${ball.overNumber + 1}.${ball.deliveryInOver}`}
        className={`w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-lg shadow-lg transition-transform hover:scale-110 ${
  ball.isWicket
    ? "animate-bounce ring-4 ring-red-500/30 bg-gradient-to-br from-red-500 to-red-800 text-white shadow-red-900/40"
    : ball.runs === 4
    ? "animate-pulse ring-4 ring-green-400/30 bg-gradient-to-br from-emerald-400 to-green-700 text-white shadow-green-900/40"
    : ball.runs === 6
    ? "animate-bounce ring-4 ring-yellow-400/40 bg-gradient-to-br from-yellow-300 to-amber-600 text-black shadow-amber-900/40"
    : ball.runs === 0
    ? "bg-slate-700 text-slate-200"
    : "bg-gradient-to-br from-blue-500 to-blue-800 text-white"
}`}
      >
        {ball.isWicket ? "W" : ball.runs}
      </div>
      <span className="text-xs text-slate-400">
       {ball.overNumber}.{ball.deliveryInOver}
      </span>
    </div>
  ))}
          </div>

          {currentInningsBalls.length === 0 && (
            <p className="text-slate-400">No deliveries yet.</p>
          )}
        </div>

        {/* AI MATCH COMMENTARY SECTION */}
        <div className="mt-5 rounded-2xl border border-blue-500/20 bg-gradient-to-br from-slate-900 to-blue-950 p-3 shadow-xl sm:mt-6 sm:p-5">
  <div className="flex items-center justify-between gap-3">
    <div>
      <h2 className="text-xl font-bold text-white">
        Live Win Probability
      </h2>
      <p className="mt-1 text-xs text-slate-400">
        Estimated match prediction
      </p>
    </div>
    <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-bold text-green-400">
      ● LIVE
    </span>
  </div>

  {currentInnings === 2 ? (
    <>
      <div className="mt-5 flex items-end justify-between">
        <div>
          <p className="text-sm text-slate-400">{match?.teamB}</p>
          <p className="mt-1 text-4xl font-extrabold text-green-400">
            {currentWinProbability}%
          </p>
        </div>
        <p className="text-sm font-semibold text-slate-300">
          {100 - currentWinProbability}% {match?.teamA}
        </p>
      </div>

      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-4">
        <div
          className="rounded-full bg-gradient-to-r from-green-500 to-emerald-300 transition-all duration-700"
          style={{ width: `${currentWinProbability}%` }}
        />
        <div
          className="bg-gradient-to-r from-blue-500 to-blue-400 transition-all duration-700"
          style={{ width: `${100 - currentWinProbability}%` }}
        />
      </div>

      <div className="mt-5">
        <div className="mb-2 flex justify-between text-xs text-slate-400">
          <span>Probability trend</span>
          <span>Ball by ball</span>
        </div>

        <svg
          viewBox="0 0 600 150"
          className="h-36 w-full"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="probabilityFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22c55e" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#22c55e" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[25, 50, 75].map((value) => (
            <line
              key={value}
              x1="0"
              x2="600"
              y1={150 - value * 1.5}
              y2={150 - value * 1.5}
              stroke="#475569"
              strokeDasharray="5 5"
            />
          ))}

          <polygon
            points={`0,150 ${winProbabilityHistory.probabilities
              .map((value, index, array) => {
                const x =
                  array.length > 1
                    ? (index / (array.length - 1)) * 600
                    : 600;
                return `${x},${150 - value * 1.5}`;
              })
              .join(" ")} 600,150`}
            fill="url(#probabilityFill)"
          />

          <polyline
            points={winProbabilityHistory.probabilities
              .map((value, index, array) => {
                const x =
                  array.length > 1
                    ? (index / (array.length - 1)) * 600
                    : 600;
                return `${x},${150 - value * 1.5}`;
              })
              .join(" ")}
            fill="none"
            stroke="#4ade80"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="flex justify-between text-xs text-slate-500">
          <span>Start of chase</span>
          <span>Current position</span>
        </div>
      </div>
    </>
  ) : (
    <p className="mt-5 text-sm text-slate-400">
      Win probability graph will appear when the second innings begins.
    </p>
  )}
</div>

<div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-xl">
  <div className="mb-5">
    <h2 className="text-xl font-bold text-white">
      Over-by-Over Timeline
    </h2>
    <p className="mt-1 text-sm text-slate-400">
      Innings {currentInnings} · Runs and wickets in each over
    </p>
  </div>

  {overTimeline.length === 0 ? (
    <p className="text-sm text-slate-400">
      The timeline will appear when the first ball is bowled.
    </p>
  ) : (
    <div className="flex w-full gap-3 overflow-x-auto overflow-y-hidden pb-3 snap-x snap-mandatory">
      {overTimeline.map((overBalls) => {
        const overRuns = overBalls.reduce(
          (sum, ball) => sum + ball.runs,
          0
        );

        const overWickets = overBalls.filter(
          (ball) => ball.isWicket
        ).length;

        return (
          <div
            key={overBalls[0].overNumber}
className="min-w-[150px] snap-start rounded-xl border border-slate-700 bg-slate-800 p-3 sm:min-w-40 sm:p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-300">
                Over {overBalls[0].overNumber + 1}
              </span>
              <span className="text-lg font-extrabold text-green-400">
                {overRuns} runs
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {overBalls.map((ball) => (
                <span
                  key={ball.id}
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                    ball.isWicket
                      ? "bg-red-600 text-white"
                      : ball.runs === 6
                      ? "bg-yellow-400 text-black"
                      : ball.runs === 4
                      ? "bg-green-600 text-white"
                      : "bg-slate-700 text-slate-200"
                  }`}
                >
                  {ball.isWicket ? "W" : ball.runs}
                </span>
              ))}
            </div>

            <p className="mt-3 text-xs text-slate-400">
              {overWickets} wicket{overWickets !== 1 ? "s" : ""}
            </p>
          </div>
        );
      })}
    </div>
  )}
</div>
       <div id="commentary" className="scroll-mt-24 bg-slate-900 rounded-2xl p-6 mt-6 border border-green-800">
          <div className="flex justify-between items-center mb-5">
            <div>
              <h2 className="text-xl font-bold text-green-400">
                AI Match Commentary
              </h2>

              <p className="text-sm text-slate-400 mt-1">
                Live AI-generated ball-by-ball commentary
              </p>
            </div>

            <span className="text-xs text-green-400">
              ● LIVE AI
            </span>
          </div>

          <div className="mb-5 rounded-xl bg-slate-800 border border-slate-700 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-white">Voice Commentary</p>
                <p className="text-xs text-slate-400 mt-1">
                  {voiceSupported
                    ? voiceEnabled
                      ? "Voice is on. New AI commentary will be spoken."
                      : "Voice is off. Turn it on to hear new commentary."
                    : "Voice commentary is not supported by this browser."}
                </p>
              </div>

              <button
                type="button"
                onClick={handleVoiceToggle}
                disabled={!voiceSupported}
                aria-pressed={voiceEnabled}
                className={`rounded-lg px-4 py-2 font-semibold transition disabled:opacity-40 ${
                  voiceEnabled
                    ? "bg-red-600 hover:bg-red-500"
                    : "bg-green-600 hover:bg-green-500"
                }`}
              >
                {voiceEnabled ? "Turn Voice Off" : "Turn Voice On"}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 mt-4">
              <label className="block text-sm text-slate-300">
                <span className="flex justify-between mb-2">
                  <span>Speech speed</span>
                  <span>{speechRate.toFixed(1)}x</span>
                </span>
                <input
                  type="range"
                  min="0.7"
                  max="1.3"
                  step="0.1"
                  value={speechRate}
                  onChange={(e) => setSpeechRate(Number(e.target.value))}
                  disabled={!voiceSupported}
                  className="w-full accent-green-500"
                />
              </label>

              <label className="block text-sm text-slate-300">
                <span className="flex justify-between mb-2">
                  <span>Volume</span>
                  <span>{Math.round(speechVolume * 100)}%</span>
                </span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={speechVolume}
                  onChange={(e) => setSpeechVolume(Number(e.target.value))}
                  disabled={!voiceSupported}
                  className="w-full accent-green-500"
                />
              </label>
            </div>
          </div>

          {latestCommentaries.length === 0 ? (
            <div className="bg-slate-800 rounded-xl p-5 text-center">
              <p className="text-slate-300">
                Waiting for AI commentary...
              </p>

              <p className="text-xs text-slate-500 mt-2">
                Commentary will appear after the next delivery.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {latestCommentaries.map((item) => (
                <div
                  key={item.seq}
                  className="bg-slate-800 rounded-xl p-4 border border-slate-700"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-green-400 text-sm font-semibold">
                      Over commentary
                    </span>

                    <span className="text-xs text-slate-500">
                      Ball #{item.seq}
                    </span>
                  </div>

                  <p className="text-slate-200 leading-relaxed">
                    {item.commentary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

{/* AI INNINGS SUMMARY */}
<div className="bg-slate-900 rounded-2xl p-6 mt-6 border border-purple-800">
  <div className="flex justify-between items-center mb-5">
    <div>
      <h2 className="text-xl font-bold text-purple-400">
        AI Innings Summary
      </h2>
      <p className="text-sm text-slate-400 mt-1">
        AI-powered analysis of completed innings
      </p>
    </div>

    <span className="text-xs text-purple-400">
      ● GEMINI AI
    </span>
  </div>

  {summaryLoading && inningsSummaries.length === 0 && (
    <p className="text-slate-400">Loading summaries...</p>
  )}

  {summaryError && (
    <p className="text-red-400 text-sm">{summaryError}</p>
  )}

  {!token && (
    <p className="text-slate-400">
      Log in to view AI innings summaries.
    </p>
  )}

  {token && inningsSummaries.length === 0 && !summaryLoading && (
    <div className="bg-slate-800 rounded-xl p-5 text-center">
      <p className="text-slate-300">
        No innings summaries available yet.
      </p>
      <p className="text-xs text-slate-500 mt-2">
        An AI summary will appear when an innings finishes.
      </p>
    </div>
  )}

  <div className="space-y-5">
    {inningsSummaries.map((item) => (
      <div
        key={item.id}
className="min-w-0 rounded-xl border border-slate-700 bg-slate-800 p-3 sm:p-5"
      >
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h3 className="text-lg font-bold text-purple-300">
            {item.team} - {item.innings === 1 ? "First" : "Second"} Innings
          </h3>

          <span className="text-xs text-green-400">
            AI SUMMARY
          </span>
        </div>

      <p className="mt-4 text-2xl font-bold sm:text-3xl">
          {item.totalRuns}/{item.wickets}
        </p>

        <p className="text-sm text-slate-400 mt-1">
          {Math.floor(item.legalBalls / 6)}.
          {item.legalBalls % 6} Overs
          {" · "}Run Rate: {item.runRate.toFixed(2)}
        </p>

        <div className="mt-5">
          <h4 className="font-semibold text-purple-300 mb-2">
            Match Analysis
          </h4>

          <p className="text-slate-300 leading-relaxed">
            {item.summary}
          </p>
        </div>

        <div className="mt-5">
          <h4 className="font-semibold text-purple-300 mb-3">
            Key Moments
          </h4>

          <ul className="space-y-2">
            {item.keyMoments.map((moment, index) => (
              <li
                key={index}
              className="flex min-w-0 gap-2 text-sm text-slate-300 sm:gap-3"
              >
                <span className="text-purple-400">●</span>
                {moment}
              </li>
            ))}
          </ul>
        </div>
      </div>
    ))}
  </div>
</div>


      <div id="predictions" className="mt-5 scroll-mt-24 rounded-2xl border border-green-800 bg-slate-900 p-4 sm:mt-6 sm:p-6">
          <h2 className="text-2xl font-bold text-green-400">
            Predict the Next Over
          </h2>

          <p className="text-slate-400 mt-2">
            Guess how many runs will be scored in the next over.
          </p>

          <div className="mt-5 bg-slate-800 rounded-xl p-4">
            <p className="text-sm text-slate-400">
              Your prediction is for
            </p>

            <p className="text-2xl font-bold mt-1">
              Innings {currentInnings} · Over {nextOver + 1}
            </p>
          </div>

          {!token ? (
  <form
    onSubmit={isRegistering ? handleRegister : handleLogin}
    className="mt-5 space-y-4"
  >
    <h3 className="font-semibold text-lg">
      {isRegistering ? "Create Your Account" : "Login to Predict"}
    </h3>

    {isRegistering && (
      <input
        type="text"
        placeholder="Full name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-green-500"
      />
    )}

    <input
      type="email"
      placeholder="Email address"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      required
      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-green-500"
    />

    <input
      type="password"
      placeholder="Password (minimum 8 characters)"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      minLength={8}
      required
      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-green-500"
    />

    <button
      type="submit"
      className="w-full bg-green-600 hover:bg-green-500 rounded-lg p-3 font-bold"
    >
      {isRegistering ? "Create Account" : "Login"}
    </button>

    <p className="text-center text-sm text-slate-400">
      {isRegistering
        ? "Already have an account?"
        : "Don't have an account?"}

      <button
        type="button"
        onClick={() => {
          setIsRegistering(!isRegistering);
          setLoginMessage("");
          setPassword("");
        }}
        className="ml-2 text-green-400 hover:text-green-300 font-semibold"
      >
        {isRegistering ? "Login" : "Register"}
      </button>
    </p>
  </form>
) : (
  <div className="mt-5">
    <div className="flex justify-between items-center">
      <p className="text-green-400 font-semibold">
        You are logged in
      </p>

      <button
        onClick={handleLogout}
        className="text-sm text-red-400 hover:text-red-300"
      >
        Logout
      </button>
    </div>

    <h3 className="font-semibold mt-5 mb-3">
      Select your prediction
    </h3>
<div className="grid grid-cols-3 gap-2 sm:gap-3">
    
      {(["0-5", "6-10", "11+"] as PredictionBucket[]).map(
        (bucket) => (
          <button
            key={bucket}
            onClick={() => setSelectedBucket(bucket)}
            disabled={!canPredict || submitting}
   className={`rounded-xl p-3 text-sm font-bold border sm:p-4 sm:text-base ${
              selectedBucket === bucket
                ? "bg-green-600 border-green-400"
                : "bg-slate-800 border-slate-700 hover:border-green-500"
            } disabled:opacity-40`}
          >
            {bucket}
          </button>
        )
      )}
    </div>

    <button
      onClick={handlePrediction}
      disabled={!canPredict || submitting}
      className="w-full mt-5 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-400 rounded-lg p-3 font-bold"
    >
      {submitting ? "Submitting..." : "Submit Prediction"}
    </button>
  </div>
)}

          {predictionMessage && (
            <p className="mt-4 text-sm text-green-400" aria-live="polite">
              {predictionMessage}
            </p>
          )}

          {loginMessage && (
            <p className="mt-3 text-sm text-slate-300" aria-live="polite">
              {loginMessage}
            </p>
          )}

          {!canPredict && (
            <p className="mt-4 text-sm text-yellow-400">
              This innings is completed or predictions are unavailable.
            </p>
          )}
        </div>

       <div id="leaderboard" className="relative mt-6 scroll-mt-24 overflow-hidden rounded-2xl border border-yellow-500/20 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950 p-3 shadow-xl sm:p-6">
  <div className="mb-6 flex items-center justify-between">
    <div>
      <h2 className="text-2xl font-extrabold text-yellow-400">
        🏆 Live Leaderboard
      </h2>
      <p className="mt-1 text-sm text-slate-400">
        Top prediction players
      </p>
    </div>
    <span className="rounded-full border border-green-500/30 bg-green-500/10 px-3 py-2 text-xs font-bold text-green-400">
      ● LIVE
    </span>
  </div>

  {leaderboardLoading ? (
    <p className="text-slate-400">Loading leaderboard...</p>
  ) : leaderboard.length === 0 ? (
    <p className="text-slate-400">
      No players have scored points yet.
    </p>
  ) : (
    <div className="space-y-3">
      {[...leaderboard]
        .sort((a, b) => b.points - a.points)
        .map((player, index) => {
          const colors = [
            "from-yellow-300 to-amber-600 text-black",
            "from-slate-300 to-slate-500 text-black",
            "from-orange-400 to-orange-700 text-white",
          ];

          const initials = player.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <div
              key={`${player.name}-${index}`}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 transition-all hover:scale-[1.01] ${
                index < 3
                  ? "border-yellow-500/20 bg-slate-800/90"
                  : "border-slate-700 bg-slate-800/60"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="w-8 shrink-0 text-center text-lg font-extrabold text-slate-400">
                  #{index + 1}
                </span>

                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-extrabold shadow-lg ${
                    colors[index] || "from-blue-500 to-indigo-700 text-white"
                  }`}
                >
                  {initials}
                </div>

                <div className="min-w-0">
                  <p className="truncate font-bold text-white">
                    {player.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {index === 0
                      ? "Champion"
                      : index === 1
                      ? "Runner-up"
                      : index === 2
                      ? "Third place"
                      : "Top predictor"}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-xl font-extrabold text-green-400">
                  {player.points}
                </p>
                <p className="text-xs text-slate-400">POINTS</p>
              </div>
            </div>
          );
        })}
    </div>
  )}
</div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:mt-6 sm:gap-5 md:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-green-800 bg-slate-900 p-4 sm:p-6">
  <div className="flex justify-between items-center">
    <h3 className="font-bold text-xl text-green-400">
      AI Match Assistant
    </h3>

    <span className="text-xs text-green-400">
      ● GEMINI AI
    </span>
  </div>

  <p className="text-slate-400 text-sm mt-2">
    Ask anything about the ongoing India vs Australia match.
  </p>

  {!token ? (
    <div className="mt-5 bg-slate-800 rounded-xl p-4">
      <p className="text-slate-300">
        Please log in using the prediction section to access the AI Match Assistant.
      </p>
    </div>
  ) : (
    <>
      <div className="mt-5 space-y-2">
        <p className="text-sm text-slate-400">
          Try asking:
        </p>

        {[
          "What is the current score and run rate?",
          "How many runs does Australia need?",
          "How many wickets have fallen?",
          "Explain the current match situation.",
        ].map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => {
              setAskQuestion(question);
              setAskAnswer("");
              setAskError("");
            }}
            className="block w-full text-left text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg p-3 transition"
          >
            {question}
          </button>
        ))}
      </div>

      <form onSubmit={handleAskAI} className="mt-5">
        <label
          htmlFor="ask-question"
          className="block text-sm text-slate-300 mb-2"
        >
          Your question
        </label>

        <textarea
          id="ask-question"
          value={askQuestion}
          onChange={(e) => setAskQuestion(e.target.value)}
          placeholder="Ask about the live match..."
          maxLength={500}
          rows={3}
          disabled={asking}
          className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 outline-none focus:border-green-500 resize-none disabled:opacity-50"
        />

        <p className="text-xs text-slate-500 text-right mt-1">
          {askQuestion.length}/500
        </p>

        <button
          type="submit"
          disabled={asking || !askQuestion.trim()}
          className="w-full mt-3 bg-green-600 hover:bg-green-500 disabled:bg-slate-700 disabled:text-slate-400 rounded-lg p-3 font-bold transition"
        >
          {asking ? "Thinking..." : "Ask AI"}
        </button>
      </form>

      {askError && (
        <div
          role="alert"
          className="mt-4 bg-red-950 border border-red-800 rounded-lg p-4 text-sm text-red-300"
        >
          {askError}
        </div>
      )}

      {askAnswer && (
        <div
          aria-live="polite"
          className="mt-5 bg-slate-800 border border-green-700 rounded-xl p-4"
        >
          <h4 className="font-bold text-green-400 mb-3">
            AI Assistant's Answer
          </h4>

          <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
            {askAnswer}
          </p>
        </div>
      )}
    </>
  )}
</div>
          <a
            href="/chat"
            className="bg-slate-900 border border-slate-800 rounded-xl p-6 hover:border-green-500 transition"
          >
            <h3 className="font-bold text-lg">Fan Chat</h3>
            <p className="text-slate-400 text-sm mt-2">
              Join the live cricket discussion →
            </p>
          </a>
        </div>
      </section>
    </main>
  );
}
