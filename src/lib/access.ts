import { cache } from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PLANS, getExamKeysForPlan } from "@/lib/plans";
import { EXAM_KEYS } from "@/lib/reference-dictionary";
import { programmeNameToSlug } from "@/lib/programme";
import { activeAccessFilter } from "@/lib/plan-validity";

export type AccessInfo = {
  userId: string | null;
  isAuthed: boolean;
  isAdmin: boolean;
  planSlugs: Set<string>;
  programmeSlugs: Set<string>;
  examKeys: Set<string>;
  examPlanOwned: boolean;
  // Scopes for granular purchases:
  ownedYearScopes: Set<string>; // `${programmeSlug}:${year}` (BVSc/AHDP year plans)
  ownedSubjectIds: Set<string>; // subject ids (MVSc/PhD subject plans)
};

const EMPTY: AccessInfo = {
  userId: null,
  isAuthed: false,
  isAdmin: false,
  planSlugs: new Set(),
  programmeSlugs: new Set(),
  examKeys: new Set(),
  examPlanOwned: false,
  ownedYearScopes: new Set(),
  ownedSubjectIds: new Set(),
};

const ALL_PROGRAMME_SLUGS = new Set(PLANS.filter((p) => p.type === "COURSE" && p.programmeSlug).map((p) => p.programmeSlug!));
// Canonical exam-key set from the reference dictionary (includes up-pharmacist
// and other, which were missing from the previous hardcoded list).
const ALL_EXAM_KEYS = new Set(EXAM_KEYS);
const ALL_PLAN_SLUGS = new Set(PLANS.map((p) => p.slug));
// Year labels actually stored on plans/subjects are "1st Year"…"4th Year";
// keep the older roman-numeral spellings too so any legacy rows still resolve.
const ALL_YEAR_SCOPES = new Set(
  ["ahdp", "bvsc", "dvp"].flatMap((prog) =>
    ["1st Year", "2nd Year", "3rd Year", "4th Year", "I Year", "II Year", "III Year", "IV Year", "V Year"].map(
      (y) => `${prog}:${y}`
    )
  )
);

// Returns the plans the current user has PAID for, derived from Payment rows.
// Only non-expired payments grant access (expiresAt null = lifetime,
// which includes all purchases up to the 24.09.2026 lifetime cutoff).
// Used to gate premium content (syllabus, previous-year papers, mock tests).
// Cached per request so multiple gating checks (page + attempt API + subject
// lookups) inside a single render/share don't each hit the DB.
async function accessFromPayments(userId: string): Promise<AccessInfo> {
  const { prisma } = await import("@/lib/prisma");
  const payments = await prisma.payment.findMany({
    where: { userId, status: "PAID", planSlug: { not: null }, ...activeAccessFilter() },
    include: { plan: true },
  });

  const info: AccessInfo = {
    userId,
    isAuthed: true,
    isAdmin: false,
    planSlugs: new Set(),
    programmeSlugs: new Set(),
    examKeys: new Set(),
    examPlanOwned: false,
    ownedYearScopes: new Set(),
    ownedSubjectIds: new Set(),
  };

  for (const p of payments) {
    const slug = p.planSlug!;
    const plan = p.plan;
    if (!plan) continue;
    info.planSlugs.add(slug);
    if (plan.type === "COURSE" && plan.programmeSlug && !plan.year && !plan.subjectId) {
      info.programmeSlugs.add(plan.programmeSlug);
    }
    if (plan.type === "EXAM" && plan.examSlug) {
      info.examPlanOwned = true;
      getExamKeysForPlan(plan.examSlug).forEach((k) => info.examKeys.add(k));
    }
    if (plan.year && plan.programmeSlug) {
      info.ownedYearScopes.add(`${plan.programmeSlug}:${plan.year}`);
    }
    if (plan.subjectId) {
      info.ownedSubjectIds.add(plan.subjectId);
    }
  }

  return info;
}

// ── Step A (Nov 2026): all content is free for everyone ───────────────
// getAccess / getAccessForUser return a MATCH-ALL access object so every
// plan / programme / exam / year / subject gate passes, while userId,
// isAuthed and isAdmin stay REAL:
//   • guests keep isAuthed=false (their mock-test attempts stay
//     non-persisted — the attempt API reads the session directly),
//   • admins keep isAdmin=true (editorial workflow: unpublished content
//     stays hidden from everyone else),
//   • banned mobile users still get EMPTY, so a ban keeps working even for
//     previously issued tokens.
// Subject gates never consult ownedSubjectIds alone — every one of them is
// OR'd with programmeOwned, and ALL_PROGRAMME_SLUGS covers all five
// programmes, so an empty set here cannot lock anyone out.
//
// Payment-derived access is still needed by the two UIs that DISPLAY what
// a user owns (the /pricing "Owned" badges and the admin user-overview
// chips) — those call getPurchasedAccess / getPurchasedAccessForUser.

function fullContentAccess(
  userId: string | null,
  isAuthed: boolean,
  isAdmin: boolean
): AccessInfo {
  return {
    userId,
    isAuthed,
    isAdmin,
    planSlugs: ALL_PLAN_SLUGS,
    programmeSlugs: ALL_PROGRAMME_SLUGS,
    examKeys: ALL_EXAM_KEYS,
    examPlanOwned: true,
    ownedYearScopes: ALL_YEAR_SCOPES,
    ownedSubjectIds: new Set(),
  };
}

