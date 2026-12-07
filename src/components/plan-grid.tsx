import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils.ts";
import type { Plan } from "@/schema/validators";
import {
  PLANS,
  SALES_MAILTO,
  formatPrice,
  type CheckoutPlan,
  type Interval,
  type PlanCard,
} from "@/lib/plans.ts";

/** One plan column. Shared by the public pricing section and the in-app billing page so the two never drift. */
export function PlanColumn({ plan, interval, action, note }: { plan: PlanCard; interval: Interval; action: ReactNode; note?: string }) {
  const monthly = plan.price?.[interval];
  const yearlySaving =
    plan.price && plan.price.month > plan.price.year ? (plan.price.month - plan.price.year) * 12 : 0;
  return (
    <div className={cn("flex flex-col rounded-xl border bg-card text-card-foreground p-6", plan.highlight ? "border-foreground shadow-lift" : "border-border")}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-lg font-bold text-foreground">{plan.name}</h3>
        {plan.highlight && <span className="rounded bg-mark px-1.5 py-0.5 text-xs font-semibold text-mark-foreground">Recommended</span>}
      </div>
      <p className="mt-0.5 text-sm text-muted-foreground">{plan.tagline}</p>
      <p className="mt-5 flex items-baseline gap-1.5">
        <span className="text-4xl font-bold tracking-tight">
          {monthly == null ? "Custom" : formatPrice(monthly)}
        </span>
        <span className="text-sm text-muted-foreground">{plan.unit}</span>
      </p>
      <p className="mt-1 min-h-5 text-sm text-muted-foreground">
        {plan.id === "enterprise"
          ? "Annual contracts · Talk to sales"
          : interval === "year" && plan.yearlyTotal
            ? `$${plan.yearlyTotal.toLocaleString("en-US")}/yr${plan.id === "team" ? " per editor" : ""}. You save $${yearlySaving.toFixed(0)} a year.`
            : interval === "year" && yearlySaving > 0
              ? `Billed yearly. You save $${yearlySaving.toFixed(0)} a year.`
              : "Billed monthly"}
      </p>
      <ul className="mt-6 flex-1 space-y-2.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex gap-2.5 text-[0.9375rem] text-foreground">
            <Check className="mt-1 size-4 shrink-0 text-success" strokeWidth={2.5} />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <div className="mt-7">{action}</div>
      {note && <p className="mt-2 text-center text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}

export default function PlanGrid({
  currentPlan,
  onSelect,
  trialAvailable,
  interval: controlledInterval,
  onIntervalChange,
}: {
  currentPlan: Plan;
  onSelect: (plan: CheckoutPlan, interval: Interval) => void;
  usage?: { studies: number; editors: number };
  trialAvailable: boolean;
  interval?: Interval;
  onIntervalChange?: (interval: Interval) => void;
}) {
  const [localInterval, setLocalInterval] = useState<Interval>("year");
  const interval = controlledInterval ?? localInterval;
  const setInterval = onIntervalChange ?? setLocalInterval;

  return (
    <div>
      <div className="mb-6 flex justify-center">
        <IntervalToggle value={interval} onChange={setInterval} />
      </div>
      {currentPlan === "free" && (
        <p className="mb-4 text-center text-sm text-muted-foreground">
          This workspace is on Free (legacy). Viewers stay free on every plan.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((plan) => (
          <PlanColumn
            key={plan.id}
            plan={plan}
            interval={interval}
            action={
              currentPlan === plan.id ? (
                <Button disabled variant="outline" className="h-10 w-full">Your current plan</Button>
              ) : plan.id === "enterprise" ? (
                <Button asChild variant="outline" className="h-10 w-full font-semibold">
                  <a href={SALES_MAILTO}>Talk to sales</a>
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    if (plan.id === "pro" || plan.id === "team" || plan.id === "business") {
                      onSelect(plan.id, interval);
                    }
                  }}
                  variant={plan.highlight ? "default" : "outline"}
                  className="h-10 w-full font-semibold"
                >
                  {trialAvailable ? `Start 14-day trial` : `Upgrade to ${plan.name}`}
                </Button>
              )
            }
          />
        ))}
      </div>
    </div>
  );
}

export function IntervalToggle({ value, onChange }: { value: Interval; onChange: (v: Interval) => void }) {
  const option = (v: Interval, label: string) => (
    <button
      type="button"
      role="radio"
      aria-checked={value === v}
      onClick={() => onChange(v)}
      className={cn(
        "min-h-9 cursor-pointer rounded-md px-4 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring",
        value === v ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
    </button>
  );
  return (
    <div role="radiogroup" aria-label="Billing period" className="inline-flex rounded-lg border border-border bg-card p-0.5">
      {option("month", "Monthly")}
      {option("year", "Yearly")}
    </div>
  );
}
