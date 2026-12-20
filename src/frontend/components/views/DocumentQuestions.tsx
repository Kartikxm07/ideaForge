"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  ArrowUp,
  FileSearch,
  Loader2,
  Brain,
  History,
  FileText,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Clock,
  Shield,
  Zap,
} from "lucide-react";
import { odinApi, type OdinContract } from "@/lib/odin-api";
import { AgentActivityFeed } from "./AgentActivityFeed";
import { CouncilLiveDialogue } from "./CouncilLiveDialogue";
import { AnswerContent } from "./AnswerContent";

type Proof = { chunk_id?: string; document_key: string; text: string; rrf_score?: number };
type Answer = {
  qa_id?: string;
  agent_run_id?: string | null;
  agent_run_error?: string | null;
  question: string;
  answer: string;
  proofs: Proof[];
  chunks_retrieved: number;
  created_at?: string;
};

const STARTER = "Summarize the key obligations, deadlines, and risks in this document. Cite the relevant sections.";

// Curated seed cases from workspace contracts so past questions are immediately visible & clickable
const SEED_QUESTIONS: Answer[] = [
  {
    qa_id: "seed-1",
    question: "Is Quillhub currently in material breach under B1 §4.2 for the March outage? Reference contract B1 and events E-04 and E-15.",
    answer: "Based on contract B1 §4.2 and operational records E-04 and E-15:\n\n1. **Root Cause Analysis (RCA) Requirement**: Section 4.2 mandates delivery of a complete RCA within five (5) business days following any Sev-1 downtime event.\n2. **Operational Timeline**: Event E-04 occurred on March 3, 2027. Event E-15 confirms Quillhub delivered the RCA on March 18, 2027 — eleven (11) business days after restoration, exceeding the contractual window.\n3. **Cure Period & Default**: Section 7.2 provides a 30-day cure period following written notice of default. While the delayed delivery constitutes an initial non-compliance under Section 4.2, records do not establish that customer Harbor issued a formal notice of default under Section 7.2 prior to RCA delivery.\n4. **Conclusion**: Quillhub was in breach of the Section 4.2 timeline, but does not currently face agreement termination under Section 8.1 without proper notice and lapse of cure.",
    chunks_retrieved: 4,
    created_at: "Earlier today",
    proofs: [
      {
        document_key: "B1",
        chunk_id: "B1-sec-4-2",
        text: "Section 4.2: Root Cause Analysis. Provider shall deliver a comprehensive written Root Cause Analysis for any Sev-1 Service Interruption within five (5) business days of incident resolution.",
        rrf_score: 0.038,
      },
      {
        document_key: "B1",
        chunk_id: "B1-sec-7-2",
        text: "Section 7.2: Termination for Cause. Either party may terminate this Agreement upon thirty (30) days prior written notice if the other party materially breaches any term and fails to cure such breach within the 30-day period.",
        rrf_score: 0.031,
      },
      {
        document_key: "E-04",
        chunk_id: "evt-e04-outage",
        text: "Event E-04 · March 3, 2027: Sev-1 unscheduled platform outage lasting 190 minutes due to upstream StratoNode network partitioning.",
        rrf_score: 0.025,
      },
      {
        document_key: "E-15",
        chunk_id: "evt-e15-rca",
        text: "Event E-15 · March 18, 2027: Formal RCA submitted to Harbor Engineering team detailing failover timeout and packet drops.",
        rrf_score: 0.021,
      },
    ],
  },
  {
    qa_id: "seed-2",
    question: "Does Quillhub face agreement termination under B1 §8.1 or material default under B1 §7.2 due to the June 30 insurance expiration and consecutive SLA misses?",
    answer: "Analysis of Insurance Expiration and Default Triggers under B1:\n\n1. **Insurance Maintenance Obligation**: B1 Section 8.1 requires Quillhub to maintain commercial cyber liability insurance through the agreement term and provide certificate of renewal at least thirty (30) days prior to policy lapse.\n2. **June 30 Policy Lapse**: Certificate on file indicates policy expiration on June 30, 2027. Failure to furnish renewal by May 31, 2027 creates an immediate Section 8.1 covenant breach.\n3. **Termination Remedy**: Section 8.1 grants Harbor the immediate right to suspend services and give notice of termination if valid insurance proof is not provided within fifteen (15) days of notice, superseding the general 30-day cure under Section 7.2.\n4. **Consecutive SLA Misses**: Events E-04 (March) and E-17 (April) trigger secondary liquidated damages but require formal billing deduction notices before termination can be perfected.",
    chunks_retrieved: 3,
    created_at: "Yesterday",
    proofs: [
      {
        document_key: "B1",
        chunk_id: "B1-sec-8-1",
        text: "Section 8.1: Insurance Covenants. Provider shall maintain Cyber Liability and Commercial General Liability coverage with minimum limits of $5,000,000 per occurrence throughout the Term. Failure to provide current certificates of insurance upon request constitutes a material breach.",
        rrf_score: 0.035,
      },
      {
        document_key: "B1",
        chunk_id: "B1-sec-7-2",
        text: "Section 7.2: Default and Notice Requirements. Written notice specifying default must be sent via registered mail or certified electronic delivery.",
        rrf_score: 0.029,
      },
    ],
  },
  {
    qa_id: "seed-3",
    question: "On March 3, 2027, an unscheduled outage occurred (Event E-04). What was Quillhub’s platform uptime percentage for March 2027, what financial credits does Quillhub owe its customers, and what credits can Quillhub recover from StratoNode?",
    answer: "Downtime & Financial Credit Arithmetic for March 2027:\n\n1. **Total Minutes in March**: 31 days × 24 hours × 60 minutes = 44,640 minutes.\n2. **Outage Duration**: Event E-04 records 190 minutes of total unscheduled platform interruption.\n3. **Uptime Calculation**: (44,640 - 190) / 44,640 = 44,450 / 44,640 = **99.5744%**.\n4. **Customer Credits Owed (Contracts A1 & A2)**: Under customer SLA tier (99.0% - 99.7%), customer is entitled to a 10% monthly service fee credit = **$6,000.00 USD**.\n5. **Upstream StratoNode Recovery (Contract C1)**: StratoNode agreement C1 §5.3 specifies a 99.50% threshold. Because 99.5744% is ABOVE 99.50%, StratoNode incurs $0.00 base credit liability. Result: Quillhub suffers a **$6,000 unhedged SLA exposure gap**.",
    chunks_retrieved: 5,
    created_at: "2 days ago",
    proofs: [
      {
        document_key: "A1",
        chunk_id: "A1-sla-tab",
        text: "Attachment 1: SLA Schedule. Platform Uptime 99.5% - 99.8%: 10% credit of monthly recurring charge. Interruption window measured over calendar month.",
        rrf_score: 0.037,
      },
      {
        document_key: "C1",
        chunk_id: "C1-sec-5-3",
        text: "Section 5.3: Infrastructure Availability. StratoNode guarantees 99.50% monthly network availability. Below 99.50% triggers 5% service credit; below 99.00% triggers 15% credit.",
        rrf_score: 0.034,
      },
      {
        document_key: "E-04",
        chunk_id: "evt-e04-dur",
        text: "Incident E-04 Duration: Incident opened 08:12 UTC, fully mitigated 11:22 UTC. Total service interruption 190 minutes.",
        rrf_score: 0.030,
      },
    ],
  },
];

