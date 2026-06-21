# Aria — AI Refund Support Agent

A tool-calling support agent that handles e-commerce refund requests end to end: it looks up the customer and order in a mock CRM, checks the request against a written refund policy through a **deterministic policy engine**, and approves, denies, or escalates the case — explaining its reasoning the whole way. Every step streams live to an admin console.

Built with **Next.js 14** (App Router), **LangGraph.js**, and the **OpenAI API**.

```
/chat   → customer-facing chat (+ optional voice) interface
/admin  → live agent reasoning log / case ledger
```

---

## Architecture

### Why it's built this way

The LLM doesn't decide refund eligibility — **code does.** `check_refund_eligibility` is a plain deterministic TypeScript function (`src/lib/data/policy.ts`) that the agent calls as a tool. The model's job is to gather the right information, call that function, and explain its output in plain language — not to reason its way to a policy decision from scratch. This makes every decision auditable and removes the risk of the model hallucinating a rule that isn't in the policy document.

### Agent Loop (LangGraph)

```
        ┌─────────┐   tool_calls present   ┌─────────┐
 START →│  agent  │ ──────────────────────▶│  tools  │
        └─────────┘                         └─────────┘
             ▲                                    │
             └────────────────────────────────────┘
                    no tool_calls → END
```

- **`agent` node** — calls GPT-4o-mini (with all tools bound) on the running message history and decides what to do next.
- **`tools` node** — executes whatever tool(s) the model requested and feeds the results back in.
- The graph loops until the model responds with plain text instead of a tool call.
- A `recursionLimit` (18 steps) caps runaway loops; if hit, the case is automatically escalated to a human.

Every node emits structured events onto an in-memory event bus (`src/lib/agent/eventBus.ts`). The admin dashboard subscribes over Server-Sent Events (`/api/logs/stream`) and renders each case as a live ledger, grouped by session.

---

## Tools Available to the Agent

| Tool | Purpose |
|---|---|
| `get_refund_policy` | Returns the full policy document text |
| `lookup_customer` | Finds a customer by name, email, or ID |
| `lookup_order` | Finds an order by order ID |
| `check_refund_eligibility` | **Deterministic policy engine** — returns approve/deny/escalate + reasons |
| `approve_refund` | Finalizes an approved refund |
| `deny_refund` | Finalizes a denial with policy citation |
| `escalate_to_human` | Routes the case to a human agent |

---

## Refund Policy (enforced deterministically)

- **14-day** return window for **electronics**
- **30-day** return window for **apparel / home goods / beauty**
- **Consumables** are non-refundable once opened
- **Flash sale** items are final sale — no refunds under any circumstances
- **3+ approved refunds** in 12 months → automatic escalation to human
- 100% refund for defective/wrong items; 80% for change-of-mind (20% restocking fee)
- Opened beauty products are non-refundable (hygiene policy)

---

## Setup

```bash
# 1. Clone and install
git clone <repo>
cd refund-agent
npm install

# 2. Add your OpenAI API key
echo 'OPENAI_API_KEY=sk-...' > .env.local

# 3. Run
npm run dev
# → http://localhost:3000
```

---

## Test Scenarios

| Customer | Scenario | Expected |
|---|---|---|
| Aarav Shah | Sony headphones defective | ✅ Approved — 100% refund |
| Karan Patel | Monitor arm defective | ✅ Approved — 100% refund |
| Rohan Gupta | Wrong item received | ✅ Approved — 100% refund |
| Sneha Joshi | Nike shoes, change of mind, unopened | ✅ Approved — 80% refund |
| Divya Kapoor | Air purifier (delivered Jan 10, 160+ days ago) | ❌ Denied — outside return window |
| Vikram Nair | Apple Watch (3 prior refunds) | ⚠️ Escalated — refund abuse policy |
| Rahul Verma | Keychron keyboard (flash sale) | ❌ Denied — final sale |
| Nikhil Bose | Protein powder (opened) | ❌ Denied — consumable |
| Pooja Iyer | Skincare bundle (opened) | ❌ Denied — beauty hygiene policy |
| Anjali Singh | JBL speaker (in transit) | ❌ Denied — not yet delivered |

---

## Tech Stack

- **Next.js 14** App Router + TypeScript
- **LangGraph.js** (`@langchain/langgraph`) — explicit agent graph
- **OpenAI** (`gpt-4o-mini`) — LLM backbone
- **Zod** — tool schema validation
- **Server-Sent Events** — real-time admin log streaming
- **Web Speech API** — browser-native voice input (Chrome)
- **Tailwind CSS** — UI styling
