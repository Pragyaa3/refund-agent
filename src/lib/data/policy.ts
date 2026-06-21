// src/lib/data/policy.ts
import { Customer, Order } from "./customers";

export const REFUND_POLICY_MARKDOWN = `
# Aria Refund Policy — ShopEase Platform
*Effective June 2026*

## Return Windows
- **Electronics:** 14 days from delivery date
- **Apparel / Home Goods / Beauty:** 30 days from delivery date
- **Consumables** (food, supplements, protein): **Non-refundable** once opened
- **Flash Sale items:** Final sale — no refunds under any circumstances

## Condition Requirements
- Items must be in original, unopened condition for change-of-mind returns
- Defective or wrong items are eligible regardless of condition
- Opened beauty/skincare products are non-refundable (hygiene policy)

## Refund Amounts
| Reason | Refund % |
|---|---|
| Defective item | 100% |
| Wrong item delivered | 100% |
| Unopened / change of mind | 80% (20% restocking) |
| Opened / used (non-defective) | 0% |

## Eligibility Blockers
- Order must be in **delivered** status (not in-transit or processing)
- Customer must have **fewer than 3 approved refunds** in the past 12 months
- Customers with **3 or more** approved refunds in 12 months are auto-denied and escalated

## Processing
- Approved refunds processed in 5–7 business days to original payment method
- Shipping charges are non-refundable
`;

export type RefundDecision = "approved" | "denied" | "escalate";

export interface EligibilityResult {
  decision: RefundDecision;
  refundAmount: number;
  refundPercent: number;
  reasons: string[];
  policyRulesCited: string[];
}

const RETURN_WINDOWS: Record<string, number> = {
  electronics: 14,
  apparel: 30,
  home_goods: 30,
  beauty: 30,
  consumable: 0,
};

export function checkRefundEligibility(
  customer: Customer,
  order: Order,
  reason: "defective" | "wrong_item" | "change_of_mind"
): EligibilityResult {
  const today = new Date("2026-06-21");
  const denialReasons: string[] = [];
  const policyRules: string[] = [];

  // --- Rule 1: Flash sale ---
  if (order.flashSale) {
    return {
      decision: "denied",
      refundAmount: 0,
      refundPercent: 0,
      reasons: ["This item was purchased during a flash sale and is final sale — no refunds apply."],
      policyRulesCited: ["Flash Sale Policy: Flash sale items are non-refundable under any circumstances."],
    };
  }

  // --- Rule 2: Order must be delivered ---
  if (order.status !== "delivered" || !order.deliveredDate) {
    return {
      decision: "denied",
      refundAmount: 0,
      refundPercent: 0,
      reasons: [`Order ${order.orderId} is currently '${order.status}' — refunds can only be processed after delivery.`],
      policyRulesCited: ["Eligibility: Order must be in delivered status."],
    };
  }

  // --- Rule 3: Consumables ---
  if (order.category === "consumable" && order.condition === "opened") {
    return {
      decision: "denied",
      refundAmount: 0,
      refundPercent: 0,
      reasons: ["Consumable products (supplements, protein, food) are non-refundable once opened."],
      policyRulesCited: ["Consumables Policy: Non-refundable once opened."],
    };
  }

  // --- Rule 4: Return window ---
  const deliveredDate = new Date(order.deliveredDate);
  const daysSince = Math.floor((today.getTime() - deliveredDate.getTime()) / (1000 * 60 * 60 * 24));
  const windowDays = RETURN_WINDOWS[order.category] ?? 30;

  if (windowDays === 0) {
    denialReasons.push(`${order.category} items are non-refundable.`);
    policyRules.push("Consumables Policy: Non-refundable.");
  } else if (daysSince > windowDays && reason !== "defective" && reason !== "wrong_item") {
    denialReasons.push(
      `Return window expired. ${windowDays}-day window for ${order.category.replace("_", " ")} ended — item delivered ${daysSince} days ago.`
    );
    policyRules.push(`Return Windows: ${order.category.replace("_", " ")} items must be returned within ${windowDays} days.`);
  }

  // --- Rule 5: Refund abuse ---
  const oneYearAgo = new Date(today);
  oneYearAgo.setFullYear(today.getFullYear() - 1);
  const recentApproved = customer.refundHistory.filter(
    r => r.status === "approved" && new Date(r.date) >= oneYearAgo
  ).length;

  if (recentApproved >= 3) {
    return {
      decision: "escalate",
      refundAmount: 0,
      refundPercent: 0,
      reasons: [
        `Customer has ${recentApproved} approved refunds in the past 12 months (limit: 3). Case automatically escalated to human review.`,
      ],
      policyRulesCited: ["Abuse Policy: 3+ approved refunds in 12 months triggers mandatory human escalation."],
    };
  }

  if (recentApproved >= 2) {
    policyRules.push(`Abuse Policy: Customer flagged — ${recentApproved} approved refunds in past 12 months.`);
  }

  // --- Rule 6: Condition vs reason ---
  if (reason === "change_of_mind" && (order.condition === "opened" || order.condition === "used")) {
    if (order.category === "beauty") {
      denialReasons.push("Opened beauty/skincare products are non-refundable for change-of-mind returns (hygiene policy).");
      policyRules.push("Condition Requirements: Opened beauty products are non-refundable.");
    } else {
      denialReasons.push("Change-of-mind refunds require the item to be in unopened, original condition.");
      policyRules.push("Condition Requirements: Change-of-mind returns must be unopened.");
    }
  }

  if (denialReasons.length > 0) {
    return {
      decision: "denied",
      refundAmount: 0,
      refundPercent: 0,
      reasons: denialReasons,
      policyRulesCited: policyRules,
    };
  }

  // --- Calculate refund ---
  let refundPercent = 0;
  if (reason === "defective" || reason === "wrong_item") {
    refundPercent = 100;
    policyRules.push("Refund Amounts: 100% refund for defective or wrong items.");
  } else {
    refundPercent = 80;
    policyRules.push("Refund Amounts: 80% refund for change-of-mind (20% restocking fee).");
  }

  const refundAmount = Math.round((order.amount * refundPercent) / 100);

  const approvalReasons = [
    `Order delivered ${daysSince} day(s) ago — within the ${windowDays}-day return window.`,
    reason === "defective"
      ? "Item reported as defective — qualifies for full refund."
      : reason === "wrong_item"
      ? "Wrong item was delivered — qualifies for full refund."
      : "Item is in original condition — qualifies for 80% refund (20% restocking fee).",
  ];

  if (recentApproved > 0) {
    approvalReasons.push(`Note: Customer has ${recentApproved} prior approved refund(s) in the past 12 months.`);
  }

  return {
    decision: "approved",
    refundAmount,
    refundPercent,
    reasons: approvalReasons,
    policyRulesCited: policyRules,
  };
}
