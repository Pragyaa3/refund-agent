// src/lib/agent/eventBus.ts
import { EventEmitter } from "events";

export type AgentEventType =
  | "agent_thinking"
  | "tool_call"
  | "tool_result"
  | "tool_error"
  | "retry"
  | "final_response"
  | "case_resolved"
  | "escalated"
  | "error";

export interface AgentEvent {
  sessionId: string;
  type: AgentEventType;
  timestamp: string;
  data: Record<string, unknown>;
}

class EventBus extends EventEmitter {
  private history: AgentEvent[] = [];

  emit(event: string, payload: AgentEvent): boolean {
    this.history.push(payload);
    // Keep last 500 events
    if (this.history.length > 500) this.history.shift();
    return super.emit(event, payload);
  }

  getHistory(): AgentEvent[] {
    return [...this.history];
  }

  getSessionHistory(sessionId: string): AgentEvent[] {
    return this.history.filter(e => e.sessionId === sessionId);
  }
}

// Singleton — works for single-instance demo
const globalBus = global as typeof global & { __eventBus?: EventBus };
if (!globalBus.__eventBus) {
  globalBus.__eventBus = new EventBus();
  globalBus.__eventBus.setMaxListeners(50);
}

export const eventBus = globalBus.__eventBus;

export function emitEvent(sessionId: string, type: AgentEventType, data: Record<string, unknown>) {
  const event: AgentEvent = {
    sessionId,
    type,
    timestamp: new Date().toISOString(),
    data,
  };
  eventBus.emit("agent_event", event);
}
