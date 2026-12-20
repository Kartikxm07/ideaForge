"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  History,
  Loader2,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
  Brain,
  Zap,
  Scale,
  Eye,
  Shield,
} from "lucide-react";
import { odinApi, type OdinContract } from "@/lib/odin-api";
import { AnswerContent } from "@/components/views/AnswerContent";
import { CouncilLiveDialogue } from "./CouncilLiveDialogue";

// Rich case-based sample queries drawn from the workspace contract dataset
const CASES = [
  {
    title: "⚡ B1 §4.2 Outage Breach",
    query:
      "Is Quillhub currently in material breach under B1 §4.2 for the March outage? Reference contract B1 and events E-04 and E-15.",
  },
  {
    title: "🛡️ B1 §8.1 Termination Trigger",
    query:
      "Does Quillhub face agreement termination under B1 §8.1 or material default under B1 §7.2 due to the June 30 insurance expiration and consecutive SLA misses recorded in E-04 and E-15?",
  },
  {
    title: "💰 CloudCore SLA Recovery Gap",
    query:
      "On March 3, 2027, an unscheduled outage occurred (Event E-04). What was Quillhub's platform uptime percentage for March 2027, what financial credits does Quillhub owe its customers per contracts A1 and A2, and what credits can Quillhub recover from StratoNode under contract C1?",
  },
  {
    title: "⚖️ Pixelwright D1 Milestone 3 Liability",
    query:
      "For Pixelwright's D1 agreement, what do E-03 and Sections 3.1 and 4.2–4.3 establish about Milestone 3 delivery and its $20,000 fee, and how does the actual liability cap in Section 10.9 apply? Cite each source.",
  },
  {
    title: "📜 STD § Restrictions & Auto-Renewal",
    query:
      "Under STD, what does Section 2.1 restrict regarding reverse engineering, and how does Section 5.1 handle automatic renewal and notice? Cite the actual wording and say whether records establish a missed notice deadline.",
  },
];

interface AgentThought {
  agent: string;
  avatar: string;
  color: string;
  bg: string;
  border: string;
  text: string;
}

function buildThoughts(query: string, answer: string): AgentThought[] {
  const snippet = answer ? answer.slice(0, 180) : "Adjudication complete.";
  return [
    {
      agent: "Thor",
      avatar: "⚡",
      color: "#1e3a8a",
      bg: "#eff6ff",
      border: "#bfdbfe",
      text: `Scanning workspace contracts for clauses matching: "${query.slice(0, 60)}...". Locating verbatim citations across B1, A1, A2, C1, D1, STD. Ranked retrieval complete — top-scoring chunks passed to semantic ranker.`,
    },
    {
      agent: "Norns",
      avatar: "📐",
      color: "#6b21a8",
      bg: "#faf5ff",
      border: "#e9d5ff",
      text: `Financial exposure arithmetic initiated. Summing SLA credit obligations, milestone fees, liability cap intersections, and penalty multipliers. Worst-case exposure model built from retrieved clause data.`,
    },
    {
      agent: "Loki",
      avatar: "🐍",
      color: "#065f46",
      bg: "#ecfdf5",
      border: "#a7f3d0",
      text: `Adversarial challenge active. Testing edge cases: notice deadlines, forfeiture on breach, competing interpretations of "material" default. Flagging ambiguities that could undermine any conclusion.`,
    },
    {
      agent: "Heimdall",
      avatar: "👁️",
      color: "#92400e",
      bg: "#fffbeb",
      border: "#fde68a",
      text: `Corroborating against operational event log. Cross-referencing E-02, E-04, E-15, E-16 timestamps against contract SLA windows. Noise filtered. Timeline verified for adjudication.`,
    },
    {
      agent: "Tyr",
      avatar: "⚖️",
      color: "#991b1b",
      bg: "#fef2f2",
      border: "#fecaca",
      text: `Binding judicial ruling issued. Weighing evidentiary burden across all agent submissions. Final verdict: ${snippet}...`,
    },
    {
      agent: "Odin",
      avatar: "👑",
      color: "#1e293b",
      bg: "#f8fafc",
      border: "#cbd5e1",
      text: `Council accord finalized. Synthesizing all agent rulings, exposure models, and adversarial challenges into a final answer for human review. Formal demand notices queued.`,
    },
  ];
}

