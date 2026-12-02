import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { openPath } from "@tauri-apps/plugin-opener";
import "./App.css";
import { checkHealth, runIndex, sendChatMessage, startNewSession, type ChatResponse, type HealthStatus } from "./api";
import { GraphView } from "./components/GraphView";
import { OrganizeResults, SearchResults, WorkspaceResults } from "./components/Results";
import { WorkspacePanel } from "./components/WorkspacePanel";
import { PrivacyPanel } from "./components/PrivacyPanel";
import { errorText, openAll } from "./openFile";

type View = "chat" | "graph" | "workspaces" | "privacy";

const TABS: { id: View; label: string }[] = [
  { id: "chat", label: "Chat" },
  { id: "graph", label: "Knowledge graph" },
  { id: "workspaces", label: "Workspaces" },
  { id: "privacy", label: "Privacy" },
];

interface HistoryEntry {
  role: "user" | "assistant";
  response?: ChatResponse;
  text?: string;
}

const THEME_KEY = "dreamos.theme";

function App() {
  const [lightMode, setLightMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "light";
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    const theme = lightMode ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Storage can be disabled. The preference still applies to this window.
    }
  }, [lightMode]);

  function toggleTheme() {
    const switchMode = () => setLightMode(current => !current);
    // Capture both painted themes so even gradients and SVG colors fade together.
    if (document.startViewTransition && window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
      document.startViewTransition(() => flushSync(switchMode));
    } else {
      switchMode();
    }
  }

  const [view, setView] = useState<View>("chat");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const backendUp = health === null ? null : health.up;
  // Preflight: the backend can be up while Ollama is down or its models were never pulled.
  const modelProblem = health?.up
    ? !health.ollamaReachable
      ? "Ollama is not reachable. Start the Ollama app, then reload."
      : health.missingModels.length > 0
        ? `Missing Ollama model${health.missingModels.length > 1 ? "s" : ""}: ${health.missingModels.join(", ")}. Run: ollama pull ${health.missingModels[0]}`
        : ""
    : "";
  const [indexErrors, setIndexErrors] = useState<Record<string, string>>({});
  const [indexStatus, setIndexStatus] = useState<string>("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    checkHealth().then(setHealth);
    const interval = setInterval(() => checkHealth().then(setHealth), 10000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [history, view]);

  function addAssistantError(err: unknown, prefix = "") {
    setHistory((prev) => [...prev, { role: "assistant", text: `${prefix}${errorText(err)}` }]);
  }

  async function handleSend() {
    const trimmed = message.trim();
    if (!trimmed || loading) return;
    setMessage("");
    setHistory((prev) => [...prev, { role: "user", text: trimmed }]);
    setLoading(true);
    try {
      const response = await sendChatMessage(trimmed);
      setHistory((prev) => [...prev, { role: "assistant", response }]);
      try {
        if (response.intent === "open" && response.open_path) {
          await openPath(response.open_path);
        }
        if (response.open_paths.length > 0) {
          await openAll(response.open_paths);
        }
      } catch (err) {
        addAssistantError(err, "Couldn't open the file: ");
      }
    } catch (err) {
      addAssistantError(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleNewChat() {
    await startNewSession();
    setHistory([]);
  }

  async function handleReindex() {
    setIndexErrors({});
    setIndexStatus("Indexing...");
    try {
      const result = await runIndex();
      setIndexErrors(result.errors);
      const graph = result.graph_edges === null ? "" : `, ${result.graph_edges} graph links`;
      const pruned = result.pruned && result.pruned.length > 0 ? `, removed ${result.pruned.length} deleted` : "";
      setIndexStatus(
        `Indexed ${result.indexed.length}, skipped ${result.skipped_unchanged.length}, errors ${
          Object.keys(result.errors).length
        }${pruned}${graph}`
      );
    } catch (err) {
      setIndexStatus(errorText(err));
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">◆</span> DreamOS
        </div>
        <nav className="tabs">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${view === tab.id ? "tab-active" : ""}`}
              aria-current={view === tab.id ? "page" : undefined}
              onClick={() => setView(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="topbar-actions">
          <button
            type="button"
            className="btn-small theme-toggle"
            aria-label="Light mode"
            aria-pressed={lightMode}
            title={lightMode ? "Switch to dark mode" : "Switch to light mode"}
            onClick={toggleTheme}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {lightMode ? (
                <path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.5 8.5 0 1 0 20.5 14Z" />
              ) : (
                <>
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
                </>
              )}
            </svg>
          </button>
          <span className={`health-dot ${backendUp ? "health-up" : "health-down"}`} />
          <span className="health-label">{backendUp === null ? "checking..." : backendUp ? "backend online" : "backend offline"}</span>
          <button className="btn-small" onClick={handleReindex}>
            Reindex vault
          </button>
          {indexStatus && <span className="index-status" role="status">{indexStatus}</span>}
        </div>
      </header>

      {Object.keys(indexErrors).length > 0 && (
        <details>
          <summary>Files that could not be indexed ({Object.keys(indexErrors).length})</summary>
          <ul>{Object.entries(indexErrors).map(([path, reason]) => <li key={path}><strong>{path}</strong> — {reason}</li>)}</ul>
        </details>
      )}

      {modelProblem && <div className="model-banner" role="alert">{modelProblem}</div>}

      {view === "graph" && (
        <div className="view-scroll">
          <GraphView lightMode={lightMode} />
        </div>
      )}

      {view === "workspaces" && (
        <div className="view-scroll">
          <WorkspacePanel />
        </div>
      )}

      {view === "privacy" && (
        <div className="view-scroll">
          <PrivacyPanel />
        </div>
      )}

      {view === "chat" && (
        <>
          <div className="chat-scroll" ref={scrollRef}>
            {history.length === 0 && (
              <div className="empty-state">
                <p>Describe what you're looking for, or ask DreamOS to organize your files.</p>
                <p className="empty-hint">
                  Try: "find my invoices", then "open the second one" - or "what's related to my
                  resume", "suggest some workspaces"
                </p>
              </div>
            )}
            {history.map((entry, i) => (
              <div className={`bubble bubble-${entry.role}`} key={i}>
                {entry.role === "user" ? (
                  <div className="bubble-text">{entry.text}</div>
                ) : entry.response ? (
                  <>
                    <div className="bubble-text">{entry.response.message}</div>
                    <SearchResults response={entry.response} />
                    <OrganizeResults response={entry.response} />
                    <WorkspaceResults response={entry.response} />
                  </>
                ) : (
                  <div className="bubble-text bubble-error">{entry.text}</div>
                )}
              </div>
            ))}
            {loading && <div className="bubble bubble-assistant bubble-loading">thinking...</div>}
          </div>

          <form
            className="composer"
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
          >
            <input
              value={message}
              onChange={(e) => setMessage(e.currentTarget.value)}
              aria-label="Message to DreamOS"
              placeholder="Ask DreamOS to find, open, relate, or organize something..."
              disabled={loading}
            />
            <button type="submit" disabled={loading || !message.trim()}>
              Send
            </button>
            <button type="button" className="composer-secondary" onClick={handleNewChat} disabled={loading}>
              New chat
            </button>
          </form>
        </>
      )}
    </main>
  );
}

export default App;
