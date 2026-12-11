import { cn } from "@/lib/utils.ts";

/**
 * Oh Snap! brand mark: a hand snapping its fingers with yellow spark lines.
 * Uses Snap Finance palette and stays crisp from ~24px to header sizes.
 */
export default function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className={cn("size-7 shrink-0", className)}
      data-testid="logo-mark"
    >
      {/* Palm */}
      <path
        fill="#1B844A"
        d="M8.5 14.2c0-1.3 1-2.4 2.3-2.5l3.2-.3c.7-.1 1.3.5 1.3 1.2v10.6c0 2.1-1.7 3.8-3.8 3.8h-.5c-1.8 0-3.2-1.5-3.2-3.3v-7.5c0-.7.3-1.4.7-1.9z"
      />
      {/* Ring + pinky */}
      <path
        fill="#1B844A"
        d="M15.2 12.8c0-.9.7-1.6 1.6-1.6h.2c.9 0 1.6.7 1.6 1.6v6.4c0 .9-.7 1.6-1.6 1.6h-.2c-.9 0-1.6-.7-1.6-1.6v-6.4z"
      />
      {/* Middle finger (snap finger) */}
      <path
        fill="#1B844A"
        d="M18.4 8.2c0-1.1.9-2 2-2s2 .9 2 2v10.1c0 1.1-.9 2-2 2s-2-.9-2-2V8.2z"
      />
      {/* Index finger */}
      <path
        fill="#1B844A"
        d="M22.2 10.1c0-1 .8-1.8 1.8-1.8s1.8.8 1.8 1.8v7.6c0 1-.8 1.8-1.8 1.8s-1.8-.8-1.8-1.8v-7.6z"
      />
      {/* Thumb */}
      <path
        fill="#1B844A"
        d="M7.2 16.4c-1.6.4-2.6 2.1-2.2 3.7.3 1.3 1.4 2.2 2.7 2.4 1.6.2 3.1-.8 3.5-2.3.2-.7.1-1.4-.2-2-.5-1.1-1.6-1.9-2.8-1.9-.3 0-.7.1-1 .1z"
      />
      {/* Snap contact */}
      <circle cx="20.4" cy="8.1" r="1.5" fill="#3D5CCF" />
      {/* Wrist cuff */}
      <rect x="7.8" y="26.2" width="12.2" height="2.4" rx="1.2" fill="#3D5CCF" />
      {/* Sparks */}
      <g stroke="#FFCA4D" strokeWidth="1.85" strokeLinecap="round">
        <path d="M23.2 3.6v3.4" />
        <path d="M27.8 7.2l-2.8 2" />
        <path d="M28.8 12.6h-3.5" />
        <path d="M26.9 17.6l-2.5-2.1" />
      </g>
      <circle cx="24.6" cy="6.4" r="0.9" fill="#FFCA4D" />
      <circle cx="27.4" cy="12.2" r="0.75" fill="#FFCA4D" />
    </svg>
  );
}
