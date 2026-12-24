"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { csrfFetch } from "@/lib/csrf-client";

type Stats = { total: number; live: number };

function isStats(d: unknown): d is Stats {
  return (
    !!d &&
    typeof (d as Stats).total === "number" &&
    typeof (d as Stats).live === "number"
  );
}

// Read-only fallback used when the write path is unavailable: the tab is
// throttled, the server rate-limited the ping, or we simply want to refresh
// the numbers without bumping the visit counter.
function readStats(): Promise<Stats> {
  return fetch("/api/visitors").then(async (r) => {
    const d = await r.json().catch(() => null);
    if (!r.ok || !isStats(d)) throw new Error(`visitors ${r.status}`);
    return d;
  });
}

export default function VisitorCounter() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    // Throttle: at most one ping per minute per tab, so frequent reloads
    // don't each trigger a DB write on the visitors endpoint.
    const KEY = "va_visitor_ping";
    const last = Number(sessionStorage.getItem(KEY) || 0);
    const now = Date.now();
    const throttled = now - last < 60_000;
    if (!throttled) sessionStorage.setItem(KEY, String(now));

    const request = throttled
      ? readStats()
      : csrfFetch("/api/visitors", { method: "POST" }).then(async (r) => {
          if (r.status === 429) return readStats(); // server-throttled: read instead
          const d = await r.json().catch(() => null);
          if (!r.ok || !isStats(d)) throw new Error(`visitors ${r.status}`);
          return d;
        });

    request
      .then((d) => {
        setStats(d);
        setUnavailable(false);
      })
      .catch(() => setUnavailable(true));
  }, []);

  // No response yet: render nothing rather than flashing a placeholder.
  if (!stats && !unavailable) return null;

  return (
    <div
      className="flex items-center gap-4 text-sm text-muted-foreground"
      title={
        unavailable ? "Visitor counts are temporarily unavailable" : undefined
      }
    >
      <span className="flex items-center gap-1.5">
        <Eye className="h-4 w-4" />
        {stats ? `${stats.total.toLocaleString()} total visits` : "— total visits"}
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className={`h-2 w-2 rounded-full ${
            stats ? "bg-green-500 animate-pulse" : "bg-amber-500"
          }`}
        />
        {stats ? `${stats.live} online` : "— online"}
      </span>
    </div>
  );
}
