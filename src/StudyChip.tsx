import { studyColor } from "./lib/study-color";

export function StudyChip({ study }: { study: string }) {
  const swatch = studyColor(study);
  return (
    <span
      className="studyChip"
      style={{ background: swatch.bg, color: swatch.fg }}
    >
      {study.trim() || "Study"}
    </span>
  );
}
