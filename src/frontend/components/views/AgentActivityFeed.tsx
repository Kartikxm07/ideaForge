"use client";

import { useCallback, useEffect, useState } from "react";
import { Radio, RefreshCw } from "lucide-react";
import { odinApi, type OdinRun } from "@/lib/odin-api";

export function AgentActivityFeed({ compact = false }: { compact?: boolean; runId?: string | null }) {
  const [run, setRun] = useState<OdinRun | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const latest = await odinApi.latestAgentRun();
      setRun(latest?.status === "NOT_RUN" ? null : latest);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Activity is unavailable");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const token = localStorage.getItem("odin_token") || localStorage.getItem("ragnarok_token") || "";
    const stream = new EventSource(`/api/v1/workspace/stream?token=${encodeURIComponent(token)}`);
    stream.onopen = () => setConnected(true);
    stream.onerror = () => setConnected(false);
    stream.addEventListener("update", () => { void refresh(); });
    return () => stream.close();
  }, [refresh]);

  const messages = run?.messages ?? [];
  return (
    <section className={`rounded-xl border border-[#E8E1D5] bg-white ${compact ? "p-4" : "p-5"}`} aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17375B]"><Radio className="h-4 w-4 text-amber-600" /> Agent activity</h2>
          <p className="mt-1 text-xs text-slate-500">Recorded progress and messages from the latest multi-agent run. Private model reasoning is not shown.</p>
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${connected ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
          {connected ? "Live updates" : "Reconnecting"}
        </span>
      </div>
      {error ? <p role="status" className="mt-3 text-xs text-rose-700">{error}</p> : !run ? (
        <p className="mt-4 text-xs text-slate-500">No agent run has been recorded yet. Start an analysis to see its progress here.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
            <span>Run <code className="font-mono">{run.id?.slice(0, 8) ?? "latest"}</code></span>
            <span>Status <strong className="text-[#17375B]">{run.status}</strong></span>
            {run.document_keys?.length ? <span>Documents {run.document_keys.join(", ")}</span> : null}
          </div>
          {messages.length ? <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto border-t border-[#EEE8DE] pt-3">
            {messages.slice(-12).reverse().map((message) => (
              <li key={message.id} className="rounded-lg bg-[#F8F6F1] p-3">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <strong className="text-[#17375B]">{message.from}</strong><span className="text-slate-400">to {message.to}</span>
                  {message.at && <time className="ml-auto text-slate-400">{new Date(message.at).toLocaleTimeString()}</time>}
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700">{message.message}</p>
              </li>
            ))}
          </ol> : <div className="mt-4 flex items-center gap-2 text-xs text-slate-500"><RefreshCw className="h-3.5 w-3.5 animate-spin" />The run is {run.status.toLowerCase()}; its first progress message has not been recorded yet.</div>}
        </>
      )}
    </section>
  );
}