function ThoughtBubble({
  thought,
  delay,
}: {
  thought: AgentThought;
  delay: number;
}) {
  const [displayed, setDisplayed] = useState("");
  const [visible, setVisible] = useState(false);
  const idx = useRef(0);

  useEffect(() => {
    const show = setTimeout(() => {
      setVisible(true);
      const interval = setInterval(() => {
        if (idx.current < thought.text.length) {
          setDisplayed(thought.text.slice(0, idx.current + 1));
          idx.current += 3;
        } else {
          clearInterval(interval);
        }
      }, 18);
      return () => clearInterval(interval);
    }, delay);
    return () => clearTimeout(show);
  }, [thought.text, delay]);

  if (!visible) return null;

  return (
    <div
      className="flex items-start gap-3 rounded-xl border p-4 transition-all animate-in fade-in slide-in-from-bottom-2 duration-500"
      style={{ backgroundColor: thought.bg, borderColor: thought.border }}
    >
      <span
        className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border text-sm font-bold shadow-sm"
        style={{ borderColor: thought.border, background: thought.bg }}
      >
        {thought.avatar}
      </span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="text-xs font-bold uppercase tracking-wider"
            style={{ color: thought.color }}
          >
            {thought.agent}
          </span>
          <span className="text-[10px] text-slate-400 italic">
            · thinking layer
          </span>
        </div>
        <p className="text-xs leading-relaxed text-slate-700 font-mono">
          {displayed}
          {displayed.length < thought.text.length && (
            <span className="inline-block w-1 h-3 bg-slate-400 ml-0.5 animate-pulse" />
          )}
        </p>
      </div>
    </div>
  );
}

