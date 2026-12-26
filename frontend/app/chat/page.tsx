
"use client";

import { useEffect, useRef, useState } from "react";

interface ChatMessage {
  id: string;
  text: string;
  createdAt: string;
  user: {
    name: string;
  };
  userId: string;
}

export default function ChatPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const savedToken = localStorage.getItem("krikbuzz_token");

    if (!savedToken) {
      setError("Please log in from the home page first.");
      setLoading(false);
      return;
    }

    setToken(savedToken);

    let active = true;

    const loadChat = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/matches/demo/chat",
          {
            headers: {
              Authorization: `Bearer ${savedToken}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load chat history.");
        }

        const data = await response.json();

        if (active) {
          setMessages(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Something went wrong."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const socket = new WebSocket(
      "ws://localhost:5000/ws?matchId=demo&since=0"
    );

    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "chat" && active) {
        setMessages((previous) => {
          if (previous.some((message) => message.id === data.message.id)) {
            return previous;
          }

          return [...previous, data.message];
        });
      }
    };

    loadChat();

    return () => {
      active = false;
      socket.close();
      socketRef.current = null;
    };
  }, []);

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!text.trim() || !token || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/matches/demo/chat",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ text: text.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send message.");
      }

      setMessages((previous) => {
        if (previous.some((message) => message.id === data.chat.id)) {
          return previous;
        }

        return [...previous, data.chat];
      });

      setText("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to send message."
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900 px-5 py-4">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <a href="/" className="text-xl font-bold text-green-400">
            KRIKBUZZ LIVE
          </a>
          <a href="/" className="text-sm text-slate-300 hover:text-white">
            Back to Scoreboard
          </a>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Fan Chat</h1>
          <p className="mt-2 text-slate-400">
            Discuss the live match with other cricket fans.
          </p>
        </div>

        <div className="flex h-[65vh] flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-green-400"></span>
              <span className="font-semibold">India vs Australia</span>
              <span className="ml-auto text-xs text-green-400">Fan Chat</span>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {loading && (
              <p className="text-center text-slate-400">
                Loading messages...
              </p>
            )}

            {!loading && messages.length === 0 && (
              <p className="pt-10 text-center text-slate-400">
                No messages yet. Start the conversation!
              </p>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className="rounded-xl bg-slate-800 p-3"
              >
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="font-semibold text-green-400">
                    {message.user.name}
                  </span>
                  <span className="text-xs text-slate-500">
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="break-words text-sm text-slate-200">
                  {message.text}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={sendMessage} className="border-t border-slate-800 p-4">
            <div className="flex gap-2">
              <input
                value={text}
                onChange={(event) => setText(event.target.value)}
                maxLength={500}
                placeholder="Share your thoughts..."
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-800 px-4 py-3 text-sm outline-none focus:border-green-400"
              />
              <button
                type="submit"
                disabled={!text.trim() || sending || !token}
                className="rounded-xl bg-green-500 px-5 py-3 font-semibold text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </div>
            <div className="mt-2 flex justify-between text-xs text-slate-500">
              <span>Maximum 500 characters</span>
              <span>{text.length}/500</span>
            </div>
          </form>
        </div>

        {error && (
          <p className="mt-4 rounded-lg bg-red-950 p-3 text-sm text-red-300">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
