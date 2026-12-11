import { cn } from "@/lib/utils.ts";
import { APP_DISPLAY_NAME } from "@/lib/site.ts";
import LogoMark from "@/components/logo-mark.tsx";

/** Brand lockup: snapping-fingers mark plus the wordmark. Inherits text colour for light/dark surfaces. */
export default function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark />
      {withText && (
        <span className="font-display text-[1.0625rem] font-bold tracking-tight">
          {APP_DISPLAY_NAME}
        </span>
      )}
    </span>
  );
}
