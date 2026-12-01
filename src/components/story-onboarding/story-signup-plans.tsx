import { useState } from "react";
import { Link } from "react-router-dom";
import { IntervalToggle, PlanColumn } from "@/components/plan-grid.tsx";
import { LANDING_PATH } from "@/app-paths.ts";
import { PLANS, SALES_MAILTO, type Interval } from "@/lib/plans.ts";

/**
 * Pricing on the web story finish / sign-up step (Slopstrap-styled).
 * Sales-led: every public CTA continues the demo request flow; Stripe checkout stays on /billing.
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
          <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--slop-text-muted)] uppercase">Plans</p>
          <p className="mt-1 text-sm text-[var(--slop-text-muted)]">
            Pay for editors. Viewers are free. Same prices as on the site.
          </p>
        </div>
        <IntervalToggle value={interval} onChange={setInterval} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanColumn
            key={plan.id}
            plan={plan}
            interval={interval}
            action={
              plan.id === "enterprise" ? (
                <a href={SALES_MAILTO} className="slop-btn slop-btn-ghost inline-flex h-10 w-full items-center justify-center font-semibold">
                  Talk to sales
                </a>
              ) : (
                <button
                  type="button"
                  className={`slop-btn h-10 w-full font-semibold ${plan.highlight ? "slop-btn-primary" : "slop-btn-ghost"}`}
                  onClick={() => {
                    if (plan.id === "pro" || plan.id === "team" || plan.id === "business") {
                      onStartPaid(plan.id, interval);
                    } else {
                      onStartFree();
                    }
                  }}
                >
                  Request a demo
                </button>
              )
            }
          />
        ))}
      </div>
      <p className="text-center text-sm text-[var(--slop-text-muted)]">
        Want the full pitch first?{" "}
        <Link to={LANDING_PATH} className="font-medium underline underline-offset-4">
          Learn more
        </Link>
      </p>
    </div>
  );
}
