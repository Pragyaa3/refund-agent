// src/lib/agent/graph.ts
import { ChatOpenAI } from "@langchain/openai";
import { StateGraph, MessagesAnnotation, END } from "@langchain/langgraph";
import { ToolMessage, AIMessage, BaseMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { findCustomer, findOrder } from "@/lib/data/customers";
import { checkRefundEligibility, REFUND_POLICY_MARKDOWN } from "@/lib/data/policy";
import { emitEvent } from "./eventBus";

// ── Tools ──────────────────────────────────────────────────────────────────

const getRefundPolicy = tool(
  async () => REFUND_POLICY_MARKDOWN,
  {
    name: "get_refund_policy",
    description: "Returns the full refund policy document. Call this when you need to explain a policy rule to a customer.",
    schema: z.object({}),
  }
);

const lookupCustomer = tool(
  async ({ query }) => {
    const customer = findCustomer(query);
    if (!customer) return JSON.stringify({ error: "No customer found matching that name, email, or ID. Ask the customer to confirm their details." });
    return JSON.stringify({
      id: customer.id,
      name: customer.name,
      email: customer.email,
      tier: customer.tier,
      orderCount: customer.orders.length,
      orders: customer.orders.map(o => ({ orderId: o.orderId, product: o.product, amount: o.amount, status: o.status, deliveredDate: o.deliveredDate })),
      refundHistory: customer.refundHistory,
    });
  },
  {
    name: "lookup_customer",
    description: "Find a customer by their name, email address, or customer ID. Returns their profile, order list, and refund history.",
    schema: z.object({
      query: z.string().describe("Customer name, email, or ID to search for"),
    }),
  }
);

const lookupOrder = tool(
  async ({ orderId }) => {
    const result = findOrder(orderId);
    if (!result) return JSON.stringify({ error: `Order ${orderId} not found. Ask the customer to confirm the order ID.` });
    const { customer, order } = result;
    return JSON.stringify({ customerId: customer.id, customerName: customer.name, ...order });
  },
  {
    name: "lookup_order",
    description: "Look up a specific order by its order ID (e.g. ORD-1001). Returns full order details.",
    schema: z.object({
      orderId: z.string().describe("The order ID to look up"),
    }),
  }
);

const checkEligibility = tool(
  async ({ customerId, orderId, reason }) => {
    const customer = findCustomer(customerId);
    if (!customer) return JSON.stringify({ error: "Customer not found" });
    const result = findOrder(orderId);
    if (!result) return JSON.stringify({ error: "Order not found" });

    const eligibility = checkRefundEligibility(customer, result.order, reason as "defective" | "wrong_item" | "change_of_mind");
    return JSON.stringify({
      ...eligibility,
      orderProduct: result.order.product,
      orderAmount: result.order.amount,
      customerName: customer.name,
    });
  },
  {
    name: "check_refund_eligibility",
    description: "Deterministic policy engine — MUST be called before approving or denying any refund. Returns: approved/denied/escalate decision with exact reasons and refund amount.",
    schema: z.object({
      customerId: z.string().describe("Customer ID (e.g. C001)"),
      orderId: z.string().describe("Order ID (e.g. ORD-1001)"),
      reason: z.enum(["defective", "wrong_item", "change_of_mind"]).describe("Reason for the refund request"),
    }),
  }
);

const approveRefund = tool(
  async ({ customerId, orderId, refundAmount, reason }) => {
    return JSON.stringify({
      success: true,
      action: "approved",
      customerId,
      orderId,
      refundAmount,
      message: `Refund of ₹${refundAmount.toLocaleString("en-IN")} approved for order ${orderId}. Will be credited to original payment method within 5–7 business days.`,
      reason,
    });
  },
  {
    name: "approve_refund",
    description: "Finalize and record an approved refund. Only call after check_refund_eligibility returns 'approved'.",
    schema: z.object({
      customerId: z.string(),
      orderId: z.string(),
      refundAmount: z.number().describe("Amount to refund in INR"),
      reason: z.string().describe("Brief explanation of why refund was approved"),
    }),
  }
);

const denyRefund = tool(
  async ({ customerId, orderId, reason }) => {
    return JSON.stringify({
      success: true,
      action: "denied",
      customerId,
      orderId,
      refundAmount: 0,
      message: `Refund denied for order ${orderId}. Reason: ${reason}`,
      reason,
    });
  },
  {
    name: "deny_refund",
    description: "Finalize and record a denied refund. Only call after check_refund_eligibility returns 'denied'.",
    schema: z.object({
      customerId: z.string(),
      orderId: z.string(),
      reason: z.string().describe("Clear explanation of why the refund was denied, citing the specific policy rule"),
    }),
  }
);

const escalateToHuman = tool(
  async ({ customerId, orderId, reason }) => {
    return JSON.stringify({
      success: true,
      action: "escalated",
      customerId,
      orderId,
      message: `Case escalated to a human agent. Reason: ${reason}. A senior support agent will contact the customer within 24 hours.`,
      reason,
    });
  },
  {
    name: "escalate_to_human",
    description: "Route a case to a human agent. Use when check_refund_eligibility returns 'escalate', or when the situation is genuinely ambiguous.",
    schema: z.object({
      customerId: z.string(),
      orderId: z.string(),
      reason: z.string().describe("Why this case needs human review"),
    }),
  }
);

const TOOLS = [getRefundPolicy, lookupCustomer, lookupOrder, checkEligibility, approveRefund, denyRefund, escalateToHuman];

// ── Agent builder ──────────────────────────────────────────────────────────

export function buildAgentGraph(sessionId: string) {
  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0,
    apiKey: process.env.OPENAI_API_KEY,
  }).bindTools(TOOLS);

  const SYSTEM_PROMPT = `You are Aria, an AI customer support agent for ShopEase e-commerce platform. Your job is to handle refund requests professionally, accurately, and empathetically.

CRITICAL RULES:
1. You MUST call check_refund_eligibility before approving, denying, or escalating any refund.
2. Never approve or deny based on your own reasoning — always let the policy engine decide, then explain its output.
3. If customer or order information is missing or unclear, ask a clarifying question. Never guess or hallucinate order IDs.
4. After check_refund_eligibility returns:
   - "approved" → call approve_refund with the exact refundAmount from the result
   - "denied" → call deny_refund with clear policy explanation
   - "escalate" → call escalate_to_human immediately
5. Always cite the specific policy rule when explaining a decision.
6. Be warm and professional — acknowledge frustration, don't be robotic.

Today's date is June 21, 2026.`;

  async function agentNode(state: typeof MessagesAnnotation.State) {
    emitEvent(sessionId, "agent_thinking", { messageCount: state.messages.length });

    const systemMessage = { role: "system" as const, content: SYSTEM_PROMPT };
    const response = await model.invoke([systemMessage, ...state.messages]);

    if (response.tool_calls && response.tool_calls.length > 0) {
      for (const tc of response.tool_calls) {
        emitEvent(sessionId, "tool_call", {
          toolName: tc.name,
          toolInput: tc.args,
          toolCallId: tc.id,
        });
      }
    } else {
      emitEvent(sessionId, "final_response", {
        content: typeof response.content === "string" ? response.content : JSON.stringify(response.content),
      });
    }

    return { messages: [response] };
  }

  async function toolsNode(state: typeof MessagesAnnotation.State) {
    const lastMessage = state.messages[state.messages.length - 1] as AIMessage;
    const toolMessages: ToolMessage[] = [];

    for (const toolCall of lastMessage.tool_calls ?? []) {
      const toolFn = TOOLS.find(t => t.name === toolCall.name);
      if (!toolFn) {
        const errMsg = new ToolMessage({
          content: JSON.stringify({ error: `Tool '${toolCall.name}' not found` }),
          tool_call_id: toolCall.id ?? "",
          name: toolCall.name,
        });
        emitEvent(sessionId, "tool_error", { toolName: toolCall.name, error: "Tool not found" });
        toolMessages.push(errMsg);
        continue;
      }

      try {
        const result = await toolFn.invoke(toolCall.args);
        const resultStr = typeof result === "string" ? result : JSON.stringify(result);

        emitEvent(sessionId, "tool_result", {
          toolName: toolCall.name,
          result: resultStr,
        });

        // Detect case resolution
        try {
          const parsed = JSON.parse(resultStr);
          if (parsed.action && ["approved", "denied", "escalated"].includes(parsed.action)) {
            emitEvent(sessionId, "case_resolved", {
              action: parsed.action,
              orderId: parsed.orderId,
              refundAmount: parsed.refundAmount ?? 0,
            });
          }
        } catch { /* non-JSON result, skip */ }

        toolMessages.push(new ToolMessage({
          content: resultStr,
          tool_call_id: toolCall.id ?? "",
          name: toolCall.name,
        }));
      } catch (err) {
        const errStr = err instanceof Error ? err.message : String(err);
        emitEvent(sessionId, "tool_error", { toolName: toolCall.name, error: errStr });
        emitEvent(sessionId, "retry", { toolName: toolCall.name, reason: "Tool execution failed" });
        toolMessages.push(new ToolMessage({
          content: JSON.stringify({ error: errStr }),
          tool_call_id: toolCall.id ?? "",
          name: toolCall.name,
        }));
      }
    }

    return { messages: toolMessages };
  }

  function shouldContinue(state: typeof MessagesAnnotation.State): "tools" | typeof END {
    const last = state.messages[state.messages.length - 1] as AIMessage;
    const hasCalls = last.tool_calls && last.tool_calls.length > 0;
    return hasCalls ? "tools" : END;
  }

  const graph = new StateGraph(MessagesAnnotation)
    .addNode("agent", agentNode)
    .addNode("tools", toolsNode)
    .addEdge("__start__", "agent")
    .addConditionalEdges("agent", shouldContinue)
    .addEdge("tools", "agent")
    .compile();

  return graph;
}

export type AgentGraph = ReturnType<typeof buildAgentGraph>;

// Serialize messages for client
export function serializeMessages(messages: BaseMessage[]) {
  return messages.map(m => ({
    role: m._getType() === "human" ? "user" : m._getType() === "ai" ? "assistant" : m._getType(),
    content: typeof m.content === "string" ? m.content : JSON.stringify(m.content),
  })).filter(m => m.content && !m.content.startsWith("[{\"type\":\"tool"));
}
