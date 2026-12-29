import { type Snack } from "./data";
export function Art({ item: r }: { item: Snack }) {
  if (r.clip)
    return (
      <img className="art" src={"/story/reel-" + r.clip + ".jpg"} alt="" />
    );
  const [base, deep, light] = [
    ["#82c8fa", "#245abe", "#d8faff"],
    ["#b6e8c2", "#197469", "#e2ff91"],
    ["#cab9ff", "#5547b7", "#ffcd71"],
    ["#ffcf82", "#d96042", "#fff2c2"],
  ][r.art % 4];
  return (
    <svg
      className="art"
      viewBox="0 0 400 700"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <rect width="400" height="700" fill={base} />
      <circle cx="340" cy="170" r="205" fill={light} opacity=".55" />
      <path d="M-30 390Q270 300 460 40V750H-30" fill={deep} opacity=".65" />
      <g transform="rotate(-12 195 246)">
        <rect x="88" y="147" width="226" height="200" rx="32" fill={deep} />
        <rect x="80" y="133" width="226" height="200" rx="32" fill="#fff" />
        {r.art % 2 === 1 && r.art % 4 !== 3 ? (
          <>
            <path d="M80 192v-28q0-31 32-31h162q32 0 32 31v28" fill={deep} />
            {[135, 250].map((x) => (
              <rect
                key={x}
                x={x}
                y="111"
                rx="9"
                width="17"
                height="47"
                fill="white"
              />
            ))}
            {Array.from({ length: 12 }, (_, i) => (
              <rect
                key={i}
                x={110 + (i % 4) * 46}
                y={211 + Math.floor(i / 4) * 37}
                width="25"
                height="21"
                rx="6"
                fill={i === 6 ? deep : base}
              />
            ))}
          </>
        ) : (
          <>
            <path
              d="M110 180h141m-141 37h93m-93 37h126"
              stroke={deep}
              strokeWidth="15"
              strokeLinecap="round"
            />
            <path d="M121 320v50l67-48" fill="white" />
          </>
        )}
      </g>
      <g transform="translate(290 300)">
        <circle r="65" cy="9" fill={deep} />
        <circle r="65" fill={light} />
        <path
          d="M-28 0l18 18 39-40"
          fill="none"
          stroke={deep}
          strokeWidth="14"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <path
        fill="white"
        d="M47 110q0 30-27 31 26 0 27 30 2-29 27-30-26-2-27-31M342 74q0 42-37 43 35 0 37 42 2-40 37-42-36-3-37-43"
      />
    </svg>
  );
}
