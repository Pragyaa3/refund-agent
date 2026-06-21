// src/app/api/logs/stream/route.ts
import { eventBus, AgentEvent } from "@/lib/agent/eventBus";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      // Send existing history first
      const history = eventBus.getHistory();
      if (history.length > 0) {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "history", events: history })}\n\n`)
        );
      }

      const handler = (event: AgentEvent) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: "event", event })}\n\n`));
        } catch {
          // client disconnected
        }
      };

      eventBus.on("agent_event", handler);

      // Heartbeat every 15s
      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          clearInterval(heartbeat);
        }
      }, 15000);

      // Cleanup on close
      const cleanup = () => {
        clearInterval(heartbeat);
        eventBus.off("agent_event", handler);
      };

      // Store cleanup on controller for later
      (controller as unknown as { _cleanup: () => void })._cleanup = cleanup;
    },
    cancel() {
      // Called when client disconnects
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
