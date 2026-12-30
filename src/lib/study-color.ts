/** Curated chip colors. Each pair is AA for the chip label. */
export const STUDY_PALETTE = [
  { id: "snap", label: "Snap blue", bg: "#3D5CCF", fg: "#FFFFFF" },
  { id: "navy", label: "Navy", bg: "#062D4E", fg: "#FFFFFF" },
  { id: "ink", label: "Ink", bg: "#1C3D6E", fg: "#FFFFFF" },
  { id: "teal", label: "Teal", bg: "#0E5C6B", fg: "#FFFFFF" },
  { id: "slate", label: "Slate", bg: "#353849", fg: "#FFFFFF" },
  { id: "plum", label: "Plum", bg: "#5C3D6E", fg: "#FFFFFF" },
  { id: "forest", label: "Forest", bg: "#1B5E45", fg: "#FFFFFF" },
  { id: "brick", label: "Brick", bg: "#8C3A32", fg: "#FFFFFF" },
] as const;

export type StudySwatch = (typeof STUDY_PALETTE)[number];

const overrideKey = (study: string) => "study-color:" + study.trim().toLowerCase();

function hash(study: string) {
  let n = 0;
  for (const ch of study.trim().toLowerCase()) n = (n * 33 + ch.charCodeAt(0)) >>> 0;
  return n;
}

export function readStudyOverride(study: string) {
  try {
    return localStorage.getItem(overrideKey(study)) || "";
  } catch {
    return "";
  }
}

export function writeStudyOverride(study: string, id: string) {
  const key = overrideKey(study);
  if (!id) localStorage.removeItem(key);
  else localStorage.setItem(key, id);
}

/** Stable color for a study. A studio override wins when one is stored. */
export function studyColor(study: string): StudySwatch {
  const name = study.trim() || "Study";
  const override = readStudyOverride(name);
  const picked = STUDY_PALETTE.find((swatch) => swatch.id === override);
  if (picked) return picked;
  return STUDY_PALETTE[hash(name) % STUDY_PALETTE.length];
}
