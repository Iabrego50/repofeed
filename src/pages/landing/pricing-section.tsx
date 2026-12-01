import { useState } from "react";
import { IntervalToggle, PlanColumn } from "@/components/plan-grid.tsx";
import { Button } from "@/components/ui/button.tsx";
import { track } from "@/lib/analytics";
import { DEMO_REQUEST_PATH, PLANS, SALES_MAILTO, type Interval } from "@/lib/plans.ts";
import { cn } from "@/lib/utils.ts";
import { CtaLink } from "./_components/cta.tsx";

/** Public pricing. Sales-led: CTAs request a demo; checkout stays on /billing for sold workspaces. */
export default function PricingSection({ variant = "" }: { variant?: string }) {
  const [interval, setInterval] = useState<Interval>("year");
  return (
    <section id="pricing" aria-labelledby="pricing-heading" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 lg:py-24">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] tracking-[0.14em] text-eyebrow uppercase">Pricing</p>
          <h2
            id="pricing-heading"
            className="mt-2 max-w-[22ch] text-balance text-[2rem] font-bold tracking-tight leading-[1.02] sm:text-[2.75rem]"
          >
            Pay for editors. Viewers are free.
          </h2>
          <p className="mt-4 max-w-[58ch] text-lg leading-relaxed text-muted-foreground">
            Members and viewers never need a paid seat. Request a demo to see the product; checkout stays available for
            sold workspaces. Prices don’t include tax.
          </p>
        </div>
        <IntervalToggle value={interval} onChange={setInterval} />
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanColumn
            key={plan.id}
            plan={plan}
            interval={interval}
            action={
              plan.id === "enterprise" ? (
                <Button asChild size="lg" variant="outline" className={cn("h-11 w-full px-5 text-[0.9375rem] font-semibold")}>
                  <a
                    href={SALES_MAILTO}
                    onClick={() =>
                      track("cta_click", {
                        location: `pricing_${plan.id}`,
                        variant: variant || "home",
                        target: SALES_MAILTO,
                      })
                    }
                  >
                    Talk to sales
                  </a>
                </Button>
              ) : (
                <CtaLink
                  location={`pricing_${plan.id}`}
                  variant={variant}
                  secondary={!plan.highlight}
                  className="w-full"
                  to={DEMO_REQUEST_PATH}
                >
                  Request a demo
                </CtaLink>
              )
            }
          />
        ))}
      </div>
    </section>
  );
}
