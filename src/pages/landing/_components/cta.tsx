import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { DEMO_REQUEST_PATH } from "@/lib/plans.ts";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

/** A CTA link that records where on the page it was clicked. */
export function CtaLink({
  location,
  variant,
  children,
  className,
  secondary = false,
  to = DEMO_REQUEST_PATH,
}: {
  location: string;
  variant: string;
  children: ReactNode;
  className?: string;
  secondary?: boolean;
  to?: string;
}) {
  return (
    <Button
      asChild
      size="lg"
      variant={secondary ? "outline" : "default"}
      className={cn("h-11 px-5 text-[0.9375rem] font-semibold", className)}
    >
      <Link to={to} onClick={() => track("cta_click", { location, variant: variant || "home", target: to })}>
        {children}
      </Link>
    </Button>
  );
}

/**
 * Primary hero / final CTA. Sales-led: routes into the demo request story.
 */
export function HeroSignup({
  variant,
  location = "hero",
  className,
}: {
  variant: string;
  id?: string;
  location?: string;
  className?: string;
}) {
  const { user } = useAuth();

  if (user) {
    return (
      <CtaLink location={location} variant={variant} to="/feed" className={cn("h-12 px-6 text-base", className)}>
        Go to your feed
      </CtaLink>
    );
  }

  return (
    <CtaLink location={location} variant={variant} to={DEMO_REQUEST_PATH} className={cn("h-12 px-6 text-base", className)}>
      Request a demo
    </CtaLink>
  );
}
