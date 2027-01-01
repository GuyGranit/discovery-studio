"use client";

import { useEffect, useState } from "react";
import { interpretMessageResponse } from "@/lib/session-client";

interface Turn {
  role: "customer" | "agent";
  text: string;
}

interface PassSummary {
  state: string;
  sessionsRemaining: number;
  tokenBudgetRemaining: number;
}

/**
 * Plain-language fallbacks for when a fetch itself fails (network drop) or
 * the server errors out before it can return the JSON shape these calls
 * expect (Prompt 564) -- previously these three calls had no .catch/try, so
 * a failure here left the customer stuck on "Starting your session…"
 * forever, or silently dropped a sent/ended action with no message at all.
 */
const STARTUP_ERROR_MESSAGE = "Something went wrong starting your session. Please reload this page to try again.";
const SEND_ERROR_MESSAGE = "Something went wrong sending that message. Please try again.";
const END_ERROR_MESSAGE = "Something went wrong ending your session. Please try again.";

export function SessionClient({ token }: { token: string }) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [ended, setEnded] = useState<{ tokensUsed: number; costUsd: number; specMarkdown: string } | null>(null);
  const [pass, setPass] = useState<PassSummary | null>(null);
  const [coveragePercent, setCoveragePercent] = useState(0);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/session/start", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then((res) => res.json())
      .then((body) => {
        if (cancelled) return;
        if (!body.ok) {
          setBlocked(body.message ?? "This session can't start right now.");
          return;
        }
        setSessionId(body.sessionId);
        setPass(body.pass);
      })
      .catch(() => {
        if (!cancelled) setBlocked(STARTUP_ERROR_MESSAGE);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function sendMessage() {
    if (!sessionId || !draft.trim()) return;
    const text = draft.trim();
    setDraft("");
    setTurns((t) => [...t, { role: "customer", text }]);
    try {
      const res = await fetch("/api/session/message", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId, text }),
      });
      const body = await res.json();
      const result = interpretMessageResponse(body);
      if (!result.ok) {
        setSendError(result.error ?? SEND_ERROR_MESSAGE);
        return;
      }
      setSendError(null);
      if (result.reply) {
        setTurns((t) => [...t, { role: "agent", text: result.reply as string }]);
      }
      if (typeof result.coveragePercent === "number") {
        setCoveragePercent(result.coveragePercent);
      }
    } catch {
      setSendError(SEND_ERROR_MESSAGE);
    }
  }

  async function endSession() {
    if (!sessionId) return;
    try {
      const res = await fetch("/api/session/end", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });
      const body = await res.json();
      if (!res.ok || body.error || typeof body.tokensUsed !== "number" || typeof body.costUsd !== "number") {
        setSendError(END_ERROR_MESSAGE);
        return;
      }
      setSendError(null);
      setEnded({ tokensUsed: body.tokensUsed, costUsd: body.costUsd, specMarkdown: body.specMarkdown ?? "" });
      setPass(body.pass);
    } catch {
      setSendError(END_ERROR_MESSAGE);
    }
  }

  if (blocked) {
    return (
      <div className="session-shell">
        <h1>Discovery session</h1>
        <p role="alert">{blocked}</p>
      </div>
    );
  }

  if (ended) {
    return (
      <div className="session-shell">
        <h1>Discovery session</h1>
        <section>
          <h2>Session ended</h2>
          <p>
            Tokens used: {ended.tokensUsed}. Cost: ${ended.costUsd.toFixed(4)}.
          </p>
          <p>
            Pass state: {pass?.state}. Sessions remaining: {pass?.sessionsRemaining}. Token budget remaining:{" "}
            {pass?.tokenBudgetRemaining}.
          </p>
          <p className="hint">
            {pass && pass.sessionsRemaining > 0
              ? "You can open this same link again to start another session."
              : "This pass has no sessions left."}
          </p>
        </section>
        <section>
          <h2>Your discovery spec</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{ended.specMarkdown}</pre>
          <a href={`/api/session/spec?sessionId=${sessionId}`} download>
            Download spec
          </a>
        </section>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="session-shell">
        <h1>Discovery session</h1>
        <p>Starting your session…</p>
      </div>
    );
  }

  return (
    <div className="session-shell">
      <h1>Discovery session</h1>
      <p className="hint">Describe what you need below and send it. Click &ldquo;End session&rdquo; when you&apos;re done — that&apos;s the only way to end it.</p>

      <div className="coverage">
        <span>Spec coverage: {coveragePercent}%</span>
        <span className="coverage-track">
          <span className="coverage-fill" style={{ width: `${coveragePercent}%` }} />
        </span>
      </div>

      <ul className="turns">
        {turns.map((turn, i) => (
          <li key={i} className={turn.role === "customer" ? "turn turn-customer" : "turn turn-agent"}>
            <span className="turn-role">{turn.role}</span>
            {turn.text}
          </li>
        ))}
      </ul>

      <div className="composer">
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type your answer…"
          aria-label="Your answer"
        />
        <div className="composer-actions">
          <button type="button" onClick={sendMessage}>
            Send
          </button>
          <button type="button" onClick={endSession} className="secondary">
            End session
          </button>
        </div>
      </div>
      {sendError && <p role="alert">{sendError}</p>}
    </div>
  );
}
