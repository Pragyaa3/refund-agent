"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Terminal, Sparkles, MessageSquare, CheckCircle2, XCircle, AlertTriangle,
  ChevronRight, Cpu, Wrench, Database, ArrowLeftRight, Activity
} from "lucide-react";

interface AgentEvent {
  sessionId: string;
  type: string;
  timestamp: string;
  data: Record<string, unknown>;
}

interface SessionGroup {
  sessionId: string;
  events: AgentEvent[];
  resolution: "approved" | "denied" | "escalated" | "pending";
  startTime: string;
}

const EVENT_META: Record<string, { label: string; color: string; icon: React.ReactNode; bg: string }> = {
  agent_thinking: { label: "Agent Thinking", color: "text-sky-400", bg: "bg-sky-500/10 border-sky-500/20", icon: <Cpu size={11} /> },
  tool_call:      { label: "Tool Call",      color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", icon: <Wrench size={11} /> },
  tool_result:    { label: "Tool Result",    color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", icon: <Database size={11} /> },
  tool_error:     { label: "Tool Error",     color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20", icon: <XCircle size={11} /> },
  retry:          { label: "Retry",          color: "text-amber-300", bg: "bg-amber-500/10 border-amber-500/20", icon: <ArrowLeftRight size={11} /> },
  final_response: { label: "Final Response", color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20", icon: <MessageSquare size={11} /> },
  case_resolved:  { label: "Case Resolved",  color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", icon: <CheckCircle2 size={11} /> },
  escalated:      { label: "Escalated",      color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", icon: <AlertTriangle size={11} /> },
  error:          { label: "Error",          color: "text-rose-400", bg: "bg-rose-500/10 border-rose-500/20", icon: <XCircle size={11} /> },
};

function groupBySessions(events: AgentEvent[]): SessionGroup[] {
  const map = new Map<string, AgentEvent[]>();
  for (const e of events) {
    if (!map.has(e.sessionId)) map.set(e.sessionId, []);
    map.get(e.sessionId)!.push(e);
  }

  return Array.from(map.entries()).map(([sessionId, evts]) => {
    const resolution = evts.reduce<"approved" | "denied" | "escalated" | "pending">((acc, e) => {
      if (e.type === "case_resolved") {
        const action = e.data.action as string;
        if (action === "approved") return "approved";
        if (action === "denied") return "denied";
        if (action === "escalated") return "escalated";
      }
      if (e.type === "escalated") return "escalated";
      return acc;
    }, "pending");

    return {
      sessionId,
      events: evts,
      resolution,
      startTime: evts[0]?.timestamp ?? "",
    };
  }).reverse();
}

function ResolutionBadge({ resolution }: { resolution: string }) {
  const cfg = {
    approved:  { label: "Approved",  class: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30", icon: <CheckCircle2 size={10} /> },
    denied:    { label: "Denied",    class: "text-rose-400 bg-rose-500/10 border-rose-500/30",          icon: <XCircle size={10} /> },
    escalated: { label: "Escalated", class: "text-amber-400 bg-amber-500/10 border-amber-500/30",       icon: <AlertTriangle size={10} /> },
    pending:   { label: "Active",    class: "text-sky-400 bg-sky-500/10 border-sky-500/30",             icon: <Activity size={10} /> },
  }[resolution] ?? { label: "Unknown", class: "text-[#6b6b8a] bg-[#1e1e2e]", icon: null };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold ${cfg.class}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

function EventRow({ event }: { event: AgentEvent }) {
  const [expanded, setExpanded] = useState(false);
  const meta = EVENT_META[event.type] ?? { label: event.type, color: "text-[#9898b8]", bg: "bg-[#16161f] border-[#1e1e2e]", icon: <ChevronRight size={11} /> };
  const hasData = Object.keys(event.data).length > 0;
  const time = new Date(event.timestamp).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

  return (
    <div className={`log-entry border rounded-lg overflow-hidden ${meta.bg}`}>
      <button
        className="w-full flex items-center gap-2 px-3 py-2 text-left"
        onClick={() => hasData && setExpanded(p => !p)}
      >
        <span className={meta.color}>{meta.icon}</span>
        <span className={`text-[11px] font-semibold ${meta.color}`}>{meta.label}</span>
        {event.type === "tool_call" && (
          <span className="text-[10px] text-[#9898b8] font-mono bg-[#0a0a0f]/40 px-1.5 py-0.5 rounded">
            {String(event.data.toolName ?? "")}
          </span>
        )}
        {event.type === "tool_result" && (
          <span className="text-[10px] text-[#6b6b8a]">← {String(event.data.toolName ?? "")}</span>
        )}
        {event.type === "case_resolved" && (
          <ResolutionBadge resolution={String(event.data.action ?? "")} />
        )}
        <span className="ml-auto text-[9px] text-[#3d3d55] font-mono">{time}</span>
        {hasData && (
          <ChevronRight size={10} className={`text-[#3d3d55] transition-transform ${expanded ? "rotate-90" : ""}`} />
        )}
      </button>
      {expanded && hasData && (
        <div className="px-3 pb-3 border-t border-[#1e1e2e]/50">
          <pre className="text-[10px] text-[#9898b8] font-mono leading-relaxed mt-2 whitespace-pre-wrap break-all max-h-48 overflow-y-auto">
            {JSON.stringify(event.data, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  const [events, setEvents] = useState<AgentEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const es = new EventSource("/api/logs/stream");

    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);

    es.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === "history") {
          setEvents(msg.events);
        } else if (msg.type === "event") {
          setEvents(prev => [...prev, msg.event]);
        }
      } catch { /* skip */ }
    };

    return () => es.close();
  }, []);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [events]);

  const sessions = groupBySessions(events);
  const activeSession = selectedSession ?? sessions[0]?.sessionId ?? null;
  const activeEvents = events.filter(e => e.sessionId === activeSession);
  const activeGroup = sessions.find(s => s.sessionId === activeSession);

  const stats = {
    total: sessions.length,
    approved: sessions.filter(s => s.resolution === "approved").length,
    denied: sessions.filter(s => s.resolution === "denied").length,
    escalated: sessions.filter(s => s.resolution === "escalated").length,
  };

  return (
    <div className="flex h-screen bg-[#0a0a0f] overflow-hidden font-sans">
      {/* Left panel: session list */}
      <aside className="w-72 flex-shrink-0 border-r border-[#1e1e2e] bg-[#111118] flex flex-col">
        {/* Header */}
        <div className="px-5 py-5 border-b border-[#1e1e2e]">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-500 to-sky-500 flex items-center justify-center">
              <Sparkles size={13} className="text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white">Aria Admin</div>
              <div className="flex items-center gap-1 mt-0.5">
                <div className={`w-1.5 h-1.5 rounded-full ${connected ? "bg-emerald-400 live-dot" : "bg-[#3d3d55]"}`} />
                <span className="text-[10px] text-[#6b6b8a]">{connected ? "Live" : "Disconnected"}</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "Total", val: stats.total, color: "text-white" },
              { label: "OK", val: stats.approved, color: "text-emerald-400" },
              { label: "Denied", val: stats.denied, color: "text-rose-400" },
              { label: "Esc.", val: stats.escalated, color: "text-amber-400" },
            ].map(s => (
              <div key={s.label} className="bg-[#16161f] border border-[#1e1e2e] rounded-lg p-2 text-center">
                <div className={`text-lg font-bold ${s.color}`}>{s.val}</div>
                <div className="text-[9px] text-[#3d3d55]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Nav */}
        <div className="px-4 py-3 border-b border-[#1e1e2e]">
          <Link href="/chat" className="flex items-center gap-2 text-xs text-[#6b6b8a] hover:text-[#9898b8] transition-colors">
            <MessageSquare size={12} />
            Back to Customer Chat
          </Link>
        </div>

        {/* Session list */}
        <div className="flex-1 overflow-y-auto">
          <div className="px-4 pt-4 pb-2 text-[10px] font-semibold text-[#3d3d55] uppercase tracking-wider">
            Case Ledger ({sessions.length})
          </div>
          {sessions.length === 0 && (
            <div className="px-4 py-8 text-center text-xs text-[#3d3d55]">
              No sessions yet.<br />Start a conversation in /chat.
            </div>
          )}
          {sessions.map(s => (
            <button
              key={s.sessionId}
              onClick={() => setSelectedSession(s.sessionId)}
              className={`w-full text-left px-4 py-3 border-b border-[#1e1e2e] transition-colors ${
                activeSession === s.sessionId ? "bg-[#16161f]" : "hover:bg-[#111118]"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-mono text-[#6b6b8a]">{s.sessionId.slice(0, 12)}…</span>
                <ResolutionBadge resolution={s.resolution} />
              </div>
              <div className="text-[10px] text-[#3d3d55]">
                {s.events.length} events · {new Date(s.startTime).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Main log area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 border-b border-[#1e1e2e] bg-[#111118]">
          <div className="flex items-center gap-3">
            <Terminal size={16} className="text-violet-400" />
            <div>
              <div className="text-sm font-semibold text-white">Agent Reasoning Log</div>
              {activeSession && (
                <div className="text-[10px] text-[#3d3d55] font-mono">Session: {activeSession}</div>
              )}
            </div>
          </div>
          {activeGroup && <ResolutionBadge resolution={activeGroup.resolution} />}
        </header>

        {/* Events */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {!activeSession ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <Terminal size={32} className="text-[#1e1e2e] mb-4" />
              <div className="text-sm text-[#3d3d55]">No session selected</div>
              <div className="text-xs text-[#3d3d55] mt-1">Start a conversation in <Link href="/chat" className="text-violet-400 hover:underline">/chat</Link></div>
            </div>
          ) : activeEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full">
              <div className="text-sm text-[#3d3d55]">Waiting for events…</div>
            </div>
          ) : (
            <div className="space-y-2 max-w-3xl">
              {activeEvents.map((e, i) => (
                <EventRow key={`${e.sessionId}-${i}`} event={e} />
              ))}
              <div ref={logsEndRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
