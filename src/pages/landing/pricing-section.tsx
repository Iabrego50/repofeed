import { useState } from "react";
import { Link } from "react-router-dom";
import { IntervalToggle, PlanColumn } from "@/components/plan-grid.tsx";
import { track } from "@/lib/analytics";
import { PLANS, SALES_MAILTO, SIGNUP_PATH, type Interval } from "@/lib/plans.ts";

/** Public pricing. Self-serve: lead with Pro plan, Team/Business secondary. */
export default function PricingSection({ variant = "" }: { variant?: string }) {
  const [interval, setInterval] = useState<Interval>("year");
  const proPlan = PLANS.find((p) => p.id === "pro")!;

  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 lg:py-24">
      <div className="flex flex-col items-center">
        <p className="font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase">Pricing</p>
        <h2
          id="pricing-heading"
          className="mt-3 max-w-[20ch] text-balance text-center text-[2rem] font-bold leading-[1.02] tracking-tight sm:text-[2.75rem]"
        >
          Start with Pro. Viewers are free.
        </h2>
        <p className="mt-4 max-w-[58ch] text-center text-lg leading-relaxed text-muted-foreground">
          One editor, unlimited studies and viewers. Upgrade to Team or Business anytime.
        </p>
        <div className="mt-8">
          <IntervalToggle value={interval} onChange={setInterval} />
        </div>
      </div>
      <div className="mt-12 flex justify-center">
        <div className="w-full max-w-sm">
          <PlanColumn
            plan={proPlan}
            interval={interval}
            action={
              <Link
                to={SIGNUP_PATH}
                onClick={() => {
                  track("cta_click", { location: "landing_pricing", plan: "pro", target: SIGNUP_PATH });
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary px-5 text-[0.9375rem] font-semibold text-primary-foreground ring-offset-background transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Get started
              </Link>
            }
          />
        </div>
      </div>
      <p className="mt-8 text-center text-sm text-muted-foreground">
        Buying for a team?{" "}
        <a
          href={SALES_MAILTO}
          className="font-medium underline underline-offset-4"
          onClick={() => {
            track("cta_click", { location: "landing_pricing_secondary", target: SALES_MAILTO });
          }}
        >
          Talk to us
        </a>
      </p>
    </section>
  );
}
