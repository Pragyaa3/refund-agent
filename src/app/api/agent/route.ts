// src/app/api/agent/route.ts
import { HumanMessage, AIMessage } from "@langchain/core/messages";
import { buildAgentGraph, serializeMessages } from "@/lib/agent/graph";
import { emitEvent } from "@/lib/agent/eventBus";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const { messages, sessionId } = await req.json() as {
    messages: Array<{ role: string; content: string }>;
    sessionId: string;
  };

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const graph = buildAgentGraph(sessionId);

        // Convert to LangChain message format
        const langchainMessages = messages.map(m =>
          m.role === "user" ? new HumanMessage(m.content) : new AIMessage(m.content)
        );

        let finalContent = "";
        const RECURSION_LIMIT = 18;
        let steps = 0;

        const result = await graph.invoke(
          { messages: langchainMessages },
          { recursionLimit: RECURSION_LIMIT }
        );

        // Check if we hit the recursion limit
        const allMessages = result.messages;
        steps = allMessages.length;

        if (steps >= RECURSION_LIMIT - 1) {
          // Auto-escalate on runaway loop
          emitEvent(sessionId, "escalated", {
            reason: "Agent reached maximum reasoning steps — case auto-escalated to human review.",
          });
          send({
            type: "text",
            content: "I'm sorry — this case has exceeded my ability to resolve automatically. I've escalated it to a senior support agent who will contact you within 24 hours.",
          });
        } else {
          // Get the final assistant message
          const serialized = serializeMessages(allMessages);
          const lastAssistant = [...serialized].reverse().find(m => m.role === "assistant");
          finalContent = lastAssistant?.content ?? "I've processed your request.";
          send({ type: "text", content: finalContent });
        }

        send({ type: "done", sessionId });
      } catch (err) {
        const errMsg = err instanceof Error ? err.message : String(err);
        emitEvent(sessionId, "error", { error: errMsg });
        send({ type: "error", message: "An error occurred processing your request. Please try again." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