export const getAccess = cache(async (): Promise<AccessInfo> => {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const role = session?.user?.role;
  if (!userId) return fullContentAccess(null, false, false);
  return fullContentAccess(userId, true, role === "ADMIN");
});

// Session-free variant of getAccess(): the same Step A match-all gates, but
// without touching cookies()/the session, so the calling route stays eligible
// for static / ISR rendering. userId and isAdmin are always false — use this
// only where no per-user or admin-only behaviour is needed (the editorial
// draft check does its own real session read, see the course page).
//
// Why this exists: getAccess() reads cookies, which forces the route dynamic,
// which made every syllabus page view re-render and query Neon — the exact
// burn that exceeded the Free plan's 100 CU-h/month compute quota.
export function getPublicAccess(): AccessInfo {
  return fullContentAccess(null, false, false);
}

// Token-based (mobile app / Bearer) callers have a verified userId but no
// NextAuth session. Role is re-read from the DB on every call — never trust
// the client — and banned users get EMPTY so a ban takes effect immediately
// even for previously issued mobile tokens.
export async function getAccessForUser(userId: string): Promise<AccessInfo> {
  if (!userId) return EMPTY;
  const { prisma } = await import("@/lib/prisma");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, banned: true },
  });
  if (!user || user.banned) return EMPTY;
  return fullContentAccess(userId, true, user.role === "ADMIN");
}

// What the user has actually PAID for — display only (pricing "Owned"
// badges, admin user-overview chips). Content gates must use getAccess /
// getAccessForUser above, which are free for everyone.
export const getPurchasedAccess = cache(async (): Promise<AccessInfo> => {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  const role = session?.user?.role;
  if (!userId) return EMPTY;
  if (role === "ADMIN") return fullContentAccess(userId, true, true);
  return accessFromPayments(userId);
});

export async function getPurchasedAccessForUser(
  userId: string
): Promise<AccessInfo> {
  if (!userId) return EMPTY;
  const { prisma } = await import("@/lib/prisma");
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, banned: true },
  });
  if (!user || user.banned) return EMPTY;
  if (user.role === "ADMIN") return fullContentAccess(userId, true, true);
  return accessFromPayments(userId);
}

// Returns whether the current user may take a given mock/adaptive/PYQ test.
// Mirrors the gating used by the /mock-tests/[id] and /papers/[id] pages so
// the attempt-save API cannot be bypassed by calling it directly.
async function mockTestAllowed(
  access: AccessInfo,
  test: {
    subjectId?: string | null;
    exam?: string | null;
    isDemo?: boolean;
    kind?: string | null;
    planSlug?: string | null;
  }
): Promise<boolean> {
  // Demo tests are free for everyone (no purchase required).
  if (test.isDemo) return true;

  // Explicit plan lock: when a test is tagged with a planSlug, only an owner
  // of that plan (or an admin) may take it. This is the strongest gate after
  // demo — it deliberately overrides the generic exam/subject/PYQ rules below
  // so an admin's explicit intent always wins.
  if (test.planSlug) {
    return access.isAdmin || access.planSlugs.has(test.planSlug);
  }

  // Previous-year papers are free study material for everyone — this mirrors
  // the /mock-tests/[id] and /papers/[id] pages, which render PYQ questions
  // without a gate. Anonymous users get a non-persisted guest attempt, same as
  // other open tests. (Without this the pages showed PYQ free but the attempt
  // API 403'd exam/subject-tagged papers.)
  if (test.kind === "PREVIOUS_YEAR") return true;

  // Step A: no sign-in requirement — getAccess() returns match-all sets, so
  // every exam (including the "other" catch-all) is open to everyone.

  if (test.exam) {
    return access.examKeys.has(test.exam) || access.examPlanOwned;
  }

  if (test.subjectId) {
    const { prisma } = await import("@/lib/prisma");
    const subject = await prisma.subject.findUnique({
      where: { id: test.subjectId },
      select: { id: true, year: true, programme: { select: { name: true } } },
    });
    if (!subject) return false;
    const progSlug = programmeNameToSlug(subject.programme.name);
    const programmeOwned = access.programmeSlugs.has(progSlug);
    const yearOwned =
      (progSlug === "bvsc" || progSlug === "ahdp") && subject.year
        ? access.ownedYearScopes.has(`${progSlug}:${subject.year}`)
        : false;
    const subjectOwned = access.ownedSubjectIds.has(subject.id);
    return programmeOwned || yearOwned || subjectOwned;
  }

  // Free general test (no programme, no exam): open to everyone. Anonymous
  // users are still blocked from saving attempts by the 401 check in the
  // attempt API, but the test player itself is publicly viewable.
  return true;
}

export async function canAccessMockTest(test: {
  subjectId?: string | null;
  exam?: string | null;
  isDemo?: boolean;
  kind?: string | null;
  planSlug?: string | null;
}): Promise<boolean> {
  return mockTestAllowed(await getAccess(), test);
}

// Same gating for mobile (Bearer-token) callers that have no NextAuth session.
export async function canAccessMockTestForUser(
  userId: string,
  test: {
    subjectId?: string | null;
    exam?: string | null;
    isDemo?: boolean;
    kind?: string | null;
    planSlug?: string | null;
  }
): Promise<boolean> {
  return mockTestAllowed(await getAccessForUser(userId), test);
}