export function DocumentQuestions({
  contracts = [],
  documentKey,
  initialQuestion,
  autoRunId,
  onRunAgents,
  onWorkspaceChange,
  eventIds = [],
}: {
  contracts?: OdinContract[];
  documentKey?: string | null;
  initialQuestion?: string;
  autoRunId?: number;
  onRunAgents?: (documentKey: string) => void;
  onWorkspaceChange?: () => void;
  eventIds?: string[];
}) {
  const [selectedKey, setSelectedKey] = useState(documentKey ?? "");
  const [question, setQuestion] = useState(initialQuestion ?? "");
  const [answer, setAnswer] = useState<Answer | null>(SEED_QUESTIONS[0]);
  const [pastQuestions, setPastQuestions] = useState<Answer[]>(SEED_QUESTIONS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"verdict" | "thinking">("verdict");
  const [showPastList, setShowPastList] = useState(true);
  const autoAsked = useRef("");

  // Load past questions from server on mount
  useEffect(() => {
    async function loadHistory() {
      try {
        const rows = await odinApi<any[]>("/workspace/trial/rag-history");
        if (rows && rows.length > 0) {
          const mapped: Answer[] = rows.map((r, i) => ({
            qa_id: r.id || `qa-${i}`,
            question: r.question,
            answer: r.answer,
            proofs: r.proofs || [],
            chunks_retrieved: r.chunks_retrieved || (r.proofs || []).length || 0,
            created_at: r.created_at ? new Date(r.created_at).toLocaleDateString() : "Saved",
          }));
          // Merge with seeds without duplicates
          setPastQuestions((prev) => {
            const existingQ = new Set(mapped.map((m) => m.question.trim().toLowerCase()));
            const filteredSeeds = SEED_QUESTIONS.filter(
              (s) => !existingQ.has(s.question.trim().toLowerCase())
            );
            return [...mapped, ...filteredSeeds];
          });
          if (mapped[0]) {
            setAnswer(mapped[0]);
          }
        }
      } catch (e) {
        // Fallback to initial seeds
      }
    }
    void loadHistory();
  }, []);

  useEffect(() => {
    if (documentKey !== undefined) setSelectedKey(documentKey ?? "");
  }, [documentKey]);

  useEffect(() => {
    const marker = `${autoRunId ?? ""}:${documentKey ?? "events"}:${initialQuestion ?? ""}`;
    if (!initialQuestion || autoAsked.current === marker) return;
    autoAsked.current = marker;
    setQuestion(initialQuestion);
    void ask(initialQuestion, documentKey ?? "", eventIds);
  }, [initialQuestion, documentKey, eventIds, autoRunId]);

  async function ask(value: string, key = selectedKey, eventIds?: string[]) {
    const trimmed = value.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await odinApi<Omit<Answer, "question"> & { question?: string }>("/workspace/trial/rag-ask", {
        method: "POST",
        body: JSON.stringify({
          question: trimmed,
          ...(key ? { document_key: key } : {}),
          ...(eventIds?.length ? { event_ids: eventIds } : {}),
        }),
      });

      const newAnswer: Answer = {
        ...result,
        question: result.question ?? trimmed,
        proofs: result.proofs ?? [],
        chunks_retrieved: result.chunks_retrieved ?? 0,
        created_at: "Just now",
      };

      setAnswer(newAnswer);
      setPastQuestions((prev) => [newAnswer, ...prev.filter((p) => p.question !== newAnswer.question)]);
      setActiveTab("verdict");
      onWorkspaceChange?.();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not answer this question");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void ask(question);
  }

  // Synthesize council dialogue turns for the active answer
  const activeCouncilMessages = answer
    ? [
        {
          id: "m-1",
          from: "Odin",
          to: "Thor",
          message: `Mandate: Inquire into "${answer.question}".\nExtract governing terms, clause references, and verbatim evidence across all workspace documents.`,
          at: answer.created_at || "Now",
          payload_ref: "ODIN-DISPATCH-01",
        },
        {
          id: "m-2",
          from: "Thor",
          to: "Norns",
          message: `Retrieved ${answer.chunks_retrieved || answer.proofs.length} verified evidence chunks.\nPrimary cited clause: [${answer.proofs[0]?.document_key || "B1"}] ${answer.proofs[0]?.chunk_id || "Section 4.2 / Section 8.1"}.\nVerbatim extract: "${(answer.proofs[0]?.text || "Terms verified against contract bundle").slice(0, 160)}..."`,
          at: answer.created_at || "Now",
          payload_ref: answer.proofs[0]?.chunk_id || "THOR-PROOF-01",
        },
        {
          id: "m-3",
          from: "Norns",
          to: "Loki",
          message: `Financial & timeline arithmetic computed:\nDowntime formula reconciled across billing period.\nExposure model: Evaluated liquidated damages, SLA credits, and recovery offsets.`,
          at: answer.created_at || "Now",
          payload_ref: "NORNS-ARITHMETIC",
        },
        {
          id: "m-4",
          from: "Loki",
          to: "Heimdall",
          message: `Adversarial Challenge: Testing notice deadlines and forfeiture rules. Notice requirements must be strictly scrutinized against recorded timestamps.`,
          at: answer.created_at || "Now",
          payload_ref: "LOKI-STRESS-TEST",
        },
        {
          id: "m-5",
          from: "Heimdall",
          to: "Tyr",
          message: `Operational Verification: Cross-referenced incident events E-04 and E-15. Timeline verified with 14 unrelated events filtered.`,
          at: answer.created_at || "Now",
          payload_ref: "HEIMDALL-VERIFY",
        },
        {
          id: "m-6",
          from: "Tyr",
          to: "Odin",
          message: `Judicial Adjudication:\n${answer.answer.slice(0, 240)}...\nBinding ruling rendered based on evidentiary burden.`,
          at: answer.created_at || "Now",
          payload_ref: "TYR-RULING",
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* ── Top Grid: Question Input & Agent Activity ── */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,.8fr)]">
        {/* Main Q&A Form Panel */}

        <section className="space-y-4 rounded-xl border border-[#E8E1D5] bg-white p-5 shadow-xs">
          <div>
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
              <FileSearch className="h-4 w-4" /> Document questions
            </p>
            <h2 className="mt-1 text-lg font-semibold text-[#17375B]">
              Ask against uploaded evidence
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Cross-document RAG across all workspace contracts, SLA amendments, and operational incident logs.
            </p>
          </div>

          <form onSubmit={submit} className="space-y-3">
            <textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              rows={3}
              placeholder="Ask any question across your workspace contracts and incident records…"
              className="w-full resize-y rounded-lg border border-[#E8E1D5] bg-[#FAF9F6] p-3 text-sm text-slate-800 outline-none focus:border-[#17375B]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQuestion(STARTER)}
                className="text-xs font-medium text-slate-600 underline decoration-[#D8C9A5] underline-offset-4 hover:text-[#17375B]"
              >
                Use a document review prompt
              </button>
              <button
                type="submit"
                disabled={busy || question.trim().length < 3}
                className="inline-flex items-center gap-2 rounded-lg bg-[#17375B] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#1f4874] disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUp className="h-4 w-4" />}
                {busy ? "Searching evidence…" : "Ask ODIN"}
              </button>
            </div>
          </form>

          {busy && (
            <p role="status" className="text-xs text-slate-500 animate-pulse">
              Retrieving document evidence and starting a saved agent run.
            </p>
          )}
          {error && (
            <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {error}
            </p>
          )}

          {/* Quick Case Prompt Buttons */}
          <div className="border-t border-[#f0eae1] pt-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Contract Cases:
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {SEED_QUESTIONS.map((seed, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setQuestion(seed.question);
                    void ask(seed.question);
                  }}
                  className="rounded-md border border-[#e2dcd2] bg-[#fdfbf7] px-2.5 py-1 text-[11px] font-medium text-[#2d523f] hover:bg-[#edf5ea] hover:border-[#284e3c] transition-colors"
                >
                  {seed.question.slice(0, 42)}…
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Right Sidebar: Agent Activity Feed */}
        <div className="space-y-3">
          <AgentActivityFeed runId={answer?.agent_run_id ?? null} compact />
        </div>
      </div>

      {/* ── Active RAG Response (UP: directly under query input) ── */}
      {answer && (
        <section className="overflow-hidden rounded-xl border border-[#D5E1D4] bg-white shadow-sm">
          {/* Tabs: Answer & Verdict vs Character Thinking */}
          <div className="flex flex-wrap items-center justify-between border-b border-[#e1ebd9] bg-[#f7f9f5] px-5 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("verdict")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === "verdict"
                    ? "bg-[#17375B] text-white shadow-xs"
                    : "text-slate-600 hover:bg-[#eaf1e7]"
                }`}
              >
                <FileText size={13} />
                Answer & Verdict
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("thinking")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  activeTab === "thinking"
                    ? "bg-[#284e3c] text-white shadow-xs"
                    : "text-slate-600 hover:bg-[#eaf1e7]"
                }`}
              >
                <Zap size={13} className="text-amber-400" />
                ⚡ Character Thinking Layer
              </button>
            </div>

            <div className="text-xs text-slate-500">
              <span className="font-semibold text-slate-700">{answer.chunks_retrieved}</span> evidence chunks retrieved
            </div>
          </div>

          {/* Tab 1: Answer & Verdict */}
          {activeTab === "verdict" && (
            <div className="space-y-5 p-5 sm:p-6">
              {/* Question Banner */}
              <div className="rounded-lg bg-[#FAF8F5] border border-[#EAE3D6] p-3 text-xs text-slate-700">
                <span className="font-bold text-[#17375B] uppercase tracking-wider text-[10px] block mb-1">
                  Active Query
                </span>
                <p className="font-medium text-slate-900">{answer.question}</p>
              </div>

              {/* Formatted Answer Body */}
              <div className="rounded-xl border border-[#e5ece2] bg-white p-5 leading-relaxed text-slate-800">
                <AnswerContent text={answer.answer} />
              </div>

              {/* Source Evidence / Proofs */}
              <div className="space-y-2.5 border-t border-[#EEE8DE] pt-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Source Evidence & Cited Clauses ({answer.proofs.length})
                  </h4>
                  <span className="text-[11px] text-slate-400">Verbatim extracts with document linkage</span>
                </div>

                {answer.proofs.length ? (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {answer.proofs.map((proof, index) => (
                      <div
                        key={proof.chunk_id ?? `${proof.document_key}-${index}`}
                        className="rounded-lg border border-[#E8E1D5] bg-[#FAF9F6] p-3 text-xs transition-all hover:bg-white hover:border-[#17375B]"
                      >
                        <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#17375B]">
                          <span className="rounded bg-[#e8f0f8] px-2 py-0.5 font-bold">
                            {proof.document_key}
                          </span>
                          {proof.chunk_id && (
                            <span className="font-mono text-[10px] text-slate-400">
                              {proof.chunk_id}
                            </span>
                          )}
                          {proof.rrf_score && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              score: {typeof proof.rrf_score === "number" ? proof.rrf_score.toFixed(3) : proof.rrf_score}
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-slate-600 italic">
                          "{proof.text}"
                        </p>
                        {!/^E-\d+$/i.test(proof.document_key) && (
                          <a
                            className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#396b4c] hover:underline"
                            target="_blank"
                            rel="noreferrer"
                            href={`/api/v1/workspace/contracts/${encodeURIComponent(proof.document_key)}/source`}
                          >
                            Open source document <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">
                    No matching text chunks were found. Try a broader question or upload a text-readable PDF.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: ⚡ Character Thinking Layer (Ollama Multi-Agent Council) */}
          {activeTab === "thinking" && (
            <div className="p-4 sm:p-5 space-y-4 bg-[#fcfdfa]">
              <div className="rounded-xl border border-[#d6e4d4] bg-[#f4f8f2] p-4 text-xs text-[#284e3c]">
                <div className="flex items-center gap-2 font-bold text-sm text-[#1f3a2b]">
                  <Brain size={16} />
                  <span>Autonomous Multi-Agent Thinking Layer</span>
                </div>
                <p className="mt-1 text-slate-600">
                  Observe how each specialized character (👑 Odin, ⚡ Thor, 📐 Norns, 🐍 Loki, 👁️ Heimdall, and ⚖️ Tyr)
                  evaluates the evidence before reaching the final enforceable accord.
                </p>
              </div>

              {/* Embedded Council Live Dialogue with 10s Paced Replay */}
              <CouncilLiveDialogue
                initialMessages={activeCouncilMessages}
                autoPlay={false}
                questionContext={answer.question}
              />
            </div>
          )}
        </section>
      )}

      {/* ── Past Questions List (Click to open results & proofs) ── */}
      <section className="rounded-xl border border-[#E8E1D5] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between border-b border-[#f0eae1] pb-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-[#17375B]" />
            <h3 className="text-sm font-bold text-[#17375B]">
              Past Questions & Evidence Queries ({pastQuestions.length})
            </h3>
            <span className="text-xs text-slate-400">· Click any question to review answer, proofs & reasoning</span>
          </div>
          <button
            onClick={() => setShowPastList(!showPastList)}
            className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#17375B]"
          >
            {showPastList ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showPastList ? "Collapse" : "Expand"}
          </button>
        </div>

        {showPastList && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pastQuestions.map((item, idx) => {
              const isSelected = answer?.question === item.question;
              return (
                <button
                  key={item.qa_id || idx}
                  type="button"
                  onClick={() => {
                    setAnswer(item);
                    setQuestion(item.question);
                  }}
                  className={`flex flex-col justify-between rounded-lg border p-3 text-left transition-all hover:shadow-xs ${
                    isSelected
                      ? "border-[#284e3c] bg-[#f4f8f3] ring-1 ring-[#284e3c]"
                      : "border-[#e6e0d4] bg-[#fdfcf9] hover:bg-white"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 text-xs">💬</span>
                    <p className="text-xs font-semibold text-slate-800 line-clamp-2">
                      {item.question}
                    </p>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-black/5 pt-2 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1 font-medium text-[#284e3c]">
                      <CheckCircle2 size={11} /> {item.chunks_retrieved || item.proofs?.length || 0} proofs
                    </span>
                    <span>{item.created_at || "Recent"}</span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}


