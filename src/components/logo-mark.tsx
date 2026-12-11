import { cn } from "@/lib/utils.ts";

/**
 * Oh Snap! brand mark — side-view hand snapping its fingers (Lucide-style strokes).
 *
 * Side profile is the most recognizable snap silhouette at 24px:
 * - Fist / palm on the right
 * - Index finger pointing up from the fist
 * - Thumb + middle fingertip meet on the left with a contact dot
 * - Ring/pinky suggested as a short curl on the fist
 * - 3 Snap Yellow spark rays from the snap
 * - Snap Blue cuff under the wrist
 *
 * Hand strokes use currentColor for light/dark UI contrast.
 */
export default function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      className={cn("size-7 shrink-0", className)}
      data-testid="logo-mark"
    >
      {/* Fist / palm body */}
      <path
        d="M11.5 11.75h5.75a2.25 2.25 0 0 1 2.25 2.25v4.25a2 2 0 0 1-2 2h-5.25a1.75 1.75 0 0 1-1.75-1.75v-5.5c0-.69.56-1.25 1.25-1.25z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Index finger — pointing up */}
      <path
        d="M16.35 11.75V3.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Middle finger tip — reaches left to the snap */}
      <path
        d="M13.5 11.75V7.6L8.85 8.85"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Thumb — reaches up-left to the same snap point */}
      <path
        d="M11.35 14.6C9.1 14.35 7.35 12.2 8.85 8.85"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Snap contact */}
      <circle cx="8.85" cy="8.85" r="1.15" fill="currentColor" />

      {/* Ring + pinky curl on the fist */}
      <path
        d="M13.35 14.1v2.35"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Snap Blue cuff */}
      <path
        d="M11.25 21.1h7.25"
        stroke="#3D5CCF"
        strokeWidth="1.75"
        strokeLinecap="round"
      />

      {/* Snap Yellow sparks */}
      <g stroke="#FFCA4D" strokeWidth="1.75" strokeLinecap="round">
        <path d="M7.35 2.2v2.3" />
        <path d="M4.3 3.55l1.65 1.65" />
        <path d="M2.95 6.85h2.3" />
      </g>
    </svg>
  );
}
