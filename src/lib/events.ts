// Shared event-calendar vocabulary: exam labels, date formatting and the
// month-grouping keys used by the Events Calendar page, its homepage section
// and the live-classes listing (which owns the exam keys).

export const EXAM_LABELS: Record<string, string> = {
  psc: "PSC (VO/LSA)",
  "icar-entrance": "ICAR Entrance",
  net: "NET",
  ars: "ARS",
  other: "General",
};

export function examLabel(exam: string): string {
  return EXAM_LABELS[exam] ?? "General";
}

/** "10:30 am" — en-IN short time, same style as the live-classes page. */
export function formatTime(d: Date | string): string {
  return new Date(d).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "18 Aug 2026" */
export function formatDate(d: Date | string): string {
  return new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** Day/month chip parts: "18" / "Aug". */
export function dayParts(d: Date | string): { day: string; mon: string } {
  const dt = new Date(d);
  return {
    day: String(dt.getDate()).padStart(2, "0"),
    mon: dt.toLocaleDateString("en-IN", { month: "short" }),
  };
}

/** Month grouping: key "2026-08" → label "August 2026". */
export function monthKey(d: Date | string): string {
  const dt = new Date(d);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

/**
 * One row of the homepage Events Calendar section. All date labels are
 * precomputed on the server so SSR and hydration can never disagree on
 * formatting (the server timezone is not pinned to IST).
 */
export type HomeEvent = {
  id: string;
  href: string;
  title: string;
  kind: "class" | "announcement";
  badge: string;
  day: string;
  mon: string;
  timeLabel: string;
};