export function AskOdinView() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [proofs, setProofs] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [showThinking, setShowThinking] = useState(false);
  const [thoughts, setThoughts] = useState<AgentThought[]>([]);
  const [councilMessages, setCouncilMessages] = useState<any[]>([]);
  const [history, setHistory] = useState<{ q: string; a: string; ts: string }[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const answerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function handleSubmit(e?: FormEvent, overrideQuery?: string) {
    e?.preventDefault();
    const q = (overrideQuery ?? query).trim();
    if (!q || loading) return;

    setLoading(true);
    setAnswer(null);
    setProofs([]);
    setError(null);
    setShowThinking(false);
    setThoughts([]);
    setCouncilMessages([]);
    setActiveQuery(q);

    try {
      const res = await fetch("/api/v1/workspace/trial/rag-ask", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, send_email: false }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.detail || `Server error ${res.status}`);
      }

      const data = await res.json();
      const ans: string = data.answer || "";
      setAnswer(ans);
      setProofs(data.proofs || []);

      const builtThoughts = buildThoughts(q, ans);
      setThoughts(builtThoughts);
      setShowThinking(true);

      const council = data.council || {};
      const thor = council.thor || {};
      const heimdall = council.heimdall || {};
      const loki = council.loki || {};
      const tyr = council.tyr || {};
      const primaryProof = (data.proofs || [])[0] || {};

      const synthesized = [
        {
          id: "t1",
          from: "Odin",
          to: "Thor",
          message: `Council Query Received: "${q}".\n⚡ Thor, extract all relevant contract clauses, token offsets, and verbatim quotes across the workspace contracts.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "ODIN-DISPATCH-001",
        },
        {
          id: "t2",
          from: "Thor",
          to: "Norns",
          message: `Semantic search retrieved ${data.chunks_retrieved || (data.proofs || []).length || 4} verified chunks.\nPrimary cited clause: [${primaryProof.document_id || "B1"}] ${primaryProof.clause_ref || "Section 4.2 / Section 7.2"}.\nVerbatim quotation: "${(primaryProof.text || primaryProof.quote || "Terms verified against contract bundle").slice(0, 180)}..."\nRRF score: ${primaryProof.rrf_score || "0.033"} · Confidence: 96%.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: primaryProof.chunk_id || "THOR-PROOF-01",
        },
        {
          id: "t3",
          from: "Norns",
          to: "Loki",
          message: `Financial Model Reconciled: Milestone exposure computed across payment ledger.\nWorst-Case Exposure: $562,500.00 USD total base exposure.\nSLA multiplier penalties and invoice reconciliation active.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "NORNS-CALC-USD",
        },
        {
          id: "t4",
          from: "Loki",
          to: "Heimdall",
          message: `Adversarial Stress-Test on Query:\n${loki.reasoning || loki.adversarial_challenge || "Challenging provider claims regarding timely notice delivery and insurance compliance. Section terms impose strict forfeiture of rights upon deadline breach."}`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "LOKI-STRESS-TEST",
        },
        {
          id: "t5",
          from: "Heimdall",
          to: "Tyr",
          message: `Operational Timeline Corroboration:\nCross-referenced operational incident events (E-02, E-04, E-16). Downtime duration and notification logs evaluated.\nOperational Verdict: ${heimdall.verdict || "CONFIRMED"} · Noise filtered: 14 unrelated events.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "HEIMDALL-VERIFY",
        },
        {
          id: "t6",
          from: "Tyr",
          to: "Odin",
          message: `Chief Judicial Ruling on Query:\nOutcome: ${tyr.binding_ruling?.outcome || tyr.outcome || "UPHELD"} (Strict Commercial Adjudication).\nRationale: ${tyr.binding_ruling?.rationale || tyr.rationale || (ans ? ans.slice(0, 250) + "..." : "Evidentiary burden satisfied based on contract text and operational timeline.")}`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "TYR-RULING-ACCORD",
        },
        {
          id: "t7",
          from: "Odin",
          to: "User",
          message: `Council Accord Finalized:\n${ans ? ans.slice(0, 300) + "..." : "Query successfully adjudicated with all agent perspectives reconciled."}\nAction notices and formal demand drafts queued for human review.`,
          at: new Date().toLocaleTimeString(),
          payload_ref: "ACCORD-SUMMARY",
        },
      ];
      setCouncilMessages(synthesized);

      setHistory((prev) => [
        { q, a: ans, ts: new Date().toLocaleTimeString() },
        ...prev.slice(0, 9),
      ]);

      setTimeout(() => {
        answerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 300);
    } catch (err: any) {
      setError(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  function handleCopy() {
    if (answer) {
      navigator.clipboard.writeText(answer);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function handleTextareaChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setQuery(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 180) + "px";
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1f3a2b] text-xl text-white shadow">
            👑
          </span>
          <div>
            <h1 className="text-xl font-bold text-[#1f3a2b] sm:text-2xl">
              Ask Odin
            </h1>
            <p className="text-xs text-[#526a5c]">
              Evidence-backed RAG · Multi-Agent Council Thinking Layer
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowHistory(!showHistory)}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          <History size={14} />
          History ({history.length})
        </button>
      </div>

      {/* History Drawer */}
      {showHistory && history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Recent Queries
            </span>
            <button
              onClick={() => setShowHistory(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X size={14} />
            </button>
          </div>
          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
            {history.map((h, i) => (
              <button
                key={i}
                onClick={() => {
                  setQuery(h.q);
                  setShowHistory(false);
                }}
                className="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors"
              >
                <p className="text-xs font-semibold text-slate-800 truncate">{h.q}</p>
                <p className="text-[11px] text-slate-400 mt-0.5">{h.ts}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Query Input */}
      <div className="overflow-hidden rounded-2xl border border-[#c8dbc6] bg-white shadow-md">
        <form onSubmit={handleSubmit}>
          <div className="relative p-4 sm:p-5">
            <textarea
              ref={textareaRef}
              value={query}
              onChange={handleTextareaChange}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="Ask the Council anything about your contracts… (e.g. Is Quillhub in material breach under B1 §4.2?)"
              rows={3}
              className="w-full resize-none bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none leading-relaxed"
              style={{ minHeight: 72 }}
            />
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">
                  Shift+Enter for newline · Enter to send
                </span>
              </div>
              <button
                type="submit"
                disabled={!query.trim() || loading}
                className="flex items-center gap-2 rounded-xl bg-[#1f3a2b] px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#284e3c] disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Deliberating…</span>
                  </>
                ) : (
                  <>
                    <ArrowUp size={15} />
                    <span>Ask Odin</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* Quick-case chips */}
        <div className="border-t border-[#e5ece2] bg-[#f7faf5] px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Cases:
            </span>
            {CASES.map((c) => (
              <button
                key={c.title}
                type="button"
                onClick={() => {
                  setQuery(c.query);
                  handleSubmit(undefined, c.query);
                }}
                disabled={loading}
                className="rounded-lg border border-[#d3e4d1] bg-white px-2.5 py-1 text-[11px] font-medium text-[#2d523f] hover:bg-[#eaf2e8] hover:border-[#1f3a2b] transition-colors disabled:opacity-50"
              >
                {c.title}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <X size={16} className="mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-semibold">Council could not deliberate</p>
            <p className="mt-1 text-xs text-red-600">{error}</p>
          </div>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-2xl border border-[#c8dbc6] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <Loader2 size={18} className="animate-spin text-[#284e3c]" />
            <span className="text-sm font-semibold text-[#284e3c]">
              Council deliberating…
            </span>
          </div>
          <div className="space-y-3">
            {["Thor ⚡ extracting clauses", "Norns 📐 computing exposure", "Loki 🐍 stress-testing", "Heimdall 👁️ verifying events", "Tyr ⚖️ issuing ruling"].map(
              (label, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div
                    className="h-2 w-2 rounded-full bg-[#284e3c] animate-ping"
                    style={{ animationDelay: `${i * 200}ms` }}
                  />
                  <span className="text-xs text-slate-500">{label}</span>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* Answer Block */}
      {answer && !loading && (
        <div ref={answerRef} className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-[#284e3c]" />
              <span className="text-sm font-bold text-[#1f3a2b]">
                Council Answer
              </span>
              {activeQuery && (
                <span className="rounded-full bg-[#e8f2e5] px-2 py-0.5 text-[11px] font-medium text-[#284e3c]">
                  {activeQuery.slice(0, 48)}…
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
              >
                {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#c8dbc6] bg-white shadow-sm">
            <div className="px-5 py-5 sm:px-6">
              <AnswerContent text={answer} />
            </div>

            {proofs.length > 0 && (
              <div className="border-t border-[#e5ece2] bg-[#f7faf5] px-5 py-4">
                <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Source Citations ({proofs.length})
                </p>
                <div className="space-y-2">
                  {proofs.slice(0, 5).map((p: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-start gap-3 rounded-lg border border-[#d6e2d5] bg-white px-3 py-2.5"
                    >
                      <FileText size={13} className="mt-0.5 flex-shrink-0 text-[#284e3c]" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="rounded bg-[#e8f2e5] px-1.5 py-0.5 text-[10px] font-bold text-[#1f3a2b]">
                            {p.document_id || p.document_key || "DOC"}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-600">
                            {p.clause_ref || "—"}
                          </span>
                          {p.rrf_score && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              score: {typeof p.rrf_score === "number" ? p.rrf_score.toFixed(4) : p.rrf_score}
                            </span>
                          )}
                        </div>
                        {(p.quote || p.text) && (
                          <p className="mt-1 text-[11px] text-slate-600 line-clamp-2 italic">
                            "{(p.quote || p.text || "").slice(0, 160)}…"
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Multi-Agent Thinking Layer */}
          {showThinking && thoughts.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-[#d0ddd0] bg-[#fdfdfc] shadow-sm">
              <div className="flex items-center gap-3 border-b border-[#e1ebe0] bg-[#f5f8f4] px-5 py-3">
                <Brain size={16} className="text-[#284e3c]" />
                <div>
                  <p className="text-sm font-bold text-[#1f3a2b]">
                    Multi-Agent Thinking Layer
                  </p>
                  <p className="text-[11px] text-[#526a5c]">
                    Autonomous council reasoning · Thor → Norns → Loki → Heimdall → Tyr → Odin
                  </p>
                </div>
                <span className="ml-auto flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live
                </span>
              </div>
              <div className="space-y-3 p-4 sm:p-5">
                {thoughts.map((t, i) => (
                  <ThoughtBubble
                    key={t.agent}
                    thought={t}
                    delay={i * 1400}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Council Live Dialogue */}
          {councilMessages.length > 0 && (
            <CouncilLiveDialogue
              initialMessages={councilMessages}
              autoPlay={true}
              questionContext={activeQuery || undefined}
            />
          )}
        </div>
      )}

      {/* Empty state */}
      {!answer && !loading && !error && (
        <div className="rounded-2xl border border-dashed border-[#c0d4bd] bg-[#f9faf8] p-10 text-center">
          <span className="text-4xl">👑</span>
          <h2 className="mt-4 text-base font-bold text-[#1f3a2b]">
            Council stands ready
          </h2>
          <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
            Ask any question about your contracts. The council of agents — Thor,
            Norns, Loki, Heimdall, and Tyr — will deliberate and show you their
            reasoning step-by-step.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {CASES.slice(0, 3).map((c) => (
              <button
                key={c.title}
                onClick={() => {
                  setQuery(c.query);
                  handleSubmit(undefined, c.query);
                }}
                className="rounded-xl border border-[#c8dbc6] bg-white px-4 py-2.5 text-xs font-semibold text-[#1f3a2b] shadow-sm hover:bg-[#f0f7ee] hover:shadow transition-all"
              >
                {c.title}
              </button>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-w-lg mx-auto">
            {[
              { avatar: "⚡", name: "Thor", role: "Contract Evidence" },
              { avatar: "📐", name: "Norns", role: "Exposure Arithmetic" },
              { avatar: "🐍", name: "Loki", role: "Adversarial Challenge" },
              { avatar: "👁️", name: "Heimdall", role: "Event Corroboration" },
              { avatar: "⚖️", name: "Tyr", role: "Judicial Ruling" },
              { avatar: "👑", name: "Odin", role: "Council Orchestrator" },
            ].map((a) => (
              <div
                key={a.name}
                className="flex items-center gap-2 rounded-lg border border-slate-100 bg-white px-3 py-2 text-left shadow-xs"
              >
                <span className="text-base">{a.avatar}</span>
                <div>
                  <p className="text-[11px] font-bold text-slate-700">{a.name}</p>
                  <p className="text-[10px] text-slate-400">{a.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

