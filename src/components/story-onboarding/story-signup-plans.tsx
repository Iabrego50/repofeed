import { useState } from "react";
import { Link } from "react-router-dom";
import { IntervalToggle, PlanColumn } from "@/components/plan-grid.tsx";
import { LANDING_PATH } from "@/app-paths.ts";
import { PLANS, SALES_MAILTO, type Interval } from "@/lib/plans.ts";

/**
 * Pricing on the web story finish / sign-up step (Slopstrap-styled).
 * Self-serve: Pro plan goes to Stripe checkout; Team/Business show demo CTA.
 */
export default function StorySignupPlans({
  onStartFree,
  onStartPaid,
}: {
  onStartFree: () => void;
  onStartPaid: (plan: "pro" | "team" | "business", interval: Interval) => void;
}) {
  const [interval, setInterval] = useState<Interval>("year");

  return (
    <div className="slop-card mt-8 space-y-5 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--slop-text-muted)] uppercase">Choose your plan</p>
          <p className="mt-1 text-sm text-[var(--slop-text-muted)]">
            Start with Pro. Viewers are free.
          </p>
        </div>
        <IntervalToggle value={interval} onChange={setInterval} />
      </div>
      <div className="grid gap-3 sm:grid-cols-1">
        {/* Show only Pro plan prominently */}
        {PLANS.filter((p) => p.id === "pro").map((plan) => (
          <PlanColumn
            key={plan.id}
            plan={plan}
            interval={interval}
            action={
              <button
                type="button"
                className="slop-btn slop-btn-primary h-10 w-full font-semibold"
                onClick={() => onStartPaid("pro", interval)}
              >
                Get started →
              </button>
            }
          />
        ))}
      </div>
      <p className="text-center text-sm text-[var(--slop-text-muted)]">
        Buying for a team?{" "}
        <a href={SALES_MAILTO} className="font-medium underline underline-offset-4">
          Talk to us
        </a>
      </p>
    </div>
  );
}
