export const BILLING_PLANS = {
  FREE: {
    id: "FREE",
    name: "Free",
    credits: 2,
    amountPaise: 0,
    currency: "INR",
    displayPrice: "₹0",
    features: ["2 lifetime reels", "Standard processing"],
    purchasable: false,
  },
  PRO_20: {
    id: "PRO_20",
    name: "Creator 20",
    credits: 20,
    amountPaise: 99900,
    currency: "INR",
    displayPrice: "₹999",
    features: ["20 reel credits", "AI captions and hooks"],
    purchasable: true,
  },
  PRO_50: {
    id: "PRO_50",
    name: "Creator 50",
    credits: 50,
    amountPaise: 199900,
    currency: "INR",
    displayPrice: "₹1,999",
    features: ["50 reel credits", "AI captions and hooks"],
    purchasable: true,
  },
} as const;

export type BillingPlanId = keyof typeof BILLING_PLANS;
export type PurchasablePlan = (typeof BILLING_PLANS)["PRO_20"] | (typeof BILLING_PLANS)["PRO_50"];

export function getPurchasablePlan(planId: string): PurchasablePlan | undefined {
  if (planId === "PRO_20" || planId === "PRO_50") return BILLING_PLANS[planId];
  return undefined;
}
