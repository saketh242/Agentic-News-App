import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { useSpeechRecognition } from "./hooks/useSpeechRecognition";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const CATEGORIES = [
  { id: "general", label: "General", icon: "◈" },
  { id: "world", label: "World", icon: "◎" },
  { id: "nation", label: "Nation", icon: "▣" },
  { id: "business", label: "Business", icon: "◆" },
  { id: "technology", label: "Tech", icon: "⬡" },
  { id: "entertainment", label: "Entertainment", icon: "✦" },
  { id: "sports", label: "Sports", icon: "⚑" },
  { id: "science", label: "Science", icon: "✧" },
  { id: "health", label: "Health", icon: "♡" },
] as const;

const SUGGESTIONS = [
  "Top science headlines today",
  "Latest news on artificial intelligence",
  "Trending sports news in the USA",
  "Business headlines in the US",
];

function categoryQuery(category: string) {
  return `Find top news in ${category}`;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    if (typeof window === "undefined") return "dark";
    const stored = window.localStorage.getItem("theme");
    if (stored === "light" || stored === "dark") return stored;
    return window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
  });
  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("theme", theme);
  }, [theme]);

  const toggleTheme = () =>
    setTheme((current) => (current === "dark" ? "light" : "dark"));

  const setTranscript = useCallback((text: string) => {
    setInput(text);
    setActiveCategory(null);
  }, []);

  const {
    isListening,
    isSupported,
    speechError,
    clearSpeechError,
    startListening,
    stopListening,
  } = useSpeechRecognition(setTranscript);

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      feedRef.current?.scrollTo({
        top: feedRef.current.scrollHeight,
        behavior: "smooth",
      });
    });
  };

  const fillCategory = (categoryId: string) => {
    const query = categoryQuery(categoryId);
    setInput(query);
    setActiveCategory(categoryId);
    clearSpeechError();
    setError(null);
    inputRef.current?.focus();
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLoading(true);
    setInput("");
    setActiveCategory(null);

    const userMsg: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    scrollToBottom();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.detail || "Something went wrong");
      }

      const assistantMsg: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        content: data.response,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleMic = () => {
    clearSpeechError();
    if (isListening) stopListening();
    else startListening(input);
  };

  return (
    <div className="app">
      <div className="mesh" aria-hidden />
      <div className="grid-overlay" aria-hidden />
      <div className="glow glow-a" aria-hidden />
      <div className="glow glow-b" aria-hidden />
      <div className="glow glow-c" aria-hidden />

      <header className="header">
        <div className="brand">
          <BrandMark />
          <div>
            <h1>Agentic News</h1>
            <p>AI reporters fetch live headlines for you</p>
          </div>
        </div>
        <div className="header-meta">
          <span className="live-dot" aria-hidden />
          <span className="pill">Live · GNews + GPT-4o</span>
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      <main className="layout">
        <section className="chat-panel">
          <div className="panel-shine" aria-hidden />
          <div className="feed" ref={feedRef}>
            {messages.length === 0 && !loading && (
              <div className="empty">
                <p className="empty-kicker">Your AI newsroom</p>
                <h2>What do you want to know?</h2>
                <p>
                  Pick a category on the right, tap a suggestion, or type your
                  own question. Hit the mic to speak.
                </p>
                <div className="chips">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="chip"
                      onClick={() => sendMessage(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <article
                key={msg.id}
                className={`bubble ${msg.role === "user" ? "user" : "assistant"}`}
              >
                <span className="bubble-label">
                  {msg.role === "user" ? "You" : "News Desk"}
                </span>
                <div className="bubble-body">
                  {msg.content.split("\n").map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
              </article>
            ))}

            {loading && (
              <article className="bubble assistant loading-bubble">
                <span className="bubble-label">News Desk</span>
                <div className="typing">
                  <span />
                  <span />
                  <span />
                </div>
              </article>
            )}
          </div>

          {error && <p className="error-banner">{error}</p>}
          {speechError && (
            <p className="error-banner speech-error">{speechError}</p>
          )}
          {isListening && (
            <p className="listening-hint">Listening… speak your question</p>
          )}

          <form className="composer" onSubmit={handleSubmit}>
            <div className="input-wrap">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => {
                  clearSpeechError();
                  setInput(e.target.value);
                  setActiveCategory(null);
                }}
                placeholder="Ask: top technology news, or news about climate..."
                rows={2}
                disabled={loading}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
              />
              <button
                type="button"
                className={`mic ${isListening ? "active" : ""}`}
                onClick={handleMic}
                disabled={loading}
                title={
                  !isSupported
                    ? "Voice input needs Chrome or Edge"
                    : isListening
                      ? "Stop listening"
                      : "Speak your question"
                }
                aria-label={
                  isListening ? "Stop listening" : "Start voice input"
                }
              >
                <MicIcon listening={isListening} />
              </button>
            </div>
            <button
              type="submit"
              className="send"
              disabled={loading || !input.trim()}
            >
              <span>{loading ? "Fetching…" : "Get briefing"}</span>
              {!loading && <SendIcon />}
            </button>
          </form>
        </section>

        <aside className="sidebar">
          <div className="sidebar-block">
            <h3>Browse categories</h3>
            <p className="sidebar-hint">
              Click a category to fill your query, then press Get briefing.
            </p>
            <div className="category-grid">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`category-card ${activeCategory === cat.id ? "active" : ""}`}
                  data-category={cat.id}
                  onClick={() => fillCategory(cat.id)}
                  disabled={loading}
                >
                  <span className="category-icon" aria-hidden>
                    {cat.icon}
                  </span>
                  <span className="category-label">{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="sidebar-block steps">
            <h3>How it works</h3>
            <ol>
              <li>
                <strong>Reporter</strong> picks the right GNews tool for your
                query.
              </li>
              <li>
                <strong>Reader</strong> turns raw articles into a headline-style
                briefing.
              </li>
              <li>You only see the final briefing — not agent chatter.</li>
            </ol>
          </div>
        </aside>
      </main>
    </div>
  );
}

function MicIcon({ listening }: { listening: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.8"
        fill={listening ? "currentColor" : "none"}
      />
      <path
        d="M5 11a7 7 0 0 0 14 0"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M12 18v3M8 21h8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden>
      <span className="brand-pulse" />
      <svg viewBox="0 0 48 48" aria-hidden focusable="false">
        <defs>
          <linearGradient
            id="brandGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="rgba(255,94,58,0.95)" />
            <stop offset="100%" stopColor="rgba(46,232,214,0.95)" />
          </linearGradient>
        </defs>
        <rect
          x="6"
          y="10"
          width="36"
          height="28"
          rx="10"
          fill="url(#brandGradient)"
          opacity="0.18"
        />
        <path
          d="M16 18h16"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.95"
        />
        <path
          d="M16 24h12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
        />
        <path
          d="M16 30h10"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path
          d="M30 16l8 8-8 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.9"
        />
      </svg>
    </span>
  );
}

function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 12h12M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M12 1v2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12 21v2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M4.22 4.22l1.42 1.42"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M18.36 18.36l1.42 1.42"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M1 12h2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M21 12h2"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M4.22 19.78l1.42-1.42"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M18.36 5.64l1.42-1.42"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}
