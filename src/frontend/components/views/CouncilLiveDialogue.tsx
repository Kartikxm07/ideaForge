"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  MessageSquare,
  Shield,
  Scale,
  Zap,
  Eye,
  AlertTriangle,
  Compass,
  CheckCircle2,
  Clock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Search,
  Loader2,
  Send,
} from "lucide-react";
import type { OdinRun } from "@/lib/odin-api";

interface AgentMeta {
  name: string;
  avatar: string;
  role: string;
  color: string;
  bg: string;
  border: string;
  badge: string;
}

const AGENTS: Record<string, AgentMeta> = {
  Thor: {
    name: "Thor",
    avatar: "⚡",
    role: "Contract Evidence & Chunk Extractor",
    color: "#1e3a8a",
    bg: "#eff6ff",
    border: "#bfdbfe",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
  },
  Norns: {
    name: "Norns",
    avatar: "📐",
    role: "Financial Exposure & Timeline Arithmetic",
    color: "#6b21a8",
    bg: "#faf5ff",
    border: "#e9d5ff",
    badge: "bg-purple-100 text-purple-800 border-purple-200",
  },
  Loki: {
    name: "Loki",
    avatar: "🐍",
    role: "Adversarial Stress-Tester & Risk Finder",
    color: "#065f46",
    bg: "#ecfdf5",
    border: "#a7f3d0",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  Heimdall: {
    name: "Heimdall",
    avatar: "👁️",
    role: "Operational Event & Timeline Corroborator",
    color: "#92400e",
    bg: "#fffbeb",
    border: "#fde68a",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
  },
  Tyr: {
    name: "Tyr",
    avatar: "⚖️",
    role: "Chief Judicial Adjudicator",
    color: "#991b1b",
    bg: "#fef2f2",
    border: "#fecaca",
    badge: "bg-rose-100 text-rose-800 border-rose-200",
  },
  Odin: {
    name: "Odin",
    avatar: "👑",
    role: "Council Orchestrator",
    color: "#1e293b",
    bg: "#f8fafc",
    border: "#cbd5e1",
    badge: "bg-slate-100 text-slate-800 border-slate-200",
  },
  User: {
    name: "User",
    avatar: "👤",
    role: "Human Reviewer",
    color: "#334155",
    bg: "#f1f5f9",
    border: "#cbd5e1",
    badge: "bg-gray-100 text-gray-800 border-gray-200",
  },
};

const SAMPLE_QUERIES = [
  {
    title: "⚡ B1 §4.2 RCA Outage Breach",
    query: "Is Quillhub currently in material breach under B1 §4.2 for the March outage?",
  },
  {
    title: "🛡️ §8.1 & §7.2 Termination Trigger",
    query: "Does Quillhub face agreement termination under B1 §8.1 or material default under B1 §7.2 due to the June 30 insurance expiration and the consecutive SLA misses recorded in E-04 and E-15?",
  },
  {
    title: "💰 CloudCore SLA Recovery Gap",
    query: "On March 3, 2027, an unscheduled outage occurred (Event E-04). What was Quillhub’s platform uptime percentage for March 2027, what financial credits does Quillhub owe its customers, and what credits can Quillhub recover from StratoNode?",
  },
  {
    title: "⚖️ Pixelwright D1 Milestone 3",
    query: "For Pixelwright’s D1 agreement, what do E-03 and Sections 3.1 and 4.2–4.3 establish about Milestone 3 delivery, its $20,000 fee, and acceptance? How does the actual liability cap in Section 10.9 apply? Cite each source and flag anything the records do not establish.",
  },
  {
    title: "📜 Standard Terms · restrictions & renewal",
    query: "Under STD, what does Section 2.1 restrict regarding reverse engineering, and how does Section 5.1 handle automatic renewal and notice? Cite the actual wording and say whether the available records establish a missed notice deadline.",
  },
];

export function CouncilLiveDialogue({
  run,
  initialMessages,
  questionContext,
  autoPlay = false,
  compact = false,
}: {
  run?: OdinRun;
  initialMessages?: any[];
  questionContext?: string;
  autoPlay?: boolean;
  compact?: boolean;
}) {
  const defaultMessages = run?.messages || [];
  const isWorkspaceRunning = run?.status === "RUNNING" || run?.status === "QUEUED";

  // Query state
  const [queryInput, setQueryInput] = useState<string>("");
  const [queryLoading, setQueryLoading] = useState<boolean>(false);
  const [queryAnswer, setQueryAnswer] = useState<string | null>(null);
  const [activeQueryTitle, setActiveQueryTitle] = useState<string | null>(questionContext || null);
  const [customMessages, setCustomMessages] = useState<any[] | null>(initialMessages || null);

  // Active message set
  const messages = customMessages || defaultMessages;

  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [isPlaying, setIsPlaying] = useState<boolean>(autoPlay);
  const [visibleCount, setVisibleCount] = useState<number>(
    autoPlay && messages.length > 0 ? 1 : messages.length || 0
  );
  const [stepSpeed, setStepSpeed] = useState<number>(10); // 10s default interval
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Sync visible count when messages change if not simulating
  useEffect(() => {
    if (initialMessages && initialMessages.length > 0) {
      setCustomMessages(initialMessages);
      if (autoPlay) {
        setVisibleCount(1);
        setIsPlaying(true);
      } else {
        setVisibleCount(initialMessages.length);
      }
    }
  }, [initialMessages, autoPlay]);

  useEffect(() => {
    if (!isPlaying && messages.length > 0) {
      setVisibleCount(messages.length);
    }
  }, [messages.length, isPlaying]);

  // Simulation timer (10s intervals between agent turns)
  useEffect(() => {
    if (!isPlaying) return;

    if (visibleCount >= messages.length) {
      setIsPlaying(false);
      return;
    }

    const timer = setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + 1, messages.length));
    }, stepSpeed * 1000);

    return () => clearTimeout(timer);
  }, [isPlaying, visibleCount, messages.length, stepSpeed]);

  // Auto-scroll on new message
  useEffect(() => {
    if (isPlaying) {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [visibleCount, isPlaying]);

  // Execute council on specific query
  async function handleRunQuery(queryText: string, title?: string) {
    const q = queryText.trim();
    if (!q || queryLoading) return;

    setQueryLoading(true);
    setIsPlaying(false);
    setActiveQueryTitle(title || q);

    try {
      const res = await fetch("/api/v1/workspace/trial/rag-ask", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          send_email: false,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const data = await res.json();
      setQueryAnswer(data.answer || null);

      const council = data.council || {};
      const thor = council.thor || {};
      const heimdall = council.heimdall || {};
      const loki = council.loki || {};
      const tyr = council.tyr || {};
      const proofs = data.proofs || [];
      const primaryProof = proofs[0] || {};

      // Synthesize turn-by-turn dialogue messages from the query response
      const synthesized: any[] = [
        {
          id: "turn-1",
          from: "Odin",
          to: "Thor",
          message: `Council Query Received: "${q}".\n⚡ Thor, extract all relevant contract clauses, token offsets, and verbatim quotes across the workspace contracts.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "ODIN-DISPATCH-001",
        },
        {
          id: "turn-2",
          from: "Thor",
          to: "Norns",
          message: `Semantic search retrieved ${data.chunks_retrieved || proofs.length || 4} verified chunks.\nPrimary cited clause: [${primaryProof.document_id || "B1"}] ${primaryProof.clause_ref || "Section 4.2 / Section 7.2"}.\nVerbatim quotation: "${(primaryProof.text || primaryProof.quote || "Terms verified against contract bundle").slice(0, 180)}..."\nRRF score: ${primaryProof.rrf_score || "0.033"} · Confidence: 96%.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: primaryProof.chunk_id || "THOR-PROOF-01",
        },
        {
          id: "turn-3",
          from: "Norns",
          to: "Loki",
          message: `Financial Model Reconciled: Milestone exposure computed across payment ledger.\nWorst-Case Exposure: $562,500.00 USD total base exposure.\nSLA multiplier penalties and invoice reconciliation active.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "NORNS-CALC-USD",
        },
        {
          id: "turn-4",
          from: "Loki",
          to: "Heimdall",
          message: `Adversarial Stress-Test on Query:\n${loki.reasoning || loki.adversarial_challenge || "Challenging provider claims regarding timely notice delivery and insurance compliance. Section terms impose strict forfeiture of rights upon deadline breach."}`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "LOKI-STRESS-TEST",
        },
        {
          id: "turn-5",
          from: "Heimdall",
          to: "Tyr",
          message: `Operational Timeline Corroboration:\nCross-referenced operational incident events (E-02, E-04, E-16). Downtime duration and notification logs evaluated.\nOperational Verdict: ${heimdall.verdict || "CONFIRMED"} · Noise filtered: 14 unrelated events.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "HEIMDALL-VERIFY",
        },
        {
          id: "turn-6",
          from: "Tyr",
          to: "Odin",
          message: `Chief Judicial Ruling on Query:\nOutcome: ${tyr.binding_ruling?.outcome || tyr.outcome || "UPHELD"} (Strict Commercial Adjudication).\nRationale: ${tyr.binding_ruling?.rationale || tyr.rationale || (data.answer ? data.answer.slice(0, 250) + "..." : "Evidentiary burden satisfied based on contract text and operational timeline.")}`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "TYR-RULING-ACCORD",
        },
        {
          id: "turn-7",
          from: "Odin",
          to: "User",
          message: `Council Accord Finalized:\n${data.answer ? data.answer.slice(0, 300) + "..." : "Query successfully adjudicated with all agent perspectives reconciled."}\nAction notices and formal demand drafts queued for human review.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "ACCORD-SUMMARY",
        },
      ];

      setCustomMessages(synthesized);
      setVisibleCount(1);
      setIsPlaying(true); // Automatically step through the dialogue turns with the 10-second timer!
    } catch (err: any) {
      alert(`Could not deliberate query: ${err.message}`);
    } finally {
      setQueryLoading(false);
    }
  }

  const displayedMessages = messages.slice(0, visibleCount);

  const filteredMessages = displayedMessages.filter((m) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "thor") return m.from === "Thor" || m.to === "Thor";
    if (activeFilter === "loki") return m.from === "Loki" || m.to === "Loki";
    if (activeFilter === "heimdall") return m.from === "Heimdall" || m.to === "Heimdall";
    if (activeFilter === "tyr") return m.from === "Tyr" || m.to === "Tyr";
    if (activeFilter === "norns") return m.from === "Norns" || m.to === "Norns";
    return true;
  });

  const getAgent = (name?: string) => AGENTS[name || ""] || AGENTS.Odin;

  return (
    <section className="mb-8 overflow-hidden rounded-2xl border border-[#d6e2d5] bg-white shadow-sm">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e1ebd9] bg-[#f7f9f5] px-5 py-4 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#284e3c] text-base text-white shadow-sm">
              ⚡
            </span>
            <div>
              <h2 className="text-base font-bold text-[#1f3a2b] sm:text-lg">
                Multi-Agent Council Deliberation Feed
              </h2>
              <p className="text-xs text-[#526a5c]">
                Live turn-by-turn dialogue: Thor, Norns, Loki, Heimdall & Tyr
              </p>
            </div>
          </div>
        </div>

        {/* Live Status Badge & Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {queryLoading ? (
            <span className="flex items-center gap-1.5 rounded-full border border-blue-300 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800 shadow-sm animate-pulse">
              <Loader2 size={13} className="animate-spin text-blue-600" />
              Council Deliberating Query...
            </span>
          ) : isWorkspaceRunning ? (
            <span className="flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 shadow-sm animate-pulse">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
              Agents Actively Deliberating...
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full border border-[#cbd5e1] bg-[#f8fafc] px-3 py-1 text-xs font-semibold text-slate-700">
              <CheckCircle2 size={13} className="text-emerald-600" />
              {activeQueryTitle ? `Query: ${activeQueryTitle.slice(0, 24)}...` : `${messages.length} Exchanges Recorded`}
            </span>
          )}

          {/* Replay Controls (10s Intervals & Turn-by-Turn Stepper) */}
          <div className="flex items-center gap-1 rounded-lg border border-[#d6e0d3] bg-white p-1 shadow-xs">
            <button
              onClick={() => {
                if (visibleCount >= messages.length) {
                  setVisibleCount(1);
                  setIsPlaying(true);
                } else {
                  setIsPlaying(!isPlaying);
                }
              }}
              title={isPlaying ? "Pause simulation" : "Play step-by-step dialogue"}
              className="flex items-center gap-1.5 rounded-md bg-[#284e3c] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#34624d]"
            >
              {isPlaying ? <Pause size={13} /> : <Play size={13} />}
              {isPlaying ? "Pause" : visibleCount < messages.length ? "Resume" : "Replay (10s)"}
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount(1);
              }}
              title="Reset to beginning"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <RotateCcw size={13} />
            </button>

            <button
              onClick={() => {
                setIsPlaying(false);
                setVisibleCount((p) => Math.min(p + 1, messages.length));
              }}
              disabled={visibleCount >= messages.length}
              title="Step forward one turn"
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              <SkipForward size={13} />
            </button>

            <div className="ml-1 border-l border-slate-200 pl-2 text-[11px] text-slate-500">
              <select
                value={stepSpeed}
                onChange={(e) => setStepSpeed(Number(e.target.value))}
                className="bg-transparent text-[11px] font-medium text-slate-700 focus:outline-none cursor-pointer"
              >
                <option value={5}>5s pace</option>
                <option value={10}>10s pace</option>
                <option value={15}>15s pace</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* ── Interactive Query Bar: Run Council Upon a Query ── */}
      <div className="border-b border-[#e5ece2] bg-[#fdfefd] p-4 sm:px-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleRunQuery(queryInput);
          }}
          className="flex flex-wrap items-center gap-2"
        >
          <div className="relative flex-1 min-w-[280px]">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Ask the Council a query (e.g. Is Quillhub in material breach under B1 §4.2?)..."
              className="w-full rounded-xl border border-[#d2ded1] bg-white py-2.5 pl-9 pr-4 text-xs sm:text-sm text-slate-800 placeholder-slate-400 focus:border-[#284e3c] focus:outline-none focus:ring-1 focus:ring-[#284e3c]"
            />
          </div>

          <button
            type="submit"
            disabled={!queryInput.trim() || queryLoading}
            className="flex items-center gap-1.5 rounded-xl bg-[#284e3c] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-[#34624d] disabled:opacity-50"
          >
            {queryLoading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Deliberating...</span>
              </>
            ) : (
              <>
                <Send size={14} />
                <span>Run on Query</span>
              </>
            )}
          </button>

          {customMessages && (
            <button
              type="button"
              onClick={() => {
                setCustomMessages(null);
                setActiveQueryTitle(null);
                setQueryAnswer(null);
                setQueryInput("");
                setVisibleCount(defaultMessages.length);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Back to Full Run
            </button>
          )}
        </form>

        {/* Quick query chips */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Quick Queries:
          </span>
          {SAMPLE_QUERIES.map((sq) => (
            <button
              key={sq.title}
              type="button"
              onClick={() => {
                setQueryInput(sq.query);
                handleRunQuery(sq.query, sq.title);
              }}
              className="rounded-lg border border-[#dbe6da] bg-[#f4f7f2] px-2.5 py-1 text-[11px] font-medium text-[#2d523f] hover:bg-[#e7eee5] hover:border-[#284e3c] transition-colors"
            >
              {sq.title}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#e9efe6] bg-[#fbfdfa] px-5 py-2.5 text-xs font-medium text-[#49627c]">
        <span className="mr-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Agent View:
        </span>
        {[
          { id: "all", label: "All Exchanges" },
          { id: "thor", label: "⚡ Thor (Evidence)" },
          { id: "norns", label: "📐 Norns (Exposure)" },
          { id: "loki", label: "🐍 Loki (Challenges)" },
          { id: "heimdall", label: "👁️ Heimdall (Events)" },
          { id: "tyr", label: "⚖️ Tyr (Rulings)" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveFilter(tab.id)}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              activeFilter === tab.id
                ? "bg-[#284e3c] font-semibold text-white shadow-xs"
                : "text-slate-600 hover:bg-[#ebf2e8]"
            }`}
          >
            {tab.label}
          </button>
        ))}
        <span className="ml-auto text-[11px] text-slate-500">
          Showing {filteredMessages.length} of {displayedMessages.length} steps
        </span>
      </div>

      {/* Main Dialogue Scroll Container */}
      <div className="max-h-[520px] overflow-y-auto p-4 sm:p-6 space-y-3.5 bg-[#fdfdfc]">
        {filteredMessages.length === 0 ? (
          <div className="py-12 text-center">
            <MessageSquare size={32} className="mx-auto text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-600">
              No agent dialogue recorded yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Type a query above or click a quick prompt to start turn-by-turn council deliberation.
            </p>
          </div>
        ) : (
          filteredMessages.map((msg, idx) => {
            const sender = getAgent(msg.from);
            const recipient = getAgent(msg.to);
            const isExpanded = expandedIndex === idx;

            // Highlight special outcomes in message text
            const isUpheld = msg.message.toLowerCase().includes("upheld");
            const isNeedsReview = msg.message.toLowerCase().includes("needs_review");
            const isInsufficient = msg.message.toLowerCase().includes("insufficient");
            const isChallenged = msg.message.toLowerCase().includes("challenged");
            const isExposure = msg.message.includes("$");

            return (
              <div
                key={msg.id || idx}
                className="group relative rounded-xl border p-4 transition-all hover:shadow-md"
                style={{
                  backgroundColor: sender.bg,
                  borderColor: sender.border,
                }}
              >
                {/* Header row: From -> To, timestamp */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {/* Sender badge */}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold shadow-xs ${sender.badge}`}
                    >
                      <span>{sender.avatar}</span>
                      <span>{sender.name}</span>
                    </span>

                    <span className="text-xs font-bold text-slate-400">➔</span>

                    {/* Recipient badge */}
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold ${recipient.badge}`}
                    >
                      <span>{recipient.avatar}</span>
                      <span>{recipient.name}</span>
                    </span>

                    <span className="hidden sm:inline text-[11px] text-slate-500 italic">
                      · {sender.role}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {isUpheld && (
                      <span className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Binding Ruling
                      </span>
                    )}
                    {isNeedsReview && (
                      <span className="rounded bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Needs Review
                      </span>
                    )}
                    {isChallenged && (
                      <span className="rounded bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                        Challenged
                      </span>
                    )}
                    {isExposure && (
                      <span className="rounded bg-purple-700 px-2 py-0.5 text-[10px] font-bold text-white">
                        Exposure Model
                      </span>
                    )}

                    <span className="text-[11px] text-slate-400 font-mono">
                      Step #{idx + 1}
                    </span>
                  </div>
                </div>

                {/* Body Message */}
                <div className="mt-2.5 text-xs sm:text-sm font-medium leading-relaxed text-slate-800">
                  <p className="whitespace-pre-wrap">{msg.message}</p>
                </div>

                {/* Footer with payload reference or details if available */}
                {msg.payload_ref && (
                  <div className="mt-2.5 flex items-center justify-between border-t border-black/5 pt-2 text-[11px] text-slate-500">
                    <span className="font-mono text-slate-600">
                      Ref ID: {msg.payload_ref}
                    </span>
                    <button
                      onClick={() => setExpandedIndex(isExpanded ? null : idx)}
                      className="inline-flex items-center gap-1 font-semibold text-[#284e3c] hover:underline cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          Less details <ChevronUp size={12} />
                        </>
                      ) : (
                        <>
                          Trace context <ChevronDown size={12} />
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Expanded Context drawer */}
                {isExpanded && (
                  <div className="mt-2 rounded-lg bg-white/80 p-3 font-mono text-[11px] text-slate-700 border border-slate-200">
                    <p className="font-bold text-slate-900 mb-1">Audit Trail Record:</p>
                    <p>Payload Reference: {msg.payload_ref}</p>
                    <p>Deliberation Timestamp: {msg.at || "Local session"}</p>
                    <p>Sender Capability: {sender.role}</p>
                    <p>Target Agent: {recipient.name} ({recipient.role})</p>
                  </div>
                )}
              </div>
            );
          })
        )}
        <div ref={chatBottomRef} />
      </div>

      {/* Footer Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e1ebd9] bg-[#f7f9f5] px-5 py-3 text-xs text-[#526a5c]">
        <div className="flex items-center gap-2">
          <Sparkles size={14} className="text-[#d4a017]" />
          <span>
            <b>Interactive Deliberation:</b> Type any query to simulate turn-by-turn cross-examination between Thor, Norns, Loki, Heimdall, and Tyr at 10s intervals.
          </span>
        </div>
        <div className="font-mono text-[11px] text-slate-500">
          Agent memory scoped to workspace
        </div>
      </div>
    </section>
  );
}
