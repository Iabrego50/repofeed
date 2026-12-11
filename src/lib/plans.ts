import type { Plan } from "@/schema/validators.ts";

export type Interval = "month" | "year";

/** Public marketing / checkout plan ids. `pro` stays the internal id for Researcher. */
export type MarketingPlanId = "pro" | "team" | "business" | "enterprise";

export type CheckoutPlan = "pro" | "team" | "business";

export type PlanCard = {
  id: MarketingPlanId;
  name: string;
  tagline: string;
  /** Monthly price in USD, by billing interval (yearly shown per month). Null = custom. */
  price: Record<Interval, number> | null;
  unit: string;
  features: string[];
  highlight?: boolean;
  /** Yearly total when billed annually (for copy). */
  yearlyTotal?: number;
};

export const SALES_EMAIL = "hello@repofeed.ai";
export const SALES_MAILTO = `mailto:${SALES_EMAIL}`;
/** Demo request flow (product story ends with demo email). */
export const DEMO_REQUEST_PATH = "/welcome";
/** Opens the story straight on the free 60-day pilot request. */
export const PILOT_REQUEST_PATH = "/welcome?storyStep=pilot";
/** Opens the story straight on the account sign-up step. */
export const SIGNUP_PATH = "/welcome?storyStep=signup";

export const PLANS: PlanCard[] = [
  {
    id: "pro",
    name: "Pro",
    tagline: "For individual researchers",
    price: { month: 29, year: 24 },
    unit: "per month",
    yearlyTotal: 288,
    features: [
      "Unlimited studies",
      "1 editor",
      "Free viewers",
      "AI insight scenes",
      "PowerPoint exports",
    ],
  },
  {
    id: "team",
    name: "Team",
    tagline: "For research teams",
    price: { month: 99, year: 79 },
    unit: "per editor / month",
    yearlyTotal: 948,
    features: [
      "Everything in Researcher",
      "Unlimited editors (billed per seat, min. 2)",
      "Unlimited members and viewers",
      "Shared workspace for studies",
      "Priority support",
    ],
  },
  {
    id: "business",
    name: "Business",
    tagline: "For research orgs",
    price: { month: 499, year: 399 },
    unit: "per month",
    yearlyTotal: 4788,
    highlight: true,
    features: [
      "Everything in Team",
      "5 editors included",
      "Extra editors $89/mo or $69/mo billed yearly",
      "Higher AI generation allowance",
      "Workspace analytics",
      "Admin controls",
      "SSO and invoicing on request",
    ],
  },
  {
    id: "enterprise",
    name: "Enterprise",
    tagline: "Custom annual contracts",
    price: null,
    unit: "annual",
    features: [
      "Everything in Business",
      "Custom editor volume",
      "Procurement and security review",
      "Dedicated onboarding",
      "Talk to sales for pricing",
    ],
  },
];

/** Plans that can go through Stripe checkout when price env vars are set. */
export const CHECKOUT_PLANS: CheckoutPlan[] = ["pro", "team", "business"];

export function isCheckoutPlan(value: string): value is CheckoutPlan {
  return value === "pro" || value === "team" || value === "business";
}

/** Public list prices we benchmarked against (per editor / seat, per month). */
export function comparison(interval: Interval) {
  const researcher = PLANS.find((p) => p.id === "pro");
  const price = researcher?.price ? formatPrice(researcher.price[interval]) : "";
  return [
    { name: `repofeed.ai Researcher${interval === "year" ? " (yearly)" : ""}`, price },
    { name: "Looppanel Pro", price: "~$79" },
    { name: "Condens Business", price: "~$100" },
    { name: "Dovetail / Marvin", price: "Quote only" },
  ];
}

export const PLAN_LABEL: Record<Plan, string> = {
  free: "Free",
  pro: "Pro",
  team: "Team",
  business: "Business",
};

export function formatPrice(n: number): string {
  return n % 1 === 0 ? `$${n}` : `$${n.toFixed(2)}`;
}

export function planDisplayName(plan: Plan | MarketingPlanId): string {
  if (plan === "enterprise") return "Enterprise";
  return PLAN_LABEL[plan] ?? plan;
}
