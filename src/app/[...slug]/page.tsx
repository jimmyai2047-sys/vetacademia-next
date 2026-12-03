import { notFound } from "next/navigation";

// Any URL that matches no other route lands here instead of the prerendered
// /_not-found document. Keeping it a separate segment lets it opt into
// per-request rendering without touching sibling routes (segment config never
// leaks): the response is then tagged with the middleware's nonce, and
// notFound() renders the not-found tree inside that same request — so its
// inline scripts pass the strict nonce CSP.
//
// Without this, unknown URLs serve the build-time /_not-found HTML (stale
// nonces baked in), every inline script is blocked, React never hydrates and
// the 404 page sticks on "Loading…" with its content hidden. Do NOT move this
// to src/app/not-found.tsx: a dynamic API there forces EVERY route dynamic.
export const dynamic = "force-dynamic";

export default function CatchAll() {
  notFound();
}
